import type {
  ApiErrorBody,
  CheckinStatus,
  MockSignInRequest,
  User,
} from "@/lib/api-types"

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

type AccessTokenProvider = () => Promise<string | null>

let getAccessToken: AccessTokenProvider | null = null

/** Set by AuthProvider: every request then carries the user's token. */
export function setAccessTokenProvider(provider: AccessTokenProvider | null) {
  getAccessToken = provider
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken ? await getAccessToken() : null
  const response = await fetch(path, {
    credentials: "include",
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  })

  if (response.status === 204) {
    return undefined as T
  }

  const body = await response.json().catch(() => null)

  if (!response.ok) {
    const error = body as Partial<ApiErrorBody> | null
    throw new ApiError(
      response.status,
      error?.error ?? "unknown_error",
      // Shown only for codes the UI doesn't translate (see i18n/errors.ts).
      error?.message ?? ""
    )
  }

  return body as T
}

const post = <T>(path: string, data?: unknown) =>
  request<T>(path, {
    method: "POST",
    body: data === undefined ? undefined : JSON.stringify(data),
  })

export const api = {
  auth: {
    me: () => request<User>("/api/v1/auth/me"),
    /** Mock only, see MockSignInRequest. */
    mockSignIn: (data: MockSignInRequest) =>
      post<User>("/api/v1/auth/mock-sign-in", data),
    /** Mock only: with Entra, sign-out is MSAL's logoutRedirect. */
    logout: () => post<void>("/api/v1/auth/logout"),
  },
  me: {
    acceptPrivacyPolicy: () => post<User>("/api/v1/me/privacy-consent"),
  },
  checkin: {
    status: () => request<CheckinStatus>("/api/v1/checkin"),
    start: (code: string) => post<CheckinStatus>("/api/v1/checkin", { code }),
    end: (code: string) =>
      post<CheckinStatus>("/api/v1/checkin/checkout", { code }),
  },
}
