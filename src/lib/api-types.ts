// Shared API contract between the frontend and the (future) backend.
// Keep in sync with the mock handlers in src/mocks/handlers.ts.

export type User = {
  id: string
  firstName: string
  lastName: string
  email: string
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

export type LoginRequest = { email: string; password: string }

export type RegisterRequest = {
  firstName: string
  lastName: string
  email: string
  password: string
  /** Must be true: the user ticked the privacy policy checkbox. */
  privacyPolicyAccepted: true
}

export type OAuthProvider = "google" | "apple"

/** Body for POST /api/v1/checkin and POST /api/v1/checkin/checkout. */
export type CheckinCodeRequest = {
  /** Six digits, no separator. */
  code: string
}

export type ApiErrorBody = {
  error: string
  message: string
}
