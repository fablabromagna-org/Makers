import { Navigate, Outlet, useLocation, useSearchParams } from "react-router"

import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/features/auth/auth-provider"
import {
  locationToUrl,
  REDIRECT_PARAM,
  safeRedirect,
  withRedirect,
} from "@/features/auth/redirect"

function FullPageSpinner() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Spinner className="size-6 text-muted-foreground" />
      <span className="sr-only">Caricamento…</span>
    </div>
  )
}

/** Wraps every page that requires login (all of them, for now). */
export function RequireAuth() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === "loading") return <FullPageSpinner />
  if (status === "anonymous") {
    return (
      <Navigate to={withRedirect("/login", locationToUrl(location))} replace />
    )
  }
  return <Outlet />
}

/** Login/registration pages: signed-in users go straight to their destination. */
export function GuestOnly() {
  const { status } = useAuth()
  const [searchParams] = useSearchParams()

  if (status === "loading") return <FullPageSpinner />
  if (status === "authenticated") {
    return (
      <Navigate to={safeRedirect(searchParams.get(REDIRECT_PARAM))} replace />
    )
  }
  return <Outlet />
}
