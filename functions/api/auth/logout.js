import { clearSessionCookie, getAuthenticatedSession } from '../../_lib/auth.js';
import { jsonResponse, verifySameOrigin } from '../../_lib/security.js';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const auth = await getAuthenticatedSession(request, env);
  if (auth && env.DB) {
    await env.DB.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ?')
      .bind(new Date().toISOString(), auth.sessionId)
      .run();
  }
  return jsonResponse({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie(request) });
}
