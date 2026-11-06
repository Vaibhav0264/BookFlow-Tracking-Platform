import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/database.js";
import { ACCESS_COOKIE } from "../utils/cookies.js";
import { HttpError, asyncHandler } from "../utils/http.js";

export const authenticate = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) throw new HttpError(401, "Authentication required");

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: "bookflow-api",
      audience: "bookflow-web",
      algorithms: ["HS256"],
    });
  } catch {
    throw new HttpError(401, "Access token is invalid or expired");
  }

  const activeSession = payload.sid
    ? await prisma.refreshSession.findFirst({
        where: {
          id: payload.sid,
          userId: payload.sub,
          revokedAt: null,
          expiresAt: { gt: new Date() },
          user: { isActive: true },
        },
        select: {
          user: { select: { id: true, name: true, email: true, role: true, isActive: true } },
        },
      })
    : null;

  if (!activeSession?.user) throw new HttpError(401, "Session expired or revoked");
  req.user = activeSession.user;
  next();
});

export function requireAdmin(req, _res, next) {
  if (req.user?.role !== "ADMIN") return next(new HttpError(403, "Administrator access required"));
  next();
}
