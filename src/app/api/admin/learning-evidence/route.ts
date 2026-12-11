import { emptyAdminCors, jsonWithAdminCors } from "@/lib/admin-http";
import { requireActiveAdmin } from "@/lib/admin-request";
import { parseLearningEvidenceListParams } from "@/lib/learning-evidence";
import { loadLearningEvidencePage } from "@/lib/mongo-learning-evidence";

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

    const parsed = parseLearningEvidenceListParams(new URL(req.url).searchParams);
    if (!parsed.ok) {
      return jsonWithAdminCors(req, { ok: false, reason: parsed.reason }, 400);
    }

    const page = await loadLearningEvidencePage({
      filters: parsed.filters,
      cursor: parsed.cursor,
      limit: parsed.limit,
    });
    return jsonWithAdminCors(req, {
      ok: true,
      rows: page.rows,
      next_cursor: page.next_cursor,
      summary: page.summary
        ? {
            matched_attempts: page.summary.matched_attempts,
            clinical: page.summary.clinical,
            physiology: page.summary.physiology,
          }
        : undefined,
      topics: page.summary ? page.topics : undefined,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return jsonWithAdminCors(req, { ok: false, error: message }, 500);
  }
}
