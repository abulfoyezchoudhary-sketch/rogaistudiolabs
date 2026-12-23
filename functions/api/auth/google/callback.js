import { base64UrlDecodeToBytes, hmacVerify, randomToken, sha256Hex, verifyGoogleIdToken } from '../../../_lib/crypto.js';
import { createPersistentSession, getOAuthCookieName, writeAuditLog } from '../../../_lib/auth.js';
import { buildCookie, enforceRateLimit, getAllowedOrigin, isSecureRequest, parseCookies } from '../../../_lib/security.js';

const STARTER_CREDITS = 200;

function redirectWithStatus(origin, query, cookies = []) {
  const headers = new Headers({
    Location: `${origin}/${query}`,
    'Cache-Control': 'no-store, private'
  });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

export async function onRequestGet({ request, env }) {
  const origin = getAllowedOrigin(request, env);
  const clearOAuth = buildCookie(getOAuthCookieName(request), '', {
    maxAge: 0,
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: 'Lax',
    path: '/'
  });

  if (!env.DB || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.SESSION_SECRET) {
    return redirectWithStatus(origin, '?auth_error=config', [clearOAuth]);
  }

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rl = await enforceRateLimit(env.DB, `oauth_cb:${ip}`, 25, 300);
  if (!rl.allowed) {
    return redirectWithStatus(origin, '?auth_error=rate_limit', [clearOAuth]);
  }

  const url = new URL(request.url);
  if (url.searchParams.get('error')) {
    return redirectWithStatus(origin, '?auth_error=cancelled', [clearOAuth]);
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookies = parseCookies(request.headers.get('Cookie'));
  const rawTx = cookies[getOAuthCookieName(request)];

  if (!code || !state || !rawTx) {
    return redirectWithStatus(origin, '?auth_error=invalid_state', [clearOAuth]);
  }

  const [txPayload, txSig] = rawTx.split('.');
  const validTx = await hmacVerify(txPayload, txSig, env.SESSION_SECRET);
  if (!validTx) {
    return redirectWithStatus(origin, '?auth_error=invalid_state', [clearOAuth]);
  }

  let tx;
  try {
    tx = JSON.parse(new TextDecoder().decode(base64UrlDecodeToBytes(txPayload)));
  } catch {
    return redirectWithStatus(origin, '?auth_error=invalid_state', [clearOAuth]);
  }

  if (!tx || tx.state !== state || tx.exp < Math.floor(Date.now() / 1000)) {
    return redirectWithStatus(origin, '?auth_error=expired_state', [clearOAuth]);
  }

  // Server-side Authorization Code + PKCE exchange
  const redirectUri = `${origin}/api/auth/google/callback`;
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
      code_verifier: tx.codeVerifier
    })
  });

  if (!tokenRes.ok) {
    return redirectWithStatus(origin, '?auth_error=token_exchange', [clearOAuth]);
  }
  const tokenJson = await tokenRes.json();

  let profile;
  try {
    profile = await verifyGoogleIdToken(tokenJson.id_token, {
      expectedClientId: env.GOOGLE_CLIENT_ID,
      expectedNonce: tx.nonce
    });
  } catch {
    return redirectWithStatus(origin, '?auth_error=invalid_token', [clearOAuth]);
  }

  const nowIso = new Date().toISOString();
  let user = await env.DB.prepare('SELECT id, google_sub, role, credit_balance FROM users WHERE google_sub = ?')
    .bind(profile.sub)
    .first();

  if (!user) {
    const newUserId = crypto.randomUUID();
    const ledgerId = crypto.randomUUID();
    // Atomic first-time registration + 200 starter credits once per Google sub
    try {
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO users (id, google_sub, email, display_name, profile_image, credit_balance, account_status, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(newUserId, profile.sub, profile.email, profile.name, profile.picture, STARTER_CREDITS, 'active', 'user', nowIso, nowIso),
        env.DB.prepare(
          'INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(ledgerId, newUserId, 'signup_bonus', STARTER_CREDITS, STARTER_CREDITS, profile.sub, 'signup_bonus', nowIso, 'One-time 200 starter credits'),
        env.DB.prepare(
          'INSERT INTO terms_acceptances (id, user_id, terms_version, privacy_version, accepted_at) VALUES (?, ?, ?, ?, ?)'
        ).bind(crypto.randomUUID(), newUserId, tx.termsVersion, tx.privacyVersion, nowIso)
      ]);
    } catch {
      // Handle simultaneous first-login race cleanly by reloading the committed user
    }
    user = await env.DB.prepare('SELECT id, google_sub, role, credit_balance FROM users WHERE google_sub = ?')
      .bind(profile.sub)
      .first();
  } else {
    await env.DB.prepare('UPDATE users SET email = ?, display_name = ?, profile_image = ?, updated_at = ? WHERE id = ?')
      .bind(profile.email, profile.name, profile.picture, nowIso, user.id)
      .run();
    await env.DB.prepare(
      'INSERT INTO terms_acceptances (id, user_id, terms_version, privacy_version, accepted_at) VALUES (?, ?, ?, ?, ?)'
    ).bind(crypto.randomUUID(), user.id, tx.termsVersion, tx.privacyVersion, nowIso).run();
  }

  // Atomic Single-Owner Bootstrap (id = 1 constraint guarantees exactly one owner in DB)
  const configuredOwnerEmail = String(env.OWNER_EMAIL || '').trim().toLowerCase();
  if (configuredOwnerEmail && profile.email === configuredOwnerEmail) {
    const existingOwner = await env.DB.prepare('SELECT owner_google_sub FROM admin_settings WHERE id = 1').first();
    if (!existingOwner) {
      try {
        await env.DB.batch([
          env.DB.prepare('INSERT INTO admin_settings (id, owner_google_sub, owner_user_id, created_at) VALUES (1, ?, ?, ?)')
            .bind(profile.sub, user.id, nowIso),
          env.DB.prepare('UPDATE users SET role = ? WHERE id = ?').bind('owner', user.id)
        ]);
        try { await env.DB.prepare('UPDATE users SET is_owner = 1 WHERE id = ?').bind(user.id).run(); } catch {}
        await writeAuditLog(env.DB, user.id, 'owner_bootstrapped', 'admin_settings', '1', { method: 'google_oidc' });
      } catch {
        // Concurrent owner claim prevented by PRIMARY KEY CHECK (id = 1)
      }
    }
  }

  if (tx.platform === 'android') {
    const mobileCode = randomToken(32);
    const codeHash = await sha256Hex(mobileCode);
    const expIso = new Date(Date.now() + 5 * 60 * 1000).toISOString();
    try {
      await env.DB.prepare(
        'INSERT INTO mobile_auth_codes (code_hash, user_id, created_at, expires_at, consumed_at) VALUES (?, ?, ?, ?, NULL)'
      ).bind(codeHash, user.id, nowIso, expIso).run();
    } catch {}
    const headers = new Headers({
      Location: `rogai://auth/callback?code=${encodeURIComponent(mobileCode)}`,
      'Cache-Control': 'no-store, private'
    });
    headers.append('Set-Cookie', clearOAuth);
    return new Response(null, { status: 302, headers });
  }

  const { cookie: sessionCookie } = await createPersistentSession(env.DB, user.id, request);
  return redirectWithStatus(origin, '?auth=ok#studio', [clearOAuth, sessionCookie]);
}
