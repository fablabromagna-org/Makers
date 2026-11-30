import { describe, expect, it } from "vitest"

import {
  locationToUrl,
  safeRedirect,
  withRedirect,
} from "@/features/auth/redirect"

describe("locationToUrl", () => {
  it("keeps path, query string and hash", () => {
    expect(
      locationToUrl({ pathname: "/eventi", search: "?tab=1", hash: "#top" })
    ).toBe("/eventi?tab=1#top")
  })
})

describe("withRedirect", () => {
  it("encodes the destination in the redirect param", () => {
    expect(withRedirect("/login", "/eventi?tab=1#top")).toBe(
      "/login?redirect=%2Feventi%3Ftab%3D1%23top"
    )
  })

  it.each([null, "", "/"])("omits the param for %j", (destination) => {
    expect(withRedirect("/login", destination)).toBe("/login")
  })
})

describe("safeRedirect", () => {
  it("accepts in-app paths", () => {
    expect(safeRedirect("/eventi?tab=1#top")).toBe("/eventi?tab=1#top")
  })

  it.each([
    null,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "eventi",
  ])("falls back to / for %j", (value) => {
    expect(safeRedirect(value)).toBe("/")
  })
})
