import { requireAuth } from '../_lib/auth.js';
import { jsonResponse, verifySameOrigin } from '../_lib/security.js';

export async function onRequestGet({ request, env }) {
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const url = new URL(request.url);
  const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
  const folder = String(url.searchParams.get('folder') || '').trim();
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 50)));

  try {
    let sql = 'SELECT id, title, model_id, thinking_mode, folder_name, is_pinned, created_at, updated_at FROM conversations WHERE user_id = ?';
    const binds = [auth.user.id];
    if (folder) {
      sql += ' AND folder_name = ?';
      binds.push(folder);
    }
    if (q) {
      sql += ' AND LOWER(title) LIKE ?';
      binds.push(`%${q}%`);
    }
    sql += ' ORDER BY is_pinned DESC, updated_at DESC LIMIT ?';
    binds.push(limit);

    const res = await env.DB.prepare(sql).bind(...binds).all();
    return jsonResponse({ ok: true, conversations: res.results || [] });
  } catch {
    return jsonResponse({ ok: true, conversations: [], migrationRequired: true });
  }
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const id = crypto.randomUUID();
  const title = String(body.title || 'New Chat').trim().slice(0, 120) || 'New Chat';
  const modelId = String(body.modelId || 'rog-flash-1.1').slice(0, 40);
  const thinkingMode = String(body.thinkingMode || 'auto').slice(0, 24);
  const folderName = String(body.folderName || '').trim().slice(0, 48);
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    'INSERT INTO conversations (id, user_id, title, model_id, thinking_mode, folder_name, is_pinned, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)'
  ).bind(id, auth.user.id, title, modelId, thinkingMode, folderName, nowIso, nowIso).run();

  return jsonResponse({
    ok: true,
    conversation: { id, title, model_id: modelId, thinking_mode: thinkingMode, folder_name: folderName, is_pinned: 0, created_at: nowIso, updated_at: nowIso }
  }, 201);
}

export async function onRequestDelete({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  await env.DB.prepare('DELETE FROM conversations WHERE user_id = ?').bind(auth.user.id).run();
  return jsonResponse({ ok: true, cleared: true });
}
