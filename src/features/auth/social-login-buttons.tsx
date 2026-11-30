import * as React from "react"

import { AppleIcon, GoogleIcon } from "@/components/brand-icons"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { OAuthProvider } from "@/lib/api-types"

const PROVIDERS: Array<{
  id: OAuthProvider
  label: string
  icon: React.ComponentType<React.ComponentProps<"svg">>
}> = [
  { id: "google", label: "Continua con Google", icon: GoogleIcon },
  { id: "apple", label: "Continua con Apple", icon: AppleIcon },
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
  return (
    <div className="flex flex-col gap-2">
      {PROVIDERS.map(({ id, label, icon: Icon }) => (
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
          {label}
        </Button>
      ))}
    </div>
  )
}
