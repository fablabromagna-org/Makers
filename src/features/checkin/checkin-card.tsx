import * as React from "react"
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

const startedAtFormat = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
})

export function CheckinCard() {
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
        <CardTitle>Presenza</CardTitle>
        <CardDescription>
          {status?.active
            ? "Sei registrato come presente."
            : "Registra la tua presenza quando arrivi in un Makerspace."}
        </CardDescription>
      </CardHeader>

      {(error || status === null || status.active) && (
        <CardContent className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <RiErrorWarningLine />
              <AlertDescription>
                Impossibile aggiornare lo stato della presenza. Riprovo tra
                poco…
              </AlertDescription>
            </Alert>
          )}

          {status === null ? (
            <Skeleton className="h-16 w-full" />
          ) : status.active ? (
            <div className="flex flex-col items-center gap-1 py-2 text-center">
              <Badge variant="secondary">Presente da</Badge>
              <ElapsedTime
                since={status.checkin.startedAt}
                className="font-heading text-5xl font-semibold tracking-tight tabular-nums"
              />
              <p className="text-xs text-muted-foreground">
                dal {startedAtFormat.format(new Date(status.checkin.startedAt))}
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
            Termina presenza
          </Button>
        ) : (
          <Button
            size="lg"
            className="w-full"
            disabled={status === null}
            onClick={() => setDialogMode("start")}
          >
            <RiLoginBoxLine data-icon="inline-start" />
            Sono presente!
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
