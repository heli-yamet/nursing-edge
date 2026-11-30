"use client";

import { useEffect, useState } from "react";
import { ActiveSessionPanel } from "@/components/ActiveSessionPanel";
import { BaselineChoice } from "@/components/BaselineChoice";
import { PracticeSetupForm } from "@/components/PracticeSetupForm";
import { useLearnerSession } from "@/components/LearnerSessionProvider";
import type { Session } from "@/lib/learner-types";
import type { PracticeSupply } from "@/lib/practice-options";

type PracticeState =
  | { view: "loading" }
  | { view: "active"; session: Session }
  | { view: "baseline-choice" }
  | { view: "setup"; supply: PracticeSupply }
  | { view: "empty" };

export function PracticePagePanel() {
  const session = useLearnerSession();
  const [state, setState] = useState<PracticeState>({ view: "loading" });

  useEffect(() => {
    if (session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/learner/practice-page", {
          credentials: "include",
        });
        const data = (await response.json()) as {
          ok?: boolean;
          practice?: {
            view: string;
            session?: Session;
            supply?: PracticeSupply;
          };
        };
        if (cancelled || !data.ok || !data.practice) {
          return;
        }
        const practice = data.practice;
        if (practice.view === "active" && practice.session) {
          setState({ view: "active", session: practice.session });
          return;
        }
        if (practice.view === "baseline-choice") {
          setState({ view: "baseline-choice" });
          return;
        }
        if (practice.view === "setup" && practice.supply) {
          setState({ view: "setup", supply: practice.supply });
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
        Practice
      </h1>
      {state.view === "loading" ? null : state.view === "active" ? (
        <ActiveSessionPanel session={state.session} />
      ) : state.view === "baseline-choice" ? (
        <BaselineChoice />
      ) : state.view === "setup" ? (
        <PracticeSetupForm supply={state.supply} />
      ) : null}
    </>
  );
}