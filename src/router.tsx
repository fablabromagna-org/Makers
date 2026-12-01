import { createBrowserRouter, type RouteObject } from "react-router"

import { AppShell } from "@/components/app-shell"
import { LoginPage } from "@/features/auth/login-page"
import { GuestOnly, RequireAuth } from "@/features/auth/route-guards"
import { DashboardPage } from "@/features/dashboard/dashboard-page"
import { NotFoundPage } from "@/features/not-found/not-found-page"

export const routes: RouteObject[] = [
  {
    // Public page (only for signed-out users). Sign-up has no page of its
    // own: "Crea account" opens the hosted sign-up screen.
    element: <GuestOnly />,
    children: [{ path: "/login", element: <LoginPage /> }],
  },
  {
    // Everything else requires login, including unknown URLs, so that the
    // original URL is preserved through the login redirect.
    element: <RequireAuth />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]

export const router = createBrowserRouter(routes)
