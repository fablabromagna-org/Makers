import { screen, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { db, DEMO_USER, persist } from "@/mocks/db"
import { renderApp, signInAsDemoUser } from "@/test/render-app"

const ORIGINAL_URL = "/eventi?tab=prossimi#top"
const LOGIN_URL = "/login?redirect=%2Feventi%3Ftab%3Dprossimi%23top"
const PRIVACY_POLICY_URL = "https://fablabromagna.org/trasparenza"
const SOCIAL_NOTICE =
  "Accedendo con Google o Apple accetti l'informativa sulla privacy."
const CONSENT_REQUIRED =
  "Per continuare devi accettare l'informativa sulla privacy."

const consentCheckbox = () =>
  screen.getByRole("checkbox", {
    name: "Ho letto e accetto l'informativa sulla privacy.",
  })

/** A signed-in member who has not accepted the privacy policy yet. */
function signInWithoutConsent() {
  db.users.push({
    id: "user-new",
    firstName: "Giulia",
    lastName: "Bianchi",
    email: "giulia@makers.test",
    privacyPolicyAcceptedAt: null,
  })
  db.sessionUserId = "user-new"
  persist()
}

function expectPrivacyLinks() {
  const links = screen.getAllByRole("link", {
    name: "informativa sulla privacy",
  })
  expect(links.length).toBeGreaterThan(0)
  for (const link of links) {
    expect(link).toHaveAttribute("href", PRIVACY_POLICY_URL)
    expect(link).toHaveAttribute("target", "_blank")
    expect(link).toHaveAttribute("rel", "noopener noreferrer")
  }
}

describe("route protection", () => {
  it("sends signed-out users to login, preserving the full original URL", async () => {
    const { currentUrl } = renderApp(ORIGINAL_URL)

    expect(
      await screen.findByRole("heading", { name: "Makers" })
    ).toBeInTheDocument()
    expect(screen.getByRole("img", { name: "FabLab Romagna" })).toBeVisible()
    expect(currentUrl()).toBe(LOGIN_URL)
  })

  it("does not add a redirect param for the home page", async () => {
    const { currentUrl } = renderApp("/")
    await screen.findByRole("button", { name: "Accedi" })
    expect(currentUrl()).toBe("/login")
  })

  it("protects unknown URLs too, then shows the 404 page", async () => {
    signInAsDemoUser()
    renderApp("/non-esiste")
    expect(await screen.findByText("Pagina non trovata")).toBeInTheDocument()
  })

  it("sends signed-in users away from the login page to the redirect target", async () => {
    signInAsDemoUser()
    const { currentUrl } = renderApp(LOGIN_URL)
    await waitFor(() => expect(currentUrl()).toBe(ORIGINAL_URL))
  })

  it("ignores external redirect targets", async () => {
    signInAsDemoUser()
    const { currentUrl } = renderApp("/login?redirect=//evil.example")
    await waitFor(() => expect(currentUrl()).toBe("/"))
  })
})

describe("login page", () => {
  it("has only buttons: the hosted sign-in page collects the credentials", async () => {
    renderApp("/login")

    await screen.findByRole("button", { name: "Accedi" })
    for (const name of [
      "Crea account",
      "Continua con Google",
      "Continua con Apple",
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument()
    }
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
  })

  it("tells users that Google and Apple sign-in accepts the privacy policy", async () => {
    renderApp("/login")

    expect(
      await screen.findByText(/^Accedendo con Google o Apple accetti/)
    ).toHaveTextContent(SOCIAL_NOTICE)
    expectPrivacyLinks()
  })

  it("signs in and returns to the original URL", async () => {
    const { user, currentUrl } = renderApp(ORIGINAL_URL)

    await user.click(await screen.findByRole("button", { name: "Accedi" }))

    await waitFor(() => expect(currentUrl()).toBe(ORIGINAL_URL))
    expect(await screen.findByText("Pagina non trovata")).toBeInTheDocument()
    expect(db.sessionUserId).toBe(DEMO_USER.id)
  })

  it.each([
    ["Google", "Continua con Google"],
    ["Apple", "Continua con Apple"],
  ])("signs in with %s", async (_provider, label) => {
    const { user } = renderApp("/")

    await user.click(await screen.findByRole("button", { name: label }))

    expect(
      await screen.findByRole("heading", {
        name: `Ciao, ${DEMO_USER.firstName}!`,
      })
    ).toBeInTheDocument()
  })

  it("creates an account, asks for the privacy consent, then returns to the original URL", async () => {
    const { user, currentUrl } = renderApp(ORIGINAL_URL)

    await user.click(
      await screen.findByRole("button", { name: "Crea account" })
    )

    expect(
      await screen.findByRole("heading", { name: "Informativa sulla privacy" })
    ).toBeInTheDocument()
    expect(currentUrl()).toBe(ORIGINAL_URL)

    await user.click(consentCheckbox())
    await user.click(screen.getByRole("button", { name: "Continua" }))

    expect(await screen.findByText("Pagina non trovata")).toBeInTheDocument()
    expect(currentUrl()).toBe(ORIGINAL_URL)
  })
})

describe("privacy consent screen", () => {
  it("blocks every page until the policy is accepted", async () => {
    signInWithoutConsent()
    renderApp("/")

    expect(
      await screen.findByRole("heading", { name: "Informativa sulla privacy" })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("heading", { name: "Ciao, Giulia!" })
    ).not.toBeInTheDocument()
    expectPrivacyLinks()
  })

  it("requires the checkbox", async () => {
    signInWithoutConsent()
    const { user } = renderApp("/")

    await user.click(await screen.findByRole("button", { name: "Continua" }))

    expect(await screen.findByText(CONSENT_REQUIRED)).toBeInTheDocument()
    expect(consentCheckbox()).toHaveAttribute("aria-invalid", "true")
    expect(
      db.users.find((u) => u.id === "user-new")?.privacyPolicyAcceptedAt
    ).toBeNull()

    await user.click(consentCheckbox())
    expect(screen.queryByText(CONSENT_REQUIRED)).not.toBeInTheDocument()
  })

  it("records the consent and opens the app", async () => {
    signInWithoutConsent()
    const { user } = renderApp("/")

    await user.click(
      await screen.findByRole("checkbox", {
        name: "Ho letto e accetto l'informativa sulla privacy.",
      })
    )
    await user.click(screen.getByRole("button", { name: "Continua" }))

    expect(
      await screen.findByRole("heading", { name: "Ciao, Giulia!" })
    ).toBeInTheDocument()
    expect(
      db.users.find((u) => u.id === "user-new")?.privacyPolicyAcceptedAt
    ).toEqual(expect.any(String))
  })

  it("lets the user sign out instead", async () => {
    signInWithoutConsent()
    const { user, currentUrl } = renderApp("/")

    await user.click(await screen.findByRole("button", { name: "Esci" }))

    await screen.findByRole("button", { name: "Accedi" })
    expect(currentUrl()).toBe("/login")
    expect(db.sessionUserId).toBeNull()
  })
})

describe("logout", () => {
  it("signs out from the user menu and goes back to login", async () => {
    signInAsDemoUser()
    const { user, currentUrl } = renderApp("/")

    await user.click(await screen.findByRole("button", { name: "Menu utente" }))
    await user.click(await screen.findByRole("menuitem", { name: "Esci" }))

    await screen.findByRole("button", { name: "Accedi" })
    expect(currentUrl()).toBe("/login")
    expect(db.sessionUserId).toBeNull()
  })
})
