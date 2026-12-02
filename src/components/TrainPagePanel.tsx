"use client";

import { useEffect, useState } from "react";
import { ActiveSessionPanel } from "@/components/ActiveSessionPanel";
import { BaselineChoice } from "@/components/BaselineChoice";
import { TrainSetupForm } from "@/components/TrainSetupForm";
import { useLearnerSession } from "@/components/LearnerSessionProvider";
import type { Session } from "@/lib/learner-types";
import type { TrainSupply } from "@/lib/train-options";

type TrainPageState =
  | { view: "loading" }
  | { view: "active"; session: Session }
  | { view: "baseline-choice" }
  | { view: "setup"; supply: TrainSupply }
  | { view: "empty" };

export function TrainPagePanel() {
  const session = useLearnerSession();
  const [state, setState] = useState<TrainPageState>({ view: "loading" });

  useEffect(() => {
    if (session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/learner/train-page", {
          credentials: "include",
        });
        const data = (await response.json()) as {
          ok?: boolean;
          train?: {
            view: string;
            session?: Session;
            supply?: TrainSupply;
          };
        };
        if (cancelled || !data.ok || !data.train) {
          return;
        }
        const train = data.train;
        if (train.view === "active" && train.session) {
          setState({ view: "active", session: train.session });
          return;
        }
        if (train.view === "baseline-choice") {
          setState({ view: "baseline-choice" });
          return;
        }
        if (train.view === "setup" && train.supply) {
          setState({ view: "setup", supply: train.supply });
          return;
        }
        setState({ view: "empty" });
      } catch {
        if (!cancelled) {
          setState({ view: "empty" });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.phase]);

  return (
    <>
      <h1 className="pt-8 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Train
      </h1>
      {state.view === "loading" ? null : state.view === "active" ? (
        <ActiveSessionPanel session={state.session} />
      ) : state.view === "baseline-choice" ? (
        <BaselineChoice />
      ) : state.view === "setup" ? (
        <TrainSetupForm supply={state.supply} />
      ) : null}
    </>
  );
}