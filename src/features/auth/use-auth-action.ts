import * as React from "react"
import { useTranslation } from "react-i18next"

import { describeError } from "@/i18n/errors"
import type { OAuthProvider } from "@/lib/api-types"

/** Tracks the pending action and error message shared by the auth forms. */
export function useAuthAction() {
  const [pending, setPending] = React.useState<"form" | OAuthProvider | null>(
    null
  )
  const { t } = useTranslation()
  // Keep the raw error so the message follows language changes.
  const [error, setError] = React.useState<unknown>(null)

  const run = React.useCallback(
    async (kind: "form" | OAuthProvider, action: () => Promise<void>) => {
      setPending(kind)
      setError(null)
      try {
        // On success the GuestOnly guard redirects to the original URL.
        await action()
      } catch (err) {
        setError(err)
        setPending(null)
      }
    },
    []
  )

  return {
    pending,
    error: error === null ? null : describeError(error, t),
    run,
  }
}
