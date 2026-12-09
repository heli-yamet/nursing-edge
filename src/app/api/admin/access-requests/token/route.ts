import { emptyAdminCors, jsonWithAdminCors } from "@/lib/admin-http";
import { requireActiveAdmin } from "@/lib/admin-request";
import {
  decideByAccessToken,
  previewAccessToken,
} from "@/lib/access-request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return emptyAdminCors(req);
}

export async function GET(req: Request) {
  try {
    const auth = await requireActiveAdmin(req);
    if (!auth.ok) {
      return auth.response;
    }
    const token = new URL(req.url).searchParams.get("token")?.trim() ?? "";
    const preview = await previewAccessToken(token);
    return jsonWithAdminCors(req, { ok: preview.ok, preview });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return jsonWithAdminCors(req, { ok: false, error: message }, 500);
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireActiveAdmin(req);
    if (!auth.ok) {
      return auth.response;
    }
    const body = (await req.json()) as { token?: string };
    const result = await decideByAccessToken({
      token: body.token ?? "",
      actorAdminId: auth.admin.admin_id,
    });
    return jsonWithAdminCors(req, { ok: result.ok, result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return jsonWithAdminCors(req, { ok: false, error: message }, 500);
  }
}