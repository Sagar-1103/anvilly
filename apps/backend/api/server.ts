import app from "../src/app";
import { env } from "../src/constants/env";
import { connectRedis } from "../src/utils/redis";
import { getCorsHeaders } from "../src/lib/cors";
import { pollAllActiveBuilds } from "../src/controllers/build.controller";

// Connect Redis
connectRedis().catch((err) => {
  console.error("Redis connection error on startup:", err);
});

// Poll active EAS builds when running as a persistent Bun server
if (!env.isVercel) {
  let isPollingBuilds = false;
  setInterval(() => {
    if (isPollingBuilds) return;
    isPollingBuilds = true;
    pollAllActiveBuilds()
      .catch((err) => {
        console.warn("Poll failed:", err?.message || err);
      })
      .finally(() => {
        isPollingBuilds = false;
      });
  }, 30_000);
}

const server = Bun.serve({
  port: env.port,
  idleTimeout: 0,
  async fetch(req: Request) {
    const res = await app.handle(req);
    if (res) return res;

    return new Response(
      JSON.stringify({ success: false, message: "Route not found" }),
      {
        status: 404,
        headers: {
          ...getCorsHeaders(req),
          "Content-Type": "application/json",
        },
      }
    );
  },
});

console.log(`Server running on port ${server.port}`);
