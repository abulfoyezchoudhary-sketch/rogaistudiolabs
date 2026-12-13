import { getAuthenticatedSession } from '../_lib/auth.js';
import { performLiveWebResearch } from '../_lib/research.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../_lib/security.js';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const auth = await getAuthenticatedSession(request, env);
  const ip = request.headers.get('CF-Connecting-IP') || 'anon';
  if (env && env.DB) {
    const rlKey = auth ? `research:${auth.user.id}` : `research:ip:${ip.slice(0, 48)}`;
    const rl = await enforceRateLimit(env.DB, rlKey, 30, 300);
    if (!rl.allowed) {
      return jsonResponse({ error: 'Research rate limit reached. Please wait a moment.' }, 429);
    }
  }

  const body = await request.json().catch(() => ({}));
  const query = String(body.query || '').trim();
  const depth = ['fast', 'balanced', 'deep'].includes(body.depth) ? body.depth : 'balanced';

  if (!query || query.length > 500) {
    return jsonResponse({ error: 'Query must be between 1 and 500 characters.' }, 400);
  }

  const result = await performLiveWebResearch(query, { depth, env });
  return jsonResponse({
    ok: true,
    query,
    depth,
    searchProvider: result.searchProvider,
    steps: result.steps,
    sources: result.sources
  });
}
