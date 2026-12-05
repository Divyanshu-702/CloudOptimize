import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { initiateOAuthSignIn, OAuthProviderId, OAuthInitiationResult } from '../../services/authProviders';

interface SocialAuthButtonsProps {
  disabled?: boolean;
  onProviderResult: (result: OAuthInitiationResult) => void;
}

export const SocialAuthButtons: React.FC<SocialAuthButtonsProps> = ({
  disabled = false,
  onProviderResult,
}) => {
  const [loadingProvider, setLoadingProvider] = useState<OAuthProviderId | null>(null);

  const handleOAuthClick = async (provider: OAuthProviderId) => {
    if (disabled || loadingProvider) return;
    setLoadingProvider(provider);
    try {
      const result = await initiateOAuthSignIn(provider);
      onProviderResult(result);
    } finally {
      setLoadingProvider(null);
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <button
        type="button"
        onClick={() => handleOAuthClick('google')}
        disabled={disabled || loadingProvider !== null}
        aria-label="Sign in with Google"
        className="group relative flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-slate-800 bg-slate-950/70 hover:bg-slate-800/80 hover:border-slate-700 text-slate-200 text-xs font-medium transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 disabled:opacity-55 disabled:cursor-not-allowed"
      >
        {loadingProvider === 'google' ? (
          <Loader2 className="w-4 h-4 animate-spin text-slate-400" aria-hidden="true" />
        ) : (
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.29v3.09A12 12 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.29 14.29A7.18 7.18 0 0 1 4.91 12c0-.79.14-1.56.38-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.09C6.23 6.87 8.88 4.76 12 4.76z"
            />
          </svg>
        )}
        <span>{loadingProvider === 'google' ? 'Connecting...' : 'Google'}</span>
      </button>

      <button
        type="button"
        onClick={() => handleOAuthClick('github')}
        disabled={disabled || loadingProvider !== null}
        aria-label="Sign in with GitHub"
        className="group relative flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg border border-slate-800 bg-slate-950/70 hover:bg-slate-800/80 hover:border-slate-700 text-slate-200 text-xs font-medium transition-all duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60 disabled:opacity-55 disabled:cursor-not-allowed"
      >
        {loadingProvider === 'github' ? (
          <Loader2 className="w-4 h-4 animate-spin text-slate-400" aria-hidden="true" />
        ) : (
          <svg
            className="w-4 h-4 shrink-0 fill-current text-slate-200"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"
            />
          </svg>
        )}
        <span>{loadingProvider === 'github' ? 'Connecting...' : 'GitHub'}</span>
      </button>
    </div>
  );
};
