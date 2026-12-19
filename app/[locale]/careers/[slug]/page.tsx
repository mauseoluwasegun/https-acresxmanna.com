import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Link, routing } from "@/i18n/routing";
import { SectionContainer } from "@/components/layout/SectionContainer";
import { PatternDivider } from "@/components/animations/PatternDivider";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { ApplicationForm } from "@/components/forms/ApplicationForm";
import { api } from "@/convex/_generated/api";
import { fetchPublic } from "@/lib/convex-public";
import { sanitizeRichText } from "@/lib/sanitize-html";

type Locale = (typeof routing.locales)[number];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const job = await fetchPublic(api.jobs.getPublished, {
    slug,
    locale: locale as Locale,
  });

  if (!job) return {};

  return {
    title: job.title,
    description: `${job.title} — ${job.department}, ${job.location}.`,
  };
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const t = await getTranslations("pages.careers");
  const job = await fetchPublic(api.jobs.getPublished, {
    slug,
    locale: locale as Locale,
  });

  if (!job) notFound();

  const description = sanitizeRichText(job.description);

  return (
    <main id="main" className="pt-32 pb-24">
      <SectionContainer size="default">
        <Link
          href="/careers"
          className="font-sans text-sm font-bold uppercase tracking-[0.08em] text-terracotta-600 hover:text-terracotta-700"
        >
          ← {t("backToCareers")}
        </Link>

        <Eyebrow className="mt-8 mb-5">{job.department}</Eyebrow>
        <h1 className="font-display text-display-2 font-black text-charcoal-900">
          {job.title}
        </h1>

        <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-2 font-sans text-body-md text-charcoal-700">
          <div className="flex gap-2">
            <dt className="font-bold">{t("locationLabel")}:</dt>
            <dd>{job.location}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="font-bold">{t("employmentTypeLabel")}:</dt>
            <dd>{job.employmentType}</dd>
          </div>
        </dl>

        <div
          className="mt-10 max-w-3xl font-sans text-body-md leading-relaxed text-charcoal-700 [&_a]:text-terracotta-600 [&_a]:underline [&_blockquote]:border-s-4 [&_blockquote]:border-cream-200 [&_blockquote]:ps-4 [&_blockquote]:italic [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-heading-1 [&_h2]:font-bold [&_h2]:text-charcoal-900 [&_h3]:mt-6 [&_h3]:font-display [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-charcoal-900 [&_li]:ms-5 [&_ol]:my-4 [&_ol]:list-decimal [&_p]:my-4 [&_ul]:my-4 [&_ul]:list-disc"
          dangerouslySetInnerHTML={{ __html: description }}
        />
      </SectionContainer>

      <div className="my-20">
        <PatternDivider pattern="kente" thickness="medium" />
      </div>

      <SectionContainer size="default">
        <div className="rounded-3xl border border-cream-200 bg-white p-7 shadow-card">
          <h2 className="font-display text-heading-1 font-bold text-charcoal-900">
            {t("applyHeading")}
          </h2>
          <p className="mt-3 font-sans text-body-md text-charcoal-700">
            {t("applyIntro")}
          </p>
          <div className="mt-7">
            <ApplicationForm jobTitle={job.title} jobSlug={job.slug} />
          </div>
        </div>
      </SectionContainer>
    </main>
  );
}
