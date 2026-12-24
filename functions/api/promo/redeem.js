import { normalizePromoCode, sha256Hex } from '../../_lib/crypto.js';
import { requireAuth } from '../../_lib/auth.js';
import { enforceRateLimit, jsonResponse, verifySameOrigin, verifyTurnstileToken } from '../../_lib/security.js';

const BUILTIN_PROMOS = Object.freeze({
  'e4d8637868fbc1c7a2625da19696f5de01521169f2c2d75c2f6a7b486cd8235e': {
    id: 'promo-rivaltype-launch',
    codeHint: 'RIVAL••••TYPE',
    campaignName: 'RivalType Text Garden Launch',
    description: '500 bonus credits for TypeBloom Studio text animations and AI Studio.',
    creditAmount: 500,
    maxRedemptions: 10000
  }
});

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const rl = await enforceRateLimit(env.DB, `promo_redeem:${auth.user.id}:${ip}`, 8, 600);
  if (!rl.allowed) {
    return jsonResponse({ error: 'Too many promo code attempts. Please try again later.' }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const ts = await verifyTurnstileToken(body.turnstileToken, ip, env);
  if (!ts.ok) return jsonResponse({ error: ts.error }, 403);

  const normalized = normalizePromoCode(body.code);
  if (!normalized || normalized.length < 4 || normalized.length > 64) {
    return jsonResponse({ error: 'Promo code is invalid or unavailable.' }, 400);
  }

  const codeHash = await sha256Hex(normalized);
  const nowIso = new Date().toISOString();

  let promo = await env.DB.prepare(
    'SELECT id, campaign_name, credit_amount, max_redemptions, redemption_count, expires_at, is_active FROM promo_codes WHERE code_hash = ?'
  ).bind(codeHash).first();

  if (!promo && BUILTIN_PROMOS[codeHash]) {
    const bp = BUILTIN_PROMOS[codeHash];
    const ownerRow = await env.DB.prepare(
      "SELECT id FROM users WHERE role = 'owner' OR is_owner = 1 LIMIT 1"
    ).first().catch(() => null);
    const creatorId = (ownerRow && ownerRow.id) || auth.user.id;
    try {
      await env.DB.prepare(
        `INSERT OR IGNORE INTO promo_codes (id, code_hash, code_hint, campaign_name, description, credit_amount, max_redemptions, redemption_count, expires_at, is_active, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, NULL, 1, ?, ?)`
      ).bind(
        bp.id,
        codeHash,
        bp.codeHint,
        bp.campaignName,
        bp.description,
        bp.creditAmount,
        bp.maxRedemptions,
        creatorId,
        nowIso
      ).run();
    } catch {
      // Ignore race condition on concurrent first redemption
    }
    promo = await env.DB.prepare(
      'SELECT id, campaign_name, credit_amount, max_redemptions, redemption_count, expires_at, is_active FROM promo_codes WHERE code_hash = ?'
    ).bind(codeHash).first();
  }

  // Do not leak whether a guessed code exists vs expired vs exhausted
  if (!promo || promo.is_active !== 1 || promo.redemption_count >= promo.max_redemptions) {
    return jsonResponse({ error: 'Promo code is invalid or unavailable.' }, 400);
  }
  if (promo.expires_at && promo.expires_at <= nowIso) {
    return jsonResponse({ error: 'Promo code is invalid or unavailable.' }, 400);
  }

  const already = await env.DB.prepare('SELECT id FROM promo_redemptions WHERE promo_id = ? AND user_id = ?')
    .bind(promo.id, auth.user.id)
    .first();
  if (already) {
    return jsonResponse({ error: 'You have already redeemed this promo code on your account.' }, 409);
  }

  // Atomic redemption: conditional increment + unique redemption insert + balance credit + ledger entry
  const redemptionId = crypto.randomUUID();
  const ledgerId = crypto.randomUUID();
  try {
    const incRes = await env.DB.prepare(
      'UPDATE promo_codes SET redemption_count = redemption_count + 1 WHERE id = ? AND is_active = 1 AND redemption_count < max_redemptions'
    ).bind(promo.id).run();

    if (!incRes.meta || incRes.meta.changes !== 1) {
      return jsonResponse({ error: 'Promo code is invalid or unavailable.' }, 400);
    }

    await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO promo_redemptions (id, promo_id, user_id, credits_awarded, redeemed_at) VALUES (?, ?, ?, ?, ?)'
      ).bind(redemptionId, promo.id, auth.user.id, promo.credit_amount, nowIso),
      env.DB.prepare(
        'UPDATE users SET credit_balance = credit_balance + ?, updated_at = ? WHERE id = ?'
      ).bind(promo.credit_amount, nowIso, auth.user.id),
      env.DB.prepare(
        `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
         VALUES (?, ?, 'promo_reward', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
      ).bind(
        ledgerId,
        auth.user.id,
        promo.credit_amount,
        auth.user.id,
        promo.id,
        `promo:${promo.id}`,
        nowIso,
        `Promo reward${promo.campaign_name ? ': ' + promo.campaign_name : ''}`
      )
    ]);
  } catch {
    return jsonResponse({ error: 'Promo code could not be redeemed (already used or limit reached).' }, 409);
  }

  const updated = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
  return jsonResponse({
    ok: true,
    creditsAwarded: promo.credit_amount,
    creditBalance: updated ? updated.credit_balance : auth.user.creditBalance + promo.credit_amount
  });
}
