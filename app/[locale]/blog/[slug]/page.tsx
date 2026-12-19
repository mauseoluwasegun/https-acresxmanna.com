import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link, routing } from "@/i18n/routing";
import { SectionContainer } from "@/components/layout/SectionContainer";
import { PatternDivider } from "@/components/animations/PatternDivider";
import { api } from "@/convex/_generated/api";
import { fetchPublic } from "@/lib/convex-public";
import { sanitizeRichText } from "@/lib/sanitize-html";

type Locale = (typeof routing.locales)[number];

function formatDate(value: number | undefined, locale: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const post = await fetchPublic(api.blog.getPublished, {
    slug,
    locale: locale as Locale,
  });

  if (!post) return {};

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      images: post.coverImageUrl ? [post.coverImageUrl] : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const t = await getTranslations("pages.blog");
  const post = await fetchPublic(api.blog.getPublished, {
    slug,
    locale: locale as Locale,
  });

  if (!post) notFound();

  const content = sanitizeRichText(post.content);

  return (
    <main id="main" className="pt-32 pb-24">
      <SectionContainer size="default">
        <Link
          href="/blog"
          className="font-sans text-sm font-bold uppercase tracking-[0.08em] text-terracotta-600 hover:text-terracotta-700"
        >
          ← {t("backToBlog")}
        </Link>

        {post.category && (
          <span className="mt-8 block">
            <span className="inline-block rounded-full bg-purple-700/10 px-3 py-1 font-sans text-xs font-bold uppercase tracking-[0.08em] text-purple-700">
              {post.category}
            </span>
          </span>
        )}

        <h1 className="mt-5 font-display text-display-2 font-black text-charcoal-900">
          {post.title}
        </h1>

        <p className="mt-5 font-sans text-sm text-charcoal-700">
          {t("byAuthor", { author: post.author })} ·{" "}
          {formatDate(post.publishedAt, locale)}
        </p>
      </SectionContainer>

      {post.coverImageUrl && (
        <SectionContainer size="default" className="mt-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.coverImageUrl}
            alt=""
            className="w-full rounded-3xl border border-cream-200 object-cover shadow-card"
          />
        </SectionContainer>
      )}

      <div className="my-16">
        <PatternDivider pattern="kente" thickness="medium" />
      </div>

      <SectionContainer size="default">
        <article
          className="font-sans text-body-md leading-relaxed text-charcoal-700 [&_a]:text-terracotta-600 [&_a]:underline [&_blockquote]:border-s-4 [&_blockquote]:border-cream-200 [&_blockquote]:ps-4 [&_blockquote]:italic [&_code]:rounded [&_code]:bg-cream-50 [&_code]:px-1.5 [&_code]:py-0.5 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-display-2 [&_h2]:text-charcoal-900 [&_h3]:mt-8 [&_h3]:font-display [&_h3]:text-heading-1 [&_h3]:text-charcoal-900 [&_li]:ms-5 [&_ol]:my-4 [&_ol]:list-decimal [&_p]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-soft [&_pre]:bg-charcoal-900 [&_pre]:p-4 [&_pre]:text-cream-50 [&_ul]:my-4 [&_ul]:list-disc"
          dangerouslySetInnerHTML={{ __html: content }}
        />

        {post.tags.length > 0 && (
          <ul className="mt-12 flex flex-wrap gap-2 border-t border-cream-200 pt-6">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="rounded-full border border-cream-200 bg-white px-3 py-1.5 font-sans text-xs font-semibold text-charcoal-700 hover:border-terracotta-500 hover:text-terracotta-600"
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-12">
          <Link
            href="/blog"
            className="font-sans text-sm font-bold uppercase tracking-[0.08em] text-terracotta-600 hover:text-terracotta-700"
          >
            ← {t("backToBlog")}
          </Link>
        </div>
      </SectionContainer>
    </main>
  );
}
