import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../../config/database.js";
import { env } from "../../config/env.js";
import { createOpaqueToken, hashToken } from "../../utils/crypto.js";
import { HttpError } from "../../utils/http.js";

const ACCESS_TTL = "15m";
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function issueAccessToken(user, sessionId) {
  return jwt.sign({ sid: sessionId }, env.JWT_ACCESS_SECRET, {
    subject: user.id,
    issuer: "bookflow-api",
    audience: "bookflow-web",
    algorithm: "HS256",
    expiresIn: ACCESS_TTL,
  });
}

export class AuthService {
  async register({ name, email, password }) {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        role: "USER",
      },
    });
    return { user, ...(await this.createSession(user)) };
  }

  async login({ email, password, adminOnly = false }) {
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    const passwordMatches = user?.passwordHash
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

    if (!user || !passwordMatches || !user.isActive || (adminOnly && user.role !== "ADMIN")) {
      throw new HttpError(401, adminOnly ? "Invalid admin credentials" : "Invalid email or password");
    }
    return { user, ...(await this.createSession(user)) };
  }

  async createSession(user) {
    const refreshToken = createOpaqueToken(48);
    const refreshSession = await prisma.refreshSession.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });
    return { accessToken: issueAccessToken(user, refreshSession.id), refreshToken };
  }

  async rotateRefreshToken(refreshToken) {
    if (!refreshToken) throw new HttpError(401, "Refresh session required");
    const tokenHash = hashToken(refreshToken);
    const replacementToken = createOpaqueToken(48);

    const outcome = await prisma.$transaction(async (tx) => {
      const session = await tx.refreshSession.findUnique({ where: { tokenHash } });
      if (!session) return { invalid: true };

      if (session.revokedAt) return { reuseDetected: true, userId: session.userId };
      const now = new Date();
      if (session.expiresAt <= now) {
        await tx.refreshSession.updateMany({
          where: { id: session.id, revokedAt: null },
          data: { revokedAt: now },
        });
        return { invalid: true };
      }

      const user = await tx.user.findUnique({ where: { id: session.userId } });
      if (!user || !user.isActive) {
        await tx.refreshSession.updateMany({
          where: { id: session.id, revokedAt: null },
          data: { revokedAt: now },
        });
        return { invalid: true };
      }

      // Conditional update makes rotation single-use even when two refresh
      // requests arrive concurrently with the same token.
      const revoked = await tx.refreshSession.updateMany({
        where: { id: session.id, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now },
      });
      if (revoked.count !== 1) return { reuseDetected: true, userId: session.userId };

      const replacementSession = await tx.refreshSession.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(replacementToken),
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        },
      });
      return {
        user,
        refreshToken: replacementToken,
        accessToken: issueAccessToken(user, replacementSession.id),
      };
    });

    if (outcome.reuseDetected) {
      await prisma.refreshSession.updateMany({
        where: { userId: outcome.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new HttpError(401, "Refresh token reuse detected; sign in again");
    }
    if (outcome.invalid) throw new HttpError(401, "Refresh session is invalid or expired");
    return outcome;
  }

  async revokeRefreshToken(refreshToken) {
    if (!refreshToken) return;
    await prisma.refreshSession.updateMany({
      where: { tokenHash: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async findOrCreateGoogleUser({ googleId, email, name }) {
    return prisma.$transaction(async (tx) => {
      const linked = await tx.oAuthAccount.findUnique({
        where: { provider_providerAccountId: { provider: "GOOGLE", providerAccountId: googleId } },
        include: { user: true },
      });
      if (linked) {
        if (!linked.user.isActive) throw new HttpError(403, "Account is disabled");
        if (linked.user.role === "ADMIN") throw new HttpError(403, "Administrator accounts must use administrator login");
        return linked.user;
      }

      let user = await tx.user.findUnique({ where: { email: email.toLowerCase() } });
      if (!user) {
        user = await tx.user.create({
          data: {
            name: name || email.split("@")[0],
            email: email.toLowerCase(),
            emailVerifiedAt: new Date(),
            role: "USER",
          },
        });
      } else {
        if (!user.isActive) throw new HttpError(403, "Account is disabled");
        if (user.role === "ADMIN") throw new HttpError(403, "Administrator accounts must use administrator login");
        if (!user.emailVerifiedAt) {
          user = await tx.user.update({
            where: { id: user.id },
            data: { emailVerifiedAt: new Date() },
          });
        }
      }

      await tx.oAuthAccount.create({
        data: { userId: user.id, provider: "GOOGLE", providerAccountId: googleId },
      });
      return user;
    });
  }
}

export const authService = new AuthService();
