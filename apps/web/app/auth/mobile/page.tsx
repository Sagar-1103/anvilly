import MobileOAuthClient from "./MobileOAuthClient";
import {
  isAllowedMobileRedirectUri,
  isSupportedOAuthProvider,
} from "@/lib/mobile-oauth";

interface MobileAuthPageProps {
  searchParams: Promise<{
    provider?: string;
    redirect_uri?: string;
  }>;
}

export default async function MobileAuthPage({ searchParams }: MobileAuthPageProps) {
  const params = await searchParams;
  const provider = params.provider;
  const redirectUri = params.redirect_uri;

  if (!isSupportedOAuthProvider(provider) || !isAllowedMobileRedirectUri(redirectUri)) {
    return (
      <div className="min-h-screen bg-[#09090B] text-zinc-100 flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-2xl border border-zinc-800 bg-[#141418] p-6 text-center space-y-2">
          <h1 className="text-base font-semibold text-white">Invalid Sign-In Request</h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            The requested OAuth provider or mobile callback URL is invalid. Please return to the Anvilly mobile app and try again.
          </p>
        </div>
      </div>
    );
  }

  return <MobileOAuthClient provider={provider} redirectUri={redirectUri} />;
}
