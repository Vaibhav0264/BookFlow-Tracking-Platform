import { z } from "zod";
import { OAuth2Client } from "google-auth-library";
import { env } from "../../config/env.js";
import { authService } from "./auth.service.js";
import { HttpError } from "../../utils/http.js";
import { createOpaqueToken, safeEqual } from "../../utils/crypto.js";
import {
  setAccessCookie, setRefreshCookie, clearAuthCookies,
  OAUTH_STATE_COOKIE, OAUTH_NONCE_COOKIE, setOAuthCookie, clearOAuthCookies,
} from "../../utils/cookies.js";

const emailSchema = z.string().trim().email().max(255);
const passwordSchema = z.string().min(10).refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Password must be no more than 72 UTF-8 bytes");
const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: passwordSchema,
}).strict();
const loginSchema = z.object({ email: emailSchema, password: passwordSchema }).strict();

const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_CALLBACK_URL);
const googleClient = googleEnabled
  ? new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, env.GOOGLE_CALLBACK_URL)
  : null;

function parse(schema, body, message) {
  const result = schema.safeParse(body);
  if (!result.success) throw new HttpError(400, message, result.error.issues);
  return result.data;
}

function sanitizeUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function setSessionCookies(res, session) {
  setAccessCookie(res, session.accessToken);
  setRefreshCookie(res, session.refreshToken);
}

export const authController = {
  register: async (req, res) => {
    const input = parse(registerSchema, req.body, "Invalid registration details");
    const session = await authService.register(input);
    setSessionCookies(res, session);
    res.status(201).json({ data: { user: sanitizeUser(session.user) } });
  },

  login: async (req, res) => {
    const input = parse(loginSchema, req.body, "Invalid login details");
    const session = await authService.login(input);
    setSessionCookies(res, session);
    res.json({ data: { user: sanitizeUser(session.user) } });
  },

  adminLogin: async (req, res) => {
    const input = parse(loginSchema, req.body, "Invalid admin login details");
    const session = await authService.login({ ...input, adminOnly: true });
    setSessionCookies(res, session);
    res.json({ data: { user: sanitizeUser(session.user) } });
  },

  me: (req, res) => res.json({ data: { user: sanitizeUser(req.user) } }),

  refresh: async (req, res) => {
    const session = await authService.rotateRefreshToken(req.cookies?.["bookflow.refresh"]);
    setSessionCookies(res, session);
    res.json({ data: { user: sanitizeUser(session.user) } });
  },

  logout: async (req, res) => {
    await authService.revokeRefreshToken(req.cookies?.["bookflow.refresh"]);
    clearAuthCookies(res);
    res.status(204).end();
  },

  googleStart: (req, res) => {
    if (!googleClient) throw new HttpError(503, "Google sign-in is not configured");
    const state = createOpaqueToken(32);
    const nonce = createOpaqueToken(32);
    setOAuthCookie(res, OAUTH_STATE_COOKIE, state);
    setOAuthCookie(res, OAUTH_NONCE_COOKIE, nonce);
    const url = googleClient.generateAuthUrl({
      access_type: "online",
      prompt: "select_account",
      scope: ["openid", "email", "profile"],
      state,
      nonce,
    });
    res.redirect(url);
  },

  googleCallback: async (req, res) => {
    const state = String(req.query.state || "");
    const code = String(req.query.code || "");
    const savedState = req.cookies?.[OAUTH_STATE_COOKIE];
    const savedNonce = req.cookies?.[OAUTH_NONCE_COOKIE];
    clearOAuthCookies(res);

    if (!googleClient || !code || !safeEqual(state, savedState) || !savedNonce) {
      return res.redirect(env.GOOGLE_FAILURE_REDIRECT);
    }

    try {
      const { tokens } = await googleClient.getToken(code);
      if (!tokens.id_token) throw new Error("Google did not return an ID token");
      const ticket = await googleClient.verifyIdToken({
        idToken: tokens.id_token,
        audience: env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      if (!payload?.sub || !payload.email || payload.email_verified !== true || !safeEqual(payload.nonce, savedNonce)) {
        throw new Error("Google identity verification failed");
      }

      const user = await authService.findOrCreateGoogleUser({
        googleId: payload.sub,
        email: payload.email,
        name: payload.name,
      });
      const session = await authService.createSession(user);
      setSessionCookies(res, session);
      res.redirect(env.GOOGLE_SUCCESS_REDIRECT);
    } catch (error) {
      console.error(JSON.stringify({ level: "warn", event: "google_oauth_failed", message: error.message }));
      res.redirect(env.GOOGLE_FAILURE_REDIRECT);
    }
  },
};
