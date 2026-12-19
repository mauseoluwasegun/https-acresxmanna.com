import { NextResponse } from "next/server";
import { z } from "zod";
import { resend, isResendConfigured } from "@/lib/resend";
import {
  buildApplicationSubject,
  buildApplicationHtml,
  buildApplicationAutoReplySubject,
  buildApplicationAutoReplyHtml,
} from "@/lib/email-templates";
import { CONTACT_EMAIL } from "@/lib/constants";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const FROM_ADDRESS = "AcresxManna <onboarding@resend.dev>";

const applicationSchema = z.object({
  jobTitle: z.string().min(1).max(200),
  jobSlug: z.string().min(1).max(200),
  name: z.string().min(1).max(120),
  email: z.email(),
  phone: z.string().max(40).optional().default(""),
  linkedIn: z.string().max(300).optional().default(""),
  coverLetter: z.string().min(20).max(8000),
  honeypot: z.string().optional().default(""),
});

export async function POST(request: Request) {
  // 5 applications per 10 minutes per client.
  const limit = rateLimit(clientKey(request, "careers-apply"), 5, 10 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = applicationSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check the form and try again.", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const payload = parsed.data;

  // Spam honeypot – silently accept.
  if (payload.honeypot) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const submission = {
    jobTitle: payload.jobTitle,
    jobSlug: payload.jobSlug,
    name: payload.name,
    email: payload.email,
    phone: payload.phone || undefined,
    linkedIn: payload.linkedIn || undefined,
    coverLetter: payload.coverLetter,
    receivedAt: new Date().toISOString(),
  };

  console.log("[careers] application received:", {
    jobSlug: submission.jobSlug,
    email: submission.email,
  });

  if (!isResendConfigured()) {
    console.error("[careers] RESEND_API_KEY is not configured on the server");
    return NextResponse.json(
      {
        error:
          "Email service is currently being configured. Please send your application to info@acresxmanna.com.",
      },
      { status: 503 },
    );
  }

  // ── 1. Notify the team ────────────────────────────────────────────
  try {
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: [CONTACT_EMAIL],
      replyTo: submission.email,
      subject: buildApplicationSubject(submission),
      html: buildApplicationHtml(submission),
    });

    if (error) {
      console.error("[careers] Resend notification error:", error);
      return NextResponse.json(
        { error: "Failed to send your application. Please try again." },
        { status: 500 },
      );
    }
  } catch (err) {
    console.error("[careers] Resend notification exception:", err);
    return NextResponse.json(
      { error: "Failed to send your application. Please try again." },
      { status: 500 },
    );
  }

  // ── 2. Auto-reply to the applicant (never blocks success) ─────────
  try {
    const { error } = await resend.emails.send({
      from: FROM_ADDRESS,
      to: [submission.email],
      replyTo: CONTACT_EMAIL,
      subject: buildApplicationAutoReplySubject(submission),
      html: buildApplicationAutoReplyHtml(submission),
    });

    if (error) console.error("[careers] Resend auto-reply error:", error);
  } catch (err) {
    console.error("[careers] Resend auto-reply exception:", err);
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
