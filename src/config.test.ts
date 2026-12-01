import { describe, expect, it } from "vitest"

import { ConfigError, parseConfig } from "@/config"

const MOCK_ENV = {
  VITE_API_MOCKS: "true",
  VITE_AUTH_PROVIDER: "mock",
}

const ENTRA_ENV = {
  VITE_API_MOCKS: "false",
  VITE_AUTH_PROVIDER: "entra",
  VITE_ENTRA_CLIENT_ID: "11111111-2222-3333-4444-555555555555",
  VITE_ENTRA_AUTHORITY: "https://fablabromagna.ciamlogin.com/",
  VITE_ENTRA_API_SCOPE:
    "api://66666666-7777-8888-9999-000000000000/access_as_user",
}

function configError(env: Record<string, unknown>): ConfigError {
  try {
    parseConfig(env)
  } catch (error) {
    if (error instanceof ConfigError) return error
    throw error
  }
  throw new Error("Expected parseConfig to throw a ConfigError")
}

describe("parseConfig", () => {
  it("parses the mock setup", () => {
    expect(parseConfig(MOCK_ENV)).toEqual({
      useMocks: true,
      auth: { provider: "mock" },
    })
  })

  it("parses the Entra setup", () => {
    expect(parseConfig(ENTRA_ENV)).toEqual({
      useMocks: false,
      auth: {
        provider: "entra",
        clientId: "11111111-2222-3333-4444-555555555555",
        authority: "https://fablabromagna.ciamlogin.com/",
        apiScope: "api://66666666-7777-8888-9999-000000000000/access_as_user",
      },
    })
  })

  it("trims whitespace and adds the trailing slash to the authority", () => {
    const config = parseConfig({
      ...ENTRA_ENV,
      VITE_API_MOCKS: " false ",
      VITE_ENTRA_AUTHORITY: "https://fablabromagna.ciamlogin.com",
    })
    expect(config.useMocks).toBe(false)
    expect(config.auth).toMatchObject({
      authority: "https://fablabromagna.ciamlogin.com/",
    })
  })

  it("ignores Entra variables when the mock provider is selected", () => {
    expect(
      parseConfig({ ...MOCK_ENV, VITE_ENTRA_CLIENT_ID: "not-a-guid" }).auth
    ).toEqual({ provider: "mock" })
  })

  it.each([
    ["VITE_API_MOCKS", undefined, /VITE_API_MOCKS is required/],
    ["VITE_API_MOCKS", "yes", /VITE_API_MOCKS must be "true" or "false"/],
    ["VITE_AUTH_PROVIDER", undefined, /VITE_AUTH_PROVIDER is required/],
    [
      "VITE_AUTH_PROVIDER",
      "google",
      /VITE_AUTH_PROVIDER must be "mock" or "entra"/,
    ],
  ])("rejects %s=%j", (name, value, message) => {
    expect(configError({ ...MOCK_ENV, [name]: value }).message).toMatch(message)
  })

  it.each([
    ["VITE_ENTRA_CLIENT_ID", "", /VITE_ENTRA_CLIENT_ID is required/],
    [
      "VITE_ENTRA_CLIENT_ID",
      "makers-spa",
      /VITE_ENTRA_CLIENT_ID must be a GUID/,
    ],
    [
      "VITE_ENTRA_AUTHORITY",
      "http://fablabromagna.ciamlogin.com/",
      /VITE_ENTRA_AUTHORITY must be an https URL/,
    ],
    [
      "VITE_ENTRA_AUTHORITY",
      "not a url",
      /VITE_ENTRA_AUTHORITY must be an https URL/,
    ],
    [
      "VITE_ENTRA_API_SCOPE",
      "access_as_user",
      /VITE_ENTRA_API_SCOPE must look like "api:\/\/<app-id>\/<scope>"/,
    ],
  ])("rejects Entra %s=%j", (name, value, message) => {
    expect(configError({ ...ENTRA_ENV, [name]: value }).message).toMatch(
      message
    )
  })

  it("reports every problem at once", () => {
    const error = configError({ VITE_AUTH_PROVIDER: "entra" })
    expect(error.problems).toEqual([
      "VITE_API_MOCKS is required",
      "VITE_ENTRA_CLIENT_ID is required",
      "VITE_ENTRA_AUTHORITY is required",
      "VITE_ENTRA_API_SCOPE is required",
    ])
  })
})
