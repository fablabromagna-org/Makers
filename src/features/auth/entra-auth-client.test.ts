import {
  InteractionRequiredAuthError,
  type AccountInfo,
  type AuthenticationResult,
} from "@azure/msal-browser"
import { describe, expect, it, vi } from "vitest"

import {
  createEntraAuthClient,
  type MsalClient,
} from "@/features/auth/entra-auth-client"
import { i18n } from "@/i18n"

const ENTRA = {
  provider: "entra" as const,
  clientId: "11111111-2222-3333-4444-555555555555",
  authority: "https://makersflr.ciamlogin.com/",
  apiScope: "api://66666666-7777-8888-9999-000000000000/access_as_user",
}

const ACCOUNT = { homeAccountId: "account-1" } as AccountInfo

/** What MSAL returns after a sign-in redirect (only the fields we use). */
const redirectResult = (state: string) =>
  vi.fn(
    async () => ({ account: ACCOUNT, state }) as unknown as AuthenticationResult
  )

function fakeMsal(overrides: Partial<MsalClient> = {}) {
  let active: AccountInfo | null = null
  const msal = {
    initialize: vi.fn(async () => {}),
    handleRedirectPromise: vi.fn(async () => null),
    getAllAccounts: vi.fn(() => [] as AccountInfo[]),
    getActiveAccount: vi.fn(() => active),
    setActiveAccount: vi.fn((account: AccountInfo | null) => {
      active = account
    }),
    loginRedirect: vi.fn(async () => {}),
    logoutRedirect: vi.fn(async () => {}),
    acquireTokenSilent: vi.fn(async () => ({ accessToken: "token-1" })),
    acquireTokenRedirect: vi.fn(async () => {}),
    ...overrides,
  }
  return msal as typeof msal & MsalClient
}

/** True if the promise is still pending after the current tasks run. */
async function isPending(promise: Promise<unknown>) {
  const marker = Symbol("pending")
  const winner = await Promise.race([
    promise,
    new Promise((resolve) => setTimeout(() => resolve(marker), 0)),
  ])
  return winner === marker
}

describe("EntraAuthClient", () => {
  describe("initialize", () => {
    it("completes the redirect and returns the original URL", async () => {
      const msal = fakeMsal({
        handleRedirectPromise: redirectResult("/eventi?tab=prossimi#top"),
      })
      const client = createEntraAuthClient(ENTRA, msal)

      expect(await client.initialize()).toBe("/eventi?tab=prossimi#top")
      expect(msal.initialize).toHaveBeenCalled()
      expect(msal.handleRedirectPromise).toHaveBeenCalledWith({
        navigateToLoginRequestUrl: false,
      })
      expect(msal.setActiveAccount).toHaveBeenCalledWith(ACCOUNT)
    })

    it("never returns an external URL", async () => {
      const msal = fakeMsal({
        handleRedirectPromise: redirectResult("//evil.example"),
      })

      expect(await createEntraAuthClient(ENTRA, msal).initialize()).toBe("/")
    })

    it("restores the cached account on a normal page load", async () => {
      const msal = fakeMsal({ getAllAccounts: vi.fn(() => [ACCOUNT]) })

      expect(await createEntraAuthClient(ENTRA, msal).initialize()).toBeNull()
      expect(msal.setActiveAccount).toHaveBeenCalledWith(ACCOUNT)
    })
  })

  describe("signIn", () => {
    it("redirects to the hosted page in the app language, keeping the original URL", async () => {
      await i18n.changeLanguage("en")
      const msal = fakeMsal()
      const client = createEntraAuthClient(ENTRA, msal)

      const signingIn = client.signIn({ returnTo: "/eventi" })

      expect(await isPending(signingIn)).toBe(true)
      expect(msal.loginRedirect).toHaveBeenCalledWith({
        scopes: [ENTRA.apiScope],
        state: "/eventi",
        extraQueryParameters: { ui_locales: "en" },
      })
    })

    it("opens the sign-up screen for Crea account", async () => {
      const msal = fakeMsal()
      void createEntraAuthClient(ENTRA, msal).signIn({
        signUp: true,
        returnTo: "/",
      })
      await Promise.resolve()

      expect(msal.loginRedirect).toHaveBeenCalledWith(
        expect.objectContaining({ prompt: "create" })
      )
    })

    it("goes straight to Google or Apple", async () => {
      const msal = fakeMsal()
      void createEntraAuthClient(ENTRA, msal).signIn({
        provider: "apple",
        returnTo: "/",
      })
      await Promise.resolve()

      expect(msal.loginRedirect).toHaveBeenCalledWith(
        expect.objectContaining({ domainHint: "apple" })
      )
    })
  })

  describe("getAccessToken", () => {
    it("returns null when nobody is signed in", async () => {
      const msal = fakeMsal()
      expect(
        await createEntraAuthClient(ENTRA, msal).getAccessToken()
      ).toBeNull()
      expect(msal.acquireTokenSilent).not.toHaveBeenCalled()
    })

    it("gets a token for the Makers API silently", async () => {
      const msal = fakeMsal({ getAllAccounts: vi.fn(() => [ACCOUNT]) })
      const client = createEntraAuthClient(ENTRA, msal)
      await client.initialize()

      expect(await client.getAccessToken()).toBe("token-1")
      expect(msal.acquireTokenSilent).toHaveBeenCalledWith({
        scopes: [ENTRA.apiScope],
        account: ACCOUNT,
      })
    })

    it("signs in again when the session can't be renewed silently", async () => {
      const msal = fakeMsal({
        getAllAccounts: vi.fn(() => [ACCOUNT]),
        acquireTokenSilent: vi.fn(async () => {
          throw new InteractionRequiredAuthError(
            "interaction_required",
            "Interaction required"
          )
        }),
      })
      const client = createEntraAuthClient(ENTRA, msal)
      await client.initialize()

      const token = client.getAccessToken()

      expect(await isPending(token)).toBe(true)
      expect(msal.acquireTokenRedirect).toHaveBeenCalledWith(
        expect.objectContaining({ scopes: [ENTRA.apiScope], account: ACCOUNT })
      )
    })
  })

  it("signs out on Microsoft's side and comes back to the login page", async () => {
    const msal = fakeMsal({ getAllAccounts: vi.fn(() => [ACCOUNT]) })
    const client = createEntraAuthClient(ENTRA, msal)
    await client.initialize()

    void client.signOut()
    await Promise.resolve()

    expect(msal.logoutRedirect).toHaveBeenCalledWith({
      account: ACCOUNT,
      postLogoutRedirectUri: `${window.location.origin}/login`,
    })
  })
})
