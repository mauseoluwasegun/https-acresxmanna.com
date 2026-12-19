"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { routing } from "@/i18n/routing";
import { MediaUpload } from "@/components/admin/MediaUpload";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { Save, Trash } from "lucide-react";
import {
  Alert,
  DangerButton,
  Field,
  GhostButton,
  LocaleSelect,
  PageHeader,
  Panel,
  PrimaryButton,
  Select,
  Spinner,
  StatusBadge,
  TextArea,
  TextInput,
} from "@/components/admin/ui";

type Locale = (typeof routing.locales)[number];
type Status = "DRAFT" | "PUBLISHED";

export function BlogForm({ id }: { id?: string }) {
  const postId = id as Id<"blogPosts"> | undefined;
  const existing = useQuery(api.blog.get, postId ? { id: postId } : "skip");

  if (postId && existing === undefined) {
    return <p className="text-sm text-slate-500">Loading post…</p>;
  }

  if (postId && existing === null) {
    return <p className="text-sm text-slate-500">This post no longer exists.</p>;
  }

  return <BlogFormFields postId={postId} post={existing ?? null} />;
}

function BlogFormFields({
  postId,
  post,
}: {
  postId?: Id<"blogPosts">;
  post: Doc<"blogPosts"> | null;
}) {
  const router = useRouter();
  const createPost = useMutation(api.blog.create);
  const updatePost = useMutation(api.blog.update);
  const removePost = useMutation(api.blog.remove);

  const [slug, setSlug] = useState(post?.slug ?? "");
  const [locale, setLocale] = useState<Locale>(
    (post?.locale as Locale) ?? routing.defaultLocale,
  );
  const [title, setTitle] = useState(post?.title ?? "");
  const [excerpt, setExcerpt] = useState(post?.excerpt ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [coverImage, setCoverImage] = useState<Id<"_storage"> | undefined>(
    post?.coverImage,
  );
  const [category, setCategory] = useState(post?.category ?? "");
  const [tags, setTags] = useState(post ? post.tags.join(", ") : "");
  const [author, setAuthor] = useState(post?.author ?? "");
  const [publishedAt, setPublishedAt] = useState<number | undefined>(
    post?.publishedAt,
  );
  const [status, setStatus] = useState<Status>((post?.status as Status) ?? "DRAFT");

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
        excerpt,
        content,
        coverImage,
        category,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        author,
        status,
        publishedAt,
      };

      if (postId) {
        await updatePost({ id: postId, ...fields });
      } else {
        await createPost(fields);
      }
      router.push("/admin/blog");
      router.refresh();
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Could not save the post.",
      );
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!postId) return;
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setBusy(true);
    try {
      await removePost({ id: postId });
      router.push("/admin/blog");
      router.refresh();
    } catch (deleteError) {
      setError(
        deleteError instanceof Error ? deleteError.message : "Could not delete the post.",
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
      <PageHeader
        title={postId ? "Edit post" : "New post"}
        badge={<StatusBadge status={status} />}
        actions={
          <>
            {postId && (
              <DangerButton onClick={onDelete} disabled={busy}>
                <Trash className="size-4" strokeWidth={2} />
                Delete
              </DangerButton>
            )}
            <GhostButton onClick={() => router.push("/admin/blog")} disabled={busy}>
              Cancel
            </GhostButton>
            <PrimaryButton type="submit" disabled={busy}>
              {busy ? <Spinner /> : <Save className="size-4" strokeWidth={2.5} />}
              {busy ? "Saving…" : "Save"}
            </PrimaryButton>
          </>
        }
      />

      {error && <Alert tone="error">{error}</Alert>}

      <Panel title="Details">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Title">
            <TextInput
              value={title}
              required
              onChange={(event) => setTitle(event.target.value)}
            />
          </Field>
          <Field label="Slug" hint="Used in the URL, e.g. harvest-season-2026">
            <TextInput
              value={slug}
              required
              onChange={(event) => setSlug(event.target.value)}
            />
          </Field>
          <Field label="Author">
            <TextInput
              value={author}
              required
              onChange={(event) => setAuthor(event.target.value)}
            />
          </Field>
          <Field label="Category">
            <TextInput
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
          </Field>
          <Field label="Tags" hint="Comma separated">
            <TextInput value={tags} onChange={(event) => setTags(event.target.value)} />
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

      <Panel title="Cover image">
        <MediaUpload
          storageId={coverImage}
          onUploaded={(storageId) => setCoverImage(storageId)}
          label={coverImage ? "Replace image" : "Upload image"}
        />
        {coverImage && (
          <div className="mt-3">
            <GhostButton onClick={() => setCoverImage(undefined)}>Remove image</GhostButton>
          </div>
        )}
      </Panel>

      <Panel title="Summary">
        <Field label="Excerpt" hint="Shown on the blog listing and in previews">
          <TextArea
            value={excerpt}
            onChange={(event) => setExcerpt(event.target.value)}
          />
        </Field>
      </Panel>

      <Panel title="Content">
        <RichTextEditor
          value={content}
          onChange={setContent}
          placeholder="Write the post…"
        />
      </Panel>
    </form>
  );
}
