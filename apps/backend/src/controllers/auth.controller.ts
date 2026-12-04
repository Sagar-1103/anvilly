import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { prisma } from "@repo/db";
import { env } from "../constants/env";

const googleAuthClient = new OAuth2Client();

const googleBodySchema = z.object({
  idToken: z.string().min(10, "Google ID token is required"),
});

const codeExchangeBodySchema = z.object({
  code: z.string().min(1, "Authorization code is required"),
  redirectUri: z.string().min(1, "Redirect URI is required"),
  codeVerifier: z.string().optional(),
});

// Allow only app, Expo, and local dev redirect schemes
function isAllowedMobileRedirectUri(uri: string): boolean {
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

async function findOrCreateOAuthUser(email: string, image: string | null) {
  let user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true, email: true, image: true },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        image: image || undefined,
      },
      select: { id: true, email: true, image: true },
    });
  } else if (!user.image && image) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { image },
      select: { id: true, email: true, image: true },
    });
  }

  return user;
}

function issueMobileSessionResponse(user: { id: string; email: string; image: string | null }): Response {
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
}

async function exchangeProviderCode(params: {
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
  grantType?: string;
  codeVerifier?: string;
}): Promise<string> {
  const form = new URLSearchParams({
    client_id: params.clientId,
    client_secret: params.clientSecret,
    code: params.code,
    redirect_uri: params.redirectUri,
  });

  if (params.grantType) {
    form.set("grant_type", params.grantType);
  }
  if (params.codeVerifier) {
    form.set("code_verifier", params.codeVerifier);
  }

  const res = await fetch(params.tokenUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: form.toString(),
  });

  const data = (await res.json().catch(() => null)) as {
    access_token?: string;
    error?: string;
    error_description?: string;
  } | null;

  if (!res.ok || !data?.access_token) {
    throw new Error(data?.error_description || data?.error || "Failed to exchange OAuth code");
  }

  return data.access_token;
}

/**
 * Verifies a native Google Sign-In ID token and issues an Anvilly session JWT.
 */
export async function loginWithGoogle(req: Request): Promise<Response> {
  if (!env.googleClientId) {
    return Response.json(
      { success: false, message: "Google sign-in is not configured on the server" },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = googleBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid request body" },
      { status: 400 }
    );
  }

  try {
    const ticket = await googleAuthClient.verifyIdToken({
      idToken: parsed.data.idToken,
      audience: env.googleClientId,
    });
    const payload = ticket.getPayload();

    if (!payload?.email || payload.email_verified !== true) {
      return Response.json(
        { success: false, message: "Google account email is missing or unverified" },
        { status: 401 }
      );
    }

    const user = await findOrCreateOAuthUser(payload.email, payload.picture || null);
    return issueMobileSessionResponse(user);
  } catch (err: any) {
    console.error("[oauth:google] Verification failed:", err?.message || err);
    return Response.json(
      { success: false, message: "Could not verify Google sign-in token" },
      { status: 401 }
    );
  }
}

/**
 * Exchanges a GitHub authorization code from mobile and issues an Anvilly session JWT.
 */
export async function loginWithGithub(req: Request): Promise<Response> {
  if (!env.mobileGithubClientId || !env.mobileGithubClientSecret) {
    return Response.json(
      { success: false, message: "GitHub sign-in is not configured on the server" },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = codeExchangeBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid request body" },
      { status: 400 }
    );
  }

  if (!isAllowedMobileRedirectUri(parsed.data.redirectUri)) {
    return Response.json(
      { success: false, message: "Invalid mobile redirect URI" },
      { status: 400 }
    );
  }

  try {
    const accessToken = await exchangeProviderCode({
      tokenUrl: "https://github.com/login/oauth/access_token",
      clientId: env.mobileGithubClientId,
      clientSecret: env.mobileGithubClientSecret,
      code: parsed.data.code,
      redirectUri: parsed.data.redirectUri,
    });

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json",
      "User-Agent": "Anvilly-Backend",
    };

    const [userRes, emailsRes] = await Promise.all([
      fetch("https://api.github.com/user", { headers }),
      fetch("https://api.github.com/user/emails", { headers }),
    ]);

    const ghUser = (await userRes.json().catch(() => null)) as { avatar_url?: string } | null;
    const ghEmails = (await emailsRes.json().catch(() => null)) as
      | Array<{ email: string; primary: boolean; verified: boolean }>
      | null;

    const verifiedEmail = Array.isArray(ghEmails)
      ? ghEmails.find((e) => e.primary && e.verified) || ghEmails.find((e) => e.verified)
      : undefined;

    if (!verifiedEmail?.email) {
      return Response.json(
        { success: false, message: "No verified email found on your GitHub account" },
        { status: 400 }
      );
    }

    const user = await findOrCreateOAuthUser(verifiedEmail.email, ghUser?.avatar_url || null);
    return issueMobileSessionResponse(user);
  } catch (err: any) {
    console.error("[oauth:github] Exchange failed:", err?.message || err);
    return Response.json(
      { success: false, message: err?.message || "GitHub sign-in failed" },
      { status: 401 }
    );
  }
}

/**
 * Exchanges a Discord authorization code from mobile and issues an Anvilly session JWT.
 */
export async function loginWithDiscord(req: Request): Promise<Response> {
  if (!env.discordClientId || !env.discordClientSecret) {
    return Response.json(
      { success: false, message: "Discord sign-in is not configured on the server" },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = codeExchangeBodySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid request body" },
      { status: 400 }
    );
  }

  if (!isAllowedMobileRedirectUri(parsed.data.redirectUri)) {
    return Response.json(
      { success: false, message: "Invalid mobile redirect URI" },
      { status: 400 }
    );
  }

  try {
    const accessToken = await exchangeProviderCode({
      tokenUrl: "https://discord.com/api/oauth2/token",
      clientId: env.discordClientId,
      clientSecret: env.discordClientSecret,
      code: parsed.data.code,
      redirectUri: parsed.data.redirectUri,
      grantType: "authorization_code",
      codeVerifier: parsed.data.codeVerifier,
    });

    const res = await fetch("https://discord.com/api/users/@me", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    });

    const dcUser = (await res.json().catch(() => null)) as {
      id?: string;
      avatar?: string | null;
      email?: string;
      verified?: boolean;
    } | null;

    if (!res.ok || !dcUser?.email || dcUser.verified !== true) {
      return Response.json(
        { success: false, message: "Discord account email is missing or unverified" },
        { status: 400 }
      );
    }

    const avatar =
      dcUser.id && dcUser.avatar
        ? `https://cdn.discordapp.com/avatars/${dcUser.id}/${dcUser.avatar}.png`
        : null;

    const user = await findOrCreateOAuthUser(dcUser.email, avatar);
    return issueMobileSessionResponse(user);
  } catch (err: any) {
    console.error("[oauth:discord] Exchange failed:", err?.message || err);
    return Response.json(
      { success: false, message: err?.message || "Discord sign-in failed" },
      { status: 401 }
    );
  }
}
