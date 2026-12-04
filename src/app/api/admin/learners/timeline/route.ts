import { emptyAdminCors, jsonWithAdminCors } from "@/lib/admin-http";
import { requireActiveAdmin } from "@/lib/admin-request";
import { findLearnerByEmail } from "@/lib/learner-admin";
import { normalizeLearnerEmail } from "@/lib/learner-access";
import {
  clampTimelineLimit,
  loadLearnerTimelinePage,
} from "@/lib/learner-admin-timeline-page";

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

    const url = new URL(req.url);
    const email = url.searchParams.get("email") ?? "";
    const normalized = normalizeLearnerEmail(email);
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      return jsonWithAdminCors(
        req,
        { ok: false, reason: "Enter a valid email." },
        404,
      );
    }

    const learner = await findLearnerByEmail(normalized);
    if (!learner) {
      return jsonWithAdminCors(
        req,
        { ok: false, reason: "No learner account uses that email." },
        404,
      );
    }

    const cursor = url.searchParams.get("cursor");
    const limit = clampTimelineLimit(url.searchParams.get("limit"));
    const page = await loadLearnerTimelinePage({
      learnerId: learner.learner_id,
      cursor,
      limit,
    });

    return jsonWithAdminCors(req, { ok: true, ...page });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return jsonWithAdminCors(req, { ok: false, error: message }, 500);
  }
}