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
const MAX_FILE_BYTES = 5 * 1024 * 1024;

const applicationSchema = z.object({
  jobTitle: z.string().min(1).max(200),
  jobSlug: z.string().min(1).max(200),
  name: z.string().min(1).max(120),
  email: z.email(),
  phone: z.string().max(40).optional().default(""),
  linkedIn: z.string().max(300).optional().default(""),
  twitter: z.string().max(300).optional().default(""),
  instagram: z.string().max(300).optional().default(""),
  facebook: z.string().max(300).optional().default(""),
  tiktok: z.string().max(300).optional().default(""),
  portfolio: z.string().max(300).optional().default(""),
  honeypot: z.string().optional().default(""),
});

function isPdfFile(file: File) {
  return (
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  );
}

function safeFilename(name: string) {
  const cleaned = name.replace(/[\r\n"\\/]/g, "_").trim();
  return cleaned.slice(0, 180) || "document.pdf";
}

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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = applicationSchema.safeParse({
    jobTitle: String(formData.get("jobTitle") ?? ""),
    jobSlug: String(formData.get("jobSlug") ?? ""),
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    linkedIn: String(formData.get("linkedIn") ?? ""),
    twitter: String(formData.get("twitter") ?? ""),
    instagram: String(formData.get("instagram") ?? ""),
    facebook: String(formData.get("facebook") ?? ""),
    tiktok: String(formData.get("tiktok") ?? ""),
    portfolio: String(formData.get("portfolio") ?? ""),
    honeypot: String(formData.get("honeypot") ?? ""),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please check the form and try again.",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const payload = parsed.data;

  // Spam honeypot – silently accept.
  if (payload.honeypot) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const cvEntry = formData.get("cv");
  const coverEntry = formData.get("coverLetterFile");
  const cvFile = cvEntry instanceof File && cvEntry.size > 0 ? cvEntry : null;
  const coverFile =
    coverEntry instanceof File && coverEntry.size > 0 ? coverEntry : null;

  if (!cvFile || !isPdfFile(cvFile) || cvFile.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "Please attach your CV as a PDF file up to 5 MB." },
      { status: 400 },
    );
  }
  if (coverFile && (!isPdfFile(coverFile) || coverFile.size > MAX_FILE_BYTES)) {
    return NextResponse.json(
      {
        error:
          "Your cover letter must be a PDF file up to 5 MB, or leave it empty.",
      },
      { status: 400 },
    );
  }

  const attachments: { filename: string; content: Buffer }[] = [
    {
      filename: safeFilename(cvFile.name),
      content: Buffer.from(await cvFile.arrayBuffer()),
    },
  ];
  if (coverFile) {
    attachments.push({
      filename: safeFilename(coverFile.name),
      content: Buffer.from(await coverFile.arrayBuffer()),
    });
  }

  const submission = {
    jobTitle: payload.jobTitle,
    jobSlug: payload.jobSlug,
    name: payload.name,
    email: payload.email,
    phone: payload.phone || undefined,
    linkedIn: payload.linkedIn || undefined,
    twitter: payload.twitter || undefined,
    instagram: payload.instagram || undefined,
    facebook: payload.facebook || undefined,
    tiktok: payload.tiktok || undefined,
    portfolio: payload.portfolio || undefined,
    cvFilename: safeFilename(cvFile.name),
    coverLetterFilename: coverFile ? safeFilename(coverFile.name) : undefined,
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
      attachments,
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
