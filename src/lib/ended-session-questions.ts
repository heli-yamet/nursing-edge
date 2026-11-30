import { buildFactualReveal } from "@/lib/commit-answer";
import type { FactualReveal } from "@/lib/factual-reveal";
import {
  findAttemptsBySession,
  questionVersions,
  questions,
  sessions,
} from "@/lib/learner-collections";
import type { Attempt, SessionType } from "@/lib/learner-types";
import { learnerTopicName } from "@/lib/learner-topics";

export type EndedQuestionDetail =
  | {
      position: number;
      status: "answered";
      stem: string;
      reveal: FactualReveal;
    }
  | {
      position: number;
      status: "unanswered";
      stem: string;
    };

function teachingText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

type VersionRow = {
  question_version_id: string;
  question_id: string;
  format: "MCQ" | "SATA";
  stem: string;
  learner_core_rationale: string;
  correct_option_ids: string[];
  options: {
    option_id: string;
    displayed_option: string;
    option_text: string;
  }[];
  review_teaching?: {
    why_it_wins?: unknown;
    the_trap?: unknown;
    carry_it_forward?: unknown;
    concise_teaching_response?: unknown;
  };
};

async function loadVersions(
  versionIds: readonly string[],
): Promise<Map<string, VersionRow | null>> {
  const ids = [...new Set(versionIds)];
  if (ids.length === 0) {
    return new Map();
  }
  const rows = await (
    await questionVersions()
  )
    .find(
      { question_version_id: { $in: ids } },
      {
        projection: {
          _id: 0,
          question_version_id: 1,
          question_id: 1,
          format: 1,
          stem: 1,
          learner_core_rationale: 1,
          correct_option_ids: 1,
          "options.option_id": 1,
          "options.displayed_option": 1,
          "options.option_text": 1,
          "review_teaching.why_it_wins": 1,
          "review_teaching.the_trap": 1,
          "review_teaching.carry_it_forward": 1,
          "review_teaching.concise_teaching_response": 1,
        },
      },
    )
    .toArray();

  const map = new Map<string, VersionRow | null>();
  for (const id of ids) {
    map.set(id, null);
  }
  for (const version of rows) {
    if (
      !version.options ||
      !version.correct_option_ids ||
      typeof version.learner_core_rationale !== "string" ||
      typeof version.stem !== "string" ||
      (version.format !== "MCQ" && version.format !== "SATA")
    ) {
      map.set(version.question_version_id, null);
      continue;
    }
    map.set(version.question_version_id, version as VersionRow);
  }
  return map;
}

async function loadTopicNames(
  questionIds: readonly string[],
): Promise<Map<string, string | null>> {
  const ids = [...new Set(questionIds)];
  if (ids.length === 0) {
    return new Map();
  }
  const rows = await (
    await questions()
  )
    .find(
      { question_id: { $in: ids } },
      { projection: { _id: 0, question_id: 1, topic_id: 1 } },
    )
    .toArray();
  const map = new Map<string, string | null>();
  for (const id of ids) {
    map.set(id, null);
  }
  for (const row of rows) {
    map.set(
      row.question_id,
      row.topic_id ? learnerTopicName(row.topic_id) : null,
    );
  }
  return map;
}

function toScoredVersion(version: VersionRow) {
  return {
    question_version_id: version.question_version_id,
    question_id: version.question_id,
    format: version.format,
    options: version.options,
    correct_option_ids: version.correct_option_ids,
    learner_core_rationale: version.learner_core_rationale,
    deeper: {
      why_it_wins: teachingText(version.review_teaching?.why_it_wins),
      the_trap: teachingText(version.review_teaching?.the_trap),
      carry_it_forward: teachingText(version.review_teaching?.carry_it_forward),
      concise_teaching_response: teachingText(
        version.review_teaching?.concise_teaching_response,
      ),
    },
    practice_barred: false,
  };
}

export function buildEndedQuestionDetails(
  assigned: { position: number; question_version_id: string }[],
  attemptByPosition: Map<number, Attempt>,
  versions: Map<string, VersionRow | null>,
  topics: Map<string, string | null>,
): EndedQuestionDetail[] {
  const sorted = [...assigned].sort((left, right) => left.position - right.position);
  const details: EndedQuestionDetail[] = [];

  for (const item of sorted) {
    const version = versions.get(item.question_version_id);
    const stem = version?.stem ?? "This question is no longer available.";
    const attempt = attemptByPosition.get(item.position);
    if (!attempt || !version) {
      details.push({
        position: item.position,
        status: "unanswered",
        stem,
      });
      continue;
    }
    const topic = topics.get(version.question_id);
    if (!topic) {
      details.push({
        position: item.position,
        status: "unanswered",
        stem,
      });
      continue;
    }
    details.push({
      position: item.position,
      status: "answered",
      stem,
      reveal: buildFactualReveal(attempt, toScoredVersion(version), topic),
    });
  }

  return details;
}

export async function readLatestEndedQuestionDetails(
  learnerId: string,
  types: SessionType[] = ["PRACTICE", "CALIBRATION"],
): Promise<EndedQuestionDetail[] | null> {
  const ended = await (await sessions()).findOne(
    {
      learner_id: learnerId,
      state: "ENDED",
      type: { $in: types },
    },
    {
      projection: {
        _id: 0,
        session_id: 1,
        assigned_versions: 1,
      },
      sort: { created_at: -1 },
    },
  );
  if (!ended) {
    return null;
  }
  return loadEndedSessionQuestionDetails(
    ended.session_id,
    ended.assigned_versions,
  );
}

export async function loadEndedSessionQuestionDetails(
  sessionId: string,
  assigned?: { position: number; question_version_id: string }[],
): Promise<EndedQuestionDetail[]> {
  const assignments =
    assigned ??
    (
      await (await sessions()).findOne(
        { session_id: sessionId },
        { projection: { _id: 0, assigned_versions: 1 } },
      )
    )?.assigned_versions ??
    [];
  const attemptRows = await findAttemptsBySession(sessionId);
  const attemptByPosition = new Map(
    attemptRows.map((attempt) => [attempt.position, attempt]),
  );
  const versionIds = assignments.map((item) => item.question_version_id);
  const versions = await loadVersions(versionIds);
  const questionIds = [
    ...new Set(
      [...versions.values()]
        .filter((v): v is VersionRow => v !== null)
        .map((v) => v.question_id),
    ),
  ];
  const topics = await loadTopicNames(questionIds);
  return buildEndedQuestionDetails(
    assignments,
    attemptByPosition,
    versions,
    topics,
  );
}