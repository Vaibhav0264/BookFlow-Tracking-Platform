import { env } from "../config/env.js";

export const ACCESS_COOKIE = "bookflow.access";
export const REFRESH_COOKIE = "bookflow.refresh";
export const CSRF_COOKIE = "bookflow.csrf";
export const OAUTH_STATE_COOKIE = "bookflow.oauth_state";
export const OAUTH_NONCE_COOKIE = "bookflow.oauth_nonce";

const common = {
  secure: env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAME_SITE,
};

export function setAccessCookie(res, token) {
  res.cookie(ACCESS_COOKIE, token, {
    ...common, httpOnly: true, path: "/", maxAge: 15 * 60 * 1000,
  });
}

export function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, {
    ...common, httpOnly: true, path: "/api/v1/auth", maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

export function setCsrfCookie(res, token) {
  res.cookie(CSRF_COOKIE, token, {
    ...common, httpOnly: false, path: "/", maxAge: 30 * 24 * 60 * 60 * 1000,
  });
}

export function setOAuthCookie(res, name, token) {
  res.cookie(name, token, {
    ...common, httpOnly: true, path: "/api/v1/auth/google", maxAge: 10 * 60 * 1000,
  });
}

export function clearAuthCookies(res) {
  res.clearCookie(ACCESS_COOKIE, { ...common, httpOnly: true, path: "/" });
  res.clearCookie(REFRESH_COOKIE, { ...common, httpOnly: true, path: "/api/v1/auth" });
}

export function clearOAuthCookies(res) {
  for (const name of [OAUTH_STATE_COOKIE, OAUTH_NONCE_COOKIE]) {
    res.clearCookie(name, { ...common, httpOnly: true, path: "/api/v1/auth/google" });
  }
}
