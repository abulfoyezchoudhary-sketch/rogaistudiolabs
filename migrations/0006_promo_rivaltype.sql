-- Rogaistudio v9.2 Migration 0006: Seed server-side hashed launch promo code for Text Garden
-- Stores ONLY the SHA-256 hash (zero plaintext codes in SQL or frontend).
-- Safe on empty databases: inserts only when an owner user exists; redeem.js also auto-provisions on first use.

INSERT OR IGNORE INTO promo_codes (
  id,
  code_hash,
  code_hint,
  campaign_name,
  description,
  credit_amount,
  max_redemptions,
  redemption_count,
  expires_at,
  is_active,
  created_by,
  created_at
)
SELECT
  'promo-rivaltype-launch',
  'e4d8637868fbc1c7a2625da19696f5de01521169f2c2d75c2f6a7b486cd8235e',
  'RIVAL••••TYPE',
  'RivalType Text Garden Launch',
  '500 bonus credits for TypeBloom Studio text animations and AI Studio.',
  500,
  10000,
  0,
  NULL,
  1,
  u.id,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM users u
WHERE u.role = 'owner' OR u.is_owner = 1
LIMIT 1;
