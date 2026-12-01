import * as React from "react"
import { useTranslation } from "react-i18next"

import { describeError } from "@/i18n/errors"
import { ApiError } from "@/lib/api"
import type { OAuthProvider } from "@/lib/api-types"

export type AuthActionKind = "signIn" | "signUp" | "consent" | OAuthProvider

/** Tracks the pending action and error message shared by the auth screens. */
export function useAuthAction() {
  const [pending, setPending] = React.useState<AuthActionKind | null>(null)
  const { t } = useTranslation()
  // Keep the raw error so the message follows language changes.
  const [error, setError] = React.useState<unknown>(null)

  const run = React.useCallback(
    async (kind: AuthActionKind, action: () => Promise<void>) => {
      setPending(kind)
      setError(null)
      try {
        // On success the route guards take the user to the original URL.
        await action()
        setPending(null)
      } catch (err) {
        // API errors are expected (shown to the user); anything else is a bug
        // or an identity provider failure worth seeing in the console.
        if (!(err instanceof ApiError)) console.error("[auth]", err)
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
