import { describe, expect, it } from "vitest"

import { createAuthClient } from "@/features/auth/auth-client"
import { db, DEMO_USER } from "@/mocks/db"

describe("createAuthClient", () => {
  it("uses the mock client with VITE_AUTH_PROVIDER=mock", async () => {
    const client = await createAuthClient({
      useMocks: true,
      auth: { provider: "mock" },
    })

    await client.signIn({ provider: "google", returnTo: "/" })
    expect(db.sessionUserId).toBe(DEMO_USER.id)

    await client.signOut()
    expect(db.sessionUserId).toBeNull()
  })

  it("uses MSAL with VITE_AUTH_PROVIDER=entra", async () => {
    const client = await createAuthClient({
      useMocks: false,
      auth: {
        provider: "entra",
        clientId: "11111111-2222-3333-4444-555555555555",
        authority: "https://fablabromagna.ciamlogin.com/",
        apiScope: "api://66666666-7777-8888-9999-000000000000/access_as_user",
      },
    })
    // No account in the session: no token, and no network call.
    expect(await client.getAccessToken()).toBeNull()
  })
})
