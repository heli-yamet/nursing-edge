import type { Metadata } from "next";
import Link from "next/link";
import { LearnerRegisterForm } from "@/components/LearnerRegisterForm";
import { redirectSignedInLearner } from "@/lib/learner-gate";

export const metadata: Metadata = {
  title: "Create account",
};

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  await redirectSignedInLearner();

  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col justify-center px-5 py-16 sm:px-6">
      <h1 className="text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Create your Nursing Edge account
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-[#24313A]">
        Enter your name, email, and password. We email an 8-digit code only
        when this address already has a paid subscription or a manual grant.
        Payment stays on Shopify.
      </p>
      <LearnerRegisterForm />
      <p className="mt-8 text-base text-[#66727A]">
        Don&apos;t have approval yet?{" "}
        <Link href="/request-access" className="font-medium text-[#0B7F86] underline">
          Request access
        </Link>
        .
      </p>
    </main>
  );
}
