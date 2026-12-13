# Rogaistudio AI — Architecture, Model Integration, Security & Testing Report

## 1. Architectural Changes
- **Centralized AI Router (`functions/_lib/ai-router.js`):** Separates the 3 conversational ROG profiles (`ROG Flash 1.1`, `ROG Hydrogen`, `ROG Argon`) cleanly from the existing 44-model Video/Image generation catalog (`functions/_lib/models.js`).
- **Thinking Modes (`auto`, `quick`, `think`, `deep`, `research`):** Sent from frontend to `/api/chat`, dynamically adjusting research depth, verification guidance, and token budgets.
- **Hardened Live Web Research (`functions/_lib/research.js` & `/api/research`):** Supports optional official Brave (`BRAVE_SEARCH_API_KEY`) or Tavily (`TAVILY_API_KEY`) search APIs with live DuckDuckGo HTML + Wikipedia REST fallback, SSRF protection, publication date extraction, and untrusted-content prompt-injection fencing.
- **20-Page Image & PDF Pipeline (`/api/attachments`):** Uploads and analyzes up to 20 pages individually in original order (PNG/JPEG/WebP magic-byte validated + PDF page rendering), preventing oversized JSON payloads and reporting unreadable pages honestly.
- **Persistent D1 Conversations & Preferences (`migrations/0003_conversations_and_attachments.sql`):** Adds `conversations`, `conversation_messages`, `attachment_batches`, `attachment_pages`, `user_preferences`, and `mobile_auth_codes` with strict `user_id` ownership isolation.
- **Android APK (`ROGai.apk` v2.0.0):** Built with native Android SDK API 34 (`android/`), featuring splash screen, system-browser PKCE OAuth (`rogai://auth/callback`), native `PdfRenderer` (up to 20 pages), multi-photo gallery & camera capture, and Dark/Light theme.
  - **File Size:** 37728 bytes
  - **SHA-256:** `1ac7da03c61555e2ddb0e69408728c7603eaa47f44cdfd14898e7d0b04750eab`
  - **Signature:** Verified APK Signature Scheme v2 & v3 via `apksigner verify --verbose`

## 2. Model Integration & Availability Matrix (Cloudflare Workers AI)
Note: `ROG Flash 1.1`, `ROG Hydrogen`, and `ROG Argon` are application-level profiles backed by ordered Cloudflare Workers AI open-weight fallbacks. The API response always returns `engineModel` and `fallbackUsed`.

| Profile | Primary Cloudflare Engine | Ordered Fallback Chain |
|---|---|---|
| **ROG Flash 1.1** | `@cf/qwen/qwen3-30b-a3b-fp8` | `@cf/meta/llama-3.2-3b-instruct`, `@cf/google/gemma-4-26b-a4b-it`, `@cf/meta/llama-4-scout-17b-16e-instruct` |
| **ROG Hydrogen** | `@cf/google/gemma-4-26b-a4b-it` | `@cf/meta/llama-4-scout-17b-16e-instruct`, `@cf/qwen/qwen3-30b-a3b-fp8`, `@cf/meta/llama-3.3-70b-instruct-fp8-fast` |
| **ROG Argon** | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | `@cf/google/gemma-4-26b-a4b-it`, `@cf/qwen/qwen3-30b-a3b-fp8`, `@cf/meta/llama-4-scout-17b-16e-instruct` |
| **Vision / Page OCR** | `@cf/meta/llama-3.2-11b-vision-instruct` | `@cf/google/gemma-4-26b-a4b-it`, `@cf/llava-hf/llava-1.5-7b-hf` |

## 3. Verification Status (Honest Reporting)
- **Verified in Sandbox:**
  - All JS/MJS syntax checks (`node --check`) across frontend and `functions/`.
  - **20 / 20 automated tests** in `tests/security.test.mjs` (auth, PKCE, OIDC RS256, CSRF, SSRF, 20-page upload validation, model router + fallback reporting, thinking modes, ownership isolation, D1 migration constraints, `/api/health`, and signed APK checksum).
  - Signed `ROGai.apk` v2.0.0 verified via `apksigner verify --verbose`.
- **Requires Live Cloudflare Deployment Verification (Unverified in Offline Sandbox):**
  - Live Cloudflare Workers AI inference quotas/latency for each model ID under your Cloudflare account.
  - Executing `migrations/0003_conversations_and_attachments.sql` in your live Cloudflare D1 Console (`rogaistudio-db`).
  - Live Android device installation & system-browser Google OAuth callback (`rogai://auth/callback`).
  - Optional `BRAVE_SEARCH_API_KEY` or `TAVILY_API_KEY` secrets if you choose an official search API over DuckDuckGo HTML fallback.
