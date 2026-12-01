import type { TFunction } from "i18next"

import { it } from "@/i18n/locales/it"
import { ApiError } from "@/lib/api"

type ApiErrorCode = keyof typeof it.apiErrors

const isKnownCode = (code: string): code is ApiErrorCode =>
  Object.hasOwn(it.apiErrors, code)

/**
 * User-facing message for a failed request, in the current language.
 * Known API error codes are translated; unknown ones fall back to the
 * server's message, and network failures get a generic message.
 */
export function describeError(error: unknown, t: TFunction): string {
  if (error instanceof ApiError) {
    if (isKnownCode(error.code)) return t(`apiErrors.${error.code}`)
    return error.message || t("errors.generic")
  }
  return t("errors.network")
}
