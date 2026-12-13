import { encryptSecret } from '../../_lib/crypto.js';
import { requireOwner, writeAuditLog } from '../../_lib/auth.js';
import { jsonResponse, verifySameOrigin } from '../../_lib/security.js';

const ALLOWED_PROVIDERS = new Set([
  'aihorde',
  'wavespeed',
  'together',
  'novita',
  'nvidia',
  'fal',
  'replicate'
]);

export async function onRequestGet({ request, env }) {
  const { error } = await requireOwner(request, env);
  if (error) return error;

  const rows = await env.DB.prepare(
    'SELECT id, provider, key_hint, is_active, created_at FROM provider_keys ORDER BY created_at DESC LIMIT 100'
  ).all();

  return jsonResponse({ keys: rows.results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireOwner(request, env);
  if (error) return error;
  if (!env.SESSION_SECRET) {
    return jsonResponse({ error: 'SESSION_SECRET is not configured.' }, 503);
  }

  const body = await request.json().catch(() => ({}));
  const provider = String(body.provider || '').trim().toLowerCase();
  const apiKey = String(body.apiKey || '').trim();

  if (!ALLOWED_PROVIDERS.has(provider)) {
    return jsonResponse({ error: 'Unsupported website/provider selected.' }, 400);
  }
  if (!apiKey || apiKey.length < 6 || apiKey.length > 512) {
    return jsonResponse({ error: 'Please enter a valid API key.' }, 400);
  }

  const { ciphertext, iv } = await encryptSecret(apiKey, env.SESSION_SECRET);
  const keyHint = '••••' + apiKey.slice(-4);
  const id = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    'INSERT INTO provider_keys (id, provider, key_ciphertext, key_iv, key_hint, is_active, created_by, created_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'
  ).bind(id, provider, ciphertext, iv, keyHint, auth.user.id, nowIso).run();

  await writeAuditLog(env.DB, auth.user.id, 'provider_key_added', 'provider_key', id, { provider });
  return jsonResponse({ ok: true, key: { id, provider, key_hint: keyHint, is_active: 1, created_at: nowIso } }, 201);
}

export async function onRequestPatch({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireOwner(request, env);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const id = String(body.id || '').trim();
  const isActive = body.isActive ? 1 : 0;
  if (!id) return jsonResponse({ error: 'Missing key id.' }, 400);

  await env.DB.prepare('UPDATE provider_keys SET is_active = ? WHERE id = ?').bind(isActive, id).run();
  await writeAuditLog(env.DB, auth.user.id, isActive ? 'provider_key_enabled' : 'provider_key_disabled', 'provider_key', id);
  return jsonResponse({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireOwner(request, env);
  if (error) return error;

  const url = new URL(request.url);
  const id = String(url.searchParams.get('id') || '').trim();
  if (!id) return jsonResponse({ error: 'Missing key id.' }, 400);

  await env.DB.prepare('DELETE FROM provider_keys WHERE id = ?').bind(id).run();
  await writeAuditLog(env.DB, auth.user.id, 'provider_key_deleted', 'provider_key', id);
  return jsonResponse({ ok: true });
}
