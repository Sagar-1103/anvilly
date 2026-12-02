import crypto from "node:crypto";
import jwt from "jsonwebtoken";

export const SUPPORTED_OAUTH_PROVIDERS = new Set(["google", "github", "discord"] as const);
export type OAuthProvider = "google" | "github" | "discord";

export function isSupportedOAuthProvider(value: string | null | undefined): value is OAuthProvider {
  return Boolean(value && SUPPORTED_OAUTH_PROVIDERS.has(value as OAuthProvider));
}

// Allow only app, Expo, and local dev redirect schemes
export function isAllowedMobileRedirectUri(uri: string | null | undefined): uri is string {
  if (!uri) return false;
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === "anvilly:" || parsed.protocol === "exp:" || parsed.protocol === "exps:") {
      return true;
    }
    if (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function buildMobileRedirectUrl(
  redirectUri: string,
  params: Record<string, string>
): string {
  const target = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) {
    target.searchParams.set(key, value);
  }
  return target.toString();
}

function getMobileOAuthSigningSecret(): string {
  const baseSecret = process.env.JWT_SECRET;
  if (!baseSecret) {
    throw new Error("JWT_SECRET is not configured");
  }
  // Separate key so handoff codes can't be used as API bearer tokens
  return crypto
    .createHmac("sha256", baseSecret)
    .update("anvilly-mobile-oauth-exchange-v1")
    .digest("hex");
}

interface MobileOAuthCodePayload {
  purpose: "mobile_oauth_code";
  sub: string;
  email: string;
  jti: string;
}

export function signMobileOAuthCode(user: { id: string; email: string }): string {
  const payload: MobileOAuthCodePayload = {
    purpose: "mobile_oauth_code",
    sub: user.id,
    email: user.email,
    jti: crypto.randomUUID(),
  };

  return jwt.sign(payload, getMobileOAuthSigningSecret(), {
    expiresIn: "2m",
  });
}

export function verifyMobileOAuthCode(code: string): { userId: string; email: string } | null {
  try {
    const decoded = jwt.verify(code, getMobileOAuthSigningSecret()) as Partial<MobileOAuthCodePayload>;
    if (
      decoded.purpose !== "mobile_oauth_code" ||
      typeof decoded.sub !== "string" ||
      !decoded.sub ||
      typeof decoded.email !== "string" ||
      !decoded.email
    ) {
      return null;
    }
    return { userId: decoded.sub, email: decoded.email };
  } catch {
    return null;
  }
}
