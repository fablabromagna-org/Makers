import * as React from "react"

import { ApiError } from "@/lib/api"
import type { OAuthProvider } from "@/lib/api-types"

/** Tracks the pending action and error message shared by the auth forms. */
export function useAuthAction() {
  const [pending, setPending] = React.useState<"form" | OAuthProvider | null>(
    null
  )
  const [error, setError] = React.useState<string | null>(null)

  const run = React.useCallback(
    async (kind: "form" | OAuthProvider, action: () => Promise<void>) => {
      setPending(kind)
      setError(null)
      try {
        // On success the GuestOnly guard redirects to the original URL.
        await action()
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Impossibile contattare il server. Riprova."
        )
        setPending(null)
      }
    },
    []
  )

  return { pending, error, run }
}
