"use client";

import { useEffect, useState } from "react";
import { ProgressView } from "@/components/ProgressView";
import { WhatHappensNext } from "@/components/WhatHappensNext";
import { useLearnerSession } from "@/components/LearnerSessionProvider";
import { outlookFromSerialized } from "@/lib/learner-outlook-client";
import type { LearnerProgress } from "@/lib/learner-progress";
import type { SerializedOutlook } from "@/lib/learner-portal";

export function ProgressPagePanel() {
  const session = useLearnerSession();
  const [progress, setProgress] = useState<LearnerProgress | null>(null);
  const [outlook, setOutlook] = useState<SerializedOutlook | null>(null);

  useEffect(() => {
    if (session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/learner/progress-page", {
          credentials: "include",
        });
        const data = (await response.json()) as {
          ok?: boolean;
          progress?: LearnerProgress;
          outlook?: SerializedOutlook;
        };
        if (cancelled || !data.ok) {
          return;
        }
        setProgress(data.progress ?? null);
        setOutlook(data.outlook ?? null);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.phase]);

  return (
    <>
      <h1 className="pt-8 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Progress
      </h1>
      {outlook ? <WhatHappensNext outlook={outlookFromSerialized(outlook)} /> : null}
      {progress?.has_clinical_evidence ? (
        <ProgressView progress={progress} />
      ) : progress ? (
        <p className="mt-4 max-w-xl text-base leading-7 text-[#24313A]">
          Complete your first practice session to begin building your Review and
          Progress.
        </p>
      ) : null}
    </>
  );
}