import { emptyAdminCors, jsonWithAdminCors } from "@/lib/admin-http";
import { requireActiveAdmin } from "@/lib/admin-request";
import {
  approvePendingEntitlement,
  rejectPendingEntitlement,
} from "@/lib/access-request";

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
    const body = (await req.json()) as {
      entitlement_id?: string;
      decision?: "approve" | "reject";
    };
    const entitlementId = body.entitlement_id?.trim() ?? "";
    if (!entitlementId || (body.decision !== "approve" && body.decision !== "reject")) {
      return jsonWithAdminCors(req, { ok: false, error: "invalid_request" }, 400);
    }

    const result =
      body.decision === "approve"
        ? await approvePendingEntitlement({
            entitlementId,
            actorAdminId: auth.admin.admin_id,
          })
        : await rejectPendingEntitlement({
            entitlementId,
            actorAdminId: auth.admin.admin_id,
          });

    return jsonWithAdminCors(req, { ok: result.ok, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return jsonWithAdminCors(req, { ok: false, error: message }, 500);
  }
}