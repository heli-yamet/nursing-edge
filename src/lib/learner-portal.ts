import { attempts } from "@/lib/learner-collections";
import { readLearnerAccess } from "@/lib/learner-access";
import { learnerEntryStep } from "@/lib/learner-entry";
import type { Learner } from "@/lib/learner-types";
import { readLearnerProgress } from "@/lib/mongo-progress";
import { loadPracticeSetup, readActiveSession } from "@/lib/practice-setup";
import type { ReviewOutlook } from "@/lib/review-outlook";
import { readReviewOutlook } from "@/lib/review-setup";

export type SerializedOutlook = {
  due_now: number;
  next_due_at: string | null;
  near_expiry: number;
  expired: number;
};

export function serializeOutlook(outlook: ReviewOutlook): SerializedOutlook {
  return {
    due_now: outlook.due_now,
    next_due_at: outlook.next_due_at?.toISOString() ?? null,
    near_expiry: outlook.near_expiry,
    expired: outlook.expired,
  };
}

export function learnerMePayload(learner: Learner, hasAccess: boolean) {
  return {
    learner_id: learner.learner_id,
    email: learner.email,
    first_name: learner.first_name,
    entry_step: learnerEntryStep(learner),
    has_access: hasAccess,
  };
}

export async function buildHomePayload(learnerId: string) {
  const [active, outlook] = await Promise.all([
    readActiveSession(learnerId),
    readReviewOutlook(learnerId),
  ]);
  const submitted = active
    ? await (
        await attempts()
      ).countDocuments({
        learner_id: learnerId,
        session_id: active.session_id,
      })
    : 0;
  const size = active ? active.assigned_versions.length || active.size : 0;
  return {
    session: active
      ? {
          type: active.type,
          size,
          submitted,
        }
      : null,
    reviewDue: outlook.due_now > 0,
    outlook: serializeOutlook(outlook),
  };
}

export async function buildPracticePayload(learnerId: string) {
  const active = await readActiveSession(learnerId);
  if (active) {
    return { view: "active" as const, session: active };
  }
  const setup = await loadPracticeSetup(learnerId);
  if (!setup) {
    return { view: "empty" as const };
  }
  if (setup.view === "baseline-choice") {
    return { view: "baseline-choice" as const };
  }
  return { view: "setup" as const, supply: setup.supply };
}

export async function buildProgressPayload(learnerId: string) {
  const [progress, outlook] = await Promise.all([
    readLearnerProgress(learnerId),
    readReviewOutlook(learnerId),
  ]);
  return {
    progress,
    outlook: serializeOutlook(outlook),
  };
}

export async function authorizedLearnerContext(learner: Learner) {
  const hasAccess = await readLearnerAccess(learner.learner_id);
  return { learner, hasAccess, entryStep: learnerEntryStep(learner) };
}