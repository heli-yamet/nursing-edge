import {
  entitlements,
  learners,
} from "@/lib/learner-collections";
import { shopifyPaidThroughCovers } from "@/lib/learner-access";
import type { Entitlement } from "@/lib/learner-types";

export type AdminLearnerDirectoryStatus =
  | "Purchased"
  | "Granted"
  | "Expired"
  | "Revoked"
  | "No access"
  | "Granted (not registered)";

export type AdminLearnerDirectoryRow = {
  learner_id: string | null;
  email: string;
  first_name: string;
  status: AdminLearnerDirectoryStatus;
  created_at: string;
  profile_available: boolean;
};

function isoOrEmpty(value: Date | null | undefined): string {
  return value instanceof Date ? value.toISOString() : "";
}

export function deriveAdminLearnerStatus(
  rows: readonly Entitlement[],
  now: Date = new Date(),
): AdminLearnerDirectoryStatus {
  if (rows.length === 0) {
    return "No access";
  }

  const activeShopify = rows.some(
    (row) =>
      row.status === "ACTIVE" &&
      row.source === "SHOPIFY" &&
      shopifyPaidThroughCovers(row.paid_through_at, now),
  );
  if (activeShopify) {
    return "Purchased";
  }

  const activeManual = rows.some(
    (row) => row.status === "ACTIVE" && row.source === "MANUAL_GRANT",
  );
  if (activeManual) {
    return "Granted";
  }

  if (rows.some((row) => row.status === "EXPIRED")) {
    return "Expired";
  }

  if (rows.length > 0 && rows.every((row) => row.status === "REVOKED")) {
    return "Revoked";
  }

  return "No access";
}

export async function listLearnersDirectory(
  now: Date = new Date(),
): Promise<AdminLearnerDirectoryRow[]> {
  const [learnerRows, entitlementRows] = await Promise.all([
    (await learners())
      .find(
        {},
        {
          projection: {
            _id: 0,
            learner_id: 1,
            email: 1,
            first_name: 1,
            created_at: 1,
          },
        },
      )
      .sort({ created_at: -1 })
      .toArray(),
    (await entitlements())
      .find(
        { source: { $in: ["SHOPIFY", "MANUAL_GRANT"] } },
        {
          projection: {
            _id: 0,
            learner_id: 1,
            email_hint: 1,
            source: 1,
            status: 1,
            paid_through_at: 1,
            created_at: 1,
          },
        },
      )
      .toArray(),
  ]);

  const entitlementsByLearner = new Map<string, Entitlement[]>();
  const pendingGrants: Entitlement[] = [];

  for (const row of entitlementRows) {
    if (row.learner_id === null) {
      if (
        row.source === "MANUAL_GRANT" &&
        row.status === "ACTIVE" &&
        row.email_hint
      ) {
        pendingGrants.push(row);
      }
      continue;
    }
    const list = entitlementsByLearner.get(row.learner_id) ?? [];
    list.push(row);
    entitlementsByLearner.set(row.learner_id, list);
  }

  const rows: AdminLearnerDirectoryRow[] = learnerRows.map((learner) => ({
    learner_id: learner.learner_id,
    email: learner.email,
    first_name: learner.first_name,
    status: deriveAdminLearnerStatus(
      entitlementsByLearner.get(learner.learner_id) ?? [],
      now,
    ),
    created_at: isoOrEmpty(learner.created_at),
    profile_available: true,
  }));

  for (const grant of pendingGrants) {
    const email = grant.email_hint!.trim().toLowerCase();
    if (rows.some((row) => row.email === email)) {
      continue;
    }
    rows.push({
      learner_id: null,
      email,
      first_name: "",
      status: "Granted (not registered)",
      created_at: isoOrEmpty(grant.created_at),
      profile_available: false,
    });
  }

  rows.sort((left, right) => {
    const byEmail = left.email.localeCompare(right.email);
    if (byEmail !== 0) {
      return byEmail;
    }
    if (left.profile_available === right.profile_available) {
      return 0;
    }
    return left.profile_available ? -1 : 1;
  });

  return rows;
}