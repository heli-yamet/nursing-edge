import { createHash, randomBytes } from "crypto";
import {
  adminOriginUrl,
  sendAccessRequestNotifySuperAdmin,
  sendAccessRequestRejectedLearner,
} from "@/lib/access-request-emails";
import { adminUsers } from "@/lib/admin-auth";
import {
  deliverGrantInvitation,
  learnerSiteUrl,
  sendWithResend,
  type InvitationSender,
} from "@/lib/grant-invitation";
import { newPermanentId } from "@/lib/ids";
import { accessGrantAudits, entitlements, learners } from "@/lib/learner-collections";
import type {
  AccessGrantAudit,
  AccessGrantAuditEvent,
  AccessGrantOutcome,
  Entitlement,
} from "@/lib/learner-types";
import { findLearnerByEmail } from "@/lib/learner-auth";
import { ACCESS_REQUEST_CONTEXT_MAX } from "@/lib/access-request-constants";

export { ACCESS_REQUEST_CONTEXT_MAX };

function normalizeLearnerEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidLearnerEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeLearnerEmail(email));
}

function paidThroughActive(paidThroughAt: Date | null, now: Date): boolean {
  if (paidThroughAt === null) {
    return true;
  }
  return now.getTime() <= paidThroughAt.getTime();
}

export const MANUAL_ACCESS_DAYS = 700;
const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export type AccessRequestSubmitResult =
  | { ok: true }
  | { ok: false; code: "invalid_request" | "unavailable" | "pending" | "awaiting_register" | "has_account" | "purchased" };

export type AccessDecideResult =
  | { ok: true; alreadyHandled?: boolean; invitation_sent?: boolean | null }
  | { ok: false; reason: string };

export function hashAccessToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateAccessToken(): string {
  return randomBytes(32).toString("base64url");
}

export function manualAccessPaidThrough(now: Date = new Date()): Date {
  return new Date(now.getTime() + MANUAL_ACCESS_DAYS * 24 * 60 * 60 * 1000);
}

export function isEntitlementPending(row: Entitlement): boolean {
  return (
    row.source === "MANUAL_GRANT" &&
    row.status === "ACTIVE" &&
    row.access_phase === "pending"
  );
}

export function isEntitlementAwaitingRegistration(row: Entitlement): boolean {
  if (row.source !== "MANUAL_GRANT" || row.status !== "ACTIVE") {
    return false;
  }
  if (row.access_phase === "pending") {
    return false;
  }
  if (row.access_phase === "awaiting") {
    return true;
  }
  return row.email_hint !== null && row.learner_id === null;
}

export function manualGrantAllowsRegistration(row: Entitlement): boolean {
  return isEntitlementAwaitingRegistration(row);
}

export function manualGrantCoversAccess(
  row: Entitlement,
  now: Date = new Date(),
): boolean {
  if (row.source !== "MANUAL_GRANT" || row.status !== "ACTIVE") {
    return false;
  }
  if (isEntitlementPending(row)) {
    return false;
  }
  if (row.paid_through_at && !paidThroughActive(row.paid_through_at, now)) {
    return false;
  }
  return true;
}

export function hasActiveShopifyPurchase(
  rows: readonly Entitlement[],
  now: Date = new Date(),
): boolean {
  return rows.some(
    (row) =>
      row.source === "SHOPIFY" &&
      row.status === "ACTIVE" &&
      paidThroughActive(row.paid_through_at, now),
  );
}

export async function listActiveSuperAdminEmails(): Promise<string[]> {
  const rows = await (
    await adminUsers()
  )
    .find(
      { role: "SUPER_ADMIN", status: "ACTIVE" },
      { projection: { _id: 0, email: 1 } },
    )
    .toArray();
  const emails = rows
    .map((row) => row.email.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(emails)];
}

async function recordAudit(input: {
  actorAdminId: string | null;
  email: string;
  occurredAt: Date;
  outcome: AccessGrantOutcome;
  reason: string | null;
  entitlementId: string | null;
  invitationSent?: boolean | null;
  event: AccessGrantAuditEvent;
  requestName?: string | null;
  requestContext?: string | null;
}): Promise<void> {
  const audit: AccessGrantAudit = {
    audit_id: newPermanentId(),
    actor_admin_id: input.actorAdminId,
    email: input.email,
    occurred_at: input.occurredAt,
    outcome: input.outcome,
    reason: input.reason,
    entitlement_id: input.entitlementId,
    invitation_sent: input.invitationSent ?? null,
    event: input.event,
    request_name: input.requestName ?? null,
    request_context: input.requestContext ?? null,
  };
  await (await accessGrantAudits()).insertOne(audit);
}

export async function entitlementsForEmail(
  email: string,
): Promise<Entitlement[]> {
  const hint = normalizeLearnerEmail(email);
  return (await entitlements())
    .find({ email_hint: hint })
    .collation({ locale: "en", strength: 2 })
    .toArray();
}

export async function submitAccessRequest(input: {
  email: string;
  name: string;
  context: string | null;
  now?: Date;
}): Promise<AccessRequestSubmitResult> {
  const now = input.now ?? new Date();
  const email = normalizeLearnerEmail(input.email);
  const name = input.name.trim();
  const context = input.context?.trim().slice(0, ACCESS_REQUEST_CONTEXT_MAX) ?? null;

  if (!isValidLearnerEmail(email) || name.length < 1) {
    return { ok: false, code: "invalid_request" };
  }

  if (await findLearnerByEmail(email)) {
    return { ok: false, code: "has_account" };
  }

  const rows = await entitlementsForEmail(email);
  if (hasActiveShopifyPurchase(rows, now)) {
    return { ok: false, code: "purchased" };
  }
  if (rows.some(isEntitlementPending)) {
    return { ok: false, code: "pending" };
  }
  if (rows.some(manualGrantAllowsRegistration)) {
    return { ok: false, code: "awaiting_register" };
  }
  if (rows.some((row) => manualGrantCoversAccess(row, now) && row.learner_id)) {
    return { ok: false, code: "has_account" };
  }

  const superEmails = await listActiveSuperAdminEmails();
  if (superEmails.length === 0) {
    return { ok: false, code: "unavailable" };
  }

  const approveToken = generateAccessToken();
  const rejectToken = generateAccessToken();
  const approveHash = hashAccessToken(approveToken);
  const rejectHash = hashAccessToken(rejectToken);
  const tokenExpires = new Date(now.getTime() + TOKEN_TTL_MS);
  const adminBase = adminOriginUrl();
  const approveUrl = `${adminBase}/request-process?token=${encodeURIComponent(approveToken)}`;
  const rejectUrl = `${adminBase}/request-process?token=${encodeURIComponent(rejectToken)}`;

  for (const to of superEmails) {
    const sent = await sendAccessRequestNotifySuperAdmin({
      to,
      requestName: name,
      email,
      context,
      approveUrl,
      rejectUrl,
    });
    if (!sent.sent) {
      return { ok: false, code: "unavailable" };
    }
  }

  const row: Entitlement = {
    entitlement_id: newPermanentId(),
    learner_id: null,
    source: "MANUAL_GRANT",
    status: "ACTIVE",
    shopify_customer_id: null,
    shopify_subscription_id: null,
    email_hint: email,
    paid_through_at: null,
    revoked_at: null,
    created_at: now,
    updated_at: now,
    access_phase: "pending",
    request_name: name,
    request_context: context,
    approve_token_hash: approveHash,
    reject_token_hash: rejectHash,
    action_token_expires_at: tokenExpires,
  };

  try {
    await (await entitlements()).insertOne(row);
  } catch {
    return { ok: false, code: "unavailable" };
  }

  await recordAudit({
    actorAdminId: null,
    email,
    occurredAt: now,
    outcome: "GRANTED",
    reason: null,
    entitlementId: row.entitlement_id,
    event: "REQUEST_SUBMITTED",
    requestName: name,
    requestContext: context,
  });

  return { ok: true };
}

async function sendLearnerInvitation(
  email: string,
  sendInvitation?: InvitationSender,
): Promise<{ sent: boolean; error: string | null }> {
  const hasAccount = Boolean(
    await (await learners()).findOne({ email }, { projection: { _id: 1 } }),
  );
  return deliverGrantInvitation({
    email,
    hasAccount,
    siteUrl: learnerSiteUrl,
    send: sendInvitation ?? sendWithResend,
  });
}

export async function approvePendingEntitlement(input: {
  entitlementId: string;
  actorAdminId: string;
  now?: Date;
  sendInvitation?: InvitationSender;
}): Promise<AccessDecideResult> {
  const now = input.now ?? new Date();
  const collection = await entitlements();
  const row = await collection.findOne({
    entitlement_id: input.entitlementId,
  });
  if (!row) {
    return { ok: false, reason: "Request not found." };
  }
  if (!isEntitlementPending(row)) {
    if (isEntitlementAwaitingRegistration(row)) {
      return { ok: true, alreadyHandled: true };
    }
    return { ok: false, reason: "Request is not pending." };
  }

  const email = normalizeLearnerEmail(row.email_hint ?? "");
  const rows = await entitlementsForEmail(email);
  if (hasActiveShopifyPurchase(rows, now)) {
    return {
      ok: false,
      reason: "This learner already has an active purchased subscription.",
    };
  }

  const paidThrough = manualAccessPaidThrough(now);
  const updated = await collection.findOneAndUpdate(
    {
      entitlement_id: input.entitlementId,
      access_phase: "pending",
      status: "ACTIVE",
    },
    {
      $set: {
        access_phase: "awaiting",
        paid_through_at: paidThrough,
        updated_at: now,
        approve_token_hash: null,
        reject_token_hash: null,
        action_token_expires_at: null,
      },
    },
    { returnDocument: "after" },
  );
  if (!updated) {
    const again = await collection.findOne({ entitlement_id: input.entitlementId });
    if (again && isEntitlementAwaitingRegistration(again)) {
      return { ok: true, alreadyHandled: true };
    }
    return { ok: false, reason: "Could not approve this request." };
  }

  const invitation = await sendLearnerInvitation(email, input.sendInvitation);
  await recordAudit({
    actorAdminId: input.actorAdminId,
    email,
    occurredAt: now,
    outcome: "GRANTED",
    reason: invitation.sent ? null : `Invitation not sent: ${invitation.error}`,
    entitlementId: input.entitlementId,
    invitationSent: invitation.sent,
    event: "REQUEST_APPROVED",
    requestName: row.request_name ?? null,
    requestContext: row.request_context ?? null,
  });

  return { ok: true, invitation_sent: invitation.sent };
}

export async function rejectPendingEntitlement(input: {
  entitlementId: string;
  actorAdminId: string;
  now?: Date;
}): Promise<AccessDecideResult> {
  const now = input.now ?? new Date();
  const collection = await entitlements();
  const row = await collection.findOne({
    entitlement_id: input.entitlementId,
  });
  if (!row) {
    return { ok: true, alreadyHandled: true };
  }
  if (!isEntitlementPending(row)) {
    return { ok: true, alreadyHandled: true };
  }

  const email = normalizeLearnerEmail(row.email_hint ?? "");
  const deleted = await collection.deleteOne({
    entitlement_id: input.entitlementId,
    access_phase: "pending",
  });
  if (deleted.deletedCount === 0) {
    return { ok: true, alreadyHandled: true };
  }

  await sendAccessRequestRejectedLearner({ to: email });
  await recordAudit({
    actorAdminId: input.actorAdminId,
    email,
    occurredAt: now,
    outcome: "REJECTED",
    reason: null,
    entitlementId: input.entitlementId,
    event: "REQUEST_REJECTED",
    requestName: row.request_name ?? null,
    requestContext: row.request_context ?? null,
  });

  return { ok: true };
}

export type TokenPreview =
  | {
      ok: true;
      decision: "approve" | "reject";
      entitlement_id: string;
      email: string;
      request_name: string;
      request_context: string | null;
      pending: boolean;
    }
  | { ok: false; reason: string; alreadyHandled?: boolean };

export async function previewAccessToken(token: string): Promise<TokenPreview> {
  const hash = hashAccessToken(token.trim());
  const collection = await entitlements();
  const row =
    (await collection.findOne({ approve_token_hash: hash })) ??
    (await collection.findOne({ reject_token_hash: hash }));
  if (!row) {
    return { ok: false, reason: "This link is invalid or has expired." };
  }
  if (
    row.action_token_expires_at &&
    row.action_token_expires_at.getTime() < Date.now()
  ) {
    return { ok: false, reason: "This link has expired." };
  }
  const decision =
    row.approve_token_hash === hash ? ("approve" as const) : ("reject" as const);
  const pending = isEntitlementPending(row);
  if (!pending) {
    return {
      ok: false,
      reason: "This request was already handled.",
      alreadyHandled: true,
    };
  }
  return {
    ok: true,
    decision,
    entitlement_id: row.entitlement_id,
    email: row.email_hint ?? "",
    request_name: row.request_name ?? "",
    request_context: row.request_context ?? null,
    pending: true,
  };
}

export async function decideByAccessToken(input: {
  token: string;
  actorAdminId: string;
  sendInvitation?: InvitationSender;
}): Promise<AccessDecideResult> {
  const preview = await previewAccessToken(input.token);
  if (!preview.ok) {
    if (preview.alreadyHandled) {
      return { ok: true, alreadyHandled: true };
    }
    return { ok: false, reason: preview.reason };
  }
  if (preview.decision === "approve") {
    return approvePendingEntitlement({
      entitlementId: preview.entitlement_id,
      actorAdminId: input.actorAdminId,
      sendInvitation: input.sendInvitation,
    });
  }
  return rejectPendingEntitlement({
    entitlementId: preview.entitlement_id,
    actorAdminId: input.actorAdminId,
  });
}

export async function approvePendingByEmailIfExists(input: {
  email: string;
  actorAdminId: string;
  now?: Date;
  sendInvitation?: InvitationSender;
}): Promise<void> {
  const rows = await entitlementsForEmail(input.email);
  const pending = rows.find(isEntitlementPending);
  if (!pending) {
    return;
  }
  await approvePendingEntitlement({
    entitlementId: pending.entitlement_id,
    actorAdminId: input.actorAdminId,
    now: input.now,
    sendInvitation: input.sendInvitation,
  });
}