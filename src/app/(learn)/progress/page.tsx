import type { Metadata } from "next";
import { ProgressPagePanel } from "@/components/ProgressPagePanel";

export const metadata: Metadata = {
  title: "Progress",
};

export default function ProgressPage() {
  return <ProgressPagePanel />;
}