import { clearSessionCookie, requireAuth, writeAuditLog } from '../../_lib/auth.js';
import { jsonResponse, verifySameOrigin } from '../../_lib/security.js';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  await env.DB.prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
    .bind(new Date().toISOString(), auth.user.id)
    .run();
  await writeAuditLog(env.DB, auth.user.id, 'logout_all_sessions', 'user', auth.user.id);

  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie(request) });
}
