import { getModelById } from '../_lib/models.js';
import { requireAuth } from '../_lib/auth.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../_lib/security.js';

async function cfResultToDataUrl(result) {
  if (!result) return null;
  if (typeof result === 'object' && typeof result.image === 'string' && result.image.length > 0) {
    return result.image.startsWith('data:') ? result.image : `data:image/jpeg;base64,${result.image}`;
  }
  if (result instanceof ReadableStream || (result && typeof result.getReader === 'function')) {
    const buf = new Uint8Array(await new Response(result).arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) {
      bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    }
    return `data:image/png;base64,${btoa(bin)}`;
  }
  if (result instanceof Uint8Array || result instanceof ArrayBuffer) {
    const buf = result instanceof Uint8Array ? result : new Uint8Array(result);
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) {
      bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    }
    return `data:image/png;base64,${btoa(bin)}`;
  }
  return null;
}

const CF_MODEL_MAP = {
  'cf-flux-1-schnell': '@cf/black-forest-labs/flux-1-schnell',
  'cf-sdxl-base': '@cf/stabilityai/stable-diffusion-xl-base-1.0',
  'cf-sdxl-lightning': '@cf/bytedance/stable-diffusion-xl-lightning',
  'cf-dreamshaper-8': '@cf/lykon/dreamshaper-8-lcm'
};

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const rl = await enforceRateLimit(env.DB, `gen:${auth.user.id}`, 30, 300);
  if (!rl.allowed) {
    return jsonResponse({ error: 'Rate limit reached. Please wait a moment before generating again.' }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const modelId = String(body.modelId || '').trim();
  const prompt = String(body.prompt || '').trim();
  const idempotencyKey = String(body.idempotencyKey || '').trim().slice(0, 80);

  if (!modelId || !idempotencyKey) {
    return jsonResponse({ error: 'Model ID and idempotency key are required.' }, 400);
  }
  if (prompt.length > 2000) {
    return jsonResponse({ error: 'Prompt exceeds 2,000 character limit.' }, 400);
  }

  // Look up authoritative model price from server catalog (or user's own private custom Space)
  let model = getModelById(modelId);
  if (!model && modelId.startsWith('custom-')) {
    const customId = modelId.slice(7);
    const row = await env.DB.prepare('SELECT id, name, space_id, section, mode FROM user_custom_spaces WHERE id = ? AND user_id = ?')
      .bind(customId, auth.user.id)
      .first();
    if (row) {
      model = {
        id: modelId,
        name: row.name,
        provider: 'hf',
        section: row.section,
        mode: row.mode,
        credits: row.section === 'video' ? 20 : (row.mode === 'i2i' ? 12 : 8)
      };
    }
  }
  if (!model) {
    return jsonResponse({ error: 'Unknown or unauthorized model ID.' }, 400);
  }

  // Idempotency check: prevent duplicate charging on retries
  const existingJob = await env.DB.prepare(
    'SELECT id, status, credits_reserved, credits_charged FROM generation_jobs WHERE user_id = ? AND idempotency_key = ?'
  ).bind(auth.user.id, idempotencyKey).first();
  if (existingJob) {
    return jsonResponse({
      ok: true,
      replayed: true,
      jobId: existingJob.id,
      status: existingJob.status,
      creditsReserved: existingJob.credits_reserved,
      creditBalance: auth.user.creditBalance
    });
  }

  const nowIso = new Date().toISOString();
  const jobId = crypto.randomUUID();
  const cost = auth.user.isOwner ? 0 : model.credits;

  if (cost > 0) {
    // Atomic conditional deduction preventing negative balance
    const deductRes = await env.DB.prepare(
      'UPDATE users SET credit_balance = credit_balance - ?, updated_at = ? WHERE id = ? AND credit_balance >= ?'
    ).bind(cost, nowIso, auth.user.id, cost).run();

    if (!deductRes.meta || deductRes.meta.changes !== 1) {
      return jsonResponse({ error: `Insufficient credits (${cost} required). Redeem a promo code to add credits.` }, 402);
    }

    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
         VALUES (?, ?, 'generation_reservation', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
      ).bind(crypto.randomUUID(), auth.user.id, -cost, auth.user.id, jobId, `reserve:${idempotencyKey}`, nowIso, `Reserved for ${model.name}`),
      env.DB.prepare(
        `INSERT INTO generation_jobs (id, user_id, model_id, provider, mode, status, credits_reserved, credits_charged, idempotency_key, created_at)
         VALUES (?, ?, ?, ?, ?, 'reserved', ?, 0, ?, ?)`
      ).bind(jobId, auth.user.id, model.id, model.provider, model.mode, cost, idempotencyKey, nowIso)
    ]);
  } else {
    await env.DB.prepare(
      `INSERT INTO generation_jobs (id, user_id, model_id, provider, mode, status, credits_reserved, credits_charged, idempotency_key, created_at)
       VALUES (?, ?, ?, ?, ?, 'reserved', 0, 0, ?, ?)`
    ).bind(jobId, auth.user.id, model.id, model.provider, model.mode, idempotencyKey, nowIso).run();
  }
  // Built-in ROG Flash 15s Text-to-Video: generates 3 unique prompt-matched AI storyboard keyframes via Cloudflare Workers AI
  if (model.provider === 'rog_canvas') {
    if (!env.AI) {
      if (cost > 0) {
        await env.DB.batch([
          env.DB.prepare('UPDATE users SET credit_balance = credit_balance + ?, updated_at = ? WHERE id = ?').bind(cost, nowIso, auth.user.id),
          env.DB.prepare('UPDATE generation_jobs SET status = ?, completed_at = ? WHERE id = ?').bind('refunded', nowIso, jobId),
          env.DB.prepare(
            `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
             VALUES (?, ?, 'generation_refund', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
          ).bind(crypto.randomUUID(), auth.user.id, cost, auth.user.id, jobId, `refund:${jobId}`, nowIso, 'Refund: Workers AI binding unavailable')
        ]);
      }
      return jsonResponse({
        error: 'Cloudflare Workers AI binding (AI) is not connected yet. Add a Workers AI binding named "AI" in Cloudflare Pages → Settings → Bindings, then redeploy. Credits refunded.'
      }, 503);
    }

    const shots = [
      `Wide cinematic establishing shot: ${prompt}. Ultra-detailed, rich natural lighting, film still, 16:9 widescreen composition`,
      `Dynamic medium shot from a new angle: ${prompt}. Crisp foreground subject, dramatic depth of field, cinematic movie frame`,
      `Close-up dramatic climax shot: ${prompt}. Expressive details, cinematic rim lighting, shallow depth of field, high detail`
    ];

    const results = await Promise.allSettled(
      shots.map(async (shotPrompt) => {
        const res = await env.AI.run('@cf/black-forest-labs/flux-1-schnell', { prompt: shotPrompt, steps: 4 });
        return cfResultToDataUrl(res);
      })
    );

    const keyframes = results
      .filter((r) => r.status === 'fulfilled' && r.value)
      .map((r) => r.value);

    if (!keyframes.length) {
      if (cost > 0) {
        await env.DB.batch([
          env.DB.prepare('UPDATE users SET credit_balance = credit_balance + ?, updated_at = ? WHERE id = ?').bind(cost, new Date().toISOString(), auth.user.id),
          env.DB.prepare('UPDATE generation_jobs SET status = ?, completed_at = ? WHERE id = ?').bind('refunded', new Date().toISOString(), jobId),
          env.DB.prepare(
            `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
             VALUES (?, ?, 'generation_refund', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
          ).bind(crypto.randomUUID(), auth.user.id, cost, auth.user.id, jobId, `refund:${jobId}`, new Date().toISOString(), 'Refund: Workers AI keyframe error')
        ]);
      }
      return jsonResponse({ error: 'Cloudflare Workers AI could not generate scene frames right now. Credits refunded.' }, 502);
    }

    const balRow = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
    return jsonResponse({
      ok: true,
      jobId,
      status: 'reserved',
      engine: 'rog_canvas',
      durationSec: 15,
      keyframes,
      creditsReserved: cost,
      creditBalance: balRow ? balRow.credit_balance : auth.user.creditBalance
    });
  }

  // Server-side Cloudflare Workers AI execution when provider === 'cf'
  if (model.provider === 'cf') {
    if (!env.AI) {
      if (cost > 0) {
        await env.DB.batch([
          env.DB.prepare('UPDATE users SET credit_balance = credit_balance + ?, updated_at = ? WHERE id = ?').bind(cost, nowIso, auth.user.id),
          env.DB.prepare('UPDATE generation_jobs SET status = ?, completed_at = ? WHERE id = ?').bind('refunded', nowIso, jobId),
          env.DB.prepare(
            `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
             VALUES (?, ?, 'generation_refund', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
          ).bind(crypto.randomUUID(), auth.user.id, cost, auth.user.id, jobId, `refund:${jobId}`, nowIso, 'Refund: Workers AI binding unavailable')
        ]);
      }
      return jsonResponse({ error: 'Cloudflare Workers AI binding (AI) is not configured yet. Credits refunded.' }, 503);
    }

    try {
      const cfModel = CF_MODEL_MAP[model.id] || CF_MODEL_MAP['cf-flux-1-schnell'];
      const cfPayload = model.id === 'cf-flux-1-schnell' ? { prompt, steps: 4 } : { prompt };
      const result = await env.AI.run(cfModel, cfPayload);
      const image = await cfResultToDataUrl(result);
      if (!image) throw new Error('Empty image from Workers AI');
      await env.DB.prepare('UPDATE generation_jobs SET status = ?, credits_charged = ?, completed_at = ? WHERE id = ?')
        .bind('completed', cost, new Date().toISOString(), jobId)
        .run();
      const balRow = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
      return jsonResponse({ ok: true, jobId, status: 'completed', image, creditBalance: balRow.credit_balance });
    } catch {
      if (cost > 0) {
        await env.DB.batch([
          env.DB.prepare('UPDATE users SET credit_balance = credit_balance + ?, updated_at = ? WHERE id = ?').bind(cost, new Date().toISOString(), auth.user.id),
          env.DB.prepare('UPDATE generation_jobs SET status = ?, completed_at = ? WHERE id = ?').bind('refunded', new Date().toISOString(), jobId),
          env.DB.prepare(
            `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
             VALUES (?, ?, 'generation_refund', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
          ).bind(crypto.randomUUID(), auth.user.id, cost, auth.user.id, jobId, `refund:${jobId}`, new Date().toISOString(), 'Refund: Workers AI provider error')
        ]);
      }
      return jsonResponse({ error: 'Cloudflare Workers AI generation failed. Credits refunded.' }, 502);
    }
  }

  const balRow = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
  return jsonResponse({
    ok: true,
    jobId,
    status: 'reserved',
    creditsReserved: cost,
    creditBalance: balRow ? balRow.credit_balance : auth.user.creditBalance
  });
}
