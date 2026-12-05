export type OAuthProviderId = 'google' | 'github';

export interface OAuthInitiationResult {
  started: boolean;
  provider: OAuthProviderId;
  message: string;
}

/**
 * Clean integration boundary for external OAuth providers (Firebase Auth or backend OAuth).
 * Never simulates a successful login when credentials/endpoints are not configured.
 */
export async function initiateOAuthSignIn(
  provider: OAuthProviderId
): Promise<OAuthInitiationResult> {
  const providerLabel = provider === 'google' ? 'Google' : 'GitHub';

  // Integration hook: when an OAuth authorization URL is explicitly configured via
  // safe public environment configuration (never containing secrets), redirect cleanly.
  const configuredUrl =
    provider === 'google'
      ? import.meta.env.VITE_GOOGLE_AUTH_URL
      : import.meta.env.VITE_GITHUB_AUTH_URL;

  if (typeof configuredUrl === 'string' && configuredUrl.startsWith('https://')) {
    window.location.assign(configuredUrl);
    return {
      started: true,
      provider,
      message: `Redirecting to ${providerLabel} authentication...`,
    };
  }

  // Short non-blocking delay to keep button transition crisp while honestly reporting status
  await new Promise((resolve) => setTimeout(resolve, 450));

  return {
    started: false,
    provider,
    message: `${providerLabel} Sign-In is ready for provider configuration (Firebase Auth or backend OAuth endpoint). Use email and password to sign in now.`,
  };
}
