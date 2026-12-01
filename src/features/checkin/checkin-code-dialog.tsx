import * as React from "react"
import { useTranslation } from "react-i18next"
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
import { describeError } from "@/i18n/errors"
import { api } from "@/lib/api"
import type { CheckinStatus } from "@/lib/api-types"

export const CODE_LENGTH = 6

export type CheckinDialogMode = "start" | "end"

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
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(`checkin.dialog.${mode}.title`)}</DialogTitle>
          <DialogDescription>
            {t(`checkin.dialog.${mode}.description`)}
          </DialogDescription>
        </DialogHeader>
        {/* Remount on every open so the code and errors start empty. */}
        {open && (
          <CodeForm
            mode={mode}
            submitLabel={t(`checkin.dialog.${mode}.submit`)}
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
  const { t } = useTranslation()
  // Keep the raw error so the message follows language changes.
  const [error, setError] = React.useState<unknown>(null)
  const errorMessage = error === null ? null : describeError(error, t)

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
      setError(err)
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
      <Field
        data-invalid={error !== null || undefined}
        className="items-center"
      >
        <InputOTP
          maxLength={CODE_LENGTH}
          pattern={REGEXP_ONLY_DIGITS}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          aria-label={t("checkin.codeLabel")}
          value={code}
          disabled={pending}
          onChange={(value) => {
            setCode(value)
            if (error !== null) setError(null)
          }}
          onComplete={(value: string) => void submit(value)}
          containerClassName="justify-center"
        >
          <InputOTPGroup>
            <InputOTPSlot
              index={0}
              aria-invalid={error !== null || undefined}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={1}
              aria-invalid={error !== null || undefined}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={2}
              aria-invalid={error !== null || undefined}
              className="size-11 text-lg"
            />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot
              index={3}
              aria-invalid={error !== null || undefined}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={4}
              aria-invalid={error !== null || undefined}
              className="size-11 text-lg"
            />
            <InputOTPSlot
              index={5}
              aria-invalid={error !== null || undefined}
              className="size-11 text-lg"
            />
          </InputOTPGroup>
        </InputOTP>
        {errorMessage && (
          <FieldError className="text-center">{errorMessage}</FieldError>
        )}
      </Field>
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>
          {t("common.cancel")}
        </DialogClose>
        <Button type="submit" disabled={pending || code.length !== CODE_LENGTH}>
          {pending && <Spinner data-icon="inline-start" />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  )
}
