import dotenv from "dotenv";
dotenv.config();

const requiredEnv = (key: string) => {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Environment variable - ${key} not defined`);
    }
    return value;
}

const optionalEnv = <T>(key: string, defaultValue: T): string | T => {
    const value = process.env[key];
    return value || defaultValue;
}

export const env = {
    port: Number(optionalEnv("PORT", 3001)),
    corsOrigin: requiredEnv("CORS_ORIGIN"),
    jwtSecret: requiredEnv("JWT_SECRET"),
    e2bApiKey: requiredEnv("E2B_API_KEY"),
    sandboxTimeoutMs: Number(optionalEnv("SANDBOX_TIMEOUT_MS", 4 * 1000 * 60)),
    redisUrl: requiredEnv("REDIS_URL"),
    sessionTtlSeconds: Number(optionalEnv("SESSION_TTL_SECONDS", 15 * 60)), // 15 mins
    stateCacheTtlSeconds: Number(optionalEnv("STATE_CACHE_TTL_SECONDS", 7 * 24 * 60 * 60)), // 7 days
    chatCacheTtlSeconds: Number(optionalEnv("CHAT_CACHE_TTL_SECONDS", 60 * 60)), // 1 hour
    lockTtlSeconds: Number(optionalEnv("LOCK_TTL_SECONDS", 2 * 60)), // 2 mins
    credentialServiceUrl: requiredEnv("CREDENTIAL_SERVICE_URL"),
    internalServiceSecret: requiredEnv("INTERNAL_SERVICE_SECRET"),
    cronSecret: requiredEnv("CRON_SECRET"),
    isVercel: optionalEnv("VERCEL", "") === "1",
    googleClientId: optionalEnv("GOOGLE_CLIENT_ID", ""),
    googleClientSecret: optionalEnv("GOOGLE_CLIENT_SECRET", ""),
    mobileGithubClientId: optionalEnv("MOBILE_GITHUB_CLIENT_ID", ""),
    mobileGithubClientSecret: optionalEnv("MOBILE_GITHUB_CLIENT_SECRET", ""),
    discordClientId: optionalEnv("DISCORD_CLIENT_ID", ""),
    discordClientSecret: optionalEnv("DISCORD_CLIENT_SECRET", ""),
}