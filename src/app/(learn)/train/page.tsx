import type { Metadata } from "next";
import { TrainPagePanel } from "@/components/TrainPagePanel";

export const metadata: Metadata = {
  title: "Train",
};

export default function TrainPage() {
  return <TrainPagePanel />;
}