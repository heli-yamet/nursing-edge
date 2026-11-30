"use client";

import { ResultCard } from "@/components/ResultCard";
import type { EndedQuestionDetail } from "@/lib/ended-session-questions";

export function SessionQuestionList({
  questions,
}: {
  questions: EndedQuestionDetail[];
}) {
  if (questions.length === 0) {
    return null;
  }
  return (
    <section className="mt-8" aria-labelledby="session-questions-heading">
      <h2
        id="session-questions-heading"
        className="text-lg font-semibold text-[#163A59]"
      >
        Questions in this session
      </h2>
      <ol className="mt-4 grid gap-8">
        {questions.map((item) => (
          <li
            key={item.position}
            className="rounded-[20px] border border-[#E3EAED] bg-white p-6 shadow-[0_8px_24px_rgba(22,58,89,0.04)]"
          >
            <p className="text-sm font-semibold tracking-[0.08em] text-[#0B7F86] uppercase">
              Question {item.position}
            </p>
            <p className="mt-3 text-base leading-7 whitespace-pre-wrap text-[#24313A]">
              {item.stem}
            </p>
            {item.status === "answered" ? (
              <ResultCard reveal={item.reveal} />
            ) : (
              <p
                className="mt-5 rounded-[16px] border border-[#D9E1E5] bg-[#F7F9FA] px-5 py-4 text-base leading-7 text-[#24313A]"
                role="status"
              >
                Not answered in this session.
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}