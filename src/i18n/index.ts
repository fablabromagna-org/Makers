import i18n from "i18next"
import { initReactI18next } from "react-i18next"

import {
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  LANGUAGES,
  pickLanguage,
  type Language,
} from "@/i18n/language"
import { en } from "@/i18n/locales/en"
import { it } from "@/i18n/locales/it"

function storedLanguage() {
  try {
    return localStorage.getItem(LANGUAGE_STORAGE_KEY)
  } catch {
    return null
  }
}

void i18n.use(initReactI18next).init({
  resources: { it: { translation: it }, en: { translation: en } },
  lng: pickLanguage(storedLanguage(), navigator.languages ?? []),
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES,
  // React already escapes rendered values.
  interpolation: { escapeValue: false },
  initAsync: false,
})

const syncDocumentLanguage = (language: string) => {
  document.documentElement.lang = language
}
syncDocumentLanguage(i18n.language)
i18n.on("languageChanged", syncDocumentLanguage)

/** Switches the UI language and remembers it for the next visits. */
export async function setLanguage(language: Language) {
  await i18n.changeLanguage(language)
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Storage may be blocked: the choice then lasts for this visit only.
  }
}

export { i18n }
