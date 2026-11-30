import {
  questions,
  questionVersions,
  sessions,
  calibrations,
} from "@/lib/learner-collections";
import { getDb } from "@/lib/mongo";
import { relationshipIndexes } from "@/lib/relationship-indexes";

export const CONTENT_CLEAR_CONFIRM = "CLEAR" as const;

const CORE_BANK_COLLECTIONS = [
  "questions",
  "question_versions",
  "import_batches",
  "import_lines",
] as const;

const REVIEW_SCHEDULE_COLLECTIONS = ["review_cycles", "review_transitions"] as const;

const CALIBRATION_ADMIN_COLLECTIONS = [
  "calibration_blueprints",
  "calibration_uploads",
] as const;

const IMPORT_AUDIT_COLLECTIONS = [
  "publish_audits",
  "pause_audits",
  "delete_audits",
] as const;

export const CONTENT_RELATIONSHIP_COLLECTIONS = [
  ...new Set(relationshipIndexes.map((index) => index.collection)),
].sort();

export type ContentClearOptions = {
  remove_calibration: boolean;
  remove_exposures: boolean;
  remove_import_audits: boolean;
};

export type CollectionDeleteCount = {
  collection: string;
  deleted: number;
};

export type ContentClearResult = {
  active_sessions_ended: number;
  collections: CollectionDeleteCount[];
};

export function parseContentClearBody(body: unknown): {
  ok: true;
  confirm: string;
  options: ContentClearOptions;
} | { ok: false; reason: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, reason: "Invalid request body." };
  }
  const value = body as Record<string, unknown>;
  const confirm =
    typeof value.confirm === "string" ? value.confirm.trim() : "";
  if (confirm !== CONTENT_CLEAR_CONFIRM) {
    return {
      ok: false,
      reason: `Type ${CONTENT_CLEAR_CONFIRM} to confirm clearing the question bank.`,
    };
  }
  return {
    ok: true,
    confirm,
    options: {
      remove_calibration: value.remove_calibration !== false,
      remove_exposures: value.remove_exposures === true,
      remove_import_audits: value.remove_import_audits !== false,
    },
  };
}

export async function endAllActiveSessions(now: Date = new Date()): Promise<number> {
  const sessionRows = await sessions();
  const calibrationRows = await calibrations();
  const active = await sessionRows
    .find({ state: "ACTIVE" }, { projection: { _id: 0, type: 1, learner_id: 1 } })
    .toArray();
  if (active.length === 0) {
    return 0;
  }
  const updated = await sessionRows.updateMany(
    { state: "ACTIVE" },
    { $set: { state: "ENDED" }, $unset: { draft: "", held_position: "" } },
  );
  const calibrationLearners = [
    ...new Set(
      active
        .filter((session) => session.type === "CALIBRATION")
        .map((session) => session.learner_id),
    ),
  ];
  for (const learnerId of calibrationLearners) {
    await calibrationRows.updateOne(
      { learner_id: learnerId, state: "STARTED" },
      { $set: { state: "COMPLETED", completed_at: now } },
    );
  }
  return updated.modifiedCount;
}

async function deleteAllInCollection(collection: string): Promise<number> {
  const db = await getDb();
  const result = await db.collection(collection).deleteMany({});
  return result.deletedCount;
}

export async function clearContentBank(
  options: ContentClearOptions,
): Promise<ContentClearResult> {
  const active_sessions_ended = await endAllActiveSessions();
  const collections: CollectionDeleteCount[] = [];

  const ordered = [
    ...CORE_BANK_COLLECTIONS,
    ...CONTENT_RELATIONSHIP_COLLECTIONS,
    ...REVIEW_SCHEDULE_COLLECTIONS,
    ...(options.remove_calibration ? CALIBRATION_ADMIN_COLLECTIONS : []),
    ...(options.remove_exposures ? (["exposures"] as const) : []),
    ...(options.remove_import_audits ? IMPORT_AUDIT_COLLECTIONS : []),
  ];

  for (const collection of ordered) {
    collections.push({
      collection,
      deleted: await deleteAllInCollection(collection),
    });
  }

  return { active_sessions_ended, collections };
}

/** Smoke check that learner-facing stores were not wiped. */
export async function contentBankCleared(): Promise<boolean> {
  const [questionCount, versionCount] = await Promise.all([
    (await questions()).countDocuments(),
    (await questionVersions()).countDocuments(),
  ]);
  return questionCount === 0 && versionCount === 0;
}