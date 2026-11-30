import "@testing-library/jest-dom/vitest"

import { cleanup } from "@testing-library/react"
import { afterAll, afterEach, beforeAll } from "vitest"

import { resetDb } from "@/mocks/db"
import { server } from "@/mocks/node"

// The app calls relative URLs ("/api/v1/..."); Node's fetch needs absolute
// ones, so resolve them against the jsdom origin like a browser would.
const nativeFetch = globalThis.fetch
globalThis.fetch = (input, init) =>
  nativeFetch(
    typeof input === "string" ? new URL(input, window.location.origin) : input,
    init
  )

// jsdom gaps used by input-otp / Base UI.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
document.elementFromPoint ??= () => null

beforeAll(() => server.listen({ onUnhandledFrame: "error" }))

afterEach(() => {
  cleanup()
  server.resetHandlers()
  resetDb()
})

afterAll(() => server.close())
