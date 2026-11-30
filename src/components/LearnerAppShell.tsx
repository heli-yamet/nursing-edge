"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LearnerNav, learnerFrameClass, type LearnerNavItem } from "@/components/LearnerNav";
import { SkipToMain } from "@/components/SkipToMain";

const PATH_NAV: Record<string, LearnerNavItem> = {
  "/home": "home",
  "/practice": "practice",
  "/progress": "progress",
  "/review": "review",
  "/account": "account",
};

const DASHBOARD_PREFIXES = ["/home", "/practice", "/progress", "/review"];

function navForPath(pathname: string): LearnerNavItem {
  for (const [path, item] of Object.entries(PATH_NAV)) {
    if (pathname === path || pathname.startsWith(`${path}/`)) {
      return item;
    }
  }
  return "home";
}

function shellOptions(pathname: string): { dashboard: boolean; wide: boolean } {
  const dashboard = DASHBOARD_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const wide = pathname.startsWith("/practice/session") || pathname.startsWith("/review");
  return { dashboard, wide };
}

export function LearnerAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/home";
  const current = navForPath(pathname);
  const { dashboard, wide } = shellOptions(pathname);

  return (
    <>
      <SkipToMain />
      <LearnerNav current={current} wide={wide} dashboard={dashboard} />
      <main
        id="main-content"
        tabIndex={-1}
        className={`mx-auto flex w-full flex-1 flex-col px-5 pt-0 sm:px-6 ${learnerFrameClass({ wide, dashboard })} ${
          dashboard ? "pb-16" : wide ? "pb-12" : "pb-16"
        }`}
      >
        {children}
      </main>
    </>
  );
}