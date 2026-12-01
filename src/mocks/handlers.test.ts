import { describe, expect, it } from "vitest"

import { db } from "@/mocks/db"

const NEW_USER = {
  firstName: "Giulia",
  lastName: "Bianchi",
  email: "giulia@makers.test",
  password: "testpass1",
}

function register(body: object) {
  return fetch("/api/v1/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
}

describe("POST /api/v1/auth/register", () => {
  it("rejects a sign-up without privacy policy consent", async () => {
    const response = await register(NEW_USER)

    expect(response.status).toBe(422)
    expect(await response.json()).toMatchObject({
      error: "privacy_policy_required",
    })
    expect(db.users.map((u) => u.email)).not.toContain(NEW_USER.email)
  })

  it("records when the privacy policy was accepted", async () => {
    const response = await register({
      ...NEW_USER,
      privacyPolicyAccepted: true,
    })

    expect(response.status).toBe(201)
    const user = db.users.find((u) => u.email === NEW_USER.email)
    expect(user?.privacyPolicyAcceptedAt).toEqual(expect.any(String))
  })
})
