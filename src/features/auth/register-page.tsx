import * as React from "react"
import { RiErrorWarningLine } from "@remixicon/react"
import { Trans, useTranslation } from "react-i18next"
import { Link, useSearchParams } from "react-router"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { AuthLayout } from "@/features/auth/auth-layout"
import { useAuth } from "@/features/auth/auth-provider"
import { privacyPolicyLink } from "@/features/auth/privacy-policy"
import { REDIRECT_PARAM, withRedirect } from "@/features/auth/redirect"
import { SocialLoginButtons } from "@/features/auth/social-login-buttons"
import { useAuthAction } from "@/features/auth/use-auth-action"
import type { OAuthProvider } from "@/lib/api-types"

const MIN_PASSWORD_LENGTH = 8

export function RegisterPage() {
  const { t } = useTranslation()
  const { register, loginWithProvider } = useAuth()
  const [searchParams] = useSearchParams()
  const { pending, error, run } = useAuthAction()
  const [privacyAccepted, setPrivacyAccepted] = React.useState(false)
  const [privacyMissing, setPrivacyMissing] = React.useState(false)

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!privacyAccepted) {
      setPrivacyMissing(true)
      return
    }
    const form = new FormData(event.currentTarget)
    void run("form", () =>
      register({
        firstName: String(form.get("firstName")),
        lastName: String(form.get("lastName")),
        email: String(form.get("email")),
        password: String(form.get("password")),
        privacyPolicyAccepted: true,
      })
    )
  }

  // Google and Apple users accept the policy through the notice under the
  // buttons, so the checkbox only gates the email sign-up.
  const onProvider = (provider: OAuthProvider) =>
    void run(provider, () => loginWithProvider(provider))

  return (
    <AuthLayout>
      <form onSubmit={onSubmit}>
        <FieldGroup>
          {error && (
            <Alert variant="destructive">
              <RiErrorWarningLine />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor="firstName" className="sr-only">
                {t("auth.firstName")}
              </FieldLabel>
              <Input
                id="firstName"
                name="firstName"
                placeholder={t("auth.firstName")}
                autoComplete="given-name"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="lastName" className="sr-only">
                {t("auth.lastName")}
              </FieldLabel>
              <Input
                id="lastName"
                name="lastName"
                placeholder={t("auth.lastName")}
                autoComplete="family-name"
                required
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="email" className="sr-only">
              {t("auth.email")}
            </FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder={t("auth.email")}
              autoComplete="email"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password" className="sr-only">
              {t("auth.password")}
            </FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder={t("auth.newPasswordPlaceholder", {
                min: MIN_PASSWORD_LENGTH,
              })}
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
          </Field>
          <Field
            orientation="horizontal"
            data-invalid={privacyMissing || undefined}
          >
            <Checkbox
              id="privacyPolicy"
              checked={privacyAccepted}
              onCheckedChange={(checked) => {
                setPrivacyAccepted(checked)
                if (checked) setPrivacyMissing(false)
              }}
              aria-invalid={privacyMissing || undefined}
              aria-describedby={
                privacyMissing ? "privacyPolicy-error" : undefined
              }
            />
            <div className="flex flex-col gap-1">
              <FieldLabel htmlFor="privacyPolicy" className="font-normal">
                <span>
                  <Trans
                    i18nKey="auth.privacyConsent"
                    components={{ policy: privacyPolicyLink }}
                  />
                </span>
              </FieldLabel>
              {privacyMissing && (
                <FieldError id="privacyPolicy-error">
                  {t("auth.privacyRequired")}
                </FieldError>
              )}
            </div>
          </Field>
          <Button type="submit" size="lg" disabled={pending !== null}>
            {pending === "form" && <Spinner data-icon="inline-start" />}
            {t("auth.createAccount")}
          </Button>
          <FieldSeparator>{t("common.or")}</FieldSeparator>
          <SocialLoginButtons
            pendingProvider={pending === "form" ? null : pending}
            disabled={pending !== null}
            onSelect={onProvider}
          />
          <p className="text-center text-sm text-muted-foreground">
            {t("auth.haveAccount")}{" "}
            <Link
              to={withRedirect("/login", searchParams.get(REDIRECT_PARAM))}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              {t("auth.signIn")}
            </Link>
          </p>
        </FieldGroup>
      </form>
    </AuthLayout>
  )
}
