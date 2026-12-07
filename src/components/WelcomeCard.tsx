"use client";

import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { useDialogFocus } from "@/lib/dialog-focus";
import { HOME_START_SESSION_LABEL } from "@/lib/learner-entry";
import {
  PRIVACY_NOTICE_PATH,
  TERMS_OF_USE_PATH,
} from "@/lib/legal-documents";
import { NursingEdgePulseIcon } from "@/components/NursingEdgePulseIcon";

const CONFIDENCE = [
  {
    label: "Unsure",
    body: "I'm guessing or torn.",
  },
  {
    label: "Sure",
    body: "I think I can explain it.",
  },
  {
    label: "Confident",
    body: "I can explain why it fits.",
  },
] as const;

export function WelcomeCard({ onAccepted }: { onAccepted: () => Promise<void> }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useDialogFocus({
    active: true,
    panelRef,
    onClose: () => {},
    closeOnEscape: false,
  });

  async function accept() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/learner/welcome", {
        method: "POST",
        credentials: "include",
      });
      const data = (await response.json()) as { ok?: boolean };
      if (!response.ok || !data.ok) {
        setMessage("Could not save your acceptance. Try again.");
        return;
      }
      await onAccepted();
    } catch {
      setMessage("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#163A59]/45 p-4 sm:items-center sm:p-6"
      aria-hidden={false}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[min(92vh,820px)] w-full max-w-[660px] flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_24px_64px_rgba(22,58,89,0.22)]"
      >
        <div className="overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F5F5] text-[#0B7F86]">
              <NursingEdgePulseIcon className="h-4 w-4" />
            </span>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#0B7F86] uppercase">
              Your first visit
            </p>
          </div>
          <h2
            id={titleId}
            className="mt-2 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]"
          >
            Welcome to Nursing Edge
          </h2>
          <p className="mt-3 text-base leading-7 text-[#5C6B74]">
            Don&apos;t just learn the right answer. Learn what to look for the
            next time you&apos;re at the bedside.
          </p>

          <div className="mt-6 rounded-[16px] border border-[#D7EEEE] bg-[#F3FAFA] px-5 py-5">
            <p className="font-semibold text-[#163A59]">Start with a question</p>
            <p className="mt-2 text-sm leading-6 text-[#5C6B74]">
              On Home, choose{" "}
              <span className="font-semibold text-[#163A59]">
                {HOME_START_SESSION_LABEL}
              </span>
              . Read the case, pick an answer, and mark how sure you are{" "}
              <span className="font-semibold text-[#163A59]">before</span> you
              submit.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {CONFIDENCE.map((item) => (
                <ConfidenceChip key={item.label} {...item} />
              ))}
            </div>
            <p className="mt-4 text-sm leading-6 text-[#5C6B74]">
              Confidence doesn&apos;t change your score. A right answer you
              guessed on can still be worth revisiting.
            </p>
          </div>

          <div className="mt-6 divide-y divide-[#E3EAED] border-t border-[#E3EAED]">
            <FeatureRow title="Train">
              On Home, choose{" "}
              <span className="font-semibold text-[#163A59]">
                {HOME_START_SESSION_LABEL}
              </span>{" "}
              to work through clinical questions in a session.
            </FeatureRow>
            <FeatureRow title="Results">
              After a session, reopen the questions you answered to see what you
              chose, the best answer, and why.
            </FeatureRow>
            <FeatureRow title="Review">
              Return when follow-up questions are due. You don&apos;t have to
              wait for Review to see your Results.
            </FeatureRow>
            <FeatureRow title="Libraries" last>
              Use <span className="font-semibold text-[#163A59]">Study</span> to
              learn a concept through lectures, flashcards, or unfolding cases.
              Use <span className="font-semibold text-[#163A59]">Practice</span>{" "}
              to apply it in bedside activities like handoff or medication
              decisions.
            </FeatureRow>
          </div>
        </div>

        <div className="shrink-0 border-t border-[#E3EAED] px-6 py-4 sm:px-8">
          <p className="text-sm leading-6 text-[#5C6B74]">
            Read the{" "}
            <Link
              href={TERMS_OF_USE_PATH}
              className="font-medium text-[#0B7F86] underline underline-offset-2"
            >
              Terms of Use
            </Link>{" "}
            and{" "}
            <Link
              href={PRIVACY_NOTICE_PATH}
              className="font-medium text-[#0B7F86] underline underline-offset-2"
            >
              Privacy Notice
            </Link>{" "}
            before continuing.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void accept()}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-[10px] bg-[#0B7F86] px-5 text-base font-medium text-white hover:bg-[#08666C] disabled:opacity-60"
          >
            {busy ? "Saving…" : "I accept and continue"}
          </button>
          <p className="mt-2 text-center text-xs leading-5 text-[#8AA0A8]">
            Demo only. No legal acceptance is recorded.
          </p>
          {message ? (
            <p className="mt-3 text-center text-sm leading-6 text-[#9B2C2C]" role="alert">
              {message}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function FeatureRow({
  title,
  children,
  last = false,
}: {
  title: string;
  children: ReactNode;
  last?: boolean;
}) {
  return (
    <p
      className={`text-sm leading-6 text-[#5C6B74] ${
        last ? "pt-2 pb-0" : "py-2"
      }`}
    >
      <span className="font-semibold text-[#163A59]">{title}</span>
      {" — "}
      {children}
    </p>
  );
}

function ConfidenceChip({
  label,
  body,
}: {
  label: string;
  body: string;
}) {
  return (
    <div className="rounded-[12px] border border-[#D7EEEE] bg-white px-3 py-3 text-center">
      <p className="text-sm font-semibold text-[#163A59]">{label}</p>
      <p className="mt-1 text-xs leading-5 text-[#5C6B74]">{body}</p>
    </div>
  );
}