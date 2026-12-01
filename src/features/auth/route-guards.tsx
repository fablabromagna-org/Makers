import { useTranslation } from "react-i18next"
import { Navigate, Outlet, useLocation, useSearchParams } from "react-router"

import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/features/auth/auth-provider"
import { PrivacyConsentPage } from "@/features/auth/privacy-consent-page"
import {
  locationToUrl,
  REDIRECT_PARAM,
  safeRedirect,
  withRedirect,
} from "@/features/auth/redirect"

function FullPageSpinner() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-svh items-center justify-center">
      <Spinner className="size-6 text-muted-foreground" />
      <span className="sr-only">{t("common.loading")}</span>
    </div>
  )
}

/** Wraps every page that requires login (all of them, for now). */
export function RequireAuth() {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === "loading") return <FullPageSpinner />
  if (status === "anonymous") {
    return (
      <Navigate to={withRedirect("/login", locationToUrl(location))} replace />
    )
  }
  // Rendered in place of the page, so the URL (and the original
  // destination) stays the same until the policy is accepted.
  if (user.privacyConsentRequired) return <PrivacyConsentPage />
  return <Outlet />
}

/** Login page: signed-in users go straight to their destination. */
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
