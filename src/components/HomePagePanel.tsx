"use client";

import { useEffect, useState } from "react";
import { HomeDashboard, type HomeSessionCard } from "@/components/HomeDashboard";
import { useLearnerSession } from "@/components/LearnerSessionProvider";
import { WelcomeCard } from "@/components/WelcomeCard";
import { outlookFromSerialized } from "@/lib/learner-outlook-client";
import type { SerializedOutlook } from "@/lib/learner-portal";

export function HomePagePanel() {
  const session = useLearnerSession();
  const [firstName, setFirstName] = useState("");
  const [card, setCard] = useState<HomeSessionCard | null>(null);
  const [reviewDue, setReviewDue] = useState(false);
  const [outlook, setOutlook] = useState<SerializedOutlook | null>(null);

  const showWelcome =
    session.phase === "ready" && session.me?.entry_step === "welcome";

  useEffect(() => {
    if (session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/learner/home", { credentials: "include" });
        const data = (await response.json()) as {
          ok?: boolean;
          first_name?: string;
          session?: HomeSessionCard | null;
          reviewDue?: boolean;
          outlook?: SerializedOutlook;
        };
        if (cancelled || !data.ok) {
          return;
        }
        setFirstName(data.first_name ?? "");
        setCard(data.session ?? null);
        setReviewDue(Boolean(data.reviewDue));
        setOutlook(data.outlook ?? null);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.phase, session.me?.entry_step]);

  if (session.phase !== "ready" || !outlook) {
    return null;
  }

  return (
    <>
      <div
        aria-hidden={showWelcome}
        className={showWelcome ? "pointer-events-none select-none" : undefined}
      >
        <HomeDashboard
          firstName={firstName || session.me?.first_name || ""}
          session={card}
          reviewDue={reviewDue}
          outlook={outlookFromSerialized(outlook)}
        />
      </div>
      {showWelcome ? (
        <WelcomeCard onAccepted={session.refresh} />
      ) : null}
    </>
  );
}