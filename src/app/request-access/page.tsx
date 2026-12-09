import type { Metadata } from "next";
import Link from "next/link";
import { RequestAccessForm } from "@/components/RequestAccessForm";
import { redirectSignedInLearner } from "@/lib/learner-gate";

export const metadata: Metadata = {
  title: "Request access",
};

export const dynamic = "force-dynamic";

export default async function RequestAccessPage() {
  await redirectSignedInLearner();

  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col px-5 py-16 sm:px-6">
      <h1 className="text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Request access
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-[#24313A]">
        Tell us a little about yourself. A super admin will review your request
        and email you when you can create your account.
      </p>
      <RequestAccessForm />
      <p className="mt-8 text-base text-[#66727A]">
        Already approved?{" "}
        <Link href="/register" className="font-medium text-[#0B7F86] underline">
          Create your account
        </Link>
        . Returning learner?{" "}
        <Link href="/sign-in" className="font-medium text-[#0B7F86] underline">
          Sign in
        </Link>
        .
      </p>
    </main>
  );
}