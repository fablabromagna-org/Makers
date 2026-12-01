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
 * handles credentials: it only starts sign-in/sign-out and, with Entra,
 * will get access tokens for the API.
 */
export type AuthClient = {
  /**
   * Starts sign-in. The Entra client leaves the page (redirect) and comes
   * back to `returnTo`; the mock resolves once the session exists.
   */
  signIn: (options: SignInOptions) => Promise<void>
  signOut: () => Promise<void>
}

/** Simulates the hosted page with the mock API: no credentials asked. */
export function createMockAuthClient(): AuthClient {
  return {
    signIn: async ({ provider, signUp = false }) => {
      await api.auth.mockSignIn({ provider: provider ?? "email", signUp })
    },
    signOut: async () => {
      await api.auth.logout()
    },
  }
}

export function createAuthClient(config: AppConfig): AuthClient {
  if (config.auth.provider === "entra") {
    // Next step of the plan (Phase 2): MSAL loginRedirect / logoutRedirect.
    throw new Error("The Entra auth client is not implemented yet.")
  }
  return createMockAuthClient()
}
