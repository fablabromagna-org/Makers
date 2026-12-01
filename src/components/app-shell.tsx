import { RiLogoutBoxRLine } from "@remixicon/react"
import { useTranslation } from "react-i18next"
import { Link, Outlet } from "react-router"

import logoUrl from "@/assets/fablab-romagna-logo.svg"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/features/auth/auth-provider"

function initials(firstName: string, lastName: string) {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase()
}

/** Layout for signed-in pages: top bar with the user menu. */
export function AppShell() {
  const { t } = useTranslation()
  const { user, signOut } = useAuth()

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
          <Link
            to="/"
            className="flex items-center gap-2 font-heading font-semibold"
          >
            <img src={logoUrl} alt="" className="size-7" />
            Makers
          </Link>
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            {user && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t("shell.userMenu")}
                    />
                  }
                >
                  <Avatar className="size-7">
                    <AvatarFallback>
                      {initials(user.firstName, user.lastName)}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-56">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="flex flex-col">
                      <span className="text-foreground">
                        {user.firstName} {user.lastName}
                      </span>
                      <span className="truncate text-xs font-normal">
                        {user.email}
                      </span>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem onClick={() => void signOut()}>
                      <RiLogoutBoxRLine />
                      {t("shell.signOut")}
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
