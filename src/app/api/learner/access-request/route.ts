import { submitAccessRequest } from "@/lib/access-request";
import { verifyTurnstileToken } from "@/lib/turnstile";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      email?: string;
      name?: string;
      context?: string;
      turnstileToken?: string;
    };
    const turnstileOk = await verifyTurnstileToken(body.turnstileToken ?? "");
    if (!turnstileOk) {
      return Response.json({ ok: false, code: "captcha" }, { status: 400 });
    }

    const result = await submitAccessRequest({
      email: body.email ?? "",
      name: body.name ?? "",
      context: body.context ?? null,
    });

    if (!result.ok) {
      return Response.json({ ok: false, code: result.code });
    }
    return Response.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "server_error";
    return Response.json({ ok: false, code: "server_error", error: message }, { status: 500 });
  }
}