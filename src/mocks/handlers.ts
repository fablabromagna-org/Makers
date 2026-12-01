import { delay as mswDelay, http, HttpResponse } from "msw"

import type {
  ApiErrorBody,
  CheckinCodeRequest,
  CheckinStatus,
  MockSignInRequest,
} from "@/lib/api-types"
import {
  currentUser,
  db,
  DEMO_USER,
  MOCK_CODES,
  persist,
  toPublicUser,
  type MockUser,
} from "@/mocks/db"

/** Simulated network latency; skipped in tests to keep them fast. */
const delay = (ms: number) =>
  import.meta.env.MODE === "test" ? Promise.resolve() : mswDelay(ms)

const error = (status: number, code: string, message: string) =>
  HttpResponse.json<ApiErrorBody>({ error: code, message }, { status })

const unauthorized = () =>
  error(401, "unauthorized", "Sessione scaduta. Accedi di nuovo.")

type TokenClaims = {
  oid?: string
  given_name?: string
  family_name?: string
  email?: string
  preferred_username?: string
}

function decodeClaims(token: string): TokenClaims | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    return JSON.parse(atob(payload)) as TokenClaims
  } catch {
    return null
  }
}

/**
 * The signed-in member: from the bearer token (Entra) or the mock session.
 * Like the real backend, the member is upserted from the token claims
 * (created on first use, name and email refreshed on every request). The mock trusts the token without checking its signature: the
 * real backend must validate it (issuer, audience, signature, expiry).
 */
function requestMember(request: Request): MockUser | undefined {
  const header = request.headers.get("Authorization")
  if (!header?.startsWith("Bearer ")) return currentUser()

  const claims = decodeClaims(header.slice("Bearer ".length))
  if (!claims?.oid) return undefined
  let member = db.users.find((u) => u.id === claims.oid)
  if (!member) {
    member = {
      id: claims.oid,
      firstName: "Maker",
      lastName: "",
      email: "",
      privacyPolicyAcceptedAt: null,
    }
    db.users.push(member)
  }
  // Upsert: the identity provider owns name and email.
  member.firstName = claims.given_name ?? member.firstName
  member.lastName = claims.family_name ?? member.lastName
  member.email = claims.email ?? claims.preferred_username ?? member.email
  persist()
  return member
}

const isValidCodeFormat = (code: unknown): code is string =>
  typeof code === "string" && /^\d{6}$/.test(code)

function statusFor(userId: string): CheckinStatus {
  const checkin = db.checkins[userId]
  return checkin ? { active: true, checkin } : { active: false, checkin: null }
}

export const handlers = [
  // ---------- Auth ----------
  http.get("/api/v1/auth/me", async ({ request }) => {
    await delay(200)
    const user = requestMember(request)
    return user ? HttpResponse.json(toPublicUser(user)) : unauthorized()
  }),

  // MOCK ONLY: stands in for Microsoft's hosted sign-in page. Signing in
  // (any provider) uses the demo user; signing up creates a new member who
  // still has to accept the privacy policy.
  http.post("/api/v1/auth/mock-sign-in", async ({ request }) => {
    await delay(600)
    const { signUp } = (await request.json()) as MockSignInRequest
    if (!signUp) {
      db.sessionUserId = DEMO_USER.id
      persist()
      return HttpResponse.json(toPublicUser(currentUser()!))
    }
    const number = db.users.length
    const member: MockUser = {
      id: crypto.randomUUID(),
      firstName: "Nuovo",
      lastName: `Maker ${number}`,
      email: `maker${number}@makers.test`,
      privacyPolicyAcceptedAt: null,
    }
    db.users.push(member)
    db.sessionUserId = member.id
    persist()
    return HttpResponse.json(toPublicUser(member), { status: 201 })
  }),

  // MOCK ONLY: with Entra, sign-out is MSAL's logoutRedirect.
  http.post("/api/v1/auth/logout", async () => {
    await delay(200)
    db.sessionUserId = null
    persist()
    return new HttpResponse(null, { status: 204 })
  }),

  // ---------- Member ----------
  http.post("/api/v1/me/privacy-consent", async ({ request }) => {
    await delay(300)
    const user = requestMember(request)
    if (!user) return unauthorized()
    user.privacyPolicyAcceptedAt = new Date().toISOString()
    persist()
    return HttpResponse.json(toPublicUser(user))
  }),

  // ---------- Check-in ----------
  http.get("/api/v1/checkin", async ({ request }) => {
    await delay(250)
    const user = requestMember(request)
    if (!user) return unauthorized()
    return HttpResponse.json(statusFor(user.id))
  }),

  http.post("/api/v1/checkin", async ({ request }) => {
    await delay(600)
    const user = requestMember(request)
    if (!user) return unauthorized()

    const { code } = (await request.json()) as CheckinCodeRequest
    if (!isValidCodeFormat(code)) {
      return error(422, "invalid_code_format", "Il codice deve avere 6 cifre.")
    }
    const makerspace = MOCK_CODES[code]
    if (!makerspace) {
      return error(
        422,
        "invalid_code",
        "Codice non valido o scaduto. Controlla lo schermo e riprova."
      )
    }
    if (db.checkins[user.id]) {
      return error(409, "already_checked_in", "Risulti già presente.")
    }

    db.checkins[user.id] = {
      id: crypto.randomUUID(),
      startedAt: new Date().toISOString(),
      makerspace,
    }
    persist()
    return HttpResponse.json(statusFor(user.id), { status: 201 })
  }),

  http.post("/api/v1/checkin/checkout", async ({ request }) => {
    await delay(600)
    const user = requestMember(request)
    if (!user) return unauthorized()

    const active = db.checkins[user.id]
    if (!active) {
      return error(409, "not_checked_in", "Non risulti presente.")
    }

    const { code } = (await request.json()) as CheckinCodeRequest
    if (!isValidCodeFormat(code)) {
      return error(422, "invalid_code_format", "Il codice deve avere 6 cifre.")
    }
    if (MOCK_CODES[code]?.id !== active.makerspace.id) {
      return error(
        422,
        "wrong_makerspace",
        "Codice non valido per questo Makerspace. Controlla lo schermo e riprova."
      )
    }

    delete db.checkins[user.id]
    persist()
    return HttpResponse.json(statusFor(user.id))
  }),
]
