import type { Metadata } from "next";
import { HomePagePanel } from "@/components/HomePagePanel";

export const metadata: Metadata = {
  title: "Home",
};

export default function HomePage() {
  return <HomePagePanel />;
}