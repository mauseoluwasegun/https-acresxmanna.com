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
  const t = await getTranslations({ locale, namespace: "pages.careers" });

  return {
    title: t("metadataTitle"),
    description: t("metadataDescription"),
  };
}

export default async function CareersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("pages.careers");
  const jobs =
    (await fetchPublic(api.jobs.listPublished, { locale: locale as Locale })) ?? [];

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
        {jobs.length === 0 ? (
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
          <ul className="grid gap-6 md:grid-cols-2">
            {jobs.map((job) => (
              <li key={job._id}>
                <Link
                  href={`/careers/${job.slug}`}
                  className="group flex h-full flex-col rounded-3xl border border-cream-200 bg-white p-7 shadow-card transition-shadow hover:shadow-card-hover"
                >
                  <h2 className="font-display text-heading-1 font-bold text-charcoal-900">
                    {job.title}
                  </h2>
                  <dl className="mt-4 space-y-1 font-sans text-body-md text-charcoal-700">
                    <div className="flex gap-2">
                      <dt className="font-bold">{t("departmentLabel")}:</dt>
                      <dd>{job.department}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-bold">{t("locationLabel")}:</dt>
                      <dd>{job.location}</dd>
                    </div>
                    <div className="flex gap-2">
                      <dt className="font-bold">{t("employmentTypeLabel")}:</dt>
                      <dd>{job.employmentType}</dd>
                    </div>
                  </dl>
                  <span className="mt-6 inline-block font-sans text-sm font-bold uppercase tracking-[0.08em] text-terracotta-600 group-hover:text-terracotta-700">
                    {t("viewRole")} →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SectionContainer>
    </main>
  );
}
