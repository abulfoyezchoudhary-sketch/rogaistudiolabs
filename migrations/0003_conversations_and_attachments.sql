-- Rogaistudio AI Migration 0003: Persistent Conversations, Messages, 20-Page Attachments,
-- User Preferences, and One-Time Mobile System-Browser OAuth Exchange Codes

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS user_preferences (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  custom_display_name TEXT NOT NULL DEFAULT '',
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  default_model TEXT NOT NULL DEFAULT 'rog-flash-1.1',
  default_thinking_mode TEXT NOT NULL DEFAULT 'auto',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Chat',
  model_id TEXT NOT NULL DEFAULT 'rog-flash-1.1',
  thinking_mode TEXT NOT NULL DEFAULT 'auto',
  folder_name TEXT NOT NULL DEFAULT '',
  is_pinned INTEGER NOT NULL DEFAULT 0 CHECK (is_pinned IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_updated ON conversations(user_id, is_pinned DESC, updated_at DESC);

CREATE TABLE IF NOT EXISTS conversation_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  model_id TEXT NOT NULL DEFAULT '',
  engine_model TEXT NOT NULL DEFAULT '',
  fallback_used INTEGER NOT NULL DEFAULT 0 CHECK (fallback_used IN (0, 1)),
  thinking_mode TEXT NOT NULL DEFAULT '',
  sources_json TEXT NOT NULL DEFAULT '[]',
  research_steps_json TEXT NOT NULL DEFAULT '[]',
  attachment_summary_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_conv_messages_conv ON conversation_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_conv_messages_user ON conversation_messages(user_id);

-- Short-lived multi-page attachment batches (up to 20 pages per message, auto-expiring)
CREATE TABLE IF NOT EXISTS attachment_batches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  conversation_id TEXT NOT NULL DEFAULT '',
  total_pages INTEGER NOT NULL DEFAULT 0 CHECK (total_pages >= 0 AND total_pages <= 20),
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_att_batches_user ON attachment_batches(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS attachment_pages (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES attachment_batches(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  page_number INTEGER NOT NULL CHECK (page_number >= 1 AND page_number <= 20),
  filename TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
  byte_size INTEGER NOT NULL DEFAULT 0,
  extracted_text TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ready' CHECK (status IN ('ready', 'unreadable')),
  vision_engine TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  UNIQUE(batch_id, page_number)
);

CREATE INDEX IF NOT EXISTS idx_att_pages_batch ON attachment_pages(batch_id, page_number ASC);

-- One-time short-lived authorization exchange codes for Android system-browser OAuth (PKCE)
CREATE TABLE IF NOT EXISTS mobile_auth_codes (
  code_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  consumed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_mobile_auth_expires ON mobile_auth_codes(expires_at);
