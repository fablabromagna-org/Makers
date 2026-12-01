import { RiErrorWarningLine } from "@remixicon/react"
import { Link, useSearchParams } from "react-router"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Field,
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

export function LoginPage() {
  const { login, loginWithProvider } = useAuth()
  const [searchParams] = useSearchParams()
  const { pending, error, run } = useAuthAction()

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run("form", () =>
      login({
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
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={!!error || undefined}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={!!error || undefined}
            />
          </Field>
          <Button type="submit" size="lg" disabled={pending !== null}>
            {pending === "form" && <Spinner data-icon="inline-start" />}
            Accedi
          </Button>
          <FieldSeparator>oppure</FieldSeparator>
          <SocialLoginButtons
            pendingProvider={pending === "form" ? null : pending}
            disabled={pending !== null}
            onSelect={onProvider}
          />
          <p className="text-center text-sm text-muted-foreground">
            Non hai un account?{" "}
            <Link
              to={withRedirect("/register", searchParams.get(REDIRECT_PARAM))}
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Registrati
            </Link>
          </p>
        </FieldGroup>
      </form>
    </AuthLayout>
  )
}
