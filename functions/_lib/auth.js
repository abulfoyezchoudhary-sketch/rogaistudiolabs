// Database-backed persistent sessions, single-owner enforcement, and append-only audit logging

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

  const row = await env.DB.prepare(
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

  if (!row) return null;

  // Independently verify single-owner invariant against admin_settings.owner_google_sub
  const ownerRow = await env.DB.prepare('SELECT owner_google_sub FROM admin_settings WHERE id = 1').first();
  const isOwner = Boolean(ownerRow && ownerRow.owner_google_sub === row.google_sub && row.role === 'owner');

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
      isOwner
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
  if (!res.auth.user.isOwner) {
    return { error: jsonResponse({ error: 'Forbidden. Owner privileges required.' }, 403) };
  }
  return res;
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
