import { Resend } from "resend";
import { learnerSiteUrl } from "@/lib/grant-invitation";

export function adminOriginUrl(): string {
  const raw = process.env.ADMIN_ORIGIN ?? "http://localhost:3001";
  const first = raw.split(",")[0]?.trim();
  if (!first) {
    throw new Error("ADMIN_ORIGIN is not set");
  }
  return first.replace(/\/+$/, "");
}

type NotifySuperAdminInput = {
  to: string;
  requestName: string;
  email: string;
  context: string | null;
  approveUrl: string;
  rejectUrl: string;
};

export async function sendAccessRequestNotifySuperAdmin(
  input: NotifySuperAdminInput,
): Promise<{ sent: boolean; error: string | null }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return { sent: false, error: "email_not_configured" };
  }
  const lines = [
    "A new Nursing Edge access request is waiting for review.",
    "",
    `Name: ${input.requestName}`,
    `Email: ${input.email}`,
  ];
  if (input.context?.trim()) {
    lines.push("", "Context:", input.context.trim());
  }
  lines.push(
    "",
    "Approve:",
    input.approveUrl,
    "",
    "Reject:",
    input.rejectUrl,
  );
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: input.to,
    subject: "Nursing Edge access request",
    text: lines.join("\n"),
  });
  if (error) {
    return { sent: false, error: error.message };
  }
  return { sent: true, error: null };
}

export async function sendAccessRequestRejectedLearner(input: {
  to: string;
}): Promise<{ sent: boolean; error: string | null }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    return { sent: false, error: "email_not_configured" };
  }
  const site = learnerSiteUrl();
  const text = [
    "Your Nursing Edge access request was not approved at this time.",
    "",
    "You can submit a new request from our site when you are ready:",
    site,
  ].join("\n");
  const { error } = await new Resend(apiKey).emails.send({
    from,
    to: input.to,
    subject: "Nursing Edge access request",
    text,
  });
  if (error) {
    return { sent: false, error: error.message };
  }
  return { sent: true, error: null };
}