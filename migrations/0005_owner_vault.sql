-- Rogaistudio v9.0 Migration 0005: Explicit is_owner = 1 flag for Owner-Only Plugins & Text Garden Vault
-- Preserves single-owner invariant in admin_settings (id = 1) while exposing users.is_owner (0 or 1).

ALTER TABLE users ADD COLUMN is_owner INTEGER NOT NULL DEFAULT 0 CHECK (is_owner IN (0, 1));

UPDATE users
SET is_owner = 1
WHERE role = 'owner'
   OR id IN (SELECT owner_user_id FROM admin_settings WHERE id = 1);

CREATE INDEX IF NOT EXISTS idx_users_is_owner ON users(is_owner);
