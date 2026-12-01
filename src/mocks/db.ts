// In-memory mock database, persisted to localStorage so sessions and
// check-ins survive page reloads during development.
// Credentials live in Entra (hosted sign-in page), so members have none here.

import type { Checkin, Makerspace, User } from "@/lib/api-types"

export type MockUser = Omit<User, "privacyConsentRequired"> & {
  /** ISO timestamp of the privacy policy consent (GDPR record). */
  privacyPolicyAcceptedAt: string | null
}

type MockDb = {
  users: MockUser[]
  /** Id of the signed-in user (stands in for a session cookie). */
  sessionUserId: string | null
  /** Active check-in per user id. */
  checkins: Record<string, Checkin>
}

const STORAGE_KEY = "makers-mock-db"

export const DEMO_USER: MockUser = {
  id: "user-demo",
  firstName: "Mario",
  lastName: "Rossi",
  email: "demo@makers.test",
  privacyPolicyAcceptedAt: "2026-11-30T09:00:00.000Z",
}

/**
 * Codes shown on the screen at each makerspace. The real backend will
 * rotate them; the mock keeps them fixed so they are easy to test.
 */
export const MOCK_CODES: Record<string, Makerspace> = {
  "123456": { id: "makerspace-demo", name: "Makerspace Demo" },
  "654321": { id: "makerspace-lab", name: "Laboratorio di prova" },
}

function initialDb(): MockDb {
  return { users: [{ ...DEMO_USER }], sessionUserId: null, checkins: {} }
}

function load(): MockDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as MockDb
  } catch {
    // Storage unavailable or corrupted: start fresh.
  }
  return initialDb()
}

export const db: MockDb = load()

/** Restores the initial data (used between tests). */
export function resetDb() {
  Object.assign(db, initialDb())
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore.
  }
}

export function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // Ignore: the mock still works in memory.
  }
}

export function toPublicUser(user: MockUser): User {
  const { id, firstName, lastName, email, privacyPolicyAcceptedAt } = user
  return {
    id,
    firstName,
    lastName,
    email,
    privacyConsentRequired: privacyPolicyAcceptedAt === null,
  }
}

export function currentUser(): MockUser | undefined {
  return db.users.find((user) => user.id === db.sessionUserId)
}
