import { getTranslations } from "next-intl/server";
import { Link, routing } from "@/i18n/routing";
import { SectionContainer } from "@/components/layout/SectionContainer";
import { PatternDivider } from "@/components/animations/PatternDivider";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Button } from "@/components/ui/Button";
import { api } from "@/convex/_generated/api";
import { fetchPublic } from "@/lib/convex-public";

type Locale = (typeof routing.locales)[number];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pages.blog" });

  return {
    title: t("metadataTitle"),
    description: t("metadataDescription"),
  };
}

function formatDate(value: number | undefined, locale: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

export default async function BlogPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; tag?: string }>;
}) {
  const { locale } = await params;
  const { category, tag } = await searchParams;
  const t = await getTranslations("pages.blog");

  const all =
    (await fetchPublic(api.blog.listPublished, { locale: locale as Locale })) ?? [];

  const categories = Array.from(
    new Set(all.map((post) => post.category).filter(Boolean)),
  );

  const posts = all.filter((post) => {
    const matchesCategory = category
      ? post.category.toLowerCase() === category.toLowerCase()
      : true;
    const matchesTag = tag
      ? post.tags.some((postTag) => postTag.toLowerCase() === tag.toLowerCase())
      : true;
    return matchesCategory && matchesTag;
  });

  return (
    <main id="main" className="pt-32 pb-24">
      <SectionContainer size="wide" className="text-center">
        <Eyebrow className="mb-5">{t("eyebrow")}</Eyebrow>
        <h1 className="font-display font-black text-display-1 text-balance mx-auto max-w-5xl">
          {t("heading")}
        </h1>
        <p className="mt-8 font-sans text-body-lg text-charcoal-700 max-w-2xl mx-auto leading-relaxed">
          {t("intro")}
        </p>
      </SectionContainer>

      <div className="my-20">
        <PatternDivider pattern="bogolan" thickness="medium" />
      </div>

      <SectionContainer size="wide">
        {categories.length > 0 && (
          <div className="mb-10 flex flex-wrap justify-center gap-3">
            <Link
              href="/blog"
              className={`rounded-full border px-4 py-2 font-sans text-sm font-semibold transition-colors ${
                category
                  ? "border-purple-700/20 bg-white text-purple-700 hover:border-purple-700/40"
                  : "border-purple-700 bg-purple-700 text-white"
              }`}
            >
              {t("allCategories")}
            </Link>
            {categories.map((name) => {
              const active =
                category?.toLowerCase() === name.toLowerCase();
              return (
                <Link
                  key={name}
                  href={`/blog?category=${encodeURIComponent(name)}`}
                  className={`rounded-full border px-4 py-2 font-sans text-sm font-semibold transition-colors ${
                    active
                      ? "border-purple-700 bg-purple-700 text-white"
                      : "border-purple-700/20 bg-white text-purple-700 hover:border-purple-700/40"
                  }`}
                >
                  {name}
                </Link>
              );
            })}
          </div>
        )}

        {posts.length === 0 ? (
          <div className="rounded-3xl border border-cream-200 bg-white p-8 text-center shadow-card">
            <Eyebrow className="mb-4">{t("emptyEyebrow")}</Eyebrow>
            <p className="font-sans text-body-lg text-charcoal-700">
              {t("emptyText")}
            </p>
            <Button href="/contact" variant="primary" size="lg" className="mt-6">
              {t("cta")}
            </Button>
          </div>
        ) : (
          <ul className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <li key={post._id}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-card transition-shadow hover:shadow-card-hover"
                >
                  {post.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.coverImageUrl}
                      alt=""
                      loading="lazy"
                      className="h-48 w-full object-cover"
                    />
                  ) : (
                    <div className="h-48 w-full bg-gradient-to-br from-purple-700 to-[#3F346E]" />
                  )}

                  <div className="flex flex-1 flex-col p-6">
                    {post.category && (
                      <span className="mb-3 self-start rounded-full bg-purple-700/10 px-3 py-1 font-sans text-xs font-bold uppercase tracking-[0.08em] text-purple-700">
                        {post.category}
                      </span>
                    )}
                    <h2 className="font-display text-heading-1 font-bold text-charcoal-900">
                      {post.title}
                    </h2>
                    <p className="mt-3 flex-1 font-sans text-body-md leading-relaxed text-charcoal-700">
                      {post.excerpt}
                    </p>
                    <div className="mt-5 flex items-center justify-between font-sans text-sm text-charcoal-700">
                      <span>{formatDate(post.publishedAt, locale)}</span>
                      <span className="font-bold uppercase tracking-[0.08em] text-terracotta-600 group-hover:text-terracotta-700">
                        {t("readMore")} →
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SectionContainer>
    </main>
  );
}
