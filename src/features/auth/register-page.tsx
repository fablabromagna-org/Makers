import { RiErrorWarningLine } from "@remixicon/react"
import { Link, useSearchParams } from "react-router"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { AuthLayout } from "@/features/auth/auth-layout"
import { useAuth } from "@/features/auth/auth-provider"
import { REDIRECT_PARAM, withRedirect } from "@/features/auth/redirect"
import { SocialLoginButtons } from "@/features/auth/social-login-buttons"
import { useAuthAction } from "@/features/auth/use-auth-action"
import type { OAuthProvider } from "@/lib/api-types"

const MIN_PASSWORD_LENGTH = 8

export function RegisterPage() {
  const { register, loginWithProvider } = useAuth()
  const [searchParams] = useSearchParams()
  const { pending, error, run } = useAuthAction()

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run("form", () =>
      register({
        firstName: String(form.get("firstName")),
        lastName: String(form.get("lastName")),
        email: String(form.get("email")),
        password: String(form.get("password")),
      })
    )
  }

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
              <FieldLabel htmlFor="firstName">Nome</FieldLabel>
              <Input
                id="firstName"
                name="firstName"
                autoComplete="given-name"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="lastName">Cognome</FieldLabel>
              <Input
                id="lastName"
                name="lastName"
                autoComplete="family-name"
                required
              />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={MIN_PASSWORD_LENGTH}
              required
            />
            <FieldDescription>
              Almeno {MIN_PASSWORD_LENGTH} caratteri.
            </FieldDescription>
          </Field>
          <Button type="submit" size="lg" disabled={pending !== null}>
            {pending === "form" && <Spinner data-icon="inline-start" />}
            Crea account
          </Button>
          <FieldSeparator>oppure</FieldSeparator>
          <SocialLoginButtons
            pendingProvider={pending === "form" ? null : pending}
            disabled={pending !== null}
            onSelect={onProvider}
          />
          <p className="text-center text-sm text-muted-foreground">
            Hai già un account?{" "}
            <Link
              to={withRedirect("/login", searchParams.get(REDIRECT_PARAM))}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Accedi
            </Link>
          </p>
        </FieldGroup>
      </form>
    </AuthLayout>
  )
}
