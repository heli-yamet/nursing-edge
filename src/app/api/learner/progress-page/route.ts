import { learnerFromToken } from "@/lib/learner-auth";
import { readLearnerSessionToken } from "@/lib/learner-cookie";
import { authorizedLearnerContext, buildProgressPayload } from "@/lib/learner-portal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const learner = await learnerFromToken(await readLearnerSessionToken());
    if (!learner) {
      return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
    const context = await authorizedLearnerContext(learner);
    if (context.entryStep !== "home") {
      return Response.json({ ok: false, error: "entry_incomplete" }, { status: 409 });
    }
    if (!context.hasAccess) {
      return Response.json({ ok: false, error: "no_access" }, { status: 403 });
    }
    const payload = await buildProgressPayload(learner.learner_id);
    return Response.json({ ok: true, ...payload });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}