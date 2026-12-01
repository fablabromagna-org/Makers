import { http, HttpResponse } from "msw"
import { afterEach, describe, expect, it } from "vitest"

import { api, setAccessTokenProvider } from "@/lib/api"
import { server } from "@/mocks/node"

function captureAuthorization() {
  const seen: Array<string | null> = []
  server.use(
    http.get("/api/v1/checkin", ({ request }) => {
      seen.push(request.headers.get("Authorization"))
      return HttpResponse.json({ active: false, checkin: null })
    })
  )
  return seen
}

describe("api client", () => {
  afterEach(() => setAccessTokenProvider(null))

  it("sends the access token as a bearer token", async () => {
    const seen = captureAuthorization()
    setAccessTokenProvider(async () => "token-1")

    await api.checkin.status()

    expect(seen).toEqual(["Bearer token-1"])
  })

  it("sends no Authorization header without a token", async () => {
    const seen = captureAuthorization()
    setAccessTokenProvider(async () => null)

    await api.checkin.status()

    expect(seen).toEqual([null])
  })
})
