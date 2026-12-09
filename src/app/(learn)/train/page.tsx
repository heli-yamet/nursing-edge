import type { Metadata } from "next";
import { ActiveSessionPanel } from "@/components/ActiveSessionPanel";
import { BaselineChoice } from "@/components/BaselineChoice";
import { TrainSetupForm } from "@/components/TrainSetupForm";
import { requireAuthorizedLearner } from "@/lib/learner-gate";
import { buildTrainPayload } from "@/lib/learner-portal";

export const metadata: Metadata = {
  title: "Train",
};

export const dynamic = "force-dynamic";

export default async function TrainPage() {
  const learner = await requireAuthorizedLearner();
  const train = await buildTrainPayload(learner.learner_id);

  return (
    <>
      <h1 className="pt-8 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Train
      </h1>
      {train.view === "active" ? (
        <ActiveSessionPanel session={train.session} />
      ) : train.view === "baseline-choice" ? (
        <BaselineChoice />
      ) : train.view === "setup" ? (
        <TrainSetupForm supply={train.supply} />
      ) : null}
    </>
  );
}