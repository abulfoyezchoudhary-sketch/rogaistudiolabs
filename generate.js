import { decryptSecret } from '../_lib/crypto.js';
import { getModelById } from '../_lib/models.js';
import { requireAuth } from '../_lib/auth.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../_lib/security.js';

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
  const cost = model.provider === 'hub' ? 0 : (auth.user.isOwner ? 0 : model.credits);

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


  // Server-side NVIDIA NIM execution using Owner's encrypted key from D1 provider_keys
  if (model.provider === 'nvidia') {
    let nimKey = String(env.NVIDIA_API_KEY || '').trim();
    if (env.DB && env.SESSION_SECRET) {
      try {
        const kRow = await env.DB.prepare(
          "SELECT key_ciphertext, key_iv FROM provider_keys WHERE provider = 'nvidia' AND is_active = 1 ORDER BY created_at DESC LIMIT 1"
        ).first();
        if (kRow) nimKey = await decryptSecret(kRow.key_ciphertext, kRow.key_iv, env.SESSION_SECRET);
      } catch {}
    }
    if (!nimKey) {
      if (cost > 0) {
        await env.DB.batch([
          env.DB.prepare('UPDATE users SET credit_balance = credit_balance + ?, updated_at = ? WHERE id = ?').bind(cost, nowIso, auth.user.id),
          env.DB.prepare('UPDATE generation_jobs SET status = ?, completed_at = ? WHERE id = ?').bind('refunded', nowIso, jobId),
          env.DB.prepare(
            `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
             VALUES (?, ?, 'generation_refund', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
          ).bind(crypto.randomUUID(), auth.user.id, cost, auth.user.id, jobId, `refund:${jobId}`, nowIso, 'Refund: NVIDIA NIM key not added in Admin Vault')
        ]);
      }
      return jsonResponse({ error: 'NVIDIA NIM API key is not configured yet in Admin Vault. Credits refunded.' }, 503);
    }

    try {
      const nimPayload = model.id === 'nv-flux-1-schnell'
        ? { prompt, steps: 4, seed: 0 }
        : (model.id === 'nv-flux-1-dev' ? { prompt, steps: 28, cfg_scale: 3.5 } : { prompt, steps: 28, cfg_scale: 5 });

      const nimRes = await fetch(model.apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${nimKey}`
        },
        body: JSON.stringify(nimPayload)
      });
      const nimData = await nimRes.json().catch(() => ({}));
      const b64 = (nimData.artifacts && nimData.artifacts[0] && nimData.artifacts[0].base64) || nimData.image || null;
      if (!nimRes.ok || !b64) {
        throw new Error('NVIDIA NIM generation failed');
      }
      await env.DB.prepare('UPDATE generation_jobs SET status = ?, credits_charged = ?, completed_at = ? WHERE id = ?')
        .bind('completed', cost, new Date().toISOString(), jobId)
        .run();
      const balRow = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
      const image = String(b64).startsWith('data:') ? b64 : `data:image/png;base64,${b64}`;
      return jsonResponse({ ok: true, jobId, status: 'completed', image, creditBalance: balRow.credit_balance });
    } catch {
      if (cost > 0) {
        await env.DB.batch([
          env.DB.prepare('UPDATE users SET credit_balance = credit_balance + ?, updated_at = ? WHERE id = ?').bind(cost, new Date().toISOString(), auth.user.id),
          env.DB.prepare('UPDATE generation_jobs SET status = ?, completed_at = ? WHERE id = ?').bind('refunded', new Date().toISOString(), jobId),
          env.DB.prepare(
            `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
             VALUES (?, ?, 'generation_refund', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
          ).bind(crypto.randomUUID(), auth.user.id, cost, auth.user.id, jobId, `refund:${jobId}`, new Date().toISOString(), 'Refund: NVIDIA NIM provider error')
        ]);
      }
      return jsonResponse({ error: 'NVIDIA NIM generation failed. Credits refunded.' }, 502);
    }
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
      const result = await env.AI.run(cfModel, { prompt });
      await env.DB.prepare('UPDATE generation_jobs SET status = ?, credits_charged = ?, completed_at = ? WHERE id = ?')
        .bind('completed', cost, new Date().toISOString(), jobId)
        .run();
      const balRow = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
      const image = result && result.image
        ? (String(result.image).startsWith('data:') ? result.image : `data:image/png;base64,${result.image}`)
        : null;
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
