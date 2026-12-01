import type { AppConfig } from "@/config"
import { api } from "@/lib/api"
import type { OAuthProvider } from "@/lib/api-types"

export type SignInOptions = {
  /** Skip the provider picker and go straight to Google or Apple. */
  provider?: OAuthProvider
  /** Open the sign-up screen instead of the sign-in one. */
  signUp?: boolean
  /** Same-origin URL to come back to after signing in. */
  returnTo: string
}

/**
 * Talks to the identity provider. Every client signs in on Microsoft's
 * hosted page (see docs/auth-entra-external-id-plan.md), so the app never
 * handles credentials: it starts sign-in/sign-out and gets access tokens
 * for the API.
 */
export type AuthClient = {
  /**
   * Runs once before the app renders. After a sign-in redirect it returns
   * the (validated) original URL to go back to, otherwise null.
   */
  initialize: () => Promise<string | null>
  /**
   * Starts sign-in. The Entra client leaves the page (redirect) and comes
   * back to `returnTo`; the mock resolves once the session exists.
   */
  signIn: (options: SignInOptions) => Promise<void>
  signOut: () => Promise<void>
  /** Bearer token for the Makers API, or null (mock: cookie session). */
  getAccessToken: () => Promise<string | null>
}

/** Simulates the hosted page with the mock API: no credentials asked. */
export function createMockAuthClient(): AuthClient {
  return {
    initialize: async () => null,
    signIn: async ({ provider, signUp = false }) => {
      await api.auth.mockSignIn({ provider: provider ?? "email", signUp })
    },
    signOut: async () => {
      await api.auth.logout()
    },
    getAccessToken: async () => null,
  }
}

/** The client selected by VITE_AUTH_PROVIDER; MSAL loads only for Entra. */
export async function createAuthClient(config: AppConfig): Promise<AuthClient> {
  if (config.auth.provider === "entra") {
    const { createEntraAuthClient } =
      await import("@/features/auth/entra-auth-client")
    return createEntraAuthClient(config.auth)
  }
  return createMockAuthClient()
}
