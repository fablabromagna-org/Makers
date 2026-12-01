import "i18next"

import type { Messages } from "@/i18n/locales/it"

// Type-checks translation keys: t("auth.signIn") compiles, typos don't.
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation"
    resources: { translation: Messages }
  }
}
