import { setupWorker } from "msw/browser"

import { handlers } from "@/mocks/handlers"

const START_OPTIONS = { onUnhandledFrame: "bypass", quiet: true } as const

/**
 * Starts the API mocks. Uses MSW's service worker when possible; if the
 * browser refuses to register it (some embedded browsers, strict privacy
 * settings), falls back to MSW's in-page fetch interception.
 */
export async function startMocking() {
  try {
    await setupWorker(...handlers).start(START_OPTIONS)
  } catch (error) {
    console.warn(
      "[mocks] Service worker unavailable, using in-page fallback",
      error
    )
    // MSW picks its fallback mode only when service workers look unsupported.
    delete (Navigator.prototype as { serviceWorker?: unknown }).serviceWorker
    await setupWorker(...handlers).start(START_OPTIONS)
  }
}
