import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
const discovery = { authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth' };
const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Google only accepts a stable, exact-match https redirect URI for a "Web
// application" OAuth client — but Expo Go's own redirect URI changes with
// the dev machine's LAN IP every session, so it can never be pre-registered.
// The fix: route through Expo's hosted redirect proxy (auth.expo.io), a
// fixed URL tied to your Expo account + project slug. Google redirects
// there with an authorization `code` (safe in a URL — unlike an id_token,
// which Google only returns in a URL *fragment* that a server-side redirect
// physically cannot forward), and the proxy bounces the code back into this
// exact running Expo Go instance via a deep link.
//
// This requires being logged into an Expo account (`npx expo login`) so
// `getRedirectUrl()` can resolve your project's @owner/slug — no native
// code, no Android Studio, no dev build.
export function useGoogleAuth() {
  const signIn = async () => {
    if (!GOOGLE_CLIENT_ID) {
      return { type: 'error', errorMessage: 'Google Sign-In is not configured' };
    }

    let proxyRedirectUri;
    try {
      proxyRedirectUri = isExpoGo ? AuthSession.getRedirectUrl() : AuthSession.makeRedirectUri();
    } catch {
      return {
        type: 'error',
        errorMessage: 'Run "npx expo login" once so Google Sign-In has a stable redirect URL in Expo Go.',
      };
    }

    const request = new AuthSession.AuthRequest({
      clientId: GOOGLE_CLIENT_ID,
      scopes: ['openid', 'profile', 'email'],
      redirectUri: proxyRedirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: false,
    });

    const authUrl = await request.makeAuthUrlAsync(discovery);

    let startUrl = authUrl;
    let returnUrl = proxyRedirectUri;
    if (isExpoGo) {
      // The actual deep link back into this running Expo Go session.
      returnUrl = Linking.createURL('expo-auth-session');
      startUrl = `${proxyRedirectUri}/start?${new URLSearchParams({ authUrl, returnUrl })}`;
    }

    const result = await WebBrowser.openAuthSessionAsync(startUrl, returnUrl);
    if (result.type === 'cancel' || result.type === 'dismiss') {
      return { type: 'cancel' };
    }
    if (result.type !== 'success') {
      return { type: 'error', errorMessage: 'Google Sign-In failed' };
    }

    const parsed = request.parseReturnUrl(result.url);
    if (parsed.type !== 'success' || !parsed.params.code) {
      return { type: 'error', errorMessage: parsed.error?.description || 'Google Sign-In failed' };
    }

    return { type: 'success', code: parsed.params.code, redirectUri: proxyRedirectUri };
  };

  return { signIn, isReady: !!GOOGLE_CLIENT_ID };
}
