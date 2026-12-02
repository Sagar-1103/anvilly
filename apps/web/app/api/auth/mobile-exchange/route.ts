import prismaClient from "@/lib/db";
import { verifyMobileOAuthCode } from "@/lib/mobile-oauth";
import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => null)) as { code?: string } | null;
    const code = body?.code?.trim();

    if (!code) {
      return NextResponse.json(
        { success: false, message: "Authorization code is required." },
        { status: 400 }
      );
    }

    const verified = verifyMobileOAuthCode(code);
    if (!verified) {
      return NextResponse.json(
        { success: false, message: "Sign-in code expired or invalid. Please try again." },
        { status: 401 }
      );
    }

    const user = await prismaClient.user.findUnique({
      where: { id: verified.userId },
      select: {
        id: true,
        email: true,
        image: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User account not found." },
        { status: 404 }
      );
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      console.error("[mobile-exchange] JWT_SECRET is not configured.");
      return NextResponse.json(
        { success: false, message: "Server authentication error." },
        { status: 500 }
      );
    }

    const token = jwt.sign(
      { id: user.id, userId: user.id, email: user.email },
      secret,
      { expiresIn: "365d" }
    );

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        image: user.image,
      },
    });
  } catch (error) {
    console.error("[mobile-exchange] Unexpected error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to complete OAuth sign in." },
      { status: 500 }
    );
  }
}
