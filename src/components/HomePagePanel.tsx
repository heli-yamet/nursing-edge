"use client";

import { useEffect, useState } from "react";
import { HomeDashboard, type HomeSessionCard } from "@/components/HomeDashboard";
import { useLearnerSession } from "@/components/LearnerSessionProvider";
import { outlookFromSerialized } from "@/lib/learner-outlook-client";
import type { SerializedOutlook } from "@/lib/learner-portal";

export function HomePagePanel() {
  const session = useLearnerSession();
  const [firstName, setFirstName] = useState("");
  const [card, setCard] = useState<HomeSessionCard | null>(null);
  const [reviewDue, setReviewDue] = useState(false);
  const [outlook, setOutlook] = useState<SerializedOutlook | null>(null);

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
  }, [session.phase]);

  if (!outlook) {
    return null;
  }

  return (
    <HomeDashboard
      firstName={firstName || session.me?.first_name || ""}
      session={card}
      reviewDue={reviewDue}
      outlook={outlookFromSerialized(outlook)}
    />
  );
}