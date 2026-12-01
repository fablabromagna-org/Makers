import { describe, expect, it } from "vitest"

import type { User } from "@/lib/api-types"
import { db, DEMO_USER } from "@/mocks/db"

function post(path: string, body?: object) {
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

describe("POST /api/v1/auth/mock-sign-in (mock only)", () => {
  it.each(["email", "google", "apple"])(
    "signs in as the demo user with %s",
    async (provider) => {
      const response = await post("/api/v1/auth/mock-sign-in", {
        provider,
        signUp: false,
      })

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        id: DEMO_USER.id,
        privacyConsentRequired: false,
      })
      expect(db.sessionUserId).toBe(DEMO_USER.id)
    }
  )

  it("creates a new member who still has to accept the privacy policy", async () => {
    const response = await post("/api/v1/auth/mock-sign-in", {
      provider: "email",
      signUp: true,
    })

    expect(response.status).toBe(201)
    const user = (await response.json()) as User
    expect(user.id).not.toBe(DEMO_USER.id)
    expect(user.privacyConsentRequired).toBe(true)
    expect(db.sessionUserId).toBe(user.id)
  })
})

describe("POST /api/v1/me/privacy-consent", () => {
  it("requires a session", async () => {
    expect((await post("/api/v1/me/privacy-consent")).status).toBe(401)
  })

  it("records when the privacy policy was accepted", async () => {
    await post("/api/v1/auth/mock-sign-in", { provider: "email", signUp: true })

    const response = await post("/api/v1/me/privacy-consent")

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      privacyConsentRequired: false,
    })
    const member = db.users.find((u) => u.id === db.sessionUserId)
    expect(member?.privacyPolicyAcceptedAt).toEqual(expect.any(String))
  })
})
