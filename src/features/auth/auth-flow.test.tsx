import { screen, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { db, DEMO_USER } from "@/mocks/db"
import { renderApp, signInAsDemoUser } from "@/test/render-app"

const ORIGINAL_URL = "/eventi?tab=prossimi#top"
const LOGIN_URL = "/login?redirect=%2Feventi%3Ftab%3Dprossimi%23top"
const PRIVACY_POLICY_URL = "https://fablabromagna.org/trasparenza"
const SOCIAL_NOTICE =
  "Accedendo con Google o Apple accetti l'informativa sulla privacy."
const PRIVACY_REQUIRED =
  "Per registrarti devi accettare l'informativa sulla privacy."

const privacyCheckbox = () =>
  screen.getByRole("checkbox", {
    name: "Ho letto e accetto l'informativa sulla privacy.",
  })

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

describe("login", () => {
  it("shows an error for wrong credentials", async () => {
    const { user } = renderApp("/login")

    await user.type(await screen.findByLabelText("Email"), DEMO_USER.email)
    await user.type(screen.getByLabelText("Password"), "sbagliata")
    await user.click(screen.getByRole("button", { name: "Accedi" }))

    expect(
      await screen.findByText("Email o password non corretti.")
    ).toBeInTheDocument()
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-invalid",
      "true"
    )
  })

  it("signs in and returns to the original URL", async () => {
    const { user, currentUrl } = renderApp(ORIGINAL_URL)

    await user.type(await screen.findByLabelText("Email"), DEMO_USER.email)
    await user.type(screen.getByLabelText("Password"), DEMO_USER.password)
    await user.click(screen.getByRole("button", { name: "Accedi" }))

    await waitFor(() => expect(currentUrl()).toBe(ORIGINAL_URL))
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
})

describe("registration", () => {
  it("keeps the redirect param when switching between login and register", async () => {
    const { user, currentUrl } = renderApp(ORIGINAL_URL)

    await user.click(await screen.findByRole("link", { name: "Registrati" }))
    expect(currentUrl()).toBe(
      "/register?redirect=%2Feventi%3Ftab%3Dprossimi%23top"
    )

    await user.click(screen.getByRole("link", { name: "Accedi" }))
    expect(currentUrl()).toBe(LOGIN_URL)
  })

  it("creates the account and returns to the original URL", async () => {
    const { user, currentUrl } = renderApp(ORIGINAL_URL)
    await user.click(await screen.findByRole("link", { name: "Registrati" }))

    await user.type(screen.getByLabelText("Nome"), "Giulia")
    await user.type(screen.getByLabelText("Cognome"), "Bianchi")
    await user.type(screen.getByLabelText("Email"), "giulia@makers.test")
    await user.type(screen.getByLabelText("Password"), "testpass1")
    await user.click(privacyCheckbox())
    await user.click(screen.getByRole("button", { name: "Crea account" }))

    await waitFor(() => expect(currentUrl()).toBe(ORIGINAL_URL))
    expect(db.users.map((u) => u.email)).toContain("giulia@makers.test")
  })

  it("shows an error when the email is already registered", async () => {
    const { user } = renderApp("/register")

    await user.type(await screen.findByLabelText("Nome"), "Mario")
    await user.type(screen.getByLabelText("Cognome"), "Rossi")
    await user.type(screen.getByLabelText("Email"), DEMO_USER.email)
    await user.type(screen.getByLabelText("Password"), "altrapass1")
    await user.click(privacyCheckbox())
    await user.click(screen.getByRole("button", { name: "Crea account" }))

    expect(
      await screen.findByText("Esiste già un account con questa email.")
    ).toBeInTheDocument()
  })
})

describe("form fields", () => {
  it("use placeholders, keeping an accessible name", async () => {
    const { user } = renderApp("/login")

    expect(await screen.findByLabelText("Email")).toHaveAttribute(
      "placeholder",
      "Email"
    )
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "placeholder",
      "Password"
    )

    await user.click(screen.getByRole("link", { name: "Registrati" }))
    expect(await screen.findByLabelText("Nome")).toHaveAttribute(
      "placeholder",
      "Nome"
    )
    expect(screen.getByLabelText("Cognome")).toHaveAttribute(
      "placeholder",
      "Cognome"
    )
    expect(screen.getByLabelText("Password")).toHaveAttribute(
      "placeholder",
      "Password (almeno 8 caratteri)"
    )
  })
})

describe("privacy policy consent", () => {
  it.each(["/login", "/register"])(
    "links the privacy policy in a new tab on %s",
    async (url) => {
      renderApp(url)

      const links = await screen.findAllByRole("link", {
        name: "informativa sulla privacy",
      })
      for (const link of links) {
        expect(link).toHaveAttribute("href", PRIVACY_POLICY_URL)
        expect(link).toHaveAttribute("target", "_blank")
        expect(link).toHaveAttribute("rel", "noopener noreferrer")
      }
    }
  )

  it.each(["/login", "/register"])(
    "tells users that Google and Apple sign-in accepts the policy on %s",
    async (url) => {
      renderApp(url)
      expect(
        await screen.findByText(/^Accedendo con Google o Apple accetti/)
      ).toHaveTextContent(SOCIAL_NOTICE)
    }
  )

  it("does not create the account until the policy is accepted", async () => {
    const { user, currentUrl } = renderApp("/register")

    await user.type(await screen.findByLabelText("Nome"), "Giulia")
    await user.type(screen.getByLabelText("Cognome"), "Bianchi")
    await user.type(screen.getByLabelText("Email"), "giulia@makers.test")
    await user.type(screen.getByLabelText("Password"), "testpass1")
    await user.click(screen.getByRole("button", { name: "Crea account" }))

    expect(await screen.findByText(PRIVACY_REQUIRED)).toBeInTheDocument()
    expect(privacyCheckbox()).toHaveAttribute("aria-invalid", "true")
    expect(currentUrl()).toBe("/register")
    expect(db.users.map((u) => u.email)).not.toContain("giulia@makers.test")

    await user.click(privacyCheckbox())
    expect(screen.queryByText(PRIVACY_REQUIRED)).not.toBeInTheDocument()
  })

  it("does not ask Google and Apple users to tick the checkbox", async () => {
    const { user, currentUrl } = renderApp("/register")

    await user.click(
      await screen.findByRole("button", { name: "Continua con Google" })
    )

    await waitFor(() => expect(currentUrl()).toBe("/"))
    expect(screen.queryByText(PRIVACY_REQUIRED)).not.toBeInTheDocument()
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
