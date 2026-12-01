"use client";

import { useId, useState } from "react";
import {
  EMPTY_DEEPER,
  type FactualReveal,
  type RevealOption,
} from "@/lib/factual-reveal";
import { sixStateCopy } from "@/lib/six-state-copy";

function InterpretationLines({
  outcome,
  confidence,
}: {
  outcome: FactualReveal["outcome"];
  confidence: FactualReveal["confidence"];
}) {
  const copy = sixStateCopy(outcome, confidence);
  if (!copy.available) {
    return (
      <p className="mt-4 text-base leading-7 text-[#24313A]">{copy.message}</p>
    );
  }
  return (
    <div className="mt-4 grid gap-2">
      <p className="text-base leading-7 text-[#24313A]">{copy.immediate}</p>
      <p className="text-base leading-7 text-[#24313A]">{copy.strengthening}</p>
    </div>
  );
}

function CheckMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M6 12.5 10 16.5 18 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
      <path
        d="M7 7 17 17M17 7 7 17"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SignalMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#0B7F86]" aria-hidden="true">
      <path
        d="M5 16.5v-2.2M9.2 16.5V11M13.4 16.5V8.2M17.6 16.5V5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AnswerBlock({
  label,
  options,
  variant,
  highlight,
}: {
  label: string;
  options: RevealOption[];
  variant: "yours" | "correct";
  highlight?: boolean;
}) {
  return (
    <div
      className={
        highlight
          ? "rounded-[10px] border border-[#F0C4C4] bg-[#FEF8F8] px-3 py-3"
          : undefined
      }
    >
      <p className="text-xs font-semibold tracking-[0.14em] text-[#5C6B74] uppercase">
        {label}
      </p>
      <ul className="mt-2 grid gap-2">
        {options.map((option) => (
          <li
            key={option.option_id}
            className={`text-lg leading-7 text-[#163A59] ${
              variant === "correct" ? "font-semibold" : "font-medium"
            }`}
          >
            {option.displayed_option}. {option.option_text}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ChevronMark({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
      aria-hidden="true"
    >
      <path
        d="m7 10 5 5 5-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ResultCard({ reveal }: { reveal: FactualReveal }) {
  const outcomeId = useId();
  const [open, setOpen] = useState(false);
  const correct = reveal.outcome === "Correct";
  const deeper = reveal.deeper ?? EMPTY_DEEPER;
  const deeperParts = [
    ["Why it wins", deeper.why_it_wins],
    ["The trap", deeper.the_trap],
    ["Carry it forward", deeper.carry_it_forward],
    ["A closer look", deeper.concise_teaching_response],
  ].filter((part): part is [string, string] => part[1].trim().length > 0);

  return (
    <section
      className="mt-5 overflow-hidden rounded-[16px] border border-[#D9E1E5] bg-white"
      aria-labelledby={outcomeId}
    >
      <div
        className={`flex items-center gap-3 px-5 py-4 ${
          correct ? "bg-[#E7F6EE]" : "bg-[#FDECEC]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white ${
            correct ? "bg-[#1E9B57]" : "bg-[#D14343]"
          }`}
        >
          {correct ? <CheckMark /> : <CloseMark />}
        </span>
        <h2 id={outcomeId} className="text-xl font-semibold text-[#163A59]">
          {reveal.outcome}
        </h2>
      </div>
      <div className="px-5 py-5">
        <AnswerBlock
          label={
            reveal.selection.length === 1 ? "Your answer" : "Your answers"
          }
          options={reveal.selection}
          variant="yours"
          highlight={!correct}
        />
        <div className="mt-4">
          <AnswerBlock
            label={
              reveal.correct_options.length === 1
                ? "Correct answer"
                : "Correct answers"
            }
            options={reveal.correct_options}
            variant="correct"
          />
        </div>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#F3F6F4] px-3 py-1.5 text-sm text-[#24313A]">
          <SignalMark />
          <span>
            <span className="font-semibold text-[#163A59]">Confidence:</span>{" "}
            {reveal.confidence}
          </span>
        </p>
        <InterpretationLines
          outcome={reveal.outcome}
          confidence={reveal.confidence}
        />
      </div>
      <div className="border-t border-[#E6EEF0] px-5 py-5">
        <h3 className="text-base font-semibold text-[#163A59]">
          {correct ? "Why this is correct" : "Why this is incorrect"}
        </h3>
        <p className="mt-2 text-base leading-7 whitespace-pre-wrap text-[#24313A]">
          {reveal.learner_core_rationale}
        </p>
        <p className="mt-3 text-sm leading-6 text-[#5C6B74]">
          <span className="font-semibold text-[#163A59]">Topic: </span>
          {reveal.topic}
        </p>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-[10px] text-sm font-medium text-[#08666C] underline decoration-[#08666C]/35 underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B7F86]"
        >
          <ChevronMark open={open} />
          See deeper explanation
        </button>
        {open ? (
          <div className="mt-3 grid gap-3">
            {deeperParts.length > 0 ? (
              deeperParts.map(([label, text]) => (
                <p key={label} className="text-sm leading-6 text-[#24313A]">
                  <span className="font-semibold text-[#163A59]">{label}. </span>
                  {text}
                </p>
              ))
            ) : (
              <p className="text-sm leading-6 text-[#5C6B74]">
                No further explanation is available for this question.
              </p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}