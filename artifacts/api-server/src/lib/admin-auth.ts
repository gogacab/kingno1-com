import {
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import type { Request, RequestHandler } from "express";

const adminCookieName = "kingno1_admin_session";
const adminSessionSeconds = 8 * 60 * 60;

type AdminConfig = {
  email: string;
  password: string;
  sessionSecret: string;
};

type AdminSessionPayload = {
  email: string;
  expiresAt: number;
};

function getAdminConfig(): AdminConfig | null {
  const email = process.env.KINGNO1_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.KINGNO1_ADMIN_PASSWORD;
  const sessionSecret = process.env.KINGNO1_ADMIN_SESSION_SECRET;

  if (
    !email ||
    !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
    !password ||
    password.length < 16 ||
    !sessionSecret ||
    sessionSecret.length < 32
  ) {
    return null;
  }

  return { email, password, sessionSecret };
}

export function isAdminAuthConfigured(): boolean {
  return getAdminConfig() !== null;
}

function timingSafeStringEqual(left: string, right: string): boolean {
  const leftDigest = createHash("sha256").update(left, "utf8").digest();
  const rightDigest = createHash("sha256").update(right, "utf8").digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export function adminCredentialsMatch(email: string, password: string): boolean {
  const config = getAdminConfig();
  if (!config) return false;
  return (
    email.trim().toLowerCase() === config.email &&
    timingSafeStringEqual(password, config.password)
  );
}

export function createAdminSessionToken() {
  const config = getAdminConfig();
  if (!config) return null;

  const payload: AdminSessionPayload = {
    email: config.email,
    expiresAt: Math.floor(Date.now() / 1000) + adminSessionSeconds,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = createHmac("sha256", config.sessionSecret)
    .update(encodedPayload)
    .digest("base64url");

  return {
    token: `${encodedPayload}.${signature}`,
    email: payload.email,
    expiresAt: new Date(payload.expiresAt * 1000),
    maxAge: adminSessionSeconds,
  };
}

export function getAdminSession(request: Request): {
  email: string;
  expiresAt: Date;
} | null {
  const config = getAdminConfig();
  const token = request.cookies?.[adminCookieName];
  if (!config || typeof token !== "string") return null;

  const [encodedPayload, encodedSignature, extra] = token.split(".");
  if (!encodedPayload || !encodedSignature || extra !== undefined) return null;

  const expectedSignature = createHmac("sha256", config.sessionSecret)
    .update(encodedPayload)
    .digest();
  let providedSignature: Buffer;
  try {
    providedSignature = Buffer.from(encodedSignature, "base64url");
  } catch {
    return null;
  }
  if (
    providedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(providedSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as Partial<AdminSessionPayload>;
    if (
      payload.email !== config.email ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      email: payload.email,
      expiresAt: new Date(payload.expiresAt * 1000),
    };
  } catch {
    return null;
  }
}

export function setAdminSessionCookie(
  response: Parameters<RequestHandler>[1],
  token: string,
  maxAge: number,
): void {
  response.cookie(adminCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/admin",
    maxAge: maxAge * 1000,
  });
}

export function clearAdminSessionCookie(
  response: Parameters<RequestHandler>[1],
): void {
  response.clearCookie(adminCookieName, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/admin",
  });
}

export const requireAdmin: RequestHandler = (request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  if (!isAdminAuthConfigured()) {
    response.status(503).json({ error: "Admin sign-in is not configured." });
    return;
  }

  if (!getAdminSession(request)) {
    response.status(401).json({ error: "Admin sign-in required." });
    return;
  }

  next();
};

export { adminCookieName };
