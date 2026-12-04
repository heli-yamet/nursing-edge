import { jsonWithAdminCors, emptyAdminCors } from "@/lib/admin-http";
import { requireActiveAdmin } from "@/lib/admin-request";
import { grantUnpaidAccess } from "@/lib/learner-access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return emptyAdminCors(req);
}

export async function POST(req: Request) {
  try {
    const auth = await requireActiveAdmin(req);
    if (!auth.ok) {
      return auth.response;
    }

    const body = (await req.json()) as { email?: string };
    const result = await grantUnpaidAccess({
      actorAdminId: auth.admin.admin_id,
      email: body.email ?? "",
    });

    return jsonWithAdminCors(req, {
      ok: result.outcome === "GRANTED",
      outcome: result.outcome,
      email: result.email,
      reason: result.reason,
      entitlement_id: result.entitlement_id,
      invitation_sent: result.invitation_sent,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return jsonWithAdminCors(req, { ok: false, error: message }, 500);
  }
}
