import type { Metadata } from "next";
import { Inter, Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Providers from "@/components/Providers";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

const headingFont = Outfit({
  variable: "--font-heading-family",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jakartaFont = Plus_Jakarta_Sans({
  variable: "--font-jakarta-family",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
});

function normalizeSiteUrl(raw?: string): URL | null {
  const trimmed = raw?.trim().replace(/\/+$/, "");
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    return new URL(withProtocol);
  } catch {
    return null;
  }
}

function resolveMetadataBaseUrl(): URL {
  const candidates = [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXTAUTH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_ENV === "production"
      ? "https://anvilly.sagarshirgaonkar.com"
      : undefined,
    process.env.VERCEL_URL,
  ];

  for (const candidate of candidates) {
    const parsed = normalizeSiteUrl(candidate);
    if (parsed) return parsed;
  }

  return new URL("http://localhost:3000");
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBaseUrl(),
  title: "Anvilly - Forge Stunning Apps with AI",
  description:
    "Anvilly transforms your words into production-ready applications. No coding required. Just describe your vision and watch it come to life. The AI-powered app builder that forges ideas into reality.",
  keywords: [
    "AI app builder",
    "no-code",
    "website builder",
    "AI development",
    "Anvilly",
  ],
  icons: {
    icon: "/favicon-32x32.png",
    shortcut: "/favicon-32x32.png",
    apple: "/anvilly-logo.png",
  },
  openGraph: {
    url: "/",
    title: "Anvilly - Forge Stunning Apps with AI",
    description:
      "Transform your ideas into production-ready applications.",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "Anvilly - Forge software from pure thought.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Anvilly - Forge Stunning Apps with AI",
    description:
      "Transform your ideas into production-ready applications.",
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${headingFont.variable} ${jakartaFont.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col"><Providers>{children}</Providers></body>
    </html>
  );
}
