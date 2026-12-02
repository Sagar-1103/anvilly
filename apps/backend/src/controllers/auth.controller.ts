import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { prisma } from "@repo/db";
import { env } from "../constants/env";
import { connectRedis, redisClient } from "../utils/redis";

type OAuthProvider = "google" | "github" | "discord";

interface ProviderConfig {
  authorizeUrl: string;
  tokenUrl: string;
  scope: string;
  clientId: () => string;
  clientSecret: () => string;
  usePkce: boolean;
  extraAuthParams?: Record<string, string>;
}

const OAUTH_PROVIDERS: Record<OAuthProvider, ProviderConfig> = {
  google: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scope: "openid email profile",
    clientId: () => env.googleClientId,
    clientSecret: () => env.googleClientSecret,
    usePkce: true,
    extraAuthParams: { prompt: "select_account" },
  },
  github: {
    authorizeUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    scope: "read:user user:email",
    clientId: () => env.githubClientId,
    clientSecret: () => env.githubClientSecret,
    usePkce: false,
  },
  discord: {
    authorizeUrl: "https://discord.com/api/oauth2/authorize",
    tokenUrl: "https://discord.com/api/oauth2/token",
    scope: "identify email",
    clientId: () => env.discordClientId,
    clientSecret: () => env.discordClientSecret,
    usePkce: false,
  },
};

const OAUTH_STATE_PREFIX = "oauth:mobile:state:";
const OAUTH_CODE_PREFIX = "oauth:mobile:code:";
const OAUTH_STATE_TTL_SECONDS = 300;
const OAUTH_CODE_TTL_SECONDS = 120;

interface StateTokenPayload {
  purpose: "mobile_oauth_state";
  nonce: string;
  provider: OAuthProvider;
  redirectUri: string;
}

interface StoredStateData {
  provider: OAuthProvider;
  redirectUri: string;
  codeVerifier?: string;
}

function isSupportedProvider(value: string | undefined): value is OAuthProvider {
  return value === "google" || value === "github" || value === "discord";
}

// Allow only app, Expo, and local dev redirect schemes
function isAllowedMobileRedirectUri(uri: string | null): uri is string {
  if (!uri) return false;
  try {
    const parsed = new URL(uri);
    if (parsed.protocol === "anvilly:" || parsed.protocol === "exp:" || parsed.protocol === "exps:") {
      return true;
    }
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

// Build 302 with mutable headers so router.ts can append CORS headers
function redirect302(url: string): Response {
  return new Response(null, {
    status: 302,
    headers: { Location: url },
  });
}

function buildRedirectUrl(baseUri: string, params: Record<string, string>): string {
  const target = new URL(baseUri);
  for (const [key, value] of Object.entries(params)) {
    target.searchParams.set(key, value);
  }
  return target.toString();
}

function getBackendOrigin(req: Request): string {
  if (env.publicBackendUrl) {
    return env.publicBackendUrl.replace(/\/+$/, "");
  }
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedHost) {
    return `${forwardedProto || "https"}://${forwardedHost}`;
  }
  return new URL(req.url).origin;
}

function getStateSigningSecret(): string {
  return crypto
    .createHmac("sha256", env.jwtSecret)
    .update("anvilly-mobile-oauth-state-v1")
    .digest("hex");
}

function signState(payload: StateTokenPayload): string {
  return jwt.sign(payload, getStateSigningSecret(), { expiresIn: "5m" });
}

function verifyState(token: string): StateTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getStateSigningSecret()) as Partial<StateTokenPayload>;
    if (
      decoded.purpose !== "mobile_oauth_state" ||
      typeof decoded.nonce !== "string" ||
      !isSupportedProvider(decoded.provider) ||
      typeof decoded.redirectUri !== "string"
    ) {
      return null;
    }
    return decoded as StateTokenPayload;
  } catch {
    return null;
  }
}

function generatePkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");
  return { codeVerifier, codeChallenge };
}

async function getAndDeleteRedisKey<T>(key: string): Promise<T | null> {
  await connectRedis();
  const raw = await redisClient.getDel(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function exchangeProviderToken(
  provider: OAuthProvider,
  code: string,
  callbackUrl: string,
  codeVerifier?: string
): Promise<string> {
  const cfg = OAUTH_PROVIDERS[provider];
  const params = new URLSearchParams({
    client_id: cfg.clientId(),
    client_secret: cfg.clientSecret(),
    code,
    redirect_uri: callbackUrl,
  });

  if (provider === "google" || provider === "discord") {
    params.set("grant_type", "authorization_code");
  }
  if (provider === "google" && codeVerifier) {
    params.set("code_verifier", codeVerifier);
  }

  const res = await fetch(cfg.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: params.toString(),
  });

  const data = (await res.json().catch(() => null)) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  } | null;

  if (!res.ok || !data?.access_token) {
    throw new Error(
      data?.error_description || data?.error || `Failed to exchange ${provider} token`
    );
  }

  return data.access_token;
}

async function fetchVerifiedUserProfile(
  provider: OAuthProvider,
  accessToken: string
): Promise<{ email: string; image: string | null }> {
  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
    "User-Agent": "Anvilly-Backend",
  };

  if (provider === "google") {
    const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: authHeaders,
    });
    const profile = (await res.json().catch(() => null)) as {
      email?: string;
      email_verified?: boolean;
      picture?: string;
    } | null;

    if (!res.ok || !profile?.email || profile.email_verified !== true) {
      throw new Error("Google account email is missing or unverified");
    }
    return { email: profile.email, image: profile.picture || null };
  }

  if (provider === "github") {
    const [userRes, emailsRes] = await Promise.all([
      fetch("https://api.github.com/user", { headers: authHeaders }),
      fetch("https://api.github.com/user/emails", { headers: authHeaders }),
    ]);

    const ghUser = (await userRes.json().catch(() => null)) as {
      avatar_url?: string;
    } | null;
    const ghEmails = (await emailsRes.json().catch(() => null)) as
      | Array<{ email: string; primary: boolean; verified: boolean }>
      | null;

    const verifiedEmail = Array.isArray(ghEmails)
      ? ghEmails.find((e) => e.primary && e.verified) ||
        ghEmails.find((e) => e.verified)
      : undefined;

    if (!verifiedEmail?.email) {
      throw new Error("No verified email found on your GitHub account");
    }
    return { email: verifiedEmail.email, image: ghUser?.avatar_url || null };
  }

  const res = await fetch("https://discord.com/api/users/@me", {
    headers: authHeaders,
  });
  const dcUser = (await res.json().catch(() => null)) as {
    id?: string;
    avatar?: string | null;
    email?: string;
    verified?: boolean;
  } | null;

  if (!res.ok || !dcUser?.email || dcUser.verified !== true) {
    throw new Error("Discord account email is missing or unverified");
  }

  const avatar =
    dcUser.id && dcUser.avatar
      ? `https://cdn.discordapp.com/avatars/${dcUser.id}/${dcUser.avatar}.png`
      : null;

  return { email: dcUser.email, image: avatar };
}

/**
 * Redirects mobile directly to the selected OAuth provider's authorize endpoint.
 */
export async function startMobileOAuth(
  req: Request,
  params: Record<string, string>
): Promise<Response> {
  const provider = params.provider?.toLowerCase();
  const { searchParams } = new URL(req.url);
  const redirectUri = searchParams.get("redirect_uri");

  if (!isSupportedProvider(provider)) {
    return Response.json(
      { success: false, message: "Unsupported OAuth provider" },
      { status: 400 }
    );
  }

  if (!isAllowedMobileRedirectUri(redirectUri)) {
    return Response.json(
      { success: false, message: "Invalid or missing mobile redirect_uri" },
      { status: 400 }
    );
  }

  const cfg = OAUTH_PROVIDERS[provider];
  if (!cfg.clientId() || !cfg.clientSecret()) {
    return redirect302(
      buildRedirectUrl(redirectUri, { error: "oauth_not_configured" })
    );
  }

  const nonce = crypto.randomUUID();
  const pkce = cfg.usePkce ? generatePkcePair() : null;
  const state = signState({
    purpose: "mobile_oauth_state",
    nonce,
    provider,
    redirectUri,
  });

  const storedState: StoredStateData = {
    provider,
    redirectUri,
    ...(pkce ? { codeVerifier: pkce.codeVerifier } : {}),
  };

  await connectRedis();
  await redisClient.set(
    `${OAUTH_STATE_PREFIX}${nonce}`,
    JSON.stringify(storedState),
    { expiration: { type: "EX", value: OAUTH_STATE_TTL_SECONDS } }
  );

  const callbackUrl = `${getBackendOrigin(req)}/api/auth/oauth/callback/${provider}`;
  const authUrl = new URL(cfg.authorizeUrl);
  authUrl.searchParams.set("client_id", cfg.clientId());
  authUrl.searchParams.set("redirect_uri", callbackUrl);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", cfg.scope);
  authUrl.searchParams.set("state", state);

  if (pkce) {
    authUrl.searchParams.set("code_challenge", pkce.codeChallenge);
    authUrl.searchParams.set("code_challenge_method", "S256");
  }
  if (cfg.extraAuthParams) {
    for (const [key, val] of Object.entries(cfg.extraAuthParams)) {
      authUrl.searchParams.set(key, val);
    }
  }

  return redirect302(authUrl.toString());
}

/**
 * Handles the OAuth provider callback, verifies user, and redirects to mobile with a one-time code.
 */
export async function handleMobileOAuthCallback(
  req: Request,
  params: Record<string, string>
): Promise<Response> {
  const provider = params.provider?.toLowerCase();
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const stateToken = searchParams.get("state");
  const providerError = searchParams.get("error");

  if (!isSupportedProvider(provider) || !stateToken) {
    return Response.json(
      { success: false, message: "Invalid OAuth callback request" },
      { status: 400 }
    );
  }

  const verifiedState = verifyState(stateToken);
  if (!verifiedState || verifiedState.provider !== provider) {
    return Response.json(
      { success: false, message: "Invalid or expired OAuth state" },
      { status: 400 }
    );
  }

  const storedState = await getAndDeleteRedisKey<StoredStateData>(
    `${OAUTH_STATE_PREFIX}${verifiedState.nonce}`
  );
  if (
    !storedState ||
    storedState.provider !== provider ||
    storedState.redirectUri !== verifiedState.redirectUri
  ) {
    return redirect302(
      buildRedirectUrl(verifiedState.redirectUri, { error: "oauth_state_expired" })
    );
  }

  if (providerError) {
    return redirect302(
      buildRedirectUrl(storedState.redirectUri, { error: providerError })
    );
  }

  if (!code) {
    return redirect302(
      buildRedirectUrl(storedState.redirectUri, { error: "oauth_code_missing" })
    );
  }

  try {
    const callbackUrl = `${getBackendOrigin(req)}/api/auth/oauth/callback/${provider}`;
    const accessToken = await exchangeProviderToken(
      provider,
      code,
      callbackUrl,
      storedState.codeVerifier
    );
    const profile = await fetchVerifiedUserProfile(provider, accessToken);

    let user = await prisma.user.findFirst({
      where: { email: { equals: profile.email, mode: "insensitive" } },
      select: { id: true, email: true, image: true },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: profile.email.toLowerCase().trim(),
          image: profile.image || undefined,
        },
        select: { id: true, email: true, image: true },
      });
    } else if (!user.image && profile.image) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { image: profile.image },
        select: { id: true, email: true, image: true },
      });
    }

    const exchangeCode = crypto.randomBytes(32).toString("hex");
    await redisClient.set(
      `${OAUTH_CODE_PREFIX}${exchangeCode}`,
      JSON.stringify({ userId: user.id }),
      { expiration: { type: "EX", value: OAUTH_CODE_TTL_SECONDS } }
    );

    return redirect302(
      buildRedirectUrl(storedState.redirectUri, { code: exchangeCode })
    );
  } catch (err: any) {
    console.error(`[mobile-oauth:${provider}] Callback error:`, err?.message || err);
    return redirect302(
      buildRedirectUrl(storedState.redirectUri, { error: "oauth_callback_failed" })
    );
  }
}

/**
 * Exchanges the one-time mobile OAuth code for an Anvilly session JWT.
 */
export async function exchangeMobileOAuthCode(req: Request): Promise<Response> {
  try {
    const body = (await req.json().catch(() => null)) as { code?: string } | null;
    const code = body?.code?.trim();

    if (!code) {
      return Response.json(
        { success: false, message: "Authorization code is required" },
        { status: 400 }
      );
    }

    const stored = await getAndDeleteRedisKey<{ userId: string }>(
      `${OAUTH_CODE_PREFIX}${code}`
    );
    if (!stored?.userId) {
      return Response.json(
        { success: false, message: "Sign-in code expired or invalid. Please try again." },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: stored.userId },
      select: { id: true, email: true, image: true },
    });

    if (!user) {
      return Response.json(
        { success: false, message: "User account not found" },
        { status: 404 }
      );
    }

    const token = jwt.sign(
      { id: user.id, userId: user.id, email: user.email },
      env.jwtSecret,
      { expiresIn: "365d" }
    );

    return Response.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        image: user.image,
      },
    });
  } catch (err: any) {
    console.error("[mobile-oauth] Exchange error:", err?.message || err);
    return Response.json(
      { success: false, message: "Failed to complete OAuth sign in" },
      { status: 500 }
    );
  }
}
