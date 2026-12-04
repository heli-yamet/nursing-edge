import {
  attempts,
  interviewDeliveries,
  questionVersions,
  questions,
  reviewCycles,
  reviewTransitions,
  sessions,
} from "@/lib/learner-collections";
import {
  collectSupportSkips,
  groupTransitionsByAttempt,
  mapCycleByAttempt,
} from "@/lib/learner-admin";
import type { Attempt } from "@/lib/learner-types";
import {
  buildLearnerTimeline,
  mapInterviewDeliveries,
  type TimelineEntry,
} from "@/lib/learner-timeline";
import {
  decodeTimelineCursor,
  encodeTimelineCursor,
  mergeTimelineEntryKeysDesc,
  timelineCursorKey,
  type TimelineCursorKey,
} from "@/lib/learner-timeline-cursor";

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

export type LearnerTimelinePage = {
  items: TimelineEntry[];
  next_cursor: string | null;
};

export function clampTimelineLimit(raw: string | null): number {
  const parsed = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_LIMIT;
  }
  return Math.min(parsed, MAX_LIMIT);
}

export async function loadLearnerTimelinePage(input: {
  learnerId: string;
  cursor: string | null;
  limit: number;
}): Promise<LearnerTimelinePage> {
  const cursorKey = decodeTimelineCursor(input.cursor);
  const [attemptKeys, skipKeys] = await Promise.all([
    loadAttemptTimelineKeys(input.learnerId),
    loadSkipTimelineKeys(input.learnerId),
  ]);
  const { keys, next_cursor } = mergeTimelineEntryKeysDesc(
    attemptKeys,
    skipKeys,
    cursorKey,
    input.limit,
  );
  if (keys.length === 0) {
    return { items: [], next_cursor: null };
  }

  const items = await hydrateTimelineKeys(input.learnerId, keys);
  return { items, next_cursor };
}

async function loadAttemptTimelineKeys(
  learnerId: string,
): Promise<TimelineCursorKey[]> {
  const rows = await (await attempts())
    .find(
      { learner_id: learnerId },
      { projection: { _id: 0, committed_at: 1, attempt_id: 1 } },
    )
    .sort({ committed_at: -1, attempt_id: -1 })
    .toArray();

  return rows.map((row) => ({
    at: row.committed_at.toISOString(),
    tie: 0,
    id: row.attempt_id,
  }));
}

async function loadSkipTimelineKeys(
  learnerId: string,
): Promise<TimelineCursorKey[]> {
  const sessionRows = await (await sessions())
    .find(
      {
        learner_id: learnerId,
        type: "REVIEW",
        skipped_positions: { $exists: true, $ne: [] },
      },
      {
        projection: {
          _id: 0,
          session_id: 1,
          created_at: 1,
          skipped_positions: 1,
          assigned_versions: 1,
        },
      },
    )
    .sort({ created_at: -1, session_id: -1 })
    .toArray();

  const keys: TimelineCursorKey[] = [];
  for (const session of sessionRows) {
    const skipped = new Set(session.skipped_positions ?? []);
    const supportAssignments = session.assigned_versions
      .filter(
        (row) => skipped.has(row.position) && row.review_kind === "support",
      )
      .sort((left, right) => right.position - left.position);
    for (const assignment of supportAssignments) {
      keys.push({
        at: session.created_at.toISOString(),
        tie: 1,
        id: `${session.session_id}:${assignment.position}`,
      });
    }
  }

  keys.sort((left, right) => {
    const byTime = right.at.localeCompare(left.at);
    if (byTime !== 0) {
      return byTime;
    }
    return right.id.localeCompare(left.id);
  });
  return keys;
}

async function hydrateTimelineKeys(
  learnerId: string,
  keys: readonly TimelineCursorKey[],
): Promise<TimelineEntry[]> {
  const attemptIds = keys.filter((key) => key.tie === 0).map((key) => key.id);
  const skipKeySet = new Set(
    keys.filter((key) => key.tie === 1).map((key) => key.id),
  );

  const attemptRows =
    attemptIds.length === 0
      ? []
      : await (await attempts())
          .find(
            { learner_id: learnerId, attempt_id: { $in: attemptIds } },
            { projection: { _id: 0 } },
          )
          .toArray();

  const [sessionRows, deliveryRows, cycleRows] = await Promise.all([
    (await sessions())
      .find({ learner_id: learnerId }, { projection: { _id: 0 } })
      .toArray(),
    (await interviewDeliveries())
      .find({ learner_id: learnerId }, { projection: { _id: 0 } })
      .toArray(),
    (await reviewCycles())
      .find({ learner_id: learnerId }, { projection: { _id: 0, cycle_id: 1 } })
      .toArray(),
  ]);

  const cycleIds = cycleRows.map((row) => row.cycle_id);
  const transitionRows =
    cycleIds.length === 0
      ? []
      : await (
          await reviewTransitions()
        )
          .find({ cycle_id: { $in: cycleIds } }, { projection: { _id: 0 } })
          .toArray();

  const versionIds = [
    ...new Set(attemptRows.map((row) => row.question_version_id)),
  ];
  for (const session of sessionRows) {
    for (const row of session.assigned_versions) {
      versionIds.push(row.question_version_id);
    }
  }
  const uniqueVersionIds = [...new Set(versionIds)];
  const questionLabels = await loadQuestionLabels(uniqueVersionIds, attemptRows);

  const sessionTypes = new Map(
    sessionRows.map((session) => [session.session_id, session.type]),
  );
  const transitionsByAttempt = groupTransitionsByAttempt(transitionRows);
  const cycleByAttempt = mapCycleByAttempt(transitionRows);
  const interviewsByAttemptKey = mapInterviewDeliveries(deliveryRows);
  const supportSkips = collectSupportSkips(sessionRows, questionLabels).filter(
    (skip) => skipKeySet.has(`${skip.session_id}:${skip.position}`),
  );

  const timeline = buildLearnerTimeline({
    attempts: sortAttemptsForKeys(attemptRows, attemptIds),
    transitionsByAttempt,
    questionLabels,
    sessionTypes,
    cycleByAttempt,
    interviewsByAttemptKey,
    supportSkips,
  });

  const byKey = new Map(
    timeline.map((entry) => [
      `${timelineCursorKey(entry).tie}:${timelineCursorKey(entry).id}`,
      entry,
    ]),
  );
  const items: TimelineEntry[] = [];
  for (const key of keys) {
    const entry = byKey.get(`${key.tie}:${key.id}`);
    if (entry) {
      items.push(entry);
    }
  }
  return items;
}

async function loadQuestionLabels(
  uniqueVersionIds: string[],
  attemptRows: Attempt[],
): Promise<Map<string, string>> {
  if (uniqueVersionIds.length === 0) {
    return new Map();
  }
  const versionRows = await (await questionVersions())
    .find(
      { question_version_id: { $in: uniqueVersionIds } },
      {
        projection: {
          _id: 0,
          question_version_id: 1,
          question_id: 1,
          stem: 1,
        },
      },
    )
    .toArray();
  const questionIds = [
    ...new Set([
      ...versionRows.map((row) => row.question_id),
      ...attemptRows.map((row) => row.question_id),
    ]),
  ];
  const questionRows =
    questionIds.length === 0
      ? []
      : await (await questions())
          .find(
            { question_id: { $in: questionIds } },
            { projection: { _id: 0, question_id: 1, selected_number: 1 } },
          )
          .toArray();
  const questionById = new Map(
    questionRows.map((row) => [row.question_id, row.selected_number]),
  );
  const questionLabels = new Map<string, string>();
  for (const version of versionRows) {
    const number = questionById.get(version.question_id);
    const prefix =
      typeof number === "number" && number > 0 ? `Question ${number}` : "Question";
    const stem = version.stem?.trim().replace(/\s+/g, " ") ?? "";
    const snippet =
      stem.length > 72 ? `${stem.slice(0, 69).trimEnd()}…` : stem;
    questionLabels.set(
      version.question_version_id,
      snippet ? `${prefix}: ${snippet}` : prefix,
    );
  }
  return questionLabels;
}

function sortAttemptsForKeys(
  attemptRows: Attempt[],
  attemptIds: string[],
): Attempt[] {
  const byId = new Map(attemptRows.map((row) => [row.attempt_id, row]));
  return attemptIds
    .map((id) => byId.get(id))
    .filter((row): row is Attempt => row !== undefined);
}
