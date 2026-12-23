// Strict Server-Side Owner-Only Gate for /private-assets/*
// Prevents any guest or non-owner from bypassing /api/plugins/download via direct static URLs.

import { requireOwner } from '../_lib/auth.js';

export async function onRequest({ request, env }) {
  const { error } = await requireOwner(request, env);
  if (error) return error;

  if (!env || !env.ASSETS) {
    return new Response('Assets binding unavailable', { status: 503 });
  }

  const res = await env.ASSETS.fetch(request);
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(res.body, { status: res.status, headers });
}
