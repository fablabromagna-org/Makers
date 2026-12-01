import * as React from "react"
import { RiErrorWarningLine } from "@remixicon/react"
import { Trans, useTranslation } from "react-i18next"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { AuthLayout } from "@/features/auth/auth-layout"
import { useAuth } from "@/features/auth/auth-provider"
import { privacyPolicyLink } from "@/features/auth/privacy-policy"
import { useAuthAction } from "@/features/auth/use-auth-action"

/**
 * Shown instead of any page while the member has not accepted the current
 * privacy policy. It covers every sign-in method (email, Google, Apple):
 * the consent is recorded by the API, not by the identity provider.
 */
export function PrivacyConsentPage() {
  const { t } = useTranslation()
  const { acceptPrivacyPolicy, signOut } = useAuth()
  const { pending, error, run } = useAuthAction()
  const [accepted, setAccepted] = React.useState(false)
  const [missing, setMissing] = React.useState(false)

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!accepted) {
      setMissing(true)
      return
    }
    void run("consent", acceptPrivacyPolicy)
  }

  return (
    <AuthLayout>
      <form onSubmit={onSubmit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 text-center">
          <h2 className="font-heading text-lg font-semibold">
            {t("consent.title")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("consent.description")}
          </p>
        </div>
        {error && (
          <Alert variant="destructive">
            <RiErrorWarningLine />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Field orientation="horizontal" data-invalid={missing || undefined}>
          <Checkbox
            id="privacyConsent"
            checked={accepted}
            onCheckedChange={(checked) => {
              setAccepted(checked)
              if (checked) setMissing(false)
            }}
            aria-invalid={missing || undefined}
            aria-describedby={missing ? "privacyConsent-error" : undefined}
          />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor="privacyConsent" className="font-normal">
              <span>
                <Trans
                  i18nKey="consent.accept"
                  components={{ policy: privacyPolicyLink }}
                />
              </span>
            </FieldLabel>
            {missing && (
              <FieldError id="privacyConsent-error">
                {t("consent.required")}
              </FieldError>
            )}
          </div>
        </Field>
        <div className="flex flex-col gap-2">
          <Button type="submit" size="lg" disabled={pending !== null}>
            {pending === "consent" && <Spinner data-icon="inline-start" />}
            {t("consent.continue")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            disabled={pending !== null}
            onClick={() => void signOut()}
          >
            {t("shell.signOut")}
          </Button>
        </div>
      </form>
    </AuthLayout>
  )
}
