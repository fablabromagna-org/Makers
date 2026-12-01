import {
  InteractionRequiredAuthError,
  PublicClientApplication,
  type IPublicClientApplication,
} from "@azure/msal-browser"

import type { AuthConfig } from "@/config"
import type { AuthClient } from "@/features/auth/auth-client"
import { safeRedirect } from "@/features/auth/redirect"
import { i18n } from "@/i18n"

type EntraConfig = Extract<AuthConfig, { provider: "entra" }>

/** The part of MSAL this client uses (lets tests pass a fake). */
export type MsalClient = Pick<
  IPublicClientApplication,
  | "initialize"
  | "handleRedirectPromise"
  | "getAllAccounts"
  | "getActiveAccount"
  | "setActiveAccount"
  | "loginRedirect"
  | "logoutRedirect"
  | "acquireTokenSilent"
  | "acquireTokenRedirect"
>

/** The browser is leaving for Microsoft's page: keep the UI as it is. */
const navigatingAway = () => new Promise<never>(() => {})

/**
 * Microsoft Entra External ID through MSAL, with the hosted sign-in page
 * (redirect flow, PKCE). The original URL travels in the OAuth `state`.
 */
export function createEntraAuthClient(
  config: EntraConfig,
  msal: MsalClient = new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: config.authority,
      // ciamlogin.com isn't a host MSAL knows: trust the configured one.
      knownAuthorities: [new URL(config.authority).host],
      // Must match the SPA redirect URI registered on makers-spa
      // (with the trailing slash, see infra/entra/locals.tf).
      redirectUri: `${window.location.origin}/`,
    },
    cache: { cacheLocation: "sessionStorage" },
  })
): AuthClient {
  const scopes = [config.apiScope]

  return {
    initialize: async () => {
      await msal.initialize()
      const result = await msal.handleRedirectPromise({
        navigateToLoginRequestUrl: false,
      })
      const account = result?.account ?? msal.getAllAccounts()[0] ?? null
      if (account) msal.setActiveAccount(account)
      return result ? safeRedirect(result.state ?? null) : null
    },

    signIn: async ({ provider, signUp, returnTo }) => {
      await msal.loginRedirect({
        scopes,
        state: returnTo,
        ...(signUp ? { prompt: "create" } : {}),
        ...(provider ? { domainHint: provider } : {}),
        // Show Microsoft's page in the app's language.
        extraQueryParameters: { ui_locales: i18n.language },
      })
      return navigatingAway()
    },

    signOut: async () => {
      await msal.logoutRedirect({
        account: msal.getActiveAccount(),
        postLogoutRedirectUri: `${window.location.origin}/login`,
      })
      return navigatingAway()
    },

    getAccessToken: async () => {
      const account = msal.getActiveAccount()
      if (!account) return null
      try {
        const result = await msal.acquireTokenSilent({ scopes, account })
        return result.accessToken
      } catch (error) {
        if (!(error instanceof InteractionRequiredAuthError)) throw error
        // The session expired: sign in again and come back here.
        await msal.acquireTokenRedirect({
          scopes,
          account,
          state: `${window.location.pathname}${window.location.search}${window.location.hash}`,
        })
        return navigatingAway()
      }
    },
  }
}
