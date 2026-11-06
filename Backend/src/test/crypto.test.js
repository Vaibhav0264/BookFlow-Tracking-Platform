import { describe, expect, it } from "vitest";
import { createOpaqueToken, hashToken, safeEqual } from "../utils/crypto.js";

describe("authentication token utilities", () => {
  it("creates a high-entropy URL-safe opaque token", () => {
    const token = createOpaqueToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(token.length).toBeGreaterThan(50);
  });

  it("hashes tokens deterministically without returning the original", () => {
    const token = createOpaqueToken();
    const first = hashToken(token);
    expect(first).toHaveLength(64);
    expect(hashToken(token)).toBe(first);
    expect(first).not.toBe(token);
  });

  it("compares CSRF values safely", () => {
    expect(safeEqual("same-token", "same-token")).toBe(true);
    expect(safeEqual("token-a", "token-b")).toBe(false);
    expect(safeEqual(undefined, "token-a")).toBe(false);
    expect(safeEqual("short", "longer")).toBe(false);
  });
});
