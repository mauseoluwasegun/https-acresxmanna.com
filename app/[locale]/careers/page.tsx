import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SectionContainer } from "@/components/layout/SectionContainer";
import { PatternDivider } from "@/components/animations/PatternDivider";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Button } from "@/components/ui/Button";
import { CareersExplorer } from "@/components/careers/CareersExplorer";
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

  // Roles are grouped by a language-independent key so every locale lists the
  // same teams in the same order, while the label itself stays translated.
  const roles = jobs.map((job) => ({
    id: job._id,
    slug: job.slug,
    title: job.title,
    team: job.department,
    teamKey: job.departmentKey ?? job.department,
    location: job.location,
    employmentType: job.employmentType,
  }));

  return (
    <main id="main" className="pt-32 pb-24">
      <SectionContainer size="wide">
        <Eyebrow className="mb-5">{t("eyebrow")}</Eyebrow>
        <h1 className="font-display font-black text-display-1 text-balance max-w-5xl">
          {t("heading")}
        </h1>
        <p className="mt-8 font-sans text-body-lg text-charcoal-700 max-w-2xl leading-relaxed">
          {t("intro")}
        </p>
      </SectionContainer>

      <div className="my-20">
        <PatternDivider pattern="bogolan" thickness="medium" />
      </div>

      <SectionContainer size="wide">
        {roles.length === 0 ? (
          <div className="rounded-3xl border border-cream-100 bg-white p-8 text-center">
            <Eyebrow className="mb-4">{t("emptyEyebrow")}</Eyebrow>
            <p className="font-sans text-body-lg text-charcoal-700">
              {t("emptyText")}
            </p>
            <Button href="/contact" variant="primary" size="lg" className="mt-6">
              {t("cta")}
            </Button>
          </div>
        ) : (
          <CareersExplorer roles={roles} />
        )}
      </SectionContainer>
    </main>
  );
}
