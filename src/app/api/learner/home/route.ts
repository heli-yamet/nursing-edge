import { learnerFromToken } from "@/lib/learner-auth";
import { readLearnerSessionToken } from "@/lib/learner-cookie";
import { authorizedLearnerContext, buildHomePayload } from "@/lib/learner-portal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const learner = await learnerFromToken(await readLearnerSessionToken());
    if (!learner) {
      return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
    const context = await authorizedLearnerContext(learner);
    if (context.entryStep === "welcome") {
      const home = await buildHomePayload(learner.learner_id);
      return Response.json({
        ok: true,
        first_name: learner.first_name,
        ...home,
      });
    }
    if (!context.hasAccess) {
      return Response.json({ ok: false, error: "no_access" }, { status: 403 });
    }
    const home = await buildHomePayload(learner.learner_id);
    return Response.json({
      ok: true,
      first_name: learner.first_name,
      ...home,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}