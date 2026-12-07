import type { Metadata } from "next";
import Link from "next/link";
import { requireLearner } from "@/lib/learner-gate";
import { CURRENT_LEGAL_DOCUMENTS_VERSION } from "@/lib/legal-documents";

export const metadata: Metadata = {
  title: "Terms of Use",
};

export const dynamic = "force-dynamic";

export default async function TermsOfUsePage() {
  await requireLearner();

  return (
    <>
      <h1 className="pt-8 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Terms of Use
      </h1>
      <p className="mt-2 text-sm text-[#5C6B74]">
        Version {CURRENT_LEGAL_DOCUMENTS_VERSION}
      </p>
      <div className="prose prose-slate mt-6 max-w-2xl text-base leading-7 text-[#24313A]">
        <p>
          These Terms of Use govern your access to the Nursing Edge learner
          application. By selecting <strong>I accept and continue</strong> on
          Home, you agree to the current Terms of Use and Privacy Notice,
          including the version shown here.
        </p>
        <p>
          Nursing Edge provides clinical question training, scheduled Review,
          and progress tracking for licensed nursing education. Content is for
          learning and exam preparation. It does not replace your clinical
          judgment, facility policies, or orders from the care team.
        </p>
        <p>
          You are responsible for keeping your sign-in credentials private. Do
          not share your account. We may suspend access if we detect abuse,
          sharing, or attempts to extract or redistribute question content.
        </p>
        <p>
          Access may be provided through a Shopify subscription or a manual
          grant from Nursing Edge. Billing and subscription changes for
          Shopify-linked accounts are handled through Shopify.
        </p>
        <p>
          We may update these terms. When the legal document version changes,
          you will be asked to review and accept again before continuing to use
          the app.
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