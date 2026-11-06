import { createOpaqueToken, safeEqual } from "../utils/crypto.js";
import { CSRF_COOKIE, setCsrfCookie } from "../utils/cookies.js";
import { HttpError } from "../utils/http.js";
import { env } from "../config/env.js";

export function issueCsrfToken(_req, res) {
  const token = createOpaqueToken(32);
  setCsrfCookie(res, token);
  res.json({ data: { csrfToken: token } });
}

export function requireCsrf(req, _res, next) {
  const origin = req.get("origin");
  if (origin && origin !== env.FRONTEND_URL) {
    return next(new HttpError(403, "Request origin is not allowed"));
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const headerToken = req.get("x-csrf-token");
  if (!safeEqual(cookieToken, headerToken)) {
    return next(new HttpError(403, "CSRF token missing or invalid"));
  }
  next();
}
