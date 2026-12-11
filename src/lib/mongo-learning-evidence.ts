import { attempts, questionVersions, reviewTransitions, sessions } from "@/lib/learner-collections";
import {
  classifyReviewEvidenceOutcome,
  enrichedToEvidenceRow,
  evidenceAttemptCursorQuery,
  filterAndSummarizeLearningEvidence,
  matchesLearningEvidenceFilters,
  toEvidenceListCursor,
  type EnrichedAttempt,
  type LearningEvidenceFilters,
  type LearningEvidenceListCursor,
  type LearningEvidencePage,
  type LearningEvidenceSummary,
} from "@/lib/learning-evidence";
import { encodeAdminCursor } from "@/lib/admin-pagination";
import { topicIdForVersion } from "@/lib/learner-progress";
import type {
  Attempt,
  QuestionFormat,
  ReviewTransition,
  SessionType,
} from "@/lib/learner-types";
import { LEARNER_TOPICS, learnerTopicForName, type LearnerTopicId } from "@/lib/learner-topics";
import { reviewOwnerBarredVersionIds } from "@/lib/train-role";
import { topicBindings } from "@/lib/relationship-collections";
import type { TopicBinding } from "@/lib/relationship-types";
import { countResults } from "@/lib/session-results";

const SCAN_BATCH_SIZE = 200;

function bindingTopicId(row: TopicBinding): LearnerTopicId | null {
  return learnerTopicForName(row.learner_topic_name)?.topic_id ?? null;
}

async function topicBindingsForVersions(
  versionIds: readonly string[],
): Promise<Map<string, LearnerTopicId | null>> {
  const map = new Map<string, LearnerTopicId | null>();
  if (versionIds.length === 0) {
    return map;
  }
  const rows = await (
    await topicBindings()
  )
    .find(
      { question_version: { $in: [...versionIds] } },
      { projection: { _id: 0 } },
    )
    .toArray();
  const bestRevision = new Map<string, TopicBinding>();
  for (const row of rows) {
    const existing = bestRevision.get(row.question_version);
    if (
      !existing ||
      row.topic_mapping_revision > existing.topic_mapping_revision
    ) {
      bestRevision.set(row.question_version, row);
    }
  }
  for (const versionId of versionIds) {
    const row = bestRevision.get(versionId);
    map.set(versionId, row ? bindingTopicId(row) : null);
  }
  return map;
}

function attemptQueryForFilters(
  filters: LearningEvidenceFilters,
  cursor: LearningEvidenceListCursor | null,
): Record<string, unknown> {
  const query: Record<string, unknown> = {};
  if (filters.from !== null || filters.to !== null) {
    const committed_at: Record<string, Date> = {};
    if (filters.from !== null) {
      committed_at.$gte = filters.from;
    }
    if (filters.to !== null) {
      committed_at.$lte = filters.to;
    }
    query.committed_at = committed_at;
  }
  if (filters.confidence !== null) {
    query.confidence = filters.confidence;
  }
  if (filters.six_state !== null) {
    query.six_state = filters.six_state;
  }
  if (cursor) {
    Object.assign(query, evidenceAttemptCursorQuery(cursor));
  }
  return query;
}

async function enrichAttempts(attemptRows: readonly Attempt[]): Promise<EnrichedAttempt[]> {
  if (attemptRows.length === 0) {
    return [];
  }

  const sessionIds = [...new Set(attemptRows.map((row) => row.session_id))];
  const sessionRows = await (
    await sessions()
  )
    .find(
      { session_id: { $in: sessionIds } },
      { projection: { _id: 0, session_id: 1, type: 1 } },
    )
    .toArray();
  const sessionTypes = new Map<string, SessionType>(
    sessionRows.map((row) => [row.session_id, row.type]),
  );

  const versionIds = [
    ...new Set(attemptRows.map((row) => row.question_version_id)),
  ];
  const [versionRows, bindings, physiologyVersions, transitionRows] =
    await Promise.all([
      (await questionVersions())
        .find(
          { question_version_id: { $in: versionIds } },
          { projection: { _id: 0, question_version_id: 1, format: 1 } },
        )
        .toArray(),
      topicBindingsForVersions(versionIds),
      reviewOwnerBarredVersionIds(),
      (await reviewTransitions())
        .find(
          { attempt_id: { $in: attemptRows.map((row) => row.attempt_id) } },
          { projection: { _id: 0 } },
        )
        .toArray(),
    ]);

  const formats = new Map<string, QuestionFormat>();
  for (const row of versionRows) {
    if (row.format === "MCQ" || row.format === "SATA") {
      formats.set(row.question_version_id, row.format);
    }
  }

  const transitionsByAttempt = new Map<string, ReviewTransition[]>();
  for (const row of transitionRows) {
    const bucket = transitionsByAttempt.get(row.attempt_id);
    if (bucket) {
      bucket.push(row);
    } else {
      transitionsByAttempt.set(row.attempt_id, [row]);
    }
  }

  const enriched: EnrichedAttempt[] = [];
  for (const row of attemptRows) {
    const sessionType = sessionTypes.get(row.session_id) ?? "TRAIN";
    const format = formats.get(row.question_version_id);
    if (!format) {
      continue;
    }
    const topic_id = topicIdForVersion(row.question_version_id, bindings);
    const review_outcome = classifyReviewEvidenceOutcome(
      sessionType,
      transitionsByAttempt.get(row.attempt_id) ?? [],
    );
    enriched.push({
      attempt_id: row.attempt_id,
      learner_id: row.learner_id,
      committed_at: row.committed_at,
      correct: row.correct,
      confidence: row.confidence,
      six_state: row.six_state,
      question_version_id: row.question_version_id,
      session_type: sessionType,
      format,
      topic_id,
      review_outcome,
      role: physiologyVersions.has(row.question_version_id)
        ? "PHYSIOLOGY"
        : "CLINICAL",
    });
  }
  return enriched;
}

async function scanMatchingAttempts(
  filters: LearningEvidenceFilters,
  onMatch: (row: EnrichedAttempt) => boolean | void,
): Promise<void> {
  let cursor: LearningEvidenceListCursor | null = null;

  for (;;) {
    const query = attemptQueryForFilters(filters, cursor);
    const batch = await (
      await attempts()
    )
      .find(query, { projection: { _id: 0 } })
      .sort({ committed_at: -1, attempt_id: -1 })
      .limit(SCAN_BATCH_SIZE)
      .toArray();

    if (batch.length === 0) {
      return;
    }

    const enriched = await enrichAttempts(batch);
    for (const row of enriched) {
      if (!matchesLearningEvidenceFilters(row, filters)) {
        continue;
      }
      const stop = onMatch(row);
      if (stop === true) {
        return;
      }
    }

    const last = batch[batch.length - 1]!;
    cursor = {
      committed_at: last.committed_at.toISOString(),
      attempt_id: last.attempt_id,
    };
  }
}

export async function summarizeLearningEvidence(
  filters: LearningEvidenceFilters,
): Promise<Omit<LearningEvidenceSummary, "rows">> {
  const clinical: EnrichedAttempt[] = [];
  const physiology: EnrichedAttempt[] = [];
  let matched = 0;

  await scanMatchingAttempts(filters, (row) => {
    matched += 1;
    if (row.role === "CLINICAL") {
      clinical.push(row);
    } else {
      physiology.push(row);
    }
  });

  return {
    filters,
    matched_attempts: matched,
    clinical: countResults(clinical.length, clinical),
    physiology: countResults(physiology.length, physiology),
    topics: LEARNER_TOPICS.map((topic) => ({
      topic_id: topic.topic_id,
      name: topic.name,
    })),
  };
}

export async function loadLearningEvidencePage(input: {
  filters: LearningEvidenceFilters;
  cursor: LearningEvidenceListCursor | null;
  limit: number;
}): Promise<LearningEvidencePage> {
  const topics = LEARNER_TOPICS.map((topic) => ({
    topic_id: topic.topic_id,
    name: topic.name,
  }));

  const summary =
    input.cursor === null ? await summarizeLearningEvidence(input.filters) : null;

  const collected: EnrichedAttempt[] = [];
  let scanCursor = input.cursor;

  while (collected.length < input.limit + 1) {
    const query = attemptQueryForFilters(input.filters, scanCursor);
    const batch = await (
      await attempts()
    )
      .find(query, { projection: { _id: 0 } })
      .sort({ committed_at: -1, attempt_id: -1 })
      .limit(SCAN_BATCH_SIZE)
      .toArray();

    if (batch.length === 0) {
      break;
    }

    const enriched = await enrichAttempts(batch);
    for (const row of enriched) {
      if (!matchesLearningEvidenceFilters(row, input.filters)) {
        continue;
      }
      collected.push(row);
      if (collected.length >= input.limit + 1) {
        break;
      }
    }

    if (collected.length >= input.limit + 1) {
      break;
    }

    const last = batch[batch.length - 1]!;
    scanCursor = {
      committed_at: last.committed_at.toISOString(),
      attempt_id: last.attempt_id,
    };
  }

  const pageRows = collected.slice(0, input.limit);
  const rows = pageRows.map((row) => enrichedToEvidenceRow(row));
  const next_cursor =
    collected.length > input.limit && pageRows.length > 0
      ? encodeAdminCursor(toEvidenceListCursor(pageRows[pageRows.length - 1]!))
      : null;

  return { summary, rows, next_cursor, topics };
}

/** @deprecated Use loadLearningEvidencePage for admin list views. */
export async function loadLearningEvidence(
  filters: LearningEvidenceFilters,
): Promise<LearningEvidenceSummary> {
  const attemptRows = await (
    await attempts()
  )
    .find(attemptQueryForFilters(filters, null), { projection: { _id: 0 } })
    .toArray();

  const enriched = await enrichAttempts(attemptRows);
  return filterAndSummarizeLearningEvidence({
    attempts: enriched,
    filters,
  });
}