import { useTranslation } from "react-i18next"

import { useAuth } from "@/features/auth/auth-provider"
import { CheckinCard } from "@/features/checkin/checkin-card"

export function DashboardPage() {
  const { t } = useTranslation()
  const { user } = useAuth()

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">
        {t("dashboard.greeting", { name: user?.firstName })}
      </h1>
      <div className="max-w-md">
        <CheckinCard />
      </div>
    </div>
  )
}
