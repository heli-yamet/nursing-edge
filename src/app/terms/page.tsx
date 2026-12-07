import { redirect } from "next/navigation";
import { requireLearner } from "@/lib/learner-gate";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  await requireLearner();
  redirect("/home");
}