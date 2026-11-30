import { act, screen, waitFor, within } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { CHECKIN_POLL_INTERVAL_MS } from "@/features/checkin/use-checkin-status"
import { api } from "@/lib/api"
import { db, DEMO_USER, MOCK_CODES } from "@/mocks/db"
import { renderApp, signInAsDemoUser } from "@/test/render-app"

const DEMO_CODE = "123456"
const OTHER_MAKERSPACE_CODE = "654321"

async function renderDashboard() {
  signInAsDemoUser()
  const app = renderApp("/")
  await screen.findByRole("heading", { name: `Ciao, ${DEMO_USER.firstName}!` })
  return app
}

/** Simulates a check-in that already exists on the server. */
function seedActiveCheckin(startedAt = new Date(Date.now() - 65_000)) {
  db.checkins[DEMO_USER.id] = {
    id: "checkin-1",
    startedAt: startedAt.toISOString(),
    makerspace: MOCK_CODES[DEMO_CODE],
  }
}

/** Waits for the first status response (the button is disabled until then). */
async function checkInButton() {
  const button = await screen.findByRole("button", { name: "Sono presente!" })
  await waitFor(() => expect(button).toBeEnabled())
  return button
}

const codeInput = () =>
  within(screen.getByRole("dialog")).getByLabelText("Codice di 6 cifre")

describe("check-in card", () => {
  afterEach(() => vi.useRealTimers())

  it("greets the user and offers to check in", async () => {
    await renderDashboard()
    expect(await checkInButton()).toBeEnabled()
  })

  it("asks for the 6-digit code in a dialog with 6 boxes split by a dash", async () => {
    const { user } = await renderDashboard()

    await user.click(await checkInButton())

    const dialog = screen.getByRole("dialog", { name: "Registra la presenza" })
    expect(
      dialog.querySelectorAll('[data-slot="input-otp-slot"]')
    ).toHaveLength(6)
    expect(within(dialog).getByRole("separator")).toBeInTheDocument()
    expect(codeInput()).toHaveAttribute("maxLength", "6")
  })

  it("accepts digits only", async () => {
    const { user } = await renderDashboard()
    await user.click(await checkInButton())

    await user.type(codeInput(), "1a2-b3")

    expect(codeInput()).toHaveValue("123")
  })

  it("shows the server error for a wrong code and clears the boxes", async () => {
    const { user } = await renderDashboard()
    await user.click(await checkInButton())

    await user.type(codeInput(), "999999")

    expect(
      await screen.findByText(/Codice non valido o scaduto/)
    ).toBeInTheDocument()
    expect(codeInput()).toHaveValue("")
    expect(db.checkins[DEMO_USER.id]).toBeUndefined()
  })

  it("checks in with a valid code and shows the live presence", async () => {
    const { user } = await renderDashboard()
    await user.click(await checkInButton())

    await user.type(codeInput(), DEMO_CODE)

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    )
    expect(screen.getByText("Presente da")).toBeInTheDocument()
    expect(screen.getByText(/^\d{2}:\d{2}:\d{2}$/)).toBeInTheDocument()
    expect(screen.getByText("Makerspace Demo")).toBeInTheDocument()
    expect(screen.getByText(/^dal /)).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Termina presenza" })
    ).toBeInTheDocument()
  })

  it("shows an existing check-in with elapsed time, start date and makerspace", async () => {
    seedActiveCheckin(new Date("2026-11-30T15:30:00"))
    await renderDashboard()

    expect(await screen.findByText("Makerspace Demo")).toBeInTheDocument()
    expect(screen.getByText(/^dal lunedì 30 novembre/)).toHaveTextContent(
      "15:30"
    )
  })

  it("polls GET /api/v1/checkin every 5 seconds", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] })
    const status = vi.spyOn(api.checkin, "status")
    await renderDashboard()
    await checkInButton()
    const callsAfterMount = status.mock.calls.length

    // Checked in from another device: the card picks it up on the next poll.
    seedActiveCheckin()
    await act(() => vi.advanceTimersByTimeAsync(CHECKIN_POLL_INTERVAL_MS))

    expect(await screen.findByText("Makerspace Demo")).toBeInTheDocument()
    expect(status.mock.calls.length).toBe(callsAfterMount + 1)
  })

  it("refreshes the status when the dialog is closed", async () => {
    const status = vi.spyOn(api.checkin, "status")
    const { user } = await renderDashboard()
    await user.click(await checkInButton())
    const callsBeforeClose = status.mock.calls.length

    await user.click(screen.getByRole("button", { name: "Annulla" }))

    await waitFor(() =>
      expect(status.mock.calls.length).toBe(callsBeforeClose + 1)
    )
  })

  it("ends the check-in only with the code of the same makerspace", async () => {
    seedActiveCheckin()
    const { user } = await renderDashboard()

    await user.click(
      await screen.findByRole("button", { name: "Termina presenza" })
    )
    expect(
      screen.getByRole("dialog", { name: "Termina la presenza" })
    ).toBeInTheDocument()

    await user.type(codeInput(), OTHER_MAKERSPACE_CODE)
    expect(
      await screen.findByText(/Codice non valido per questo Makerspace/)
    ).toBeInTheDocument()

    await user.type(codeInput(), DEMO_CODE)

    expect(
      await screen.findByRole("button", { name: "Sono presente!" })
    ).toBeInTheDocument()
    expect(db.checkins[DEMO_USER.id]).toBeUndefined()
  })
})
