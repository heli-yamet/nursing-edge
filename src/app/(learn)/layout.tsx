import type { ReactNode } from "react";
import { LearnerAppShell } from "@/components/LearnerAppShell";
import { LearnerSessionProvider } from "@/components/LearnerSessionProvider";

export default function LearnLayout({ children }: { children: ReactNode }) {
  return (
    <LearnerSessionProvider>
      <LearnerAppShell>{children}</LearnerAppShell>
    </LearnerSessionProvider>
  );
}