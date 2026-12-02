import { authOptions } from "@/lib/auth";
import jwt from "jsonwebtoken";
import { getServerSession } from "next-auth";
import type { NextRequest } from "next/server";

// Resolves the users backend JWT either from cookies or from Bearer token
export async function resolveAuthToken(req: NextRequest): Promise<string | null> {
  const session = await getServerSession(authOptions);
  if (session?.jwtToken) return session.jwtToken;

  const authHeader = req.headers.get("authorization");
  if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    const secret = process.env.JWT_SECRET;
    if (token && secret) {
      try {
        jwt.verify(token, secret);
        return token;
      } catch {
        return null;
      }
    }
  }
  return null;
}
