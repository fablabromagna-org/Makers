import { describe, expect, it } from "vitest"

import { createAuthClient } from "@/features/auth/auth-client"
import { db, DEMO_USER } from "@/mocks/db"

describe("createAuthClient", () => {
  it("uses the mock client with VITE_AUTH_PROVIDER=mock", async () => {
    const client = createAuthClient({
      useMocks: true,
      auth: { provider: "mock" },
    })

    await client.signIn({ provider: "google", returnTo: "/" })
    expect(db.sessionUserId).toBe(DEMO_USER.id)

    await client.signOut()
    expect(db.sessionUserId).toBeNull()
  })

  it("fails clearly while the Entra client is not implemented", () => {
    expect(() =>
      createAuthClient({
        useMocks: false,
        auth: {
          provider: "entra",
          clientId: "11111111-2222-3333-4444-555555555555",
          authority: "https://fablabromagna.ciamlogin.com/",
          apiScope: "api://66666666-7777-8888-9999-000000000000/access_as_user",
        },
      })
    ).toThrow("The Entra auth client is not implemented yet.")
  })
})
