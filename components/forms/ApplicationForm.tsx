"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import PhoneInput from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

type SocialEntry = { id: number; platform: string; url: string };

const inputClass = (hasError: boolean) =>
  cn(
    "w-full rounded-2xl border-2 bg-white px-4 py-3 font-sans text-body-md text-charcoal-900 placeholder:text-charcoal-700/50 focus:outline-none focus:ring-0",
    hasError
      ? "border-red-500 focus:border-red-500"
      : "border-cream-200 focus:border-terracotta-500",
  );

function isPdfFile(file: File) {
  return (
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  );
}

function FileField({
  id,
  name,
  label,
  help,
  required = false,
  error,
  onSelect,
}: {
  id: string;
  name: string;
  label: string;
  help: string;
  required?: boolean;
  error?: string;
  onSelect: (fileName: string) => void;
}) {
  const t = useTranslations("pages.careers.apply");
  const [fileName, setFileName] = useState("");

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0]?.name ?? "";
    setFileName(selected);
    onSelect(selected);
  }

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block font-sans text-sm font-bold text-charcoal-900"
      >
        {label}
        {required && <span className="text-terracotta-600"> *</span>}
      </label>
      <div
        className={cn(
          "group relative flex items-center gap-3 rounded-2xl border-2 bg-white px-4 py-2.5",
          error
            ? "border-red-500"
            : "border-cream-200 focus-within:border-terracotta-500",
        )}
      >
        <input
          id={id}
          name={name}
          type="file"
          accept="application/pdf,.pdf"
          onChange={handleChange}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        <span className="shrink-0 rounded-xl bg-terracotta-500 px-4 py-2 font-sans text-sm font-bold text-white transition-colors group-hover:bg-terracotta-600">
          {t("chooseFile")}
        </span>
        <span className="truncate font-sans text-sm text-charcoal-700">
          {fileName || t("noFileChosen")}
        </span>
      </div>
      <p className="mt-1.5 font-sans text-xs text-charcoal-700/80">{help}</p>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}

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
  const [phone, setPhone] = useState<string | undefined>();
  const [, setCvName] = useState("");
  const [, setCoverName] = useState("");
  const [socials, setSocials] = useState<SocialEntry[]>([
    { id: 1, platform: "linkedIn", url: "" },
  ]);
  const nextSocialId = useRef(2);

  const socialOptions = [
    { value: "linkedIn", label: t("linkedInLabel") },
    { value: "twitter", label: t("twitterLabel") },
    { value: "instagram", label: t("instagramLabel") },
    { value: "facebook", label: t("facebookLabel") },
    { value: "tiktok", label: t("tiktokLabel") },
    { value: "portfolio", label: t("portfolioLabel") },
  ];

  function updateSocial(id: number, patch: Partial<Omit<SocialEntry, "id">>) {
    setSocials((rows) =>
      rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );
  }

  function addSocial() {
    const id = nextSocialId.current++;
    setSocials((rows) => {
      const used = new Set(rows.map((row) => row.platform));
      const platform =
        socialOptions.find((option) => !used.has(option.value))?.value ??
        "portfolio";
      return [...rows, { id, platform, url: "" }];
    });
  }

  function removeSocial(id: number) {
    setSocials((rows) => rows.filter((row) => row.id !== id));
  }

  const socialValue = (platform: string) =>
    socials
      .filter((row) => row.platform === platform && row.url.trim())
      .map((row) => row.url.trim())
      .join(", ");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");
    setFieldErrors({});

    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const cvEntry = formData.get("cv");
    const coverEntry = formData.get("coverLetterFile");

    const errors: Record<string, string> = {};
    if (!name) errors.name = t("errorName");
    if (!email) errors.email = t("errorEmail");
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errors.email = t("errorEmailFormat");

    const cvFile = cvEntry instanceof File && cvEntry.size > 0 ? cvEntry : null;
    if (!cvFile) errors.cv = t("errorCvRequired");
    else if (!isPdfFile(cvFile) || cvFile.size > MAX_FILE_BYTES)
      errors.cv = t("errorCvInvalid");

    const coverFile =
      coverEntry instanceof File && coverEntry.size > 0 ? coverEntry : null;
    if (coverFile && (!isPdfFile(coverFile) || coverFile.size > MAX_FILE_BYTES))
      errors.coverLetterFile = t("errorCoverInvalid");

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStatus("error");
      return;
    }

    const payload = new FormData();
    payload.set("jobTitle", jobTitle);
    payload.set("jobSlug", jobSlug);
    payload.set("name", name);
    payload.set("email", email);
    payload.set("phone", phone ?? "");
    payload.set("linkedIn", socialValue("linkedIn"));
    payload.set("twitter", socialValue("twitter"));
    payload.set("instagram", socialValue("instagram"));
    payload.set("facebook", socialValue("facebook"));
    payload.set("tiktok", socialValue("tiktok"));
    payload.set("portfolio", socialValue("portfolio"));
    payload.set("honeypot", String(formData.get("website") || ""));
    if (cvFile) payload.set("cv", cvFile);
    if (coverFile) payload.set("coverLetterFile", coverFile);

    try {
      const response = await fetch("/api/careers/apply", {
        method: "POST",
        body: payload,
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      setStatus("success");
      form.reset();
      setPhone(undefined);
      setCvName("");
      setCoverName("");
      setSocials([
        { id: nextSocialId.current++, platform: "linkedIn", url: "" },
      ]);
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
      </div>

      <div>
        <label
          htmlFor="apply-phone"
          className="mb-2 block font-sans text-sm font-bold text-charcoal-900"
        >
          {t("phoneLabel")}
        </label>
        <PhoneInput
          international
          defaultCountry="NG"
          value={phone}
          onChange={setPhone}
          className={cn(
            "careers-phone-input focus-within:border-terracotta-500",
            inputClass(false),
          )}
          numberInputProps={{
            id: "apply-phone",
            autoComplete: "tel",
            className:
              "font-sans text-body-md text-charcoal-900 placeholder:text-charcoal-700/50 focus:outline-none",
          }}
        />
      </div>

      <FileField
        id="apply-cv"
        name="cv"
        label={t("cvLabel")}
        help={t("cvHelp")}
        required
        error={fieldErrors.cv}
        onSelect={setCvName}
      />

      <FileField
        id="apply-cover"
        name="coverLetterFile"
        label={t("coverLetterLabel")}
        help={t("coverLetterHelp")}
        error={fieldErrors.coverLetterFile}
        onSelect={setCoverName}
      />

      <fieldset className="space-y-4 rounded-2xl border border-cream-200 p-5">
        <legend className="px-1 font-sans text-sm font-bold text-charcoal-900">
          {t("socialHeading")}
        </legend>

        {socials.map((row) => (
          <div
            key={row.id}
            className="grid gap-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto] sm:items-center"
          >
            <label className="sr-only" htmlFor={`apply-social-platform-${row.id}`}>
              {t("socialHeading")}
            </label>
            <select
              id={`apply-social-platform-${row.id}`}
              value={row.platform}
              onChange={(event) =>
                updateSocial(row.id, { platform: event.target.value })
              }
              className={cn(inputClass(false), "cursor-pointer")}
            >
              {socialOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <input
              type="url"
              value={row.url}
              onChange={(event) =>
                updateSocial(row.id, { url: event.target.value })
              }
              placeholder="https://"
              aria-label={socialOptions.find((o) => o.value === row.platform)?.label}
              className={inputClass(false)}
            />

            <button
              type="button"
              onClick={() => removeSocial(row.id)}
              disabled={socials.length === 1}
              aria-label={t("removeSocialLabel")}
              className="inline-flex size-11 items-center justify-center justify-self-start rounded-2xl border-2 border-cream-200 text-charcoal-700 transition-colors hover:border-red-300 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-cream-200 disabled:hover:text-charcoal-700"
            >
              <X className="size-4" strokeWidth={2.5} />
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={addSocial}
          className="inline-flex items-center gap-2 font-sans text-sm font-bold text-terracotta-600 transition-colors hover:text-terracotta-700"
        >
          <Plus className="size-4" strokeWidth={2.5} />
          {t("addSocialLabel")}
        </button>
      </fieldset>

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
