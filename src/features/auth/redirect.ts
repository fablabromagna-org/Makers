import type { Location } from "react-router"

export const REDIRECT_PARAM = "redirect"

const DEFAULT_DESTINATION = "/"

/** Full in-app URL of a location: path, query string and hash. */
export function locationToUrl(
  location: Pick<Location, "pathname" | "search" | "hash">
) {
  return `${location.pathname}${location.search}${location.hash}`
}

/** Builds an auth page URL that remembers where the user wanted to go. */
export function withRedirect(authPath: string, destination: string | null) {
  if (!destination || destination === DEFAULT_DESTINATION) return authPath
  const params = new URLSearchParams({ [REDIRECT_PARAM]: destination })
  return `${authPath}?${params}`
}

/**
 * Returns a safe in-app destination from the `redirect` query param.
 * Only same-origin relative paths are allowed, to prevent open redirects
 * (e.g. `?redirect=https://evil.com` or `?redirect=//evil.com`).
 */
export function safeRedirect(value: string | null): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  ) {
    return DEFAULT_DESTINATION
  }
  return value
}
