import { render } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createMemoryRouter, RouterProvider } from "react-router"

import { createMockAuthClient } from "@/features/auth/auth-client"
import { AuthProvider } from "@/features/auth/auth-provider"
import { db, DEMO_USER, persist } from "@/mocks/db"
import { routes } from "@/router"

/** Signs the demo user in on the mock backend before rendering. */
export function signInAsDemoUser() {
  db.sessionUserId = DEMO_USER.id
  persist()
  return DEMO_USER
}

/** Renders the whole app (real routes, auth and mocked API) at `url`. */
export function renderApp(url = "/") {
  const router = createMemoryRouter(routes, { initialEntries: [url] })
  const user = userEvent.setup()
  const utils = render(
    <AuthProvider client={createMockAuthClient()}>
      <RouterProvider router={router} />
    </AuthProvider>
  )

  const currentUrl = () => {
    const { pathname, search, hash } = router.state.location
    return `${pathname}${search}${hash}`
  }

  return { ...utils, user, router, currentUrl }
}
