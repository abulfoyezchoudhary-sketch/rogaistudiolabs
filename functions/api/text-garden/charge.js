// Server-Side Authoritative Credit Charge for TypeBloom Studio v3.5 (Text Garden) Exports
import { requireOwner } from '../../_lib/auth.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin } from '../../_lib/security.js';
import { computeTextGardenExportCredits } from '../../_lib/text-garden-pricing.js';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireOwner(request, env);
  if (error) return error;

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rl = await enforceRateLimit(env.DB, `tg_charge:${auth.user.id}:${ip}`, 40, 300);
  if (!rl.allowed) {
    return jsonResponse({ error: 'Too many export requests. Please wait a moment.' }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const pricing = computeTextGardenExportCredits({
    engine: body.engine,
    species: body.species,
    hasAvatar: Boolean(body.hasAvatar),
    inAnim: body.inAnim,
    format: body.format || 'mp4',
    resolution: Number(body.resolution) || 1080,
    fps: Number(body.fps) || 30
  });

  const cost = pricing.totalCredits;
  const presetName = String(body.presetName || 'TypeBloom Animation').trim().slice(0, 100);
  const fmt = String(body.format || 'mp4').toLowerCase().slice(0, 20);
  const rawIdem = String(body.idempotencyKey || '').trim().slice(0, 80);
  const idempotencyKey = rawIdem ? `tg:${rawIdem}` : `tg:${crypto.randomUUID()}`;

  // Idempotent retry check
  const existing = await env.DB.prepare(
    'SELECT id, amount, balance_after FROM credit_ledger WHERE user_id = ? AND idempotency_key = ?'
  ).bind(auth.user.id, idempotencyKey).first();
  if (existing) {
    return jsonResponse({
      ok: true,
      idempotent: true,
      creditsCharged: Math.abs(existing.amount),
      creditBalance: existing.balance_after,
      pricing
    });
  }

  // Atomic balance deduction (fails cleanly if credit_balance < cost)
  const nowIso = new Date().toISOString();
  const deductRes = await env.DB.prepare(
    'UPDATE users SET credit_balance = credit_balance - ?, updated_at = ? WHERE id = ? AND credit_balance >= ?'
  ).bind(cost, nowIso, auth.user.id, cost).run();

  if (!deductRes.meta || deductRes.meta.changes !== 1) {
    const current = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
    const bal = current ? current.credit_balance : auth.user.creditBalance;
    return jsonResponse(
      {
        error: `Not enough credits. This export requires ${cost} credits, and you have ${bal}. Redeem a promo code to add credits.`,
        required: cost,
        creditBalance: bal,
        pricing
      },
      402
    );
  }

  const updated = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
  const newBalance = updated ? updated.credit_balance : Math.max(0, auth.user.creditBalance - cost);
  const ledgerId = crypto.randomUUID();
  const desc = `Text Garden export (${fmt.toUpperCase()}): ${presetName}`;

  await env.DB.prepare(
    `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
     VALUES (?, ?, 'generation_charge', ?, ?, ?, ?, ?, ?)`
  ).bind(
    ledgerId,
    auth.user.id,
    -cost,
    newBalance,
    String(body.engine || 'text-garden').slice(0, 40),
    idempotencyKey,
    nowIso,
    desc
  ).run();

  return jsonResponse({
    ok: true,
    creditsCharged: cost,
    creditBalance: newBalance,
    pricing
  });
}
