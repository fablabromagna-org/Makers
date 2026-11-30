import * as React from "react"
import { REGEXP_ONLY_DIGITS } from "input-otp"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError } from "@/components/ui/field"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"
import { api, ApiError } from "@/lib/api"
import type { CheckinStatus } from "@/lib/api-types"

export const CODE_LENGTH = 6

export type CheckinDialogMode = "start" | "end"

const COPY: Record<
  CheckinDialogMode,
  { title: string; description: string; submit: string }
> = {
  start: {
    title: "Registra la presenza",
    description:
      "Inserisci il codice di 6 cifre mostrato sullo schermo del Makerspace.",
    submit: "Conferma presenza",
  },
  end: {
    title: "Termina la presenza",
    description:
      "Inserisci il codice di 6 cifre mostrato sullo schermo per registrare l'uscita.",
    submit: "Termina presenza",
  },
}

export function CheckinCodeDialog({
  mode,
  open,
  onOpenChange,
  onSuccess,
}: {
  mode: CheckinDialogMode
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (status: CheckinStatus) => void
}) {
  const copy = COPY[mode]

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription>{copy.description}</DialogDescription>
        </DialogHeader>
        {/* Remount on every open so the code and errors start empty. */}
        {open && (
          <CodeForm
            mode={mode}
            submitLabel={copy.submit}
            onSuccess={(status) => {
              onSuccess(status)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function CodeForm({
  mode,
  submitLabel,
  onSuccess,
}: {
  mode: CheckinDialogMode
  submitLabel: string
  onSuccess: (status: CheckinStatus) => void
}) {
  const [code, setCode] = React.useState("")
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const submit = async (value: string) => {
    if (value.length !== CODE_LENGTH || pending) return
    setPending(true)
    setError(null)
    try {
      const status =
        mode === "start"
          ? await api.checkin.start(value)
          : await api.checkin.end(value)
      onSuccess(status)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossibile contattare il server. Riprova."
      )
      setCode("")
      setPending(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        void submit(code)
      }}
    >
      <Field data-invalid={!!error || undefined} className="items-center">
        <InputOTP
          maxLength={CODE_LENGTH}
          pattern={REGEXP_ONLY_DIGITS}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          aria-label="Codice di 6 cifre"
          value={code}
          disabled={pending}
          onChange={(value) => {
            setCode(value)
            if (error) setError(null)
          }}
          onComplete={(value: string) => void submit(value)}
          containerClassName="justify-center"
        >
          <InputOTPGroup>
            <InputOTPSlot
              index={0}
              aria-invalid={!!error || undefined}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={1}
              aria-invalid={!!error || undefined}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={2}
              aria-invalid={!!error || undefined}
              className="size-11 text-lg"
            />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot
              index={3}
              aria-invalid={!!error || undefined}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={4}
              aria-invalid={!!error || undefined}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={5}
              aria-invalid={!!error || undefined}
              className="size-11 text-lg"
            />
          </InputOTPGroup>
        </InputOTP>
        {error && <FieldError className="text-center">{error}</FieldError>}
      </Field>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>
          Annulla
        </DialogClose>
        <Button type="submit" disabled={pending || code.length !== CODE_LENGTH}>
          {pending && <Spinner data-icon="inline-start" />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  )
}
