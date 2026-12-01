import { RiErrorWarningLine } from "@remixicon/react"
import { useTranslation } from "react-i18next"
import { useSearchParams } from "react-router"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { FieldSeparator } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { AuthLayout } from "@/features/auth/auth-layout"
import { useAuth } from "@/features/auth/auth-provider"
import { REDIRECT_PARAM, safeRedirect } from "@/features/auth/redirect"
import { SocialLoginButtons } from "@/features/auth/social-login-buttons"
import { useAuthAction } from "@/features/auth/use-auth-action"
import type { OAuthProvider } from "@/lib/api-types"

/**
 * Entry point for signed-out users. Credentials are typed only on
 * Microsoft's hosted page: every button starts that flow.
 */
export function LoginPage() {
  const { t } = useTranslation()
  const { signIn } = useAuth()
  const [searchParams] = useSearchParams()
  const { pending, error, run } = useAuthAction()
  const returnTo = safeRedirect(searchParams.get(REDIRECT_PARAM))

  const onProvider = (provider: OAuthProvider) =>
    void run(provider, () => signIn({ provider, returnTo }))

  return (
    <AuthLayout>
      <div className="flex flex-col gap-4">
        {error && (
          <Alert variant="destructive">
            <RiErrorWarningLine />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-col gap-2">
          <Button
            size="lg"
            disabled={pending !== null}
            onClick={() => void run("signIn", () => signIn({ returnTo }))}
          >
            {pending === "signIn" && <Spinner data-icon="inline-start" />}
            {t("auth.signIn")}
          </Button>
          <Button
            variant="secondary"
            size="lg"
            disabled={pending !== null}
            onClick={() =>
              void run("signUp", () => signIn({ signUp: true, returnTo }))
            }
          >
            {pending === "signUp" && <Spinner data-icon="inline-start" />}
            {t("auth.createAccount")}
          </Button>
        </div>
        <FieldSeparator>{t("common.or")}</FieldSeparator>
        <SocialLoginButtons
          pendingProvider={
            pending === "google" || pending === "apple" ? pending : null
          }
          disabled={pending !== null}
          onSelect={onProvider}
        />
      </div>
    </AuthLayout>
  )
}
