import { decryptSecret } from '../_lib/crypto.js';
import { getModelById } from '../_lib/models.js';
import { requireAuth } from '../_lib/auth.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../_lib/security.js';

const HORDE_BASE = 'https://aihorde.net/api/v2';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const rl = await enforceRateLimit(env.DB, `horde:${auth.user.id}`, 30, 300);
  if (!rl.allowed) {
    return jsonResponse({ error: 'Rate limit reached. Please wait a moment.' }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || '').trim();
  let apiKey = String(env.AI_HORDE_API_KEY || '0000000000').trim();
  if (env.DB && env.SESSION_SECRET) {
    try {
      const row = await env.DB.prepare(
        "SELECT key_ciphertext, key_iv FROM provider_keys WHERE provider = 'aihorde' AND is_active = 1 ORDER BY created_at DESC LIMIT 1"
      ).first();
      if (row) {
        apiKey = await decryptSecret(row.key_ciphertext, row.key_iv, env.SESSION_SECRET);
      }
    } catch {}
  }

  if (action === 'submit') {
    const model = getModelById(body.modelId);
    const prompt = String(body.prompt || '').trim();
    if (!model || model.provider !== 'horde' || !prompt || prompt.length > 1500) {
      return jsonResponse({ error: 'Invalid AI Horde model or prompt.' }, 400);
    }

    const res = await fetch(`${HORDE_BASE}/generate/async`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
        'Client-Agent': 'rogaistudio:2.0:cloudflare'
      },
      body: JSON.stringify({
        prompt,
        models: [model.hordeModel],
        nsfw: false,
        censor_nsfw: true,
        params: { width: 512, height: 512, steps: 24, n: 1 }
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.id) {
      return jsonResponse({ error: data.message || `AI Horde busy (HTTP ${res.status}).` }, res.status >= 400 ? res.status : 502);
    }
    return jsonResponse({ ok: true, id: data.id });
  }

  if (action === 'poll') {
    const jobId = String(body.hordeJobId || '').trim();
    if (!/^[a-zA-Z0-9-]{8,64}$/.test(jobId)) {
      return jsonResponse({ error: 'Invalid AI Horde job ID.' }, 400);
    }
    const chkRes = await fetch(`${HORDE_BASE}/generate/check/${jobId}`, {
      headers: { 'Client-Agent': 'rogaistudio:2.0:cloudflare' }
    });
    const chk = await chkRes.json().catch(() => ({}));
    if (chk.faulted) {
      return jsonResponse({ error: 'AI Horde worker faulted. Please try again.' }, 502);
    }
    if (chk.done) {
      const stRes = await fetch(`${HORDE_BASE}/generate/status/${jobId}`, {
        headers: { 'Client-Agent': 'rogaistudio:2.0:cloudflare' }
      });
      const st = await stRes.json().catch(() => ({}));
      const img = st.generations && st.generations[0] && st.generations[0].img;
      if (!img) return jsonResponse({ error: 'No image returned by AI Horde.' }, 502);
      return jsonResponse({ done: true, image: img });
    }
    return jsonResponse({
      done: false,
      queuePosition: chk.queue_position || 0,
      waitTime: chk.wait_time || 15
    });
  }

  return jsonResponse({ error: 'Unsupported action.' }, 400);
}
