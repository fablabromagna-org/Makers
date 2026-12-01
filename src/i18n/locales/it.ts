/** Italian UI copy: the reference language, every other locale mirrors it. */
export const it = {
  common: {
    or: "oppure",
    cancel: "Annulla",
  },
  language: {
    label: "Lingua",
  },
  auth: {
    email: "Email",
    password: "Password",
    signIn: "Accedi",
    noAccount: "Non hai un account?",
    signUp: "Registrati",
    firstName: "Nome",
    lastName: "Cognome",
    newPasswordPlaceholder: "Password (almeno {{min}} caratteri)",
    createAccount: "Crea account",
    haveAccount: "Hai già un account?",
    continueWith: "Continua con {{provider}}",
    privacyConsent:
      "Ho letto e accetto l'<policy>informativa sulla privacy</policy>.",
    socialPrivacyNotice:
      "Accedendo con Google o Apple accetti l'<policy>informativa sulla privacy</policy>.",
    privacyRequired:
      "Per registrarti devi accettare l'informativa sulla privacy.",
  },
  shell: {
    userMenu: "Menu utente",
    signOut: "Esci",
  },
  dashboard: {
    greeting: "Ciao, {{name}}!",
  },
  checkin: {
    title: "Presenza",
    activeDescription: "Sei registrato come presente.",
    inactiveDescription:
      "Registra la tua presenza quando arrivi in un Makerspace.",
    statusError:
      "Impossibile aggiornare lo stato della presenza. Riprovo tra poco…",
    presentFor: "Presente da",
    since: "dal {{date}}",
    checkIn: "Sono presente!",
    checkOut: "Termina presenza",
    codeLabel: "Codice di 6 cifre",
    dialog: {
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
    },
  },
  notFound: {
    title: "Pagina non trovata",
    description: "La pagina che cerchi non esiste o è stata spostata.",
    home: "Torna alla home",
  },
  errors: {
    network: "Impossibile contattare il server. Riprova.",
    generic: "Si è verificato un errore. Riprova.",
  },
  /** Keyed by the `error` code returned by the API. */
  apiErrors: {
    unauthorized: "Sessione scaduta. Accedi di nuovo.",
    invalid_credentials: "Email o password non corretti.",
    email_taken: "Esiste già un account con questa email.",
    privacy_policy_required:
      "Per registrarti devi accettare l'informativa sulla privacy.",
    invalid_code_format: "Il codice deve avere 6 cifre.",
    invalid_code:
      "Codice non valido o scaduto. Controlla lo schermo e riprova.",
    wrong_makerspace:
      "Codice non valido per questo Makerspace. Controlla lo schermo e riprova.",
    already_checked_in: "Risulti già presente.",
    not_checked_in: "Non risulti presente.",
  },
}

export type Messages = typeof it
