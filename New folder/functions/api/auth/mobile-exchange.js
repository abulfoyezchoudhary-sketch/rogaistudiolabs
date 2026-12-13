import { createPersistentSession } from '../../_lib/auth.js';
import { sha256Hex } from '../../_lib/crypto.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../../_lib/security.js';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  if (!env || !env.DB) {
    return jsonResponse({ error: 'Database unavailable.' }, 503);
  }
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rl = await enforceRateLimit(env.DB, `mobile_ex:${ip}`, 20, 300);
  if (!rl.allowed) return jsonResponse({ error: 'Too many exchange attempts.' }, 429);

  const body = await request.json().catch(() => ({}));
  const code = String(body.code || '').trim();
  if (!code || code.length < 16) {
    return jsonResponse({ error: 'Invalid exchange code.' }, 400);
  }

  const codeHash = await sha256Hex(code);
  const nowIso = new Date().toISOString();
  const row = await env.DB.prepare(
    'SELECT code_hash, user_id, expires_at, consumed_at FROM mobile_auth_codes WHERE code_hash = ?'
  ).bind(codeHash).first();

  if (!row || row.consumed_at || row.expires_at < nowIso) {
    return jsonResponse({ error: 'Authorization code is invalid or expired.' }, 401);
  }

  const consumeRes = await env.DB.prepare(
    'UPDATE mobile_auth_codes SET consumed_at = ? WHERE code_hash = ? AND consumed_at IS NULL'
  ).bind(nowIso, codeHash).run();
  if (!consumeRes.meta || consumeRes.meta.changes !== 1) {
    return jsonResponse({ error: 'Authorization code already used.' }, 401);
  }

  const { cookie, rawToken } = await createPersistentSession(env.DB, row.user_id, request);
  return jsonResponse({ ok: true, sessionToken: rawToken }, 200, { 'Set-Cookie': cookie });
}
