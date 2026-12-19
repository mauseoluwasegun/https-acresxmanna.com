"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const inputClass = (hasError: boolean) =>
  cn(
    "w-full rounded-2xl border-2 bg-white px-4 py-3 font-sans text-body-md text-charcoal-900 placeholder:text-charcoal-700/50 focus:outline-none focus:ring-0",
    hasError ? "border-red-500 focus:border-red-500" : "border-cream-200 focus:border-terracotta-500",
  );

export function ApplicationForm({
  jobTitle,
  jobSlug,
}: {
  jobTitle: string;
  jobSlug: string;
}) {
  const t = useTranslations("pages.careers.apply");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">(
    "idle",
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setFieldErrors({});

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const coverLetter = String(formData.get("coverLetter") || "").trim();

    const errors: Record<string, string> = {};
    if (!name) errors.name = t("errorName");
    if (!email) errors.email = t("errorEmail");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errors.email = t("errorEmailFormat");
    if (coverLetter.length < 20) errors.coverLetter = t("errorMessage");

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStatus("error");
      return;
    }

    try {
      const response = await fetch("/api/careers/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle,
          jobSlug,
          name,
          email,
          phone: String(formData.get("phone") || "").trim(),
          linkedIn: String(formData.get("linkedIn") || "").trim(),
          coverLetter,
          honeypot: String(formData.get("website") || ""),
        }),
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      setStatus("success");
      event.currentTarget.reset();
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <h3 className="font-display text-lg font-bold text-emerald-900">
          {t("successHeading")}
        </h3>
        <p className="mt-2 font-sans text-body-md text-emerald-800">
          {t("successText")}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="apply-name"
            className="mb-2 block font-sans text-sm font-bold text-charcoal-900"
          >
            {t("nameLabel")}
            <span className="text-terracotta-600"> *</span>
          </label>
          <input
            id="apply-name"
            name="name"
            autoComplete="name"
            className={inputClass(Boolean(fieldErrors.name))}
          />
          {fieldErrors.name && (
            <p className="mt-2 text-sm text-red-600">{fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="apply-email"
            className="mb-2 block font-sans text-sm font-bold text-charcoal-900"
          >
            {t("emailLabel")}
            <span className="text-terracotta-600"> *</span>
          </label>
          <input
            id="apply-email"
            name="email"
            type="email"
            autoComplete="email"
            className={inputClass(Boolean(fieldErrors.email))}
          />
          {fieldErrors.email && (
            <p className="mt-2 text-sm text-red-600">{fieldErrors.email}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="apply-phone"
            className="mb-2 block font-sans text-sm font-bold text-charcoal-900"
          >
            {t("phoneLabel")}
          </label>
          <input
            id="apply-phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            className={inputClass(false)}
          />
        </div>

        <div>
          <label
            htmlFor="apply-linkedin"
            className="mb-2 block font-sans text-sm font-bold text-charcoal-900"
          >
            {t("linkedInLabel")}
          </label>
          <input
            id="apply-linkedin"
            name="linkedIn"
            type="url"
            className={inputClass(false)}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="apply-cover"
          className="mb-2 block font-sans text-sm font-bold text-charcoal-900"
        >
          {t("coverLetterLabel")}
          <span className="text-terracotta-600"> *</span>
        </label>
        <textarea
          id="apply-cover"
          name="coverLetter"
          rows={6}
          placeholder={t("coverLetterPlaceholder")}
          className={inputClass(Boolean(fieldErrors.coverLetter))}
        />
        {fieldErrors.coverLetter && (
          <p className="mt-2 text-sm text-red-600">{fieldErrors.coverLetter}</p>
        )}
      </div>

      <div aria-hidden="true" className="hidden">
        <label htmlFor="apply-website">{t("honeypotLabel")}</label>
        <input id="apply-website" name="website" type="text" tabIndex={-1} />
      </div>

      <p className="text-sm text-charcoal-700">{t("privacyNote")}</p>

      {status === "error" && (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-red-700">
          {t("errorText")}
        </p>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={status === "sending"}
        className="w-full sm:w-auto"
      >
        {status === "sending" ? t("sendingLabel") : t("submitLabel")}
      </Button>
    </form>
  );
}
