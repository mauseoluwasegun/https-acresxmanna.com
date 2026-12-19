/**
 * Locale helpers shared by the translation pipeline. `ALL_LOCALES` mirrors the
 * `localeValidator` union in `convex/schema.ts` and `i18n/routing.ts` — keep the
 * three in step when a language is added.
 */
export const ALL_LOCALES = [
  "en",
  "fr",
  "tw",
  "es",
  "ru",
  "pt",
  "de",
  "it",
  "ar",
  "zh-CN",
  "nl",
] as const;

export type Locale = (typeof ALL_LOCALES)[number];

/** English names handed to the translation model. */
const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  fr: "French",
  tw: "Twi (Akan, Ghana)",
  es: "Spanish",
  ru: "Russian",
  pt: "Portuguese",
  de: "German",
  it: "Italian",
  ar: "Arabic",
  "zh-CN": "Simplified Chinese",
  nl: "Dutch",
};

export function localeName(locale: string): string {
  return LOCALE_NAMES[locale as Locale] ?? locale;
}

/**
 * Stable, language-independent key derived from a human label. Used to group
 * job postings by team no matter which language the label is written in.
 */
export function slugify(value: string): string {
  const slug = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  // Labels written entirely in a non-Latin script slugify to "", which would
  // collapse every such team into one group — fall back to the raw label.
  return slug || value.trim().toLowerCase() || "team";
}
