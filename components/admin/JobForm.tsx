"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { routing } from "@/i18n/routing";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import {
  Field,
  GhostButton,
  LocaleSelect,
  Panel,
  PrimaryButton,
  Select,
  StatusBadge,
  TextInput,
} from "@/components/admin/ui";

type Locale = (typeof routing.locales)[number];
type Status = "DRAFT" | "PUBLISHED";

const EMPLOYMENT_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
  "Temporary",
];

export function JobForm({ id }: { id?: string }) {
  const jobId = id as Id<"jobPostings"> | undefined;
  const existing = useQuery(api.jobs.get, jobId ? { id: jobId } : "skip");

  if (jobId && existing === undefined) {
    return <p className="text-sm text-slate-500">Loading job posting…</p>;
  }

  if (jobId && existing === null) {
    return <p className="text-sm text-slate-500">This job posting no longer exists.</p>;
  }

  return <JobFormFields jobId={jobId} job={existing ?? null} />;
}

function JobFormFields({
  jobId,
  job,
}: {
  jobId?: Id<"jobPostings">;
  job: Doc<"jobPostings"> | null;
}) {
  const router = useRouter();
  const createJob = useMutation(api.jobs.create);
  const updateJob = useMutation(api.jobs.update);
  const removeJob = useMutation(api.jobs.remove);

  const [slug, setSlug] = useState(job?.slug ?? "");
  const [locale, setLocale] = useState<Locale>(
    (job?.locale as Locale) ?? routing.defaultLocale,
  );
  const [title, setTitle] = useState(job?.title ?? "");
  const [department, setDepartment] = useState(job?.department ?? "");
  const [location, setLocation] = useState(job?.location ?? "");
  const [employmentType, setEmploymentType] = useState(
    job?.employmentType || EMPLOYMENT_TYPES[0],
  );
  const [description, setDescription] = useState(job?.description ?? "");
  const [status, setStatus] = useState<Status>((job?.status as Status) ?? "DRAFT");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      const fields = {
        slug,
        locale,
        title,
        department,
        location,
        employmentType,
        description,
        status,
      };

      if (jobId) {
        await updateJob({ id: jobId, ...fields });
      } else {
        await createJob(fields);
      }
      router.push("/admin/jobs");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save the job posting.",
      );
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!jobId) return;
    if (!window.confirm("Delete this job posting? This cannot be undone.")) return;
    setBusy(true);
    try {
      await removeJob({ id: jobId });
      router.push("/admin/jobs");
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete the job posting.",
      );
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
      className="space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {jobId ? "Edit job posting" : "New job posting"}
          </h1>
          <StatusBadge status={status} />
        </div>
        <div className="flex items-center gap-2">
          {jobId && (
            <GhostButton onClick={onDelete} disabled={busy}>
              Delete
            </GhostButton>
          )}
          <GhostButton onClick={() => router.push("/admin/jobs")} disabled={busy}>
            Cancel
          </GhostButton>
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </PrimaryButton>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-soft bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <Panel title="Details">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Title">
            <TextInput
              value={title}
              required
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <Field label="Slug" hint="Used in the URL, e.g. field-agronomist">
            <TextInput
              value={slug}
              required
              onChange={(event) => setSlug(event.target.value)}
            />
          </Field>
          <Field label="Department">
            <TextInput
              value={department}
              required
              onChange={(event) => setDepartment(event.target.value)}
            />
          </Field>
          <Field label="Location">
            <TextInput
              value={location}
              required
              onChange={(event) => setLocation(event.target.value)}
            />
          </Field>
          <Field label="Employment type">
            <Select
              value={employmentType}
              onChange={(event) => setEmploymentType(event.target.value)}
            >
              {EMPLOYMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Locale">
            <LocaleSelect value={locale} onChange={(next) => setLocale(next as Locale)} />
          </Field>
          <Field label="Status">
            <Select
              value={status}
              onChange={(event) => setStatus(event.target.value as Status)}
            >
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </Select>
          </Field>
        </div>
      </Panel>

      <Panel title="Description">
        <RichTextEditor
          value={description}
          onChange={setDescription}
          placeholder="Role summary, responsibilities, requirements…"
        />
      </Panel>
    </form>
  );
}
