import * as React from "react"

import { config } from "@/config"
import {
  createAuthClient,
  type SignInOptions,
} from "@/features/auth/auth-client"
import { api, ApiError } from "@/lib/api"
import type { User } from "@/lib/api-types"

type AuthState =
  | { status: "loading"; user: null }
  | { status: "authenticated"; user: User }
  | { status: "anonymous"; user: null }

type AuthContextValue = AuthState & {
  signIn: (options: SignInOptions) => Promise<void>
  signOut: () => Promise<void>
  acceptPrivacyPolicy: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Selected by VITE_AUTH_PROVIDER (mock or Entra).
  const [client] = React.useState(() => createAuthClient(config))
  const [state, setState] = React.useState<AuthState>({
    status: "loading",
    user: null,
  })

  React.useEffect(() => {
    let cancelled = false
    api.auth
      .me()
      .then((user) => {
        if (!cancelled) setState({ status: "authenticated", user })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (!(error instanceof ApiError && error.status === 401)) {
          console.error("Failed to load session", error)
        }
        setState({ status: "anonymous", user: null })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const value = React.useMemo<AuthContextValue>(() => {
    const signedIn = (user: User) => setState({ status: "authenticated", user })
    return {
      ...state,
      signIn: async (options) => {
        await client.signIn(options)
        signedIn(await api.auth.me())
      },
      signOut: async () => {
        await client.signOut()
        setState({ status: "anonymous", user: null })
      },
      acceptPrivacyPolicy: async () =>
        signedIn(await api.me.acceptPrivacyPolicy()),
    }
  }, [state, client])

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}
