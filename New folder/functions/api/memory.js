import { getAuthenticatedSession } from '../_lib/auth.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../_lib/security.js';

export async function onRequestGet({ request, env }) {
  const auth = await getAuthenticatedSession(request, env);
  if (!auth || !auth.user) {
    return jsonResponse({ ok: true, authenticated: false, memories: [] });
  }
  if (!env || !env.DB) {
    return jsonResponse({ ok: true, authenticated: true, memories: [] });
  }
  try {
    const res = await env.DB.prepare(
      'SELECT id, category, fact, created_at, updated_at FROM user_memories WHERE user_id = ? ORDER BY updated_at DESC LIMIT 50'
    ).bind(auth.user.id).all();
    return jsonResponse({ ok: true, authenticated: true, memories: res.results || [] });
  } catch {
    return jsonResponse({ ok: true, authenticated: true, memories: [] });
  }
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const auth = await getAuthenticatedSession(request, env);
  if (!auth || !auth.user) {
    return jsonResponse({ error: 'Sign in to sync memories across devices.' }, 401);
  }
  if (!env || !env.DB) {
    return jsonResponse({ error: 'Database not configured.' }, 503);
  }
  const rl = await enforceRateLimit(env.DB, `mem:${auth.user.id}`, 40, 300);
  if (!rl.allowed) return jsonResponse({ error: 'Too many memory updates. Please wait.' }, 429);

  const body = await request.json().catch(() => ({}));
  const fact = String(body.fact || '').trim().slice(0, 400);
  const category = String(body.category || 'general').trim().slice(0, 32) || 'general';
  if (!fact || fact.length < 3) {
    return jsonResponse({ error: 'Memory text must be at least 3 characters.' }, 400);
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await env.DB.prepare(
      'INSERT INTO user_memories (id, user_id, category, fact, source_conversation_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(id, auth.user.id, category, fact, String(body.conversationId || '').slice(0, 80), now, now).run();
    return jsonResponse({ ok: true, memory: { id, category, fact, created_at: now, updated_at: now } }, 201);
  } catch {
    return jsonResponse({ error: 'Run Migration 0004 on D1 to enable cloud memory.' }, 503);
  }
}

export async function onRequestDelete({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const auth = await getAuthenticatedSession(request, env);
  if (!auth || !auth.user) {
    return jsonResponse({ error: 'Authentication required.' }, 401);
  }
  if (!env || !env.DB) {
    return jsonResponse({ error: 'Database not configured.' }, 503);
  }

  const url = new URL(request.url);
  const memId = url.searchParams.get('id');
  try {
    if (memId) {
      await env.DB.prepare('DELETE FROM user_memories WHERE id = ? AND user_id = ?').bind(memId, auth.user.id).run();
    } else {
      await env.DB.prepare('DELETE FROM user_memories WHERE user_id = ?').bind(auth.user.id).run();
    }
    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse({ ok: true });
  }
}
