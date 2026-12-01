import type {
  ApiErrorBody,
  CheckinStatus,
  LoginRequest,
  OAuthProvider,
  RegisterRequest,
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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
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
    login: (data: LoginRequest) => post<User>("/api/v1/auth/login", data),
    register: (data: RegisterRequest) =>
      post<User>("/api/v1/auth/register", data),
    // With the real backend this will likely become a redirect to the
    // provider's consent screen; the mock signs the user in directly.
    oauth: (provider: OAuthProvider) =>
      post<User>(`/api/v1/auth/oauth/${provider}`),
    logout: () => post<void>("/api/v1/auth/logout"),
  },
  checkin: {
    status: () => request<CheckinStatus>("/api/v1/checkin"),
    start: (code: string) => post<CheckinStatus>("/api/v1/checkin", { code }),
    end: (code: string) =>
      post<CheckinStatus>("/api/v1/checkin/checkout", { code }),
  },
}
