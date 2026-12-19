import { localeName } from "./translation";

/**
 * Minimal Google Gemini client used by `convex/translate.ts`.
 *
 * A single-shot text-to-JSON call is all this feature needs, so there is no
 * agent framework here on purpose: the CMS translates a fixed set of fields
 * once per target locale when the admin publishes.
 */

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";

type GeminiPart = { text?: string; thought?: boolean };
type GeminiResponse = {
  candidates?: { content?: { parts?: GeminiPart[] } }[];
};

export type TranslatableFields = Record<string, unknown>;

function buildPrompt(
  sourceLocale: string,
  targetLocale: string,
  fields: TranslatableFields,
): string {
  return [
    "You are a professional localisation translator for AcresxManna, an African agro-processing and food manufacturing company.",
    `Translate the JSON object below from ${localeName(sourceLocale)} into ${localeName(targetLocale)}.`,
    "",
    "Rules:",
    "- Return ONLY a JSON object with exactly the same keys and the same value shapes as the input.",
    "- Translate every human-readable string, including strings inside arrays.",
    "- Never translate brand or product names (AcresxManna, Cresx Manna), URLs, email addresses, phone numbers, or proper nouns.",
    "- If a value contains HTML, keep every tag and attribute byte-for-byte identical and translate only the visible text between tags.",
    "- Preserve numbers, currencies, units and measurements exactly.",
    "- Use a natural, professional tone. Do not add, remove or summarise content.",
    "",
    "JSON:",
    JSON.stringify(fields, null, 2),
  ].join("\n");
}

/**
 * Translates one bag of fields with a single Gemini call. Throws on any
 * failure so the caller can log it and continue with the remaining locales.
 */
export async function translateFields(params: {
  sourceLocale: string;
  targetLocale: string;
  fields: TranslatableFields;
}): Promise<TranslatableFields> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set on this Convex deployment — run `npx convex env set GEMINI_API_KEY <key>`.",
    );
  }
  const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";

  const response = await fetch(
    `${ENDPOINT}/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: buildPrompt(
                  params.sourceLocale,
                  params.targetLocale,
                  params.fields,
                ),
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Gemini request failed (${response.status}): ${detail.slice(0, 300)}`,
    );
  }

  const data = (await response.json()) as GeminiResponse;
  const text =
    data.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("") ?? "";

  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();

  const parsed: unknown = JSON.parse(cleaned);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Gemini did not return a JSON object.");
  }
  return parsed as TranslatableFields;
}
