import { getDb } from "@/lib/mongo";
import {
  clampAdminListLimit,
  decodeAdminCursor,
  encodeAdminCursor,
} from "@/lib/admin-pagination";
import type { AdminTeachingRow } from "@/lib/teaching-decisions";

export type TeachingDecisionFilter = "ALL" | "unapproved" | "approved" | "banned";

export type TeachingListCursor = {
  teaching_id: string;
  teaching_revision: number;
};

export type AdminTeachingListParams = {
  decision: TeachingDecisionFilter;
  cursor: TeachingListCursor | null;
  limit: number;
};

export type AdminTeachingListPage = {
  items: AdminTeachingRow[];
  next_cursor: string | null;
};

type RawTeachingDoc = {
  teaching_id: string;
  teaching_revision: number;
  question_version: string;
  permanent_item_id: string;
  workbook_status: string;
  decision: "unapproved" | "approved" | "banned";
  admin_id: string | null;
  acted_at: Date | string | null;
};

function isTeachingListCursor(value: unknown): value is TeachingListCursor {
  if (!value || typeof value !== "object") {
    return false;
  }
  const record = value as TeachingListCursor;
  return (
    typeof record.teaching_id === "string" &&
    typeof record.teaching_revision === "number" &&
    Number.isInteger(record.teaching_revision)
  );
}

export function parseAdminTeachingListParams(
  params: URLSearchParams,
):
  | { ok: true; query: AdminTeachingListParams }
  | { ok: false; reason: string } {
  const decisionRaw = params.get("decision")?.trim().toLowerCase() ?? "all";
  let decision: TeachingDecisionFilter = "ALL";
  if (decisionRaw !== "" && decisionRaw !== "all") {
    if (
      decisionRaw !== "unapproved" &&
      decisionRaw !== "approved" &&
      decisionRaw !== "banned"
    ) {
      return {
        ok: false,
        reason: "decision must be unapproved, approved, banned, or omitted.",
      };
    }
    decision = decisionRaw;
  }

  const cursor = decodeAdminCursor(params.get("cursor"), isTeachingListCursor);
  if (params.get("cursor")?.trim() && cursor === null) {
    return { ok: false, reason: "cursor is not valid." };
  }

  return {
    ok: true,
    query: {
      decision,
      cursor,
      limit: clampAdminListLimit(params.get("limit")),
    },
  };
}

export function teachingCursorAfterFilter(
  cursor: TeachingListCursor,
): Record<string, unknown> {
  return {
    $or: [
      { teaching_id: { $gt: cursor.teaching_id } },
      {
        teaching_id: cursor.teaching_id,
        teaching_revision: { $gt: cursor.teaching_revision },
      },
    ],
  };
}

export function toTeachingListCursor(row: AdminTeachingRow): TeachingListCursor {
  return {
    teaching_id: row.teaching_id,
    teaching_revision: row.teaching_revision,
  };
}

export async function listAdminTeachingPage(
  input: AdminTeachingListParams,
): Promise<AdminTeachingListPage> {
  const db = await getDb();
  const pipeline: Record<string, unknown>[] = [
    {
      $lookup: {
        from: "teaching_decisions",
        let: {
          teachingId: "$teaching_id",
          teachingRevision: "$teaching_revision",
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$teaching_id", "$$teachingId"] },
                  { $eq: ["$teaching_revision", "$$teachingRevision"] },
                ],
              },
            },
          },
          { $limit: 1 },
        ],
        as: "decision_rows",
      },
    },
    {
      $project: {
        _id: 0,
        teaching_id: 1,
        teaching_revision: 1,
        question_version: 1,
        permanent_item_id: 1,
        workbook_status: "$status",
        decision: {
          $let: {
            vars: { doc: { $arrayElemAt: ["$decision_rows", 0] } },
            in: {
              $cond: [
                { $ne: ["$$doc", null] },
                "$$doc.state",
                "unapproved",
              ],
            },
          },
        },
        admin_id: {
          $let: {
            vars: { doc: { $arrayElemAt: ["$decision_rows", 0] } },
            in: { $ifNull: ["$$doc.admin_id", null] },
          },
        },
        acted_at: {
          $let: {
            vars: { doc: { $arrayElemAt: ["$decision_rows", 0] } },
            in: { $ifNull: ["$$doc.acted_at", null] },
          },
        },
      },
    },
  ];

  const match: Record<string, unknown> = {};
  if (input.decision !== "ALL") {
    match.decision = input.decision;
  }
  if (input.cursor) {
    Object.assign(match, teachingCursorAfterFilter(input.cursor));
  }
  if (Object.keys(match).length > 0) {
    pipeline.push({ $match: match });
  }

  pipeline.push(
    { $sort: { teaching_id: 1, teaching_revision: 1 } },
    { $limit: input.limit + 1 },
  );

  const raw = (await db
    .collection("precommit_teaching")
    .aggregate(pipeline, {
      collation: { locale: "en", numericOrdering: true },
    })
    .toArray()) as RawTeachingDoc[];

  const pageDocs = raw.slice(0, input.limit);
  const items = pageDocs.map(toAdminTeachingRow);
  const next_cursor =
    raw.length > input.limit && items.length > 0
      ? encodeAdminCursor(toTeachingListCursor(items[items.length - 1]!))
      : null;
  return { items, next_cursor };
}

function toIso(value: Date | string | null | undefined): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === "string") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return null;
}

function toAdminTeachingRow(doc: RawTeachingDoc): AdminTeachingRow {
  return {
    teaching_id: doc.teaching_id,
    teaching_revision: doc.teaching_revision,
    question_version: text(doc.question_version),
    permanent_item_id: text(doc.permanent_item_id),
    workbook_status: text(doc.workbook_status),
    decision: doc.decision,
    admin_id: doc.admin_id,
    acted_at: toIso(doc.acted_at),
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}