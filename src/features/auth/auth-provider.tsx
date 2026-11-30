import * as React from "react"

import { api, ApiError } from "@/lib/api"
import type {
  LoginRequest,
  OAuthProvider,
  RegisterRequest,
  User,
} from "@/lib/api-types"

type AuthState =
  | { status: "loading"; user: null }
  | { status: "authenticated"; user: User }
  | { status: "anonymous"; user: null }

type AuthContextValue = AuthState & {
  login: (data: LoginRequest) => Promise<void>
  register: (data: RegisterRequest) => Promise<void>
  loginWithProvider: (provider: OAuthProvider) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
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
      login: async (data) => signedIn(await api.auth.login(data)),
      register: async (data) => signedIn(await api.auth.register(data)),
      loginWithProvider: async (provider) =>
        signedIn(await api.auth.oauth(provider)),
      logout: async () => {
        await api.auth.logout()
        setState({ status: "anonymous", user: null })
      },
    }
  }, [state])

  return <AuthContext value={value}>{children}</AuthContext>
}

export function useAuth() {
  const context = React.useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}
