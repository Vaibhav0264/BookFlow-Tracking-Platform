const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
}

interface ApiResponse<T> {
  data: T;
}

interface UserResponse {
  user: AuthUser;
}

interface CsrfResponse {
  csrfToken: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials extends LoginCredentials {
  name: string;
}

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: "include",
  });

  const payload: unknown =
    response.status === 204 ? null : await response.json().catch(() => null);

  if (!response.ok) {
    const errorPayload = payload as {
      error?: { message?: string };
      message?: string;
    } | null;

    const message =
      errorPayload?.error?.message ||
      errorPayload?.message ||
      "Something went wrong. Please try again.";

    throw new ApiError(message, response.status);
  }

  return payload as T;
}

/**
 * Fetches a new CSRF token.
 * The backend also stores the matching value in a cookie.
 */
async function getCsrfToken(): Promise<string> {
  const response = await request<ApiResponse<CsrfResponse>>("/auth/csrf");

  const token = response.data?.csrfToken;

  if (!token) {
    throw new Error("Unable to obtain CSRF token.");
  }

  return token;
}

/**
 * Sends a protected POST request with the double-submit CSRF token.
 */
async function csrfPost<T>(endpoint: string, body?: object): Promise<T> {
  const csrfToken = await getCsrfToken();

  return request<T>(endpoint, {
    method: "POST",
    headers: {
      "X-CSRF-Token": csrfToken,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

export async function registerUser(
  credentials: RegisterCredentials,
): Promise<AuthUser> {
  const response = await csrfPost<ApiResponse<UserResponse>>(
    "/auth/register",
    credentials,
  );

  return response.data.user;
}

export async function loginUser(
  credentials: LoginCredentials,
): Promise<AuthUser> {
  const response = await csrfPost<ApiResponse<UserResponse>>(
    "/auth/login",
    credentials,
  );

  return response.data.user;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await request<ApiResponse<UserResponse>>("/auth/me");

  return response.data.user;
}

/**
 * Restores an existing session by rotating the refresh token.
 */
export async function refreshSession(): Promise<AuthUser> {
  const response = await csrfPost<ApiResponse<UserResponse>>("/auth/refresh");

  return response.data.user;
}

export async function logoutUser(): Promise<void> {
  await csrfPost<void>("/auth/logout");
}

/**
 * Google sign-in must use browser navigation, not fetch().
 */
export const GOOGLE_AUTH_URL = `${API_BASE_URL}/auth/google`;
