import { requireAuth } from '../../_lib/auth.js';
import { jsonResponse, validateCanonicalHfSpaceId, verifySameOrigin } from '../../_lib/security.js';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim().slice(0, 60);
  const spaceId = validateCanonicalHfSpaceId(body.spaceId);
  const mode = ['t2v', 'i2v', 't2i', 'i2i'].includes(body.mode) ? body.mode : null;

  if (!name || !spaceId || !mode) {
    return jsonResponse({ error: 'Provide a valid model name, canonical Hugging Face Space ID (owner/space-name), and mode.' }, 400);
  }

  const section = (mode === 't2v' || mode === 'i2v') ? 'video' : 'image';
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  try {
    await env.DB.prepare(
      'INSERT INTO user_custom_spaces (id, user_id, name, space_id, section, mode, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(id, auth.user.id, name, spaceId, section, mode, nowIso).run();
  } catch {
    return jsonResponse({ error: 'This Hugging Face Space is already saved to your account.' }, 409);
  }

  return jsonResponse({ ok: true, space: { id, name, spaceId, section, mode } }, 201);
}

export async function onRequestDelete({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) return jsonResponse({ error: 'Missing id.' }, 400);

  await env.DB.prepare('DELETE FROM user_custom_spaces WHERE id = ? AND user_id = ?').bind(id, auth.user.id).run();
  return jsonResponse({ ok: true });
}
