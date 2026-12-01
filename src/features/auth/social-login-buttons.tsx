import * as React from "react"
import { Trans, useTranslation } from "react-i18next"

import { AppleIcon, GoogleIcon } from "@/components/brand-icons"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { privacyPolicyLink } from "@/features/auth/privacy-policy"
import type { OAuthProvider } from "@/lib/api-types"

const PROVIDERS: Array<{
  id: OAuthProvider
  name: string
  icon: React.ComponentType<React.ComponentProps<"svg">>
}> = [
  { id: "google", name: "Google", icon: GoogleIcon },
  { id: "apple", name: "Apple", icon: AppleIcon },
]

export function SocialLoginButtons({
  pendingProvider,
  disabled,
  onSelect,
}: {
  pendingProvider: OAuthProvider | null
  disabled: boolean
  onSelect: (provider: OAuthProvider) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-2">
      {PROVIDERS.map(({ id, name, icon: Icon }) => (
        <Button
          key={id}
          type="button"
          variant="outline"
          size="lg"
          disabled={disabled}
          onClick={() => onSelect(id)}
        >
          {pendingProvider === id ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <Icon data-icon="inline-start" />
          )}
          {t("auth.continueWith", { provider: name })}
        </Button>
      ))}
      <p className="text-center text-xs text-muted-foreground">
        <Trans
          i18nKey="auth.socialPrivacyNotice"
          components={{ policy: privacyPolicyLink }}
        />
      </p>
    </div>
  )
}
