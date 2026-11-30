"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import type { LearnerEntryStep } from "@/lib/learner-entry";

export type LearnerMe = {
  learner_id: string;
  email: string;
  first_name: string;
  entry_step: LearnerEntryStep;
  has_access: boolean;
};

type SessionState =
  | { phase: "loading"; me: null }
  | { phase: "ready"; me: LearnerMe }
  | { phase: "unauthorized"; me: null };

const LearnerSessionContext = createContext<{
  state: SessionState;
  refresh: () => Promise<void>;
} | null>(null);

export function LearnerSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [state, setState] = useState<SessionState>({
    phase: "loading",
    me: null,
  });

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/learner/me", { credentials: "include" });
      const data = (await response.json()) as {
        ok?: boolean;
        me?: LearnerMe;
      };
      if (!data.ok || !data.me) {
        setState({ phase: "unauthorized", me: null });
        const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
        router.replace(`/sign-in${next}`);
        return;
      }
      const me = data.me;
      if (me.entry_step === "terms") {
        router.replace("/terms");
        return;
      }
      if (me.entry_step === "orientation") {
        router.replace("/orientation");
        return;
      }
      if (
        !me.has_access &&
        pathname !== "/account" &&
        !pathname?.startsWith("/account/")
      ) {
        router.replace("/account");
        return;
      }
      setState({ phase: "ready", me });
    } catch {
      setState({ phase: "unauthorized", me: null });
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/sign-in${next}`);
    }
  }, [pathname, router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(() => ({ state, refresh }), [state, refresh]);

  return (
    <LearnerSessionContext.Provider value={value}>
      {children}
    </LearnerSessionContext.Provider>
  );
}

export function useLearnerSession(): SessionState & { refresh: () => Promise<void> } {
  const context = useContext(LearnerSessionContext);
  if (!context) {
    throw new Error("useLearnerSession requires LearnerSessionProvider");
  }
  return { ...context.state, refresh: context.refresh };
}