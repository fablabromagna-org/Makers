import { screen, waitFor } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { LANGUAGE_STORAGE_KEY } from "@/i18n/language"
import { db, DEMO_USER, MOCK_CODES } from "@/mocks/db"
import { renderApp, signInAsDemoUser } from "@/test/render-app"

async function switchToEnglish(user: ReturnType<typeof renderApp>["user"]) {
  await user.click(await screen.findByRole("button", { name: "Lingua" }))
  await user.click(
    await screen.findByRole("menuitemradio", { name: "English" })
  )
}

describe("language", () => {
  it("starts in Italian", async () => {
    renderApp("/login")
    expect(
      await screen.findByRole("button", { name: "Accedi" })
    ).toBeInTheDocument()
    expect(document.documentElement.lang).toBe("it")
  })

  it("switches the login page to English and remembers the choice", async () => {
    const { user } = renderApp("/login")

    await switchToEnglish(user)

    expect(
      await screen.findByRole("button", { name: "Sign in" })
    ).toBeInTheDocument()
    expect(screen.getByRole("link", { name: "Sign up" })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe("en")
    expect(localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en")
  })

  it("translates API errors from their code", async () => {
    const { user } = renderApp("/login")
    await switchToEnglish(user)

    await user.type(await screen.findByLabelText("Email"), DEMO_USER.email)
    await user.type(screen.getByLabelText("Password"), "wrong-password")
    await user.click(screen.getByRole("button", { name: "Sign in" }))

    expect(
      await screen.findByText("Incorrect email or password.")
    ).toBeInTheDocument()
  })

  it("translates the privacy policy consent on the register page", async () => {
    const { user } = renderApp("/register")
    await switchToEnglish(user)

    expect(
      await screen.findByRole("checkbox", {
        name: "I have read and accept the privacy policy.",
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/^By signing in with Google or Apple/)
    ).toHaveTextContent(
      "By signing in with Google or Apple you accept the privacy policy."
    )
    for (const link of screen.getAllByRole("link", {
      name: "privacy policy",
    })) {
      expect(link).toHaveAttribute(
        "href",
        "https://fablabromagna.org/trasparenza"
      )
    }
  })

  it("switches the signed-in pages, dates included", async () => {
    signInAsDemoUser()
    db.checkins[DEMO_USER.id] = {
      id: "checkin-1",
      startedAt: new Date(Date.now() - 65_000).toISOString(),
      makerspace: MOCK_CODES["123456"],
    }
    const { user } = renderApp("/")
    await screen.findByRole("heading", {
      name: `Ciao, ${DEMO_USER.firstName}!`,
    })

    await switchToEnglish(user)

    expect(
      await screen.findByRole("heading", {
        name: `Hi, ${DEMO_USER.firstName}!`,
      })
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByText(
          /^since (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)/
        )
      ).toBeInTheDocument()
    )
    expect(
      screen.getByRole("button", { name: "End check-in" })
    ).toBeInTheDocument()
  })
})
