import { existsSync } from "node:fs";
import puppeteer, { type Browser } from "puppeteer";
import chromium from "@sparticuz/chromium-min";
import { prisma } from "@repo/db";

const DEFAULT_CHROMIUM_PACK_VERSION = "v153.0.0";

function getChromiumPackUrl(): string {
    if (process.env.CHROMIUM_PACK_URL) {
        return process.env.CHROMIUM_PACK_URL;
    }
    const arch = process.arch === "arm64" ? "arm64" : "x64";
    return `https://github.com/Sparticuz/chromium/releases/download/${DEFAULT_CHROMIUM_PACK_VERSION}/chromium-${DEFAULT_CHROMIUM_PACK_VERSION}-pack.${arch}.tar`;
}

async function launchScreenshotBrowser(): Promise<Browser> {
    const customPath = process.env.CHROME_EXECUTABLE_PATH;
    if (customPath && existsSync(customPath)) {
        return puppeteer.launch({
            executablePath: customPath,
            headless: true,
            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
                "--no-first-run",
                "--no-zygote",
            ],
        });
    }

    if (!process.env.VERCEL) {
        try {
            const localExecutable = await Promise.resolve(puppeteer.executablePath());
            if (localExecutable && existsSync(localExecutable)) {
                return puppeteer.launch({
                    executablePath: localExecutable,
                    headless: true,
                    args: [
                        "--no-sandbox",
                        "--disable-setuid-sandbox",
                        "--disable-dev-shm-usage",
                        "--disable-gpu",
                        "--no-first-run",
                        "--no-zygote",
                    ],
                });
            }
        } catch {
            // Fall through to @sparticuz/chromium-min
        }
    }

    const packUrl = getChromiumPackUrl();
    const executablePath = await chromium.executablePath(packUrl);
    return puppeteer.launch({
        args: chromium.args,
        executablePath,
        headless: "shell",
    });
}

export async function captureProjectScreenshotDetailed(
    projectId: string,
    url: string
): Promise<{ image: string | null; error?: string }> {
    if (!url || !url.startsWith("http")) {
        return { image: null, error: "Invalid preview URL" };
    }

    let browser: Browser | undefined;
    try {
        browser = await launchScreenshotBrowser();

        const page = await browser.newPage();
        await page.setViewport({
            width: 1280,
            height: 800,
            deviceScaleFactor: 1,
        });

        await page.goto(url, {
            waitUntil: ["domcontentloaded"],
            timeout: 15000,
        });

        // Wait a short duration for fonts and Tailwind to render
        await new Promise((r) => setTimeout(r, 2000));

        const buffer = await page.screenshot({
            type: "webp",
            quality: 75,
        });

        const base64Image = `data:image/webp;base64,${Buffer.from(buffer).toString("base64")}`;

        await prisma.project.update({
            where: { id: projectId },
            data: { previewImage: base64Image },
        });

        return { image: base64Image };
    } catch (error: any) {
        const message = error?.message || String(error);
        console.warn(`[Screenshot] Failed to capture screenshot for project ${projectId} at ${url}:`, error);
        return { image: null, error: message };
    } finally {
        if (browser) {
            try {
                await browser.close();
            } catch {
                // Ignore close errors
            }
        }
    }
}

export async function captureProjectScreenshot(
    projectId: string,
    url: string
): Promise<string | null> {
    const result = await captureProjectScreenshotDetailed(projectId, url);
    return result.image;
}
