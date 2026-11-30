import { act, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ElapsedTime, formatDuration } from "@/features/checkin/elapsed-time"

describe("formatDuration", () => {
  it.each([
    [0, "00:00:00"],
    [999, "00:00:00"],
    [65_000, "00:01:05"],
    [3_600_000, "01:00:00"],
    [(26 * 3600 + 7 * 60 + 9) * 1000, "26:07:09"],
    [-5_000, "00:00:00"],
  ])("formats %d ms as %s", (ms, expected) => {
    expect(formatDuration(ms)).toBe(expected)
  })
})

describe("ElapsedTime", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-11-30T10:00:00Z"))
  })
  afterEach(() => vi.useRealTimers())

  it("shows the time elapsed since `since` and ticks every second", () => {
    render(<ElapsedTime since="2026-11-30T09:58:55Z" />)
    expect(screen.getByText("00:01:05")).toHaveAttribute(
      "dateTime",
      "2026-11-30T09:58:55Z"
    )

    act(() => vi.advanceTimersByTime(1_000))
    expect(screen.getByText("00:01:06")).toBeInTheDocument()
  })
})
