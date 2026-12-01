import type * as React from "react"

import logoUrl from "@/assets/fablab-romagna-logo.svg"
import { LanguageSwitcher } from "@/components/language-switcher"

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-svh flex-col items-center justify-center px-4 py-10">
      <div className="absolute top-3 right-3">
        <LanguageSwitcher />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-8">
        <header className="flex flex-col items-center gap-3">
          <img src={logoUrl} alt="FabLab Romagna" className="size-20" />
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Makers
          </h1>
        </header>
        {children}
      </div>
    </main>
  )
}
