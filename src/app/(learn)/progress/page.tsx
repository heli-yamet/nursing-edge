import type { Metadata } from "next";
import { ProgressView } from "@/components/ProgressView";
import { WhatHappensNext } from "@/components/WhatHappensNext";
import { requireAuthorizedLearner } from "@/lib/learner-gate";
import { outlookFromSerialized } from "@/lib/learner-outlook-client";
import { buildProgressPayload } from "@/lib/learner-portal";

export const metadata: Metadata = {
  title: "Progress",
};

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const learner = await requireAuthorizedLearner();
  const { progress, outlook } = await buildProgressPayload(learner.learner_id);
  const reviewOutlook = outlookFromSerialized(outlook);

  return (
    <>
      <h1 className="pt-8 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Progress
      </h1>
      <WhatHappensNext outlook={reviewOutlook} />
      {progress.has_clinical_evidence ? (
        <ProgressView progress={progress} />
      ) : (
        <p className="mt-4 max-w-xl text-base leading-7 text-[#24313A]">
          Complete your first Train session to begin building your Review and
          Progress.
        </p>
      )}
    </>
  );
}