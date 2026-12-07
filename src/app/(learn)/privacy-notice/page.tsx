import type { Metadata } from "next";
import Link from "next/link";
import { requireLearner } from "@/lib/learner-gate";
import { CURRENT_LEGAL_DOCUMENTS_VERSION } from "@/lib/legal-documents";

export const metadata: Metadata = {
  title: "Privacy Notice",
};

export const dynamic = "force-dynamic";

export default async function PrivacyNoticePage() {
  await requireLearner();

  return (
    <>
      <h1 className="pt-8 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Privacy Notice
      </h1>
      <p className="mt-2 text-sm text-[#5C6B74]">
        Version {CURRENT_LEGAL_DOCUMENTS_VERSION}
      </p>
      <div className="prose prose-slate mt-6 max-w-2xl text-base leading-7 text-[#24313A]">
        <p>
          This Privacy Notice describes how Nursing Edge collects and uses
          information when you use the learner application.
        </p>
        <p>
          We collect account information you provide (such as your name and
          email), your answers and confidence choices in Train and Review,
          session and progress data, and technical information needed to operate
          the service (such as sign-in cookies and standard server logs).
        </p>
        <p>
          We use this information to deliver training and Review, measure
          progress, maintain security, and support your account. We do not sell
          your personal information.
        </p>
        <p>
          Payment information for Shopify subscriptions is handled by Shopify.
          Nursing Edge receives limited billing and entitlement signals needed to
          confirm your access.
        </p>
        <p>
          We retain learning records while your account is active and as needed
          for legal, security, and operational purposes. You may contact Nursing
          Edge support to request access or correction of your account
          information.
        </p>
        <p>
          When we update this notice, we will publish a new version and ask you
          to accept the current documents again before you continue.
        </p>
      </div>
      <p className="mt-8">
        <Link
          href="/home"
          className="inline-flex min-h-[48px] items-center font-medium text-[#0B7F86] underline underline-offset-2"
        >
          Back to Home
        </Link>
      </p>
    </>
  );
}