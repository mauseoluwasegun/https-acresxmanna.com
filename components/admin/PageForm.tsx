"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { routing } from "@/i18n/routing";
import {
  Field,
  GhostButton,
  LocaleSelect,
  Panel,
  PrimaryButton,
  Select,
  StatusBadge,
  TextArea,
  TextInput,
} from "@/components/admin/ui";

type Locale = (typeof routing.locales)[number];
type Status = "DRAFT" | "PUBLISHED";
type Section = { heading: string; body: string };

const EMPTY_SECTION: Section = { heading: "", body: "" };

export function PageForm({ id }: { id?: string }) {
  const pageId = id as Id<"pages"> | undefined;
  const existing = useQuery(api.pages.get, pageId ? { id: pageId } : "skip");

  if (pageId && existing === undefined) {
    return <p className="text-sm text-slate-500">Loading page…</p>;
  }

  if (pageId && existing === null) {
    return <p className="text-sm text-slate-500">This page no longer exists.</p>;
  }

  return <PageFormFields pageId={pageId} page={existing ?? null} />;
}

function PageFormFields({
  pageId,
  page,
}: {
  pageId?: Id<"pages">;
  page: Doc<"pages"> | null;
}) {
  const router = useRouter();
  const createPage = useMutation(api.pages.create);
  const updatePage = useMutation(api.pages.update);
  const removePage = useMutation(api.pages.remove);

  const [slug, setSlug] = useState(page?.slug ?? "");
  const [locale, setLocale] = useState<Locale>(
    (page?.locale as Locale) ?? routing.defaultLocale,
  );
  const [title, setTitle] = useState(page?.title ?? "");
  const [status, setStatus] = useState<Status>((page?.status as Status) ?? "DRAFT");
  const [sections, setSections] = useState<Section[]>(
    page && page.sections.length ? page.sections : [{ ...EMPTY_SECTION }],
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateSection(index: number, patch: Partial<Section>) {
    setSections((current) =>
      current.map((section, i) => (i === index ? { ...section, ...patch } : section)),
    );
  }

  function removeSection(index: number) {
    setSections((current) => current.filter((_, i) => i !== index));
  }

  async function onSubmit() {
    setBusy(true);
    setError(null);
    try {
      const cleaned = sections.filter(
        (section) => section.heading.trim() || section.body.trim(),
      );
      const fields = { slug, locale, title, sections: cleaned, status };

      if (pageId) {
        await updatePage({ id: pageId, ...fields });
      } else {
        await createPage(fields);
      }
      router.push("/admin/pages");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Could not save the page.",
      );
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!pageId) return;
    if (!window.confirm("Delete this page? This cannot be undone.")) return;
    setBusy(true);
    try {
      await removePage({ id: pageId });
      router.push("/admin/pages");
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : "Could not delete the page.",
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
            {pageId ? "Edit page" : "New page"}
          </h1>
          <StatusBadge status={status} />
        </div>
        <div className="flex items-center gap-2">
          {pageId && (
            <GhostButton onClick={onDelete} disabled={busy}>
              Delete
            </GhostButton>
          )}
          <GhostButton onClick={() => router.push("/admin/pages")} disabled={busy}>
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
          <Field label="Slug" hint="Used in the URL, e.g. about-us">
            <TextInput
              value={slug}
              required
              onChange={(event) => setSlug(event.target.value)}
            />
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

      <Panel
        title="Sections"
        description="Each section renders as a heading and body block on the page."
        actions={
          <GhostButton
            onClick={() => setSections((current) => [...current, { ...EMPTY_SECTION }])}
          >
            Add section
          </GhostButton>
        }
      >
        <div className="space-y-5">
          {sections.map((section, index) => (
            <div
              key={index}
              className="rounded-soft border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="grid gap-4">
                <Field label="Heading">
                  <TextInput
                    value={section.heading}
                    onChange={(event) =>
                      updateSection(index, { heading: event.target.value })
                    }
                  />
                </Field>
                <Field label="Body">
                  <TextArea
                    value={section.body}
                    onChange={(event) =>
                      updateSection(index, { body: event.target.value })
                    }
                  />
                </Field>
              </div>
              <div className="mt-3 text-end">
                <GhostButton
                  onClick={() => removeSection(index)}
                  disabled={sections.length === 1}
                >
                  Remove
                </GhostButton>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </form>
  );
}
