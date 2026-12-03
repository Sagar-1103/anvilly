import { prisma } from "@repo/db";

export type NotificationCategory = "buildComplete" | "buildFailed" | "agentDone";

export interface PushNotificationPayload {
  userId: string;
  category: NotificationCategory;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  channelId?: "builds" | "agent";
}

interface ExpoPushTicket {
  status: "ok" | "error";
  id?: string;
  message?: string;
  details?: { error?: string };
}

/**
 * Sends a push notification to all registered devices for a user,
 * respecting their notification preferences and pruning unregistered tokens.
 */
export async function sendPushNotification(
  payload: PushNotificationPayload
): Promise<void> {
  try {
    const pref = await prisma.notificationPreference.findUnique({
      where: { userId: payload.userId },
      select: {
        buildComplete: true,
        buildFailed: true,
        agentDone: true,
      },
    });

    if (pref && pref[payload.category] === false) {
      return;
    }

    const tokens = await prisma.pushToken.findMany({
      where: { userId: payload.userId },
      select: { token: true },
    });

    if (tokens.length === 0) return;

    const messages = tokens.map((t) => ({
      to: t.token,
      sound: "default" as const,
      title: payload.title,
      body: payload.body,
      data: payload.data ?? {},
      ...(payload.channelId ? { channelId: payload.channelId } : {}),
    }));

    const res = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.warn(`[push] Expo Push API returned ${res.status}: ${errText}`);
      return;
    }

    const result = (await res.json().catch(() => null)) as {
      data?: ExpoPushTicket[];
    } | null;

    if (!Array.isArray(result?.data)) return;

    const staleTokens: string[] = [];
    result.data.forEach((ticket, idx) => {
      if (
        ticket.status === "error" &&
        ticket.details?.error === "DeviceNotRegistered" &&
        tokens[idx]?.token
      ) {
        staleTokens.push(tokens[idx]!.token);
      }
    });

    if (staleTokens.length > 0) {
      await prisma.pushToken.deleteMany({
        where: { token: { in: staleTokens } },
      });
    }
  } catch (error: any) {
    console.error("[push] Failed to send notification:", error?.message || error);
  }
}
