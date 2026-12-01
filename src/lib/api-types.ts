// Shared API contract between the frontend and the (future) backend.
// Keep in sync with the mock handlers in src/mocks/handlers.ts.

export type User = {
  id: string
  firstName: string
  lastName: string
  email: string
  /**
   * True until the member accepts the current privacy policy: every client
   * shows the consent screen first (POST /api/v1/me/privacy-consent).
   */
  privacyConsentRequired: boolean
}

export type Makerspace = {
  id: string
  name: string
}

export type Checkin = {
  id: string
  /** ISO 8601 timestamp of when the check-in started. */
  startedAt: string
  makerspace: Makerspace
}

/** GET /api/v1/checkin */
export type CheckinStatus =
  { active: false; checkin: null } | { active: true; checkin: Checkin }

export type OAuthProvider = "google" | "apple"

/**
 * MOCK ONLY: POST /api/v1/auth/mock-sign-in stands in for Microsoft's hosted
 * sign-in page. The real backend has no sign-in endpoints (see
 * docs/auth-entra-external-id-plan.md).
 */
export type MockSignInRequest = {
  provider: "email" | OAuthProvider
  /** Simulates "Crea account": creates a new member without consent. */
  signUp: boolean
}

/** Body for POST /api/v1/checkin and POST /api/v1/checkin/checkout. */
export type CheckinCodeRequest = {
  /** Six digits, no separator. */
  code: string
}

export type ApiErrorBody = {
  error: string
  message: string
}
