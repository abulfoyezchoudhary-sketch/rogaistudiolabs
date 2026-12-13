import { getAuthenticatedSession } from '../_lib/auth.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../_lib/security.js';

function decodeAudioBase64(raw) {
  const clean = String(raw || '').replace(/^data:audio\/[a-zA-Z0-9.+-]+;base64,/, '').trim();
  if (!clean || clean.length > 7_000_000) return null;
  try {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }

  const auth = await getAuthenticatedSession(request, env);
  const ip = request.headers.get('CF-Connecting-IP') || 'guest';
  const actorId = auth && auth.user && auth.user.id ? auth.user.id : `guest:${ip.slice(0, 48)}`;

  if (env && env.DB) {
    const rl = await enforceRateLimit(env.DB, `transcribe:${actorId}`, 30, 300);
    if (!rl.allowed) {
      return jsonResponse({ error: 'Too many voice transcription requests. Please wait a moment.' }, 429);
    }
  }

  if (!env || !env.AI) {
    return jsonResponse({ error: 'Cloudflare Workers AI binding (AI) is not configured.' }, 503);
  }

  const body = await request.json().catch(() => ({}));
  const audioBytes = decodeAudioBase64(body.audioBase64);
  if (!audioBytes || audioBytes.length < 100 || audioBytes.length > 5 * 1024 * 1024) {
    return jsonResponse({ error: 'Invalid or empty audio payload (max 5 MB).' }, 400);
  }

  const langHint = String(body.language || '').trim().slice(0, 12);
  const base64Clean = String(body.audioBase64 || '').replace(/^data:audio\/[a-zA-Z0-9.+-]+;base64,/, '').trim();

  // Try Whisper Large v3 Turbo first, then standard Whisper fallback
  const attempts = [
    {
      model: '@cf/openai/whisper-large-v3-turbo',
      payload: langHint && langHint !== 'auto'
        ? { audio: base64Clean, language: langHint.split('-')[0] }
        : { audio: base64Clean }
    },
    {
      model: '@cf/openai/whisper',
      payload: { audio: [...audioBytes] }
    }
  ];

  let lastErr = null;
  for (const attempt of attempts) {
    try {
      const out = await env.AI.run(attempt.model, attempt.payload);
      const text = String((out && (out.text || out.transcript)) || '').trim();
      if (text) {
        return jsonResponse({
          ok: true,
          text,
          engine: attempt.model
        });
      }
    } catch (err) {
      lastErr = err;
    }
  }

  return jsonResponse({
    error: (lastErr && lastErr.message) || 'Could not transcribe audio right now. Please try speaking again.'
  }, 502);
}
