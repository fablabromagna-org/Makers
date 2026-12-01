import type { Messages } from "@/i18n/locales/it"

export const en: Messages = {
  common: {
    or: "or",
    cancel: "Cancel",
    loading: "Loading…",
  },
  language: {
    label: "Language",
  },
  auth: {
    signIn: "Sign in",
    createAccount: "Create account",
    continueWith: "Continue with {{provider}}",
    socialPrivacyNotice:
      "By signing in with Google or Apple you accept the <policy>privacy policy</policy>.",
  },
  consent: {
    title: "Privacy policy",
    description:
      "To use Makers you must accept the FabLab Romagna privacy policy.",
    accept: "I have read and accept the <policy>privacy policy</policy>.",
    required: "You must accept the privacy policy to continue.",
    continue: "Continue",
  },
  shell: {
    userMenu: "User menu",
    signOut: "Sign out",
  },
  dashboard: {
    greeting: "Hi, {{name}}!",
  },
  checkin: {
    title: "Attendance",
    activeDescription: "You are checked in.",
    inactiveDescription: "Check in when you arrive at a Makerspace.",
    statusError: "Unable to update your check-in status. Retrying shortly…",
    presentFor: "Checked in for",
    since: "since {{date}}",
    checkIn: "I'm here!",
    checkOut: "End check-in",
    codeLabel: "6-digit code",
    dialog: {
      start: {
        title: "Check in",
        description: "Enter the 6-digit code shown on the Makerspace screen.",
        submit: "Confirm check-in",
      },
      end: {
        title: "End your check-in",
        description: "Enter the 6-digit code shown on the screen to check out.",
        submit: "End check-in",
      },
    },
  },
  notFound: {
    title: "Page not found",
    description: "The page you are looking for does not exist or was moved.",
    home: "Back to home",
  },
  errors: {
    network: "Unable to reach the server. Try again.",
    generic: "Something went wrong. Try again.",
  },
  apiErrors: {
    unauthorized: "Your session has expired. Sign in again.",
    invalid_code_format: "The code must have 6 digits.",
    invalid_code: "Invalid or expired code. Check the screen and try again.",
    wrong_makerspace:
      "This code is for another Makerspace. Check the screen and try again.",
    already_checked_in: "You are already checked in.",
    not_checked_in: "You are not checked in.",
  },
}
