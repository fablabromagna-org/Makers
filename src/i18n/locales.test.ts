import { describe, expect, it } from "vitest"

import { en } from "@/i18n/locales/en"
import { it as italian } from "@/i18n/locales/it"

function keys(value: object, prefix = ""): string[] {
  return Object.entries(value).flatMap(([key, child]) =>
    typeof child === "object" && child !== null
      ? keys(child, `${prefix}${key}.`)
      : [`${prefix}${key}`]
  )
}

describe("translations", () => {
  it("have the same keys in Italian and English", () => {
    expect(keys(en).sort()).toEqual(keys(italian).sort())
  })

  it("have no empty strings", () => {
    for (const messages of [italian, en]) {
      const empty = keys(messages).filter(
        (key) =>
          key
            .split(".")
            .reduce<unknown>(
              (node, part) => (node as Record<string, unknown>)[part],
              messages
            ) === ""
      )
      expect(empty).toEqual([])
    }
  })
})
