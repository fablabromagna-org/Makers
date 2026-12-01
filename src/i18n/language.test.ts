import { describe, expect, it } from "vitest"

import { DEFAULT_LANGUAGE, pickLanguage } from "@/i18n/language"

describe("pickLanguage", () => {
  it("prefers the language the user chose before", () => {
    expect(pickLanguage("en", ["it-IT"])).toBe("en")
  })

  it("ignores a stored value that is not supported", () => {
    expect(pickLanguage("fr", ["en-GB"])).toBe("en")
  })

  it("uses the first supported browser language", () => {
    expect(pickLanguage(null, ["fr-FR", "en-US", "it-IT"])).toBe("en")
    expect(pickLanguage(null, ["de", "IT-ch"])).toBe("it")
  })

  it("falls back to Italian", () => {
    expect(DEFAULT_LANGUAGE).toBe("it")
    expect(pickLanguage(null, ["fr", "de"])).toBe("it")
    expect(pickLanguage(null, [])).toBe("it")
  })
})
