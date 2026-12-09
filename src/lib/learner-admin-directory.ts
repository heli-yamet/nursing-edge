import {
  entitlements,
  learners,
} from "@/lib/learner-collections";
import {
  hasActiveShopifyPurchase,
  isEntitlementPending,
  isEntitlementAwaitingRegistration,
  manualGrantCoversAccess,
} from "@/lib/access-request";
import type { Entitlement } from "@/lib/learner-types";

export type AdminLearnerDirectoryStatus =
  | "Pending"
  | "Awaiting"
  | "Manually access grant"
  | "Purchased"
  | "Expired";

export type AdminLearnerDirectoryRow = {
  learner_id: string | null;
  entitlement_id: string | null;
  email: string;
  first_name: string;
  status: AdminLearnerDirectoryStatus;
  created_at: string;
  profile_available: boolean;
  request_context: string | null;
};

function isoOrEmpty(value: Date | null | undefined): string {
  return value instanceof Date ? value.toISOString() : "";
}

export function deriveAdminLearnerStatus(
  rows: readonly Entitlement[],
  now: Date = new Date(),
): AdminLearnerDirectoryStatus {
  if (rows.length === 0) {
    return "Expired";
  }

  if (hasActiveShopifyPurchase(rows, now)) {
    return "Purchased";
  }

  const activeManual = rows.some((row) => manualGrantCoversAccess(row, now));
  if (activeManual) {
    return "Manually access grant";
  }

  const hadShopify = rows.some((row) => row.source === "SHOPIFY");
  if (hadShopify || rows.some((row) => row.status === "EXPIRED")) {
    return "Expired";
  }

  if (rows.length > 0 && rows.every((row) => row.status === "REVOKED")) {
    return "Expired";
  }

  return "Expired";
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
            entitlement_id: 1,
            learner_id: 1,
            email_hint: 1,
            source: 1,
            status: 1,
            paid_through_at: 1,
            created_at: 1,
            access_phase: 1,
            request_name: 1,
            request_context: 1,
          },
        },
      )
      .toArray(),
  ]);

  const entitlementsByLearner = new Map<string, Entitlement[]>();
  const unregisteredManual: Entitlement[] = [];

  for (const row of entitlementRows) {
    if (row.learner_id === null && row.email_hint) {
      if (row.source === "MANUAL_GRANT") {
        unregisteredManual.push(row);
      }
      continue;
    }
    if (row.learner_id === null) {
      continue;
    }
    const list = entitlementsByLearner.get(row.learner_id) ?? [];
    list.push(row);
    entitlementsByLearner.set(row.learner_id, list);
  }

  const rows: AdminLearnerDirectoryRow[] = learnerRows.map((learner) => ({
    learner_id: learner.learner_id,
    entitlement_id: null,
    email: learner.email,
    first_name: learner.first_name,
    status: deriveAdminLearnerStatus(
      entitlementsByLearner.get(learner.learner_id) ?? [],
      now,
    ),
    created_at: isoOrEmpty(learner.created_at),
    profile_available: true,
    request_context: null,
  }));

  for (const grant of unregisteredManual) {
    const email = grant.email_hint!.trim().toLowerCase();
    if (rows.some((row) => row.email === email)) {
      continue;
    }
    let status: AdminLearnerDirectoryStatus;
    if (isEntitlementPending(grant)) {
      status = "Pending";
    } else if (isEntitlementAwaitingRegistration(grant)) {
      status = "Awaiting";
    } else if (manualGrantCoversAccess(grant, now)) {
      status = "Manually access grant";
    } else {
      status = "Expired";
    }
    rows.push({
      learner_id: null,
      entitlement_id: grant.entitlement_id,
      email,
      first_name: grant.request_name ?? "",
      status,
      created_at: isoOrEmpty(grant.created_at),
      profile_available: false,
      request_context: grant.request_context ?? null,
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