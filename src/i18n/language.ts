export const LANGUAGES = ["it", "en"] as const
export type Language = (typeof LANGUAGES)[number]

export const DEFAULT_LANGUAGE: Language = "it"
export const LANGUAGE_STORAGE_KEY = "makers-language"

/** Each language is named in itself, so users can find their own. */
export const LANGUAGE_NAMES: Record<Language, string> = {
  it: "Italiano",
  en: "English",
}

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.includes(value as Language)

/**
 * Initial UI language: the user's previous choice, otherwise the first
 * supported browser language, otherwise Italian.
 */
export function pickLanguage(
  stored: string | null,
  browserLanguages: readonly string[]
): Language {
  if (isLanguage(stored)) return stored
  for (const tag of browserLanguages) {
    const base = tag.split("-")[0].toLowerCase()
    if (isLanguage(base)) return base
  }
  return DEFAULT_LANGUAGE
}
