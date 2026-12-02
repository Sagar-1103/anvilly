"use client";

import { useEffect, useRef, useState } from "react";
import { signIn, signOut } from "next-auth/react";
import { Loader2, AlertCircle } from "lucide-react";
import type { OAuthProvider } from "@/lib/mobile-oauth";

interface MobileOAuthClientProps {
  provider: OAuthProvider;
  redirectUri: string;
}

const PROVIDER_LABELS: Record<OAuthProvider, string> = {
  google: "Google",
  github: "GitHub",
  discord: "Discord",
};

export default function MobileOAuthClient({
  provider,
  redirectUri,
}: MobileOAuthClientProps) {
  const startedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    async function beginOAuth() {
      try {
        // Clear stale browser session so users can switch accounts
        await signOut({ redirect: false }).catch(() => {});

        const callbackUrl = `/api/auth/mobile-callback?redirect_uri=${encodeURIComponent(
          redirectUri
        )}`;

        const authorizationParams =
          provider === "google" ? { prompt: "select_account" } : undefined;

        const res = await signIn(
          provider,
          { callbackUrl, redirect: true },
          authorizationParams
        );

        if (res?.error) {
          setError("Could not start authentication. Please return to the app and try again.");
        }
      } catch {
        setError("Unable to reach authentication provider.");
      }
    }

    beginOAuth();
  }, [provider, redirectUri]);

  const cancelReturnUrl = (() => {
    try {
      const url = new URL(redirectUri);
      url.searchParams.set("error", "cancelled");
      return url.toString();
    } catch {
      return redirectUri;
    }
  })();

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#141418] p-6 text-center space-y-4">
        {error ? (
          <>
            <div className="mx-auto w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-white">Sign in failed</h1>
              <p className="text-xs text-zinc-400 leading-relaxed">{error}</p>
            </div>
            <a
              href={cancelReturnUrl}
              className="inline-flex w-full items-center justify-center rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-white transition-colors"
            >
              Return to Anvilly
            </a>
          </>
        ) : (
          <>
            <div className="mx-auto w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-zinc-200" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base font-semibold text-white">
                Connecting to {PROVIDER_LABELS[provider]}
              </h1>
              <p className="text-xs text-zinc-400">
                Redirecting you securely to complete sign in...
              </p>
            </div>
            <a
              href={cancelReturnUrl}
              className="inline-block text-xs text-zinc-500 hover:text-zinc-300 transition-colors pt-1"
            >
              Cancel and return to app
            </a>
          </>
        )}
      </div>
    </div>
  );
}
