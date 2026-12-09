"use client";

import Link from "next/link";
import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import { ACCESS_REQUEST_CONTEXT_MAX } from "@/lib/access-request-constants";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type SubmitCode =
  | "pending"
  | "awaiting_register"
  | "has_account"
  | "purchased"
  | "unavailable"
  | "captcha"
  | "invalid_request";

function messageForCode(code: SubmitCode): string {
  switch (code) {
    case "pending":
      return "Your request is pending. Wait for the admin's approval.";
    case "awaiting_register":
      return (
        "Your access is approved. Go to the Register page to create your account."
      );
    case "has_account":
      return "Your account already has access. Go to the Login page to sign in.";
    case "purchased":
      return "Your account already has access. Go to the Login page to sign in.";
    case "unavailable":
      return "Admins are temporarily not accepting free trial access requests. Try again later.";
    case "captcha":
      return "Complete the verification check and try again.";
    default:
      return "Check your entries and try again.";
  }
}

export function RequestAccessForm() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [context, setContext] = useState("");
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState<"error" | "info">("error");
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const [scriptReady, setScriptReady] = useState(false);

  const renderTurnstile = useCallback(() => {
    if (!scriptReady || !SITE_KEY || !turnstileRef.current) {
      return;
    }
    const turnstile = (window as TurnstileWindow).turnstile;
    if (!turnstile) {
      return;
    }
    if (widgetIdRef.current) {
      turnstile.remove(widgetIdRef.current);
      widgetIdRef.current = null;
    }
    widgetIdRef.current = turnstile.render(turnstileRef.current, {
      sitekey: SITE_KEY,
    });
  }, [scriptReady]);

  useEffect(() => {
    renderTurnstile();
  }, [renderTurnstile]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setSuccess(false);
    try {
      const turnstile = (window as TurnstileWindow).turnstile;
      const token =
        turnstile && widgetIdRef.current
          ? turnstile.getResponse(widgetIdRef.current)
          : "";
      const response = await fetch("/api/learner/access-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name,
          context: context.trim() || null,
          turnstileToken: token,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; code?: SubmitCode };
      if (data.ok) {
        setSuccess(true);
        setTone("info");
        setMessage(
          "Your request was sent. We will email you when your access is approved.",
        );
        setEmail("");
        setName("");
        setContext("");
        if (turnstile && widgetIdRef.current) {
          turnstile.reset(widgetIdRef.current);
        }
        return;
      }
      const code = data.code ?? "invalid_request";
      setTone("error");
      setMessage(messageForCode(code));
      if (code === "awaiting_register" || code === "purchased" || code === "has_account") {
        setTone("info");
      }
    } catch {
      setTone("error");
      setMessage("Could not reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={() => {
          setScriptReady(true);
          renderTurnstile();
        }}
      />
      <form className="mt-8 space-y-5" onSubmit={(event) => void onSubmit(event)}>
        <label className="block">
          <span className="text-sm font-medium text-[#163A59]">Email</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 min-h-[48px] w-full rounded-[10px] border border-[#D9E1E5] bg-white px-3 text-base text-[#24313A]"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-[#163A59]">Name</span>
          <input
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-2 min-h-[48px] w-full rounded-[10px] border border-[#D9E1E5] bg-white px-3 text-base text-[#24313A]"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-[#163A59]">
            Context <span className="font-normal text-[#66727A]">(optional)</span>
          </span>
          <textarea
            value={context}
            maxLength={ACCESS_REQUEST_CONTEXT_MAX}
            rows={4}
            onChange={(event) => setContext(event.target.value)}
            className="mt-2 w-full rounded-[10px] border border-[#D9E1E5] bg-white px-3 py-2 text-base text-[#24313A]"
          />
        </label>
        {SITE_KEY ? (
          <div ref={turnstileRef} />
        ) : (
          <p className="text-sm text-[#9B2C2C]" role="alert">
            Verification is not configured. Set NEXT_PUBLIC_TURNSTILE_SITE_KEY.
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !SITE_KEY}
          className="inline-flex min-h-[48px] items-center rounded-[10px] bg-[#0B7F86] px-5 text-base font-medium text-white hover:bg-[#08666C] disabled:opacity-60"
        >
          {busy ? "Sending…" : "Start your free trial"}
        </button>
        {message ? (
          <p
            className={`text-base leading-7 ${tone === "error" ? "text-[#9B2C2C]" : "text-[#24313A]"}`}
            role={tone === "error" ? "alert" : "status"}
          >
            {message}
            {message.includes("Register") ? (
              <>
                {" "}
                <Link href="/register" className="font-medium text-[#0B7F86] underline">
                  Register page
                </Link>
              </>
            ) : null}
            {message.includes("Login") ? (
              <>
                {" "}
                <Link href="/sign-in" className="font-medium text-[#0B7F86] underline">
                  Login page
                </Link>
              </>
            ) : null}
          </p>
        ) : null}
        {success ? (
          <p className="text-sm text-[#66727A]">
            Already submitted?{" "}
            <Link href="/sign-in" className="text-[#0B7F86] underline">
              Sign in
            </Link>{" "}
            or{" "}
            <Link href="/register" className="text-[#0B7F86] underline">
              register
            </Link>{" "}
            only after you receive approval.
          </p>
        ) : null}
      </form>
    </>
  );
}

type TurnstileWindow = Window & {
  turnstile?: {
    render: (
      container: HTMLElement,
      options: { sitekey: string },
    ) => string;
    getResponse: (widgetId: string) => string;
    reset: (widgetId: string) => void;
    remove: (widgetId: string) => void;
  };
};