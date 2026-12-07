import { learnerEntryPath, learnerEntryStep } from "@/lib/learner-entry";
import { completeWelcomeOnboarding, learnerFromToken } from "@/lib/learner-auth";
import { readLearnerSessionToken } from "@/lib/learner-cookie";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const learner = await learnerFromToken(await readLearnerSessionToken());
    if (!learner) {
      return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
    }
    if (learnerEntryStep(learner) === "home") {
      return Response.json({
        ok: true,
        next: learnerEntryPath(learner),
      });
    }

    const updated = await completeWelcomeOnboarding(learner.learner_id);
    if (
      !updated?.terms_accepted_at ||
      !updated.orientation_completed_at ||
      !updated.legal_documents_version
    ) {
      return Response.json({ ok: false, error: "server_error" }, { status: 500 });
    }

    return Response.json({ ok: true, next: learnerEntryPath(updated) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}