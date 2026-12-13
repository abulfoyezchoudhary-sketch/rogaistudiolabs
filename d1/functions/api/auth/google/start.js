import { base64UrlEncode, hmacSign, randomToken, sha256Base64Url } from '../../../_lib/crypto.js';
import { CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION, getOAuthCookieName } from '../../../_lib/auth.js';
import { buildCookie, enforceRateLimit, getAllowedOrigin, isSecureRequest, jsonResponse, verifySameOrigin } from '../../../_lib/security.js';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.SESSION_SECRET) {
    return jsonResponse({ error: 'Google OAuth secrets are not configured on this deployment.' }, 503);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rl = await enforceRateLimit(env.DB, `oauth_start:${ip}`, 20, 300);
  if (!rl.allowed) {
    return jsonResponse({ error: 'Too many sign-in attempts. Please wait a moment.' }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const platform = body.platform === 'android' ? 'android' : 'web';
  if (body.acceptedTerms !== true) {
    return jsonResponse({ error: 'You must accept the Terms of Service and Privacy Policy before signing in.' }, 400);
  }

  const state = randomToken(24);
  const nonce = randomToken(24);
  const codeVerifier = randomToken(48);
  const codeChallenge = await sha256Base64Url(codeVerifier);

  const txPayload = base64UrlEncode(
    new TextEncoder().encode(
      JSON.stringify({
        state,
        nonce,
        codeVerifier,
        termsVersion: CURRENT_TERMS_VERSION,
        privacyVersion: CURRENT_PRIVACY_VERSION,
        platform,
        exp: Math.floor(Date.now() / 1000) + 600
      })
    )
  );
  const txSig = await hmacSign(txPayload, env.SESSION_SECRET);
  const oauthCookie = buildCookie(getOAuthCookieName(request), `${txPayload}.${txSig}`, {
    maxAge: 600,
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: 'Lax',
    path: '/'
  });

  const redirectUri = `${getAllowedOrigin(request, env)}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account'
  });

  return jsonResponse(
    { authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` },
    200,
    { 'Set-Cookie': oauthCookie }
  );
}
