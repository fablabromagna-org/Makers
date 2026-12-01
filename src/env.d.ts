/// <reference types="vite/client" />

// Variables documented in .env.example and validated by src/config.ts.
// Read them only through `config`, never via import.meta.env directly.
interface ImportMetaEnv {
  readonly VITE_API_MOCKS?: string
  readonly VITE_AUTH_PROVIDER?: string
  readonly VITE_ENTRA_CLIENT_ID?: string
  readonly VITE_ENTRA_AUTHORITY?: string
  readonly VITE_ENTRA_API_SCOPE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
