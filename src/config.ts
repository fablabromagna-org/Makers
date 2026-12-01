/**
 * App configuration: the only module that reads `import.meta.env`.
 * Values come from the committed `.env*` files (see `.env.example`) and are
 * validated at startup so a bad build fails fast with a clear message.
 *
 * Everything here ends up in the public bundle: never put secrets in it.
 */

export type AuthConfig =
  | { provider: "mock" }
  | {
      provider: "entra"
      /** Application (client) ID of the `makers-spa` app registration. */
      clientId: string
      /** External tenant authority, e.g. `https://<tenant>.ciamlogin.com/`. */
      authority: string
      /** Scope exposed by `makers-api`, e.g. `api://<app-id>/access_as_user`. */
      apiScope: string
    }

export type AppConfig = {
  /** Serve `/api` with the MSW mocks instead of the real backend. */
  useMocks: boolean
  auth: AuthConfig
}

export class ConfigError extends Error {
  readonly problems: string[]

  constructor(problems: string[]) {
    super(`Invalid configuration:\n${problems.map((p) => `- ${p}`).join("\n")}`)
    this.name = "ConfigError"
    this.problems = problems
  }
}

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const API_SCOPE = /^api:\/\/[^/\s]+\/[^/\s]+$/

export function parseConfig(env: Record<string, unknown>): AppConfig {
  const problems: string[] = []

  const read = (name: string): string | undefined => {
    const value = env[name]
    const text = typeof value === "string" ? value.trim() : ""
    if (!text) {
      problems.push(`${name} is required`)
      return undefined
    }
    return text
  }

  const check = (ok: boolean, problem: string) => {
    if (!ok) problems.push(problem)
  }

  const mocks = read("VITE_API_MOCKS")
  if (mocks !== undefined) {
    check(
      mocks === "true" || mocks === "false",
      'VITE_API_MOCKS must be "true" or "false"'
    )
  }

  const provider = read("VITE_AUTH_PROVIDER")
  if (provider !== undefined) {
    check(
      provider === "mock" || provider === "entra",
      'VITE_AUTH_PROVIDER must be "mock" or "entra"'
    )
  }

  let auth: AuthConfig = { provider: "mock" }
  if (provider === "entra") {
    const clientId = read("VITE_ENTRA_CLIENT_ID")
    if (clientId !== undefined) {
      check(GUID.test(clientId), "VITE_ENTRA_CLIENT_ID must be a GUID")
    }

    let authority = read("VITE_ENTRA_AUTHORITY")
    if (authority !== undefined) {
      check(isHttpsUrl(authority), "VITE_ENTRA_AUTHORITY must be an https URL")
      if (!authority.endsWith("/")) authority = `${authority}/`
    }

    const apiScope = read("VITE_ENTRA_API_SCOPE")
    if (apiScope !== undefined) {
      check(
        API_SCOPE.test(apiScope),
        'VITE_ENTRA_API_SCOPE must look like "api://<app-id>/<scope>"'
      )
    }

    auth = {
      provider: "entra",
      clientId: clientId ?? "",
      authority: authority ?? "",
      apiScope: apiScope ?? "",
    }
  }

  if (problems.length > 0) throw new ConfigError(problems)

  return { useMocks: mocks === "true", auth }
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

function loadConfig(): AppConfig {
  try {
    return parseConfig(import.meta.env)
  } catch (error) {
    // Fail loudly instead of leaving a blank page.
    const root = document.getElementById("root")
    if (root && error instanceof ConfigError) {
      const pre = document.createElement("pre")
      pre.style.cssText = "padding:1rem;white-space:pre-wrap;color:#b91c1c"
      pre.textContent = `${error.message}\n\nSee .env.example.`
      root.replaceChildren(pre)
    }
    throw error
  }
}

/** Validated configuration of the running app. */
export const config: AppConfig = loadConfig()
