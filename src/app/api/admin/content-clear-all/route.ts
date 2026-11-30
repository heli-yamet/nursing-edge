import { emptyAdminCors, jsonWithAdminCors } from "@/lib/admin-http";
import { requireActiveAdmin } from "@/lib/admin-request";
import {
  clearContentBank,
  parseContentClearBody,
} from "@/lib/content-clear-all";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export function OPTIONS(req: Request) {
  return emptyAdminCors(req);
}

export async function POST(req: Request) {
  try {
    const auth = await requireActiveAdmin(req);
    if (!auth.ok) {
      return auth.response;
    }

    const body: unknown = await req.json();
    const parsed = parseContentClearBody(body);
    if (!parsed.ok) {
      return jsonWithAdminCors(
        req,
        { ok: false, reason: parsed.reason },
        400,
      );
    }

    const result = await clearContentBank(parsed.options);

    return jsonWithAdminCors(req, {
      ok: true,
      active_sessions_ended: result.active_sessions_ended,
      collections: result.collections,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return jsonWithAdminCors(req, { ok: false, error: message }, 500);
  }
}