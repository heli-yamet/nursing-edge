import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { HomeDashboard } from "@/components/HomeDashboard";
import { HomeWelcomeOverlay } from "@/components/HomeWelcomeOverlay";
import { readLearnerAccess } from "@/lib/learner-access";
import { learnerEntryStep } from "@/lib/learner-entry";
import { requireLearner } from "@/lib/learner-gate";
import { outlookFromSerialized } from "@/lib/learner-outlook-client";
import { buildHomePayload } from "@/lib/learner-portal";

export const metadata: Metadata = {
  title: "Home",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const learner = await requireLearner();
  const entryStep = learnerEntryStep(learner);
  if (entryStep === "home" && !(await readLearnerAccess(learner.learner_id))) {
    redirect("/account");
  }

  const home = await buildHomePayload(learner.learner_id);
  const showWelcome = entryStep === "welcome";

  return (
    <>
      <div
        aria-hidden={showWelcome}
        className={showWelcome ? "pointer-events-none select-none" : undefined}
      >
        <HomeDashboard
          firstName={learner.first_name}
          session={home.session}
          reviewDue={home.reviewDue}
          outlook={outlookFromSerialized(home.outlook)}
        />
      </div>
      {showWelcome ? <HomeWelcomeOverlay /> : null}
    </>
  );
}