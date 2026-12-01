import { generateSecurePromoCode, normalizePromoCode, sha256Hex } from '../../_lib/crypto.js';
import { requireOwner, writeAuditLog } from '../../_lib/auth.js';
import { jsonResponse, verifySameOrigin } from '../../_lib/security.js';

export async function onRequestGet({ request, env }) {
  const { error } = await requireOwner(request, env);
  if (error) return error;

  const promos = await env.DB.prepare(
    'SELECT id, code_hint, campaign_name, description, credit_amount, max_redemptions, redemption_count, expires_at, is_active, created_at FROM promo_codes ORDER BY created_at DESC LIMIT 100'
  ).all();

  return jsonResponse({ promos: promos.results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireOwner(request, env);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const creditAmount = Number(body.creditAmount);
  const maxRedemptions = Number(body.maxRedemptions || 100);
  const campaignName = String(body.campaignName || '').trim().slice(0, 80);
  const description = String(body.description || '').trim().slice(0, 200);
  const expiresAt = body.expiresAt ? new Date(body.expiresAt).toISOString() : null;

  if (!Number.isInteger(creditAmount) || creditAmount <= 0 || creditAmount > 100000) {
    return jsonResponse({ error: 'Credit amount must be a positive whole number (1–100,000).' }, 400);
  }
  if (!Number.isInteger(maxRedemptions) || maxRedemptions <= 0 || maxRedemptions > 1000000) {
    return jsonResponse({ error: 'Max redemptions must be a positive whole number.' }, 400);
  }

  const plaintextCode = generateSecurePromoCode();
  const normalized = normalizePromoCode(plaintextCode);
  const codeHash = await sha256Hex(normalized);
  const codeHint = `${normalized.slice(0, 9)}••••${normalized.slice(-4)}`;
  const promoId = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO promo_codes (id, code_hash, code_hint, campaign_name, description, credit_amount, max_redemptions, redemption_count, expires_at, is_active, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?, ?)`
  ).bind(promoId, codeHash, codeHint, campaignName, description, creditAmount, maxRedemptions, expiresAt, auth.user.id, nowIso).run();

  await writeAuditLog(env.DB, auth.user.id, 'promo_created', 'promo_code', promoId, {
    campaignName,
    creditAmount,
    maxRedemptions
  });

  // Plaintext code is returned ONCE to the owner at creation time; only the SHA-256 hash is stored.
  return jsonResponse({
    ok: true,
    promo: {
      id: promoId,
      code: plaintextCode,
      codeHint,
      campaignName,
      description,
      creditAmount,
      maxRedemptions,
      expiresAt,
      isActive: 1,
      createdAt: nowIso
    }
  }, 201);
}

export async function onRequestPatch({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireOwner(request, env);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const promoId = String(body.promoId || '').trim();
  const isActive = body.isActive ? 1 : 0;
  if (!promoId) return jsonResponse({ error: 'Missing promoId.' }, 400);

  const res = await env.DB.prepare('UPDATE promo_codes SET is_active = ? WHERE id = ?').bind(isActive, promoId).run();
  if (!res.meta || res.meta.changes === 0) {
    return jsonResponse({ error: 'Promo code not found.' }, 404);
  }

  await writeAuditLog(env.DB, auth.user.id, isActive ? 'promo_activated' : 'promo_deactivated', 'promo_code', promoId);
  return jsonResponse({ ok: true, promoId, isActive });
}
