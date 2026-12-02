import { authOptions } from "@/lib/auth";
import prismaClient from "@/lib/db";
import {
  buildMobileRedirectUrl,
  isAllowedMobileRedirectUri,
  signMobileOAuthCode,
} from "@/lib/mobile-oauth";
import { getServerSession } from "next-auth";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const redirectUri = searchParams.get("redirect_uri");
  const oauthError = searchParams.get("error");

  if (!isAllowedMobileRedirectUri(redirectUri)) {
    return NextResponse.json(
      { success: false, message: "Invalid or missing mobile redirect_uri" },
      { status: 400 }
    );
  }

  if (oauthError) {
    return NextResponse.redirect(
      buildMobileRedirectUrl(redirectUri, { error: oauthError })
    );
  }

  const session = await getServerSession(authOptions);
  const rawEmail = session?.user?.email?.trim();
  const sessionUserId = session?.user?.id;

  if (!session || (!sessionUserId && !rawEmail)) {
    return NextResponse.redirect(
      buildMobileRedirectUrl(redirectUri, { error: "oauth_session_missing" })
    );
  }

  try {
    let dbUser: { id: string; email: string } | null = null;

    if (sessionUserId) {
      dbUser = await prismaClient.user.findUnique({
        where: { id: sessionUserId },
        select: { id: true, email: true },
      });
    }

    if (!dbUser && rawEmail) {
      dbUser = await prismaClient.user.findFirst({
        where: { email: { equals: rawEmail, mode: "insensitive" } },
        select: { id: true, email: true },
      });

      if (!dbUser) {
        dbUser = await prismaClient.user.create({
          data: {
            email: rawEmail.toLowerCase(),
            image: session.user.image || undefined,
          },
          select: { id: true, email: true },
        });
      }
    }

    if (!dbUser) {
      return NextResponse.redirect(
        buildMobileRedirectUrl(redirectUri, { error: "oauth_session_missing" })
      );
    }

    const code = signMobileOAuthCode({ id: dbUser.id, email: dbUser.email });
    return NextResponse.redirect(buildMobileRedirectUrl(redirectUri, { code }));
  } catch (error) {
    console.error("[mobile-callback] Failed to issue exchange code:", error);
    return NextResponse.redirect(
      buildMobileRedirectUrl(redirectUri, { error: "oauth_callback_failed" })
    );
  }
}
