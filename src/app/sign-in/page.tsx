import type { Metadata } from "next";
import Link from "next/link";
import { LearnerSignInForm } from "@/components/LearnerSignInForm";
import { redirectSignedInLearner } from "@/lib/learner-gate";

export const metadata: Metadata = {
  title: "Sign in",
};

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  await redirectSignedInLearner();

  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center px-5 py-16 sm:px-6">
      <h1 className="text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Sign in
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-[#24313A]">
        Use the email and password for your Nursing Edge account. We email an
        8-digit code to confirm it is you.
      </p>
      <LearnerSignInForm />
      <p className="mt-8 text-base text-[#66727A]">
        Need access?{" "}
        <Link href="/request-access" className="font-medium text-[#0B7F86] underline">
          Request access
        </Link>
        .
      </p>
    </main>
  );
}
