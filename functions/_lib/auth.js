// Database-backed persistent sessions, single-owner enforcement (is_owner = 1), and append-only audit logging

import { randomToken, sha256Hex } from './crypto.js';
import { buildCookie, isSecureRequest, jsonResponse, parseCookies } from './security.js';

export const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60; // 30 days
export const CURRENT_TERMS_VERSION = '2026-12-01';
export const CURRENT_PRIVACY_VERSION = '2026-12-01';

export function getSessionCookieName(request) {
  return isSecureRequest(request) ? '__Host-rogai_session' : 'rogai_session';
}

export function getOAuthCookieName(request) {
  return isSecureRequest(request) ? '__Host-rogai_oauth' : 'rogai_oauth';
}

export async function createPersistentSession(db, userId, request) {
  const rawToken = randomToken(32);
  const tokenHash = await sha256Hex(rawToken);
  const sessionId = crypto.randomUUID();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_MAX_AGE_SEC * 1000);

  await db
    .prepare(
      'INSERT INTO sessions (id, user_id, session_token_hash, created_at, expires_at, last_used_at, revoked_at) VALUES (?, ?, ?, ?, ?, ?, NULL)'
    )
    .bind(sessionId, userId, tokenHash, now.toISOString(), expires.toISOString(), now.toISOString())
    .run();

  const cookie = buildCookie(getSessionCookieName(request), rawToken, {
    maxAge: SESSION_MAX_AGE_SEC,
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: 'Lax',
    path: '/'
  });

  return { sessionId, cookie, rawToken };
}

export function clearSessionCookie(request) {
  return buildCookie(getSessionCookieName(request), '', {
    maxAge: 0,
    httpOnly: true,
    secure: isSecureRequest(request),
    sameSite: 'Lax',
    path: '/'
  });
}

export async function getAuthenticatedSession(request, env) {
  if (!env || !env.DB) return null;
  const cookies = parseCookies(request.headers.get('Cookie'));
  let rawToken = cookies[getSessionCookieName(request)] || cookies['__Host-rogai_session'] || cookies['rogai_session'];
  if (!rawToken) {
    const authHdr = request.headers.get('Authorization') || '';
    if (authHdr.startsWith('Bearer ')) rawToken = authHdr.slice(7).trim();
  }
  if (!rawToken) return null;

  const tokenHash = await sha256Hex(rawToken);
  const nowIso = new Date().toISOString();

  // Support both post-0005 (users.is_owner column present) and pre-0005 schemas cleanly
  let row = null;
  try {
    row = await env.DB.prepare(
      `SELECT
         s.id AS session_id,
         s.created_at AS session_created_at,
         s.expires_at AS session_expires_at,
         u.id AS user_id,
         u.google_sub,
         u.email,
         u.display_name,
         u.profile_image,
         u.credit_balance,
         u.account_status,
         u.role,
         u.is_owner
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.session_token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > ?
         AND u.account_status = 'active'`
    )
      .bind(tokenHash, nowIso)
      .first();
  } catch {
    row = await env.DB.prepare(
      `SELECT
         s.id AS session_id,
         s.created_at AS session_created_at,
         s.expires_at AS session_expires_at,
         u.id AS user_id,
         u.google_sub,
         u.email,
         u.display_name,
         u.profile_image,
         u.credit_balance,
         u.account_status,
         u.role
       FROM sessions s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.session_token_hash = ?
         AND s.revoked_at IS NULL
         AND s.expires_at > ?
         AND u.account_status = 'active'`
    )
      .bind(tokenHash, nowIso)
      .first();
  }

  if (!row) return null;

  // Independently verify single-owner invariant against admin_settings.owner_google_sub AND is_owner = 1 / role = 'owner'
  const ownerRow = await env.DB.prepare('SELECT owner_google_sub FROM admin_settings WHERE id = 1').first();
  const hasOwnerFlag =
    typeof row.is_owner !== 'undefined' && row.is_owner !== null
      ? Number(row.is_owner) === 1 || row.role === 'owner'
      : row.role === 'owner';
  const isOwner = Boolean(ownerRow && ownerRow.owner_google_sub === row.google_sub && hasOwnerFlag);

  await env.DB.prepare('UPDATE sessions SET last_used_at = ? WHERE id = ?').bind(nowIso, row.session_id).run();

  return {
    sessionId: row.session_id,
    sessionCreatedAt: row.session_created_at,
    user: {
      id: row.user_id,
      googleSub: row.google_sub,
      email: row.email,
      displayName: row.display_name,
      profileImage: row.profile_image,
      creditBalance: row.credit_balance,
      role: isOwner ? 'owner' : 'user',
      isOwner,
      is_owner: isOwner ? 1 : 0
    }
  };
}

export async function requireAuth(request, env) {
  if (!env || !env.DB) {
    return { error: jsonResponse({ error: 'Database binding (DB) is not configured.' }, 503) };
  }
  const auth = await getAuthenticatedSession(request, env);
  if (!auth) {
    return { error: jsonResponse({ error: 'Authentication required. Please sign in with Google.' }, 401) };
  }
  return { auth };
}

export async function requireOwner(request, env) {
  const res = await requireAuth(request, env);
  if (res.error) return res;
  if (!res.auth.user.isOwner || res.auth.user.is_owner !== 1) {
    return { error: jsonResponse({ error: 'Forbidden. Owner-only access (is_owner = 1) required.' }, 403) };
  }
  return res;
}

export function ownerDeniedHtmlResponse(status, title, detail) {
  const safeStatus = status === 401 ? 401 : status === 503 ? 503 : 403;
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${title} — Rogaistudio AI</title>
<style>
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#0b1324; color:#f8fafc; font-family:system-ui,-apple-system,sans-serif; padding:20px; }
  .card { max-width:460px; width:100%; background:#111c2e; border:1px solid rgba(255,90,54,0.35); border-radius:20px; padding:28px; text-align:center; box-shadow:0 24px 60px rgba(0,0,0,0.45); }
  .pill { display:inline-block; font-size:11px; font-weight:700; letter-spacing:0.1em; text-transform:uppercase; padding:5px 12px; border-radius:999px; background:rgba(255,90,54,0.16); color:#ff8a65; margin-bottom:14px; }
  h1 { margin:0 0 10px; font-size:1.35rem; }
  p { margin:0 0 20px; font-size:0.92rem; color:#94a3b8; line-height:1.55; }
  a { display:inline-block; padding:11px 22px; border-radius:999px; background:#ff5a36; color:#fff; text-decoration:none; font-weight:700; font-size:0.9rem; }
</style>
</head>
<body>
  <div class="card">
    <div class="pill">HTTP ${safeStatus} · OWNER-ONLY VAULT</div>
    <h1>${title}</h1>
    <p>${detail}</p>
    <a href="/#home">Return to Rogaistudio AI</a>
  </div>
</body>
</html>`;
  return new Response(html, {
    status: safeStatus,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN'
    }
  });
}

export async function writeAuditLog(db, actorUserId, action, targetType, targetId = '', metadata = {}) {
  if (!db) return;
  await db
    .prepare(
      'INSERT INTO audit_logs (id, actor_user_id, action, target_type, target_id, created_at, metadata) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .bind(
      crypto.randomUUID(),
      actorUserId,
      action,
      targetType,
      String(targetId || ''),
      new Date().toISOString(),
      JSON.stringify(metadata || {})
    )
    .run();
}
