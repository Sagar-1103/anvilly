import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@repo/db";
import { env } from "../constants/env";
import { getUserId } from "../utils/helper-functions";

const registerTokenSchema = z.object({
  token: z
    .string()
    .trim()
    .refine(
      (v) => v.startsWith("ExponentPushToken[") || v.startsWith("ExpoPushToken["),
      "Invalid Expo push token format"
    ),
  platform: z.enum(["ios", "android"]).optional(),
});

const unregisterTokenSchema = z.object({
  token: z.string().trim().min(10, "Push token is required"),
});

const preferencesSchema = z
  .object({
    buildComplete: z.boolean().optional(),
    buildFailed: z.boolean().optional(),
    agentDone: z.boolean().optional(),
  })
  .refine(
    (v) =>
      v.buildComplete !== undefined ||
      v.buildFailed !== undefined ||
      v.agentDone !== undefined,
    "At least one preference field is required"
  );

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isAuthorizedInternalOrCron(req: Request): boolean {
  const internalSecret = req.headers.get("x-internal-secret");
  if (internalSecret && timingSafeMatch(internalSecret, env.internalServiceSecret)) {
    return true;
  }
  const cronSecret = env.cronSecret;
  const authHeader = req.headers.get("authorization");
  if (cronSecret && authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && timingSafeMatch(token, cronSecret)) {
      return true;
    }
  }
  return false;
}

export async function registerPushToken(req: Request): Promise<Response> {
  const userId = getUserId(req);
  if (!userId) {
    return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = registerTokenSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  try {
    const record = await prisma.pushToken.upsert({
      where: { token: parsed.data.token },
      update: {
        userId,
        platform: parsed.data.platform ?? null,
        updatedAt: new Date(),
      },
      create: {
        userId,
        token: parsed.data.token,
        platform: parsed.data.platform ?? null,
      },
      select: { id: true, token: true, platform: true },
    });

    return Response.json({ success: true, pushToken: record });
  } catch (err: any) {
    console.error("[notifications:register] Error:", err?.message || err);
    return Response.json(
      { success: false, message: "Failed to register push token" },
      { status: 500 }
    );
  }
}

export async function unregisterPushToken(req: Request): Promise<Response> {
  const userId = getUserId(req);
  if (!userId) {
    return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = unregisterTokenSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  try {
    await prisma.pushToken.deleteMany({
      where: {
        userId,
        token: parsed.data.token,
      },
    });
    return Response.json({ success: true });
  } catch (err: any) {
    console.error("[notifications:unregister] Error:", err?.message || err);
    return Response.json(
      { success: false, message: "Failed to unregister push token" },
      { status: 500 }
    );
  }
}

export async function getNotificationPreferences(req: Request): Promise<Response> {
  const userId = getUserId(req);
  if (!userId) {
    return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const pref = await prisma.notificationPreference.findUnique({
      where: { userId },
      select: {
        buildComplete: true,
        buildFailed: true,
        agentDone: true,
      },
    });

    return Response.json({
      success: true,
      preferences: pref ?? {
        buildComplete: true,
        buildFailed: true,
        agentDone: true,
      },
    });
  } catch (err: any) {
    console.error("[notifications:getPreferences] Error:", err?.message || err);
    return Response.json(
      { success: false, message: "Failed to load notification preferences" },
      { status: 500 }
    );
  }
}

export async function updateNotificationPreferences(req: Request): Promise<Response> {
  const userId = getUserId(req);
  if (!userId) {
    return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = preferencesSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { success: false, message: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  try {
    const pref = await prisma.notificationPreference.upsert({
      where: { userId },
      update: {
        ...(parsed.data.buildComplete !== undefined
          ? { buildComplete: parsed.data.buildComplete }
          : {}),
        ...(parsed.data.buildFailed !== undefined
          ? { buildFailed: parsed.data.buildFailed }
          : {}),
        ...(parsed.data.agentDone !== undefined
          ? { agentDone: parsed.data.agentDone }
          : {}),
      },
      create: {
        userId,
        buildComplete: parsed.data.buildComplete ?? true,
        buildFailed: parsed.data.buildFailed ?? true,
        agentDone: parsed.data.agentDone ?? true,
      },
      select: {
        buildComplete: true,
        buildFailed: true,
        agentDone: true,
      },
    });

    return Response.json({ success: true, preferences: pref });
  } catch (err: any) {
    console.error("[notifications:updatePreferences] Error:", err?.message || err);
    return Response.json(
      { success: false, message: "Failed to update notification preferences" },
      { status: 500 }
    );
  }
}
