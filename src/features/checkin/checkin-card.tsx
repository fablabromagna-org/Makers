import * as React from "react"
import { useTranslation } from "react-i18next"
import {
  RiErrorWarningLine,
  RiLoginBoxLine,
  RiLogoutBoxRLine,
  RiMapPinLine,
} from "@remixicon/react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CheckinCodeDialog,
  type CheckinDialogMode,
} from "@/features/checkin/checkin-code-dialog"
import { ElapsedTime } from "@/features/checkin/elapsed-time"
import { useCheckinStatus } from "@/features/checkin/use-checkin-status"

const STARTED_AT_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
}

export function CheckinCard() {
  const { t, i18n } = useTranslation()
  const startedAtFormat = React.useMemo(
    () => new Intl.DateTimeFormat(i18n.language, STARTED_AT_FORMAT),
    [i18n.language]
  )
  const { status, error, refresh, update } = useCheckinStatus()
  const [dialogMode, setDialogMode] = React.useState<CheckinDialogMode | null>(
    null
  )

  const onDialogOpenChange = (open: boolean) => {
    if (open) return
    setDialogMode(null)
    void refresh()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("checkin.title")}</CardTitle>
        <CardDescription>
          {status?.active
            ? t("checkin.activeDescription")
            : t("checkin.inactiveDescription")}
        </CardDescription>
      </CardHeader>

      {(error || status === null || status.active) && (
        <CardContent className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <RiErrorWarningLine />
              <AlertDescription>{t("checkin.statusError")}</AlertDescription>
            </Alert>
          )}

          {status === null ? (
            <Skeleton className="h-16 w-full" />
          ) : status.active ? (
            <div className="flex flex-col items-center gap-1 py-2 text-center">
              <Badge variant="secondary">{t("checkin.presentFor")}</Badge>
              <ElapsedTime
                since={status.checkin.startedAt}
                className="font-heading text-5xl font-semibold tracking-tight tabular-nums"
              />
              <p className="text-xs text-muted-foreground">
                {t("checkin.since", {
                  date: startedAtFormat.format(
                    new Date(status.checkin.startedAt)
                  ),
                })}
              </p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <RiMapPinLine className="size-3" />
                {status.checkin.makerspace.name}
              </p>
            </div>
          ) : null}
        </CardContent>
      )}

      <CardFooter>
        {status?.active ? (
          <Button
            variant="outline"
            size="lg"
            className="w-full"
            onClick={() => setDialogMode("end")}
          >
            <RiLogoutBoxRLine data-icon="inline-start" />
            {t("checkin.checkOut")}
          </Button>
        ) : (
          <Button
            size="lg"
            className="w-full"
            disabled={status === null}
            onClick={() => setDialogMode("start")}
          >
            <RiLoginBoxLine data-icon="inline-start" />
            {t("checkin.checkIn")}
          </Button>
        )}
      </CardFooter>

      <CheckinCodeDialog
        mode={dialogMode ?? "start"}
        open={dialogMode !== null}
        onOpenChange={onDialogOpenChange}
        onSuccess={update}
      />
    </Card>
  )
}
