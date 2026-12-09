"use client";

import { useRouter } from "next/navigation";
import { WelcomeCard } from "@/components/WelcomeCard";
import { useLearnerSession } from "@/components/LearnerSessionProvider";

export function HomeWelcomeOverlay() {
  const router = useRouter();
  const { refresh } = useLearnerSession();

  async function onAccepted() {
    await refresh();
    router.refresh();
  }

  return <WelcomeCard onAccepted={onAccepted} />;
}