import type { Metadata } from "next";
import { PracticePagePanel } from "@/components/PracticePagePanel";

export const metadata: Metadata = {
  title: "Practice",
};

export default function PracticePage() {
  return <PracticePagePanel />;
}