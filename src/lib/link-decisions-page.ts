import { getDb } from "@/lib/mongo";
import {
  clampAdminListLimit,
  decodeAdminCursor,
  encodeAdminCursor,
} from "@/lib/admin-pagination";
import type { AdminLinkRow, LinkKind } from "@/lib/link-decisions";

export type LinkKindFilter = LinkKind | "ALL";
export type LinkDecisionFilter = "ALL" | "unapproved" | "approved" | "banned";

export type LinkListCursor = {
  kind_order: 0 | 1;
  link_id: string;
  link_revision: number;
};

export type AdminLinkListParams = {
  kind: LinkKindFilter;
  decision: LinkDecisionFilter;
  cursor: LinkListCursor | null;
  limit: number;
};

export type AdminLinkListPage = {
  items: AdminLinkRow[];
  next_cursor: string | null;
};

type RawLinkDoc = {
  link_kind: LinkKind;
  link_id: string;
  link_revision: number;
  workbook_status: string;
  from_ref: string;
  to_ref: string;
  anchor_map_id?: string;
  anchor_map_revision?: number;
  candidate_map_id?: string;
  candidate_map_revision?: number;
  from_question_version?: string;
  to_question_version?: string;
  decision: "unapproved" | "approved" | "banned";
  admin_id: string | null;
  acted_at: Date | string | null;
  kind_order: 0 | 1;
};

function isLinkListCursor(value: unknown): value is LinkListCursor {
  if (!value || typeof value !== "object") {
    return false;
  }
  const record = value as LinkListCursor;
  return (
    (record.kind_order === 0 || record.kind_order === 1) &&
    typeof record.link_id === "string" &&
    typeof record.link_revision === "number" &&
    Number.isInteger(record.link_revision)
  );
}

export function parseAdminLinkListParams(
  params: URLSearchParams,
): { ok: true; query: AdminLinkListParams } | { ok: false; reason: string } {
  const kindRaw = params.get("kind")?.trim().toLowerCase() ?? "all";
  let kind: LinkKindFilter = "ALL";
  if (kindRaw !== "" && kindRaw !== "all") {
    if (kindRaw !== "transfer" && kindRaw !== "support") {
      return { ok: false, reason: "kind must be transfer, support, or omitted." };
    }
    kind = kindRaw;
  }

  const decisionRaw = params.get("decision")?.trim().toLowerCase() ?? "all";
  let decision: LinkDecisionFilter = "ALL";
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

  const cursor = decodeAdminCursor(params.get("cursor"), isLinkListCursor);
  if (params.get("cursor")?.trim() && cursor === null) {
    return { ok: false, reason: "cursor is not valid." };
  }

  return {
    ok: true,
    query: {
      kind,
      decision,
      cursor,
      limit: clampAdminListLimit(params.get("limit")),
    },
  };
}

export function linkCursorAfterFilter(
  cursor: LinkListCursor,
): Record<string, unknown> {
  return {
    $or: [
      { kind_order: { $gt: cursor.kind_order } },
      {
        kind_order: cursor.kind_order,
        link_id: { $gt: cursor.link_id },
      },
      {
        kind_order: cursor.kind_order,
        link_id: cursor.link_id,
        link_revision: { $gt: cursor.link_revision },
      },
    ],
  };
}

export function toLinkListCursor(row: AdminLinkRow): LinkListCursor {
  return {
    kind_order: row.link_kind === "transfer" ? 0 : 1,
    link_id: row.link_id,
    link_revision: row.link_revision,
  };
}

export async function listAdminLinksPage(
  input: AdminLinkListParams,
): Promise<AdminLinkListPage> {
  const db = await getDb();
  const pipeline: Record<string, unknown>[] = [
    {
      $project: {
        _id: 0,
        link_kind: "transfer",
        link_id: "$link_id",
        link_revision: "$link_revision",
        workbook_status: "$status",
        from_ref: "$anchor_map_id",
        to_ref: "$candidate_map_id",
        anchor_map_id: 1,
        anchor_map_revision: 1,
        candidate_map_id: 1,
        candidate_map_revision: 1,
        kind_order: { $literal: 0 },
      },
    },
    {
      $unionWith: {
        coll: "support_links",
        pipeline: [
          {
            $project: {
              _id: 0,
              link_kind: "support",
              link_id: "$support_link_id",
              link_revision: "$link_revision",
              workbook_status: "$status",
              from_ref: "$clinical_question_version",
              to_ref: "$ap_question_version",
              from_question_version: "$clinical_question_version",
              to_question_version: "$ap_question_version",
              kind_order: { $literal: 1 },
            },
          },
        ],
      },
    },
    {
      $lookup: {
        from: "link_decisions",
        let: {
          kind: "$link_kind",
          linkId: "$link_id",
          linkRevision: "$link_revision",
        },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$link_kind", "$$kind"] },
                  { $eq: ["$link_id", "$$linkId"] },
                  { $eq: ["$link_revision", "$$linkRevision"] },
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
      $addFields: {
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
    { $project: { decision_rows: 0 } },
  ];

  const match: Record<string, unknown> = {};
  if (input.kind !== "ALL") {
    match.link_kind = input.kind;
  }
  if (input.decision !== "ALL") {
    match.decision = input.decision;
  }
  if (input.cursor) {
    Object.assign(match, linkCursorAfterFilter(input.cursor));
  }
  if (Object.keys(match).length > 0) {
    pipeline.push({ $match: match });
  }

  pipeline.push(
    { $sort: { kind_order: 1, link_id: 1, link_revision: 1 } },
    { $limit: input.limit + 1 },
  );

  const raw = (await db
    .collection("transfer_links")
    .aggregate(pipeline, {
      collation: { locale: "en", numericOrdering: true },
    })
    .toArray()) as RawLinkDoc[];

  const pageDocs = raw.slice(0, input.limit);
  const items = await hydrateAdminLinkRows(pageDocs);
  const next_cursor =
    raw.length > input.limit && items.length > 0
      ? encodeAdminCursor(toLinkListCursor(items[items.length - 1]!))
      : null;
  return { items, next_cursor };
}

async function hydrateAdminLinkRows(
  docs: readonly RawLinkDoc[],
): Promise<AdminLinkRow[]> {
  if (docs.length === 0) {
    return [];
  }
  const mapKeys = new Set<string>();
  for (const doc of docs) {
    if (doc.link_kind !== "transfer") {
      continue;
    }
    if (doc.anchor_map_id) {
      mapKeys.add(mapKey(doc.anchor_map_id, doc.anchor_map_revision));
    }
    if (doc.candidate_map_id) {
      mapKeys.add(mapKey(doc.candidate_map_id, doc.candidate_map_revision));
    }
  }

  const questionVersionByMap = new Map<string, string>();
  if (mapKeys.size > 0) {
    const db = await getDb();
    const mapIds = [
      ...new Set(
        docs
          .filter((doc) => doc.link_kind === "transfer")
          .flatMap((doc) => [doc.anchor_map_id, doc.candidate_map_id])
          .filter((value): value is string => typeof value === "string"),
      ),
    ];
    const maps = await db
      .collection("maps")
      .find(
        { map_id: { $in: mapIds } },
        {
          projection: {
            _id: 0,
            map_id: 1,
            map_revision: 1,
            question_version: 1,
          },
        },
      )
      .toArray();
    for (const map of maps) {
      if (
        typeof map.map_id !== "string" ||
        typeof map.map_revision !== "number" ||
        typeof map.question_version !== "string"
      ) {
        continue;
      }
      questionVersionByMap.set(
        mapKey(map.map_id, map.map_revision),
        map.question_version,
      );
    }
  }

  return docs.map((doc) => toAdminLinkRow(doc, questionVersionByMap));
}

function mapKey(mapId: string, mapRevision: unknown): string {
  return `${mapId}\0${typeof mapRevision === "number" ? mapRevision : ""}`;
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

function toAdminLinkRow(
  doc: RawLinkDoc,
  questionVersionByMap: Map<string, string>,
): AdminLinkRow {
  const fromQuestionVersion =
    doc.link_kind === "transfer"
      ? (questionVersionByMap.get(
          mapKey(text(doc.anchor_map_id), doc.anchor_map_revision),
        ) ?? "")
      : text(doc.from_question_version);
  const toQuestionVersion =
    doc.link_kind === "transfer"
      ? (questionVersionByMap.get(
          mapKey(text(doc.candidate_map_id), doc.candidate_map_revision),
        ) ?? "")
      : text(doc.to_question_version);

  return {
    link_kind: doc.link_kind,
    link_id: doc.link_id,
    link_revision: doc.link_revision,
    workbook_status: text(doc.workbook_status),
    from_ref: text(doc.from_ref),
    to_ref: text(doc.to_ref),
    from_question_version: fromQuestionVersion || null,
    to_question_version: toQuestionVersion || null,
    decision: doc.decision,
    admin_id: doc.admin_id,
    acted_at: toIso(doc.acted_at),
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}