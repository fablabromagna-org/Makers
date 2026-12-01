import { delay as mswDelay, http, HttpResponse } from "msw"

import type {
  ApiErrorBody,
  CheckinCodeRequest,
  CheckinStatus,
  LoginRequest,
  OAuthProvider,
  RegisterRequest,
} from "@/lib/api-types"
import {
  currentUser,
  db,
  DEMO_USER,
  MOCK_CODES,
  persist,
  toPublicUser,
} from "@/mocks/db"

/** Simulated network latency; skipped in tests to keep them fast. */
const delay = (ms: number) =>
  import.meta.env.MODE === "test" ? Promise.resolve() : mswDelay(ms)

const error = (status: number, code: string, message: string) =>
  HttpResponse.json<ApiErrorBody>({ error: code, message }, { status })

const unauthorized = () =>
  error(401, "unauthorized", "Sessione scaduta. Accedi di nuovo.")

const isValidCodeFormat = (code: unknown): code is string =>
  typeof code === "string" && /^\d{6}$/.test(code)

function statusFor(userId: string): CheckinStatus {
  const checkin = db.checkins[userId]
  return checkin ? { active: true, checkin } : { active: false, checkin: null }
}

export const handlers = [
  // ---------- Auth ----------
  http.get("/api/v1/auth/me", async () => {
    await delay(200)
    const user = currentUser()
    return user ? HttpResponse.json(toPublicUser(user)) : unauthorized()
  }),

  http.post("/api/v1/auth/login", async ({ request }) => {
    await delay(500)
    const { email, password } = (await request.json()) as LoginRequest
    const user = db.users.find(
      (u) => u.email.toLowerCase() === email?.trim().toLowerCase()
    )
    if (!user || user.password !== password) {
      return error(401, "invalid_credentials", "Email o password non corretti.")
    }
    db.sessionUserId = user.id
    persist()
    return HttpResponse.json(toPublicUser(user))
  }),

  http.post("/api/v1/auth/register", async ({ request }) => {
    await delay(600)
    const body = (await request.json()) as RegisterRequest
    if (body.privacyPolicyAccepted !== true) {
      return error(
        422,
        "privacy_policy_required",
        "Per registrarti devi accettare l'informativa sulla privacy."
      )
    }
    const email = body.email?.trim().toLowerCase()
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return error(
        409,
        "email_taken",
        "Esiste già un account con questa email."
      )
    }
    const user = {
      id: crypto.randomUUID(),
      firstName: body.firstName.trim(),
      lastName: body.lastName.trim(),
      email,
      password: body.password,
      privacyPolicyAcceptedAt: new Date().toISOString(),
    }
    db.users.push(user)
    db.sessionUserId = user.id
    persist()
    return HttpResponse.json(toPublicUser(user), { status: 201 })
  }),

  // Social login is simulated by signing in as the demo user.
  http.post<{ provider: OAuthProvider }>(
    "/api/v1/auth/oauth/:provider",
    async () => {
      await delay(700)
      db.sessionUserId = DEMO_USER.id
      persist()
      return HttpResponse.json(toPublicUser(DEMO_USER))
    }
  ),

  http.post("/api/v1/auth/logout", async () => {
    await delay(200)
    db.sessionUserId = null
    persist()
    return new HttpResponse(null, { status: 204 })
  }),

  // ---------- Check-in ----------
  http.get("/api/v1/checkin", async () => {
    await delay(250)
    const user = currentUser()
    if (!user) return unauthorized()
    return HttpResponse.json(statusFor(user.id))
  }),

  http.post("/api/v1/checkin", async ({ request }) => {
    await delay(600)
    const user = currentUser()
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
    const user = currentUser()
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
