import * as React from "react"

import { api } from "@/lib/api"
import type { CheckinStatus } from "@/lib/api-types"

export const CHECKIN_POLL_INTERVAL_MS = 5_000

/**
 * Keeps the check-in status in sync with GET /api/v1/checkin:
 * fetched on mount, every 5 seconds, and whenever `refresh` is called
 * (e.g. when the code dialog closes).
 */
export function useCheckinStatus() {
  const [status, setStatus] = React.useState<CheckinStatus | null>(null)
  const [error, setError] = React.useState(false)
  // Only the latest request may update state, so a slow poll can't
  // overwrite a newer result (e.g. right after checking in).
  const latestRequest = React.useRef(0)

  const refresh = React.useCallback(async () => {
    const requestId = ++latestRequest.current
    try {
      const next = await api.checkin.status()
      if (requestId !== latestRequest.current) return
      setStatus(next)
      setError(false)
    } catch {
      if (requestId !== latestRequest.current) return
      setError(true)
    }
  }, [])

  /** Applies a status returned by a mutation, discarding in-flight polls. */
  const update = React.useCallback((next: CheckinStatus) => {
    latestRequest.current++
    setStatus(next)
    setError(false)
  }, [])

  React.useEffect(() => {
    const poll = () => void refresh()
    const initial = window.setTimeout(poll, 0)
    const interval = window.setInterval(poll, CHECKIN_POLL_INTERVAL_MS)
    return () => {
      window.clearTimeout(initial)
      window.clearInterval(interval)
    }
  }, [refresh])

  return { status, error, refresh, update }
}
