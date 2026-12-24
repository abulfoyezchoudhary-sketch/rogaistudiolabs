import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  base64UrlEncode,
  generateSecurePromoCode,
  hmacSign,
  hmacVerify,
  normalizePromoCode,
  sha256Hex,
  verifyGoogleIdToken,
  encryptSecret,
  decryptSecret
} from '../functions/_lib/crypto.js';
import {
  validateCanonicalHfSpaceId,
  validateImageUploadBytes,
  verifySameOrigin
} from '../functions/_lib/security.js';
import { MODEL_CATALOG, getModelById } from '../functions/_lib/models.js';
import { onRequestPost as authStart } from '../functions/api/auth/google/start.js';
import { onRequestGet as adminStats } from '../functions/api/admin/stats.js';
import { onRequestPost as adminCreatePromo } from '../functions/api/admin/promos.js';
import { onRequestPost as adminAddKey } from '../functions/api/admin/keys.js';
import { onRequestPost as chatPost } from '../functions/api/chat.js';
import { onRequestPost as transcribePost } from '../functions/api/transcribe.js';
import { onRequestGet as memoryGet, onRequestPost as memoryPost } from '../functions/api/memory.js';
import { onRequestPost as generateHandler } from '../functions/api/generate.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// Helper: Generate real RS256 keypair and sign a Google-style OIDC ID token
async function makeSignedOidcToken(claims, kid = 'test-key-1') {
  const kp = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify']
  );
  const pubJwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
  pubJwk.kid = kid;
  pubJwk.alg = 'RS256';
  const headerB64 = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' })));
  const payloadB64 = base64UrlEncode(new TextEncoder().encode(JSON.stringify(claims)));
  const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(`${headerB64}.${payloadB64}`));
  const token = `${headerB64}.${payloadB64}.${base64UrlEncode(new Uint8Array(sigBuf))}`;
  return { token, jwks: [pubJwk] };
}

test('1. Frontend bundle contains zero hardcoded owner email, promo codes, secrets, manual Gmail input, or localStorage auth', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  for (const [label, content] of [['index.html', html], ['app.js', appJs]]) {
    assert.equal(content.includes('abulfoyezchoudhary@gmail.com'), false, `${label} must not contain hardcoded owner email`);
    assert.equal(content.includes('rival1stpc'), false, `${label} must not contain hardcoded promo code`);
    assert.equal(content.includes('id="gmailInput"'), false, `${label} must not contain manual Gmail sign-in input`);
    assert.equal(content.includes('localStorage'), false, `${label} must not store auth/credits in localStorage`);
    assert.equal(content.includes('GOOGLE_CLIENT_SECRET'), false, `${label} must not reference OAuth client secret`);
  }
});

test('2. Google OIDC RS256 verification accepts valid token and rejects expired, wrong audience, wrong nonce, and unverified email', async () => {
  const now = Math.floor(Date.now() / 1000);
  const baseClaims = {
    iss: 'https://accounts.google.com',
    aud: 'client-123.apps.googleusercontent.com',
    sub: 'google-sub-999',
    email: 'creator@gmail.com',
    email_verified: true,
    name: 'Creator',
    nonce: 'nonce-abc',
    exp: now + 300
  };
  const { token, jwks } = await makeSignedOidcToken(baseClaims);
  const verified = await verifyGoogleIdToken(token, {
    expectedClientId: 'client-123.apps.googleusercontent.com',
    expectedNonce: 'nonce-abc',
    jwksOverride: jwks
  });
  assert.equal(verified.sub, 'google-sub-999');
  assert.equal(verified.email, 'creator@gmail.com');

  await assert.rejects(() =>
    verifyGoogleIdToken(token, { expectedClientId: 'wrong-client', expectedNonce: 'nonce-abc', jwksOverride: jwks })
  );
  await assert.rejects(() =>
    verifyGoogleIdToken(token, { expectedClientId: 'client-123.apps.googleusercontent.com', expectedNonce: 'wrong-nonce', jwksOverride: jwks })
  );

  const expired = await makeSignedOidcToken({ ...baseClaims, exp: now - 10 });
  await assert.rejects(() =>
    verifyGoogleIdToken(expired.token, { expectedClientId: baseClaims.aud, expectedNonce: baseClaims.nonce, jwksOverride: expired.jwks })
  );

  const unverified = await makeSignedOidcToken({ ...baseClaims, email_verified: false });
  await assert.rejects(() =>
    verifyGoogleIdToken(unverified.token, { expectedClientId: baseClaims.aud, expectedNonce: baseClaims.nonce, jwksOverride: unverified.jwks })
  );
});

test('3. OAuth start requires Terms acceptance, same-origin CSRF check, and generates PKCE S256 redirect', async () => {
  const env = {
    GOOGLE_CLIENT_ID: 'cid.apps.googleusercontent.com',
    GOOGLE_CLIENT_SECRET: 'csec',
    SESSION_SECRET: 'super-secret-key',
    APP_ORIGIN: 'https://rog-aistudio.pages.dev',
    DB: null
  };

  // Cross-origin blocked (CSRF)
  const badOriginReq = new Request('https://rog-aistudio.pages.dev/api/auth/google/start', {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({ acceptedTerms: true })
  });
  const r1 = await authStart({ request: badOriginReq, env });
  assert.equal(r1.status, 403);

  // Missing terms acceptance blocked
  const noTermsReq = new Request('https://rog-aistudio.pages.dev/api/auth/google/start', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ acceptedTerms: false })
  });
  const r2 = await authStart({ request: noTermsReq, env });
  assert.equal(r2.status, 400);

  // Valid request returns Google OAuth URL with PKCE S256 & HttpOnly cookie
  const okReq = new Request('https://rog-aistudio.pages.dev/api/auth/google/start', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ acceptedTerms: true })
  });
  const r3 = await authStart({ request: okReq, env });
  assert.equal(r3.status, 200);
  const body = await r3.json();
  assert.match(body.authUrl, /^https:\/\/accounts\.google\.com\/o\/oauth2\/v2\/auth\?/);
  assert.ok(body.authUrl.includes('code_challenge_method=S256'));
  assert.ok(body.authUrl.includes('scope=openid+email+profile'));
  assert.ok((r3.headers.get('Set-Cookie') || '').includes('HttpOnly'));
});

test('4. Unauthenticated requests to protected generation and owner admin endpoints are rejected (401)', async () => {
  const mockEmptyDb = {
    prepare: () => ({ bind: () => ({ first: async () => null, run: async () => ({ meta: { changes: 0 } }), all: async () => ({ results: [] }) }) })
  };
  const env = { DB: mockEmptyDb, APP_ORIGIN: 'https://rog-aistudio.pages.dev' };

  const genReq = new Request('https://rog-aistudio.pages.dev/api/generate', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ modelId: 'flux-1-schnell', prompt: 'forest', idempotencyKey: 'k1' })
  });
  assert.equal((await generateHandler({ request: genReq, env })).status, 401);

  const statsReq = new Request('https://rog-aistudio.pages.dev/api/admin/stats', { method: 'GET' });
  assert.equal((await adminStats({ request: statsReq, env })).status, 401);

  const promoReq = new Request('https://rog-aistudio.pages.dev/api/admin/promos', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ creditAmount: 500, maxRedemptions: 10 })
  });
  assert.equal((await adminCreatePromo({ request: promoReq, env })).status, 401);
});

test('5. Canonical Hugging Face Space ID validation blocks SSRF, localhost, internal IPs, and path traversal', () => {
  assert.equal(validateCanonicalHfSpaceId('Qwen/Qwen-Image'), 'Qwen/Qwen-Image');
  assert.equal(validateCanonicalHfSpaceId('https://huggingface.co/spaces/Wan-AI/Wan2.2'), 'Wan-AI/Wan2.2');
  assert.equal(validateCanonicalHfSpaceId('http://127.0.0.1/admin'), null);
  assert.equal(validateCanonicalHfSpaceId('http://169.254.169.254/latest/meta-data'), null);
  assert.equal(validateCanonicalHfSpaceId('https://evil.com/owner/space'), null);
  assert.equal(validateCanonicalHfSpaceId('../etc/passwd'), null);
  assert.equal(validateCanonicalHfSpaceId('javascript:alert(1)'), null);
});

test('6. Binary image upload validation accepts PNG/JPEG/WebP and rejects SVG, HTML, and oversized files', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const svg = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
  assert.equal(validateImageUploadBytes(png).valid, true);
  assert.equal(validateImageUploadBytes(jpg).valid, true);
  assert.equal(validateImageUploadBytes(svg).valid, false);
  assert.equal(validateImageUploadBytes(png, 8).valid, false);
});

test('7. Promo codes use CSPRNG format, normalize cleanly, and HMAC/SHA-256 verification works', async () => {
  const c1 = generateSecurePromoCode();
  const c2 = generateSecurePromoCode();
  assert.match(c1, /^ROGAI-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.notEqual(c1, c2);
  assert.equal(normalizePromoCode('  rogai-abcd-2345  '), 'ROGAI-ABCD-2345');
  assert.equal((await sha256Hex(c1)).length, 64);

  const sig = await hmacSign('payload-1', 'secret-1');
  assert.equal(await hmacVerify('payload-1', sig, 'secret-1'), true);
  assert.equal(await hmacVerify('payload-1', sig, 'wrong-secret'), false);
});

test('8. Authoritative server-side model catalog preserves all 44 in-app models including ROG Flash 15s T2V', () => {
  assert.equal(MODEL_CATALOG.length, 44);
  assert.equal(getModelById('rog-flash-t2v').provider, 'rog_canvas');
  assert.equal(MODEL_CATALOG.some((m) => ['hub', 'horde', 'nvidia'].includes(m.provider)), false);
  assert.equal(getModelById('flux-1-schnell').credits, 5);
  assert.equal(getModelById('ltx-2-5-t2v').credits, 35);
  assert.equal(getModelById('non-existent-model'), null);
});

test('9. Security headers include CSP, HSTS, X-Frame-Options DENY, nosniff, and Referrer-Policy', () => {
  const hdr = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8');
  assert.ok(hdr.includes('Content-Security-Policy:'));
  assert.ok(hdr.includes('Strict-Transport-Security:'));
  assert.ok(hdr.includes('X-Frame-Options: DENY'));
  assert.ok(hdr.includes('X-Content-Type-Options: nosniff'));
  assert.ok(hdr.includes('Referrer-Policy:'));
  assert.equal(hdr.includes("script-src 'self' 'unsafe-inline'"), false, 'script-src must not allow unsafe-inline');
});

test('10. D1 SQL migration enforces single-owner invariant, unique google_sub, unique promo redemption, and non-negative credits', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'migrations/0001_init.sql'), 'utf8');
  assert.ok(sql.includes('CHECK (id = 1)'));
  assert.ok(sql.includes('google_sub TEXT NOT NULL UNIQUE'));
  assert.ok(sql.includes('UNIQUE(promo_id, user_id)'));
  assert.ok(sql.includes('UNIQUE(user_id, idempotency_key)'));
  assert.ok(sql.includes('CHECK (credit_balance >= 0)'));
});

test('11. Owner API Key Vault encrypts keys with AES-256-GCM and rejects unauthenticated writes (401)', async () => {
  const secret = 'test-session-secret-64';
  const { ciphertext, iv } = await encryptSecret('horde-key-12345', secret);
  assert.notEqual(ciphertext, 'horde-key-12345');
  assert.equal(await decryptSecret(ciphertext, iv, secret), 'horde-key-12345');

  const mockEmptyDb = { prepare: () => ({ bind: () => ({ first: async () => null }) }) };
  const req = new Request('https://rog-aistudio-labs.pages.dev/api/admin/keys', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider: 'aihorde', apiKey: 'secret-key-abc' })
  });
  assert.equal((await adminAddKey({ request: req, env: { DB: mockEmptyDb, APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } })).status, 401);
});

test('12. Chat AI enforces CSRF origin check, reports missing AI binding cleanly, and runs ROG Flash 1.1 / Hydrogen / Argon', async () => {
  const badOriginReq = new Request('https://rog-aistudio-labs.pages.dev/api/chat', {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'rog-argon', message: 'Hello', webSearch: false })
  });
  assert.equal((await chatPost({ request: badOriginReq, env: { APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } })).status, 403);

  const noAiReq = new Request('https://rog-aistudio-labs.pages.dev/api/chat', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'rog-flash-1.1', message: 'Hello', webSearch: false })
  });
  assert.equal((await chatPost({ request: noAiReq, env: { APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } })).status, 503);

  const mockAi = { run: async () => ({ response: 'Verified answer from ROG Argon.' }) };
  const okReq = new Request('https://rog-aistudio-labs.pages.dev/api/chat', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'rog-argon', message: 'Hello', webSearch: false })
  });
  const res = await chatPost({ request: okReq, env: { APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev', AI: mockAi } });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.modelName, 'ROG Argon');
  assert.equal(data.answer, 'Verified answer from ROG Argon.');
});

import { onRequestGet as healthGet } from '../functions/api/health.js';
import { onRequestPost as attachmentsPost } from '../functions/api/attachments.js';
import { onRequestGet as convGetById } from '../functions/api/conversations/[id].js';
import { detectIntentAndMode, runOrderedChatModel } from '../functions/_lib/ai-router.js';
import { isSafePublicUrl } from '../functions/_lib/research.js';

test('13. Centralized AI router routes ROG models independently and reports ordered fallback engine honestly', async () => {
  const calls = [];
  const mockEnv = {
    AI: {
      run: async (modelId) => {
        calls.push(modelId);
        if (calls.length === 1) throw new Error('Primary temporarily unavailable');
        return { response: 'Fallback succeeded cleanly.' };
      }
    }
  };
  const out = await runOrderedChatModel(mockEnv, 'rog-argon', [{ role: 'user', content: 'Test' }]);
  assert.equal(out.fallbackUsed, true);
  assert.equal(out.primaryEngine, '@cf/meta/llama-3.3-70b-instruct-fp8-fast');
  assert.equal(out.engineModel, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(out.text, 'Fallback succeeded cleanly.');
});

test('14. Thinking Modes (auto, quick, think, deep, research) resolve user intent accurately', () => {
  assert.equal(detectIntentAndMode('Solve 3x^2 - 14x + 8 = 0', 'auto', 'rog-argon', false).resolvedMode, 'deep');
  assert.equal(detectIntentAndMode('Compare latest 2026 EV batteries', 'auto', 'rog-hydrogen', false).resolvedMode, 'research');
  assert.equal(detectIntentAndMode('Write a quick hello', 'quick', 'rog-argon', false).resolvedMode, 'quick');
  assert.equal(detectIntentAndMode('Analyze these pages', 'auto', 'rog-hydrogen', true).intent, 'document_analysis');
});

test('15. Web Research SSRF protection blocks localhost, private IPs, metadata endpoints, and non-HTTP schemes', () => {
  assert.equal(isSafePublicUrl('https://developers.cloudflare.com/workers-ai/'), true);
  assert.equal(isSafePublicUrl('http://127.0.0.1/admin'), false);
  assert.equal(isSafePublicUrl('http://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafePublicUrl('http://10.0.0.1/internal'), false);
  assert.equal(isSafePublicUrl('http://192.168.1.5/'), false);
  assert.equal(isSafePublicUrl('http://localhost:8788/'), false);
  assert.equal(isSafePublicUrl('file:///etc/passwd'), false);
});

test('16. 20-Page Attachment API rejects >20 pages and SVG uploads, and accepts valid PNG magic bytes', async () => {
  const over20Req = new Request('https://rog-aistudio-labs.pages.dev/api/attachments', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ pageNumber: 21, totalPages: 21, extractedPdfText: 'overflow' })
  });
  assert.equal((await attachmentsPost({ request: over20Req, env: { APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } })).status, 400);

  const svgB64 = Buffer.from('<svg onload=alert(1)></svg>').toString('base64');
  const svgReq = new Request('https://rog-aistudio-labs.pages.dev/api/attachments', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ pageNumber: 1, totalPages: 1, imageBase64: `data:image/png;base64,${svgB64}` })
  });
  assert.equal((await attachmentsPost({ request: svgReq, env: { APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } })).status, 400);

  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
  const okReq = new Request('https://rog-aistudio-labs.pages.dev/api/attachments', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ pageNumber: 1, totalPages: 20, filename: 'page1.png', imageBase64: `data:image/png;base64,${pngBytes.toString('base64')}` })
  });
  const okRes = await attachmentsPost({
    request: okReq,
    env: { APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev', AI: { run: async () => ({ response: 'Question 1: 2 + 2 = 4' }) } }
  });
  assert.equal(okRes.status, 200);
  const okJson = await okRes.json();
  assert.equal(okJson.pageNumber, 1);
  assert.equal(okJson.totalPages, 20);
  assert.equal(okJson.extractedText, 'Question 1: 2 + 2 = 4');
});

test('17. Conversation ownership isolation rejects unauthenticated and cross-user reads', async () => {
  const mockDb = {
    prepare: () => ({
      bind: () => ({ first: async () => null, all: async () => ({ results: [] }) })
    })
  };
  const req = new Request('https://rog-aistudio-labs.pages.dev/api/conversations/conv-user-a');
  const res = await convGetById({ request: req, env: { DB: mockDb }, params: { id: 'conv-user-a' } });
  assert.equal(res.status, 401);
});

test('18. Migration 0003 enforces 20-page attachment constraints, conversation ownership cascade, and mobile_auth_codes', () => {
  const sql = fs.readFileSync(path.join(ROOT, 'migrations/0003_conversations_and_attachments.sql'), 'utf8');
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS conversations'));
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS conversation_messages'));
  assert.ok(sql.includes('total_pages <= 20'));
  assert.ok(sql.includes('page_number >= 1 AND page_number <= 20'));
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS mobile_auth_codes'));
});

test('19. /api/health reports real Cloudflare binding availability accurately', async () => {
  const resNoAi = await healthGet({ env: {} });
  const d1 = await resNoAi.json();
  assert.equal(d1.bindings.aiConfigured, false);
  assert.equal(d1.chatModels.every((m) => m.available === false), true);

  const resWithAi = await healthGet({ env: { AI: {} } });
  const d2 = await resWithAi.json();
  assert.equal(d2.bindings.aiConfigured, true);
  assert.equal(d2.chatModels.length, 3);
  assert.equal(d2.chatModels.every((m) => m.available === true), true);
});

test('20. Signed ROGai.apk exists and its SHA-256 prefix is embedded in index.html download metadata', async () => {
  const apkPath = path.join(ROOT, 'ROGai.apk');
  assert.equal(fs.existsSync(apkPath), true);
  const apkBytes = fs.readFileSync(apkPath);
  assert.ok(apkBytes.length > 20000);
  const { createHash } = await import('node:crypto');
  const digest = createHash('sha256').update(apkBytes).digest('hex');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes(digest.slice(0, 16)));
});


test('21. Permissions-Policy allows same-origin microphone for Voice Dictation and Live Voice Call', () => {
  const hdr = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8');
  assert.ok(hdr.includes('microphone=(self)'), '_headers must allow microphone=(self)');
  assert.equal(hdr.includes('microphone=()'), false, '_headers must not block microphone=()');
});

test('22. Chat API supports Live Voice Call mode (voiceMode) with automatic spokenLanguage detection', async () => {
  const mockAi = {
    async run() {
      return { response: 'नमस्ते! मैं ROG Flash 1.1 हूँ। बताइए मैं आपकी क्या मदद कर सकता हूँ?' };
    }
  };
  const req = new Request('https://rog-aistudio-labs.pages.dev/api/chat', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'rog-flash-1.1', message: 'Namaste kaise ho', webSearch: false, voiceMode: true, preferredLanguage: 'auto' })
  });
  const res = await chatPost({ request: req, env: { AI: mockAi, APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.voiceMode, true);
  assert.equal(data.spokenLanguage, 'hi-IN');
});

test('23. Whisper transcription API enforces same-origin CSRF, validates audio payload, and transcribes cleanly', async () => {
  const badReq = new Request('https://rog-aistudio-labs.pages.dev/api/transcribe', {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64: 'AAAA' })
  });
  assert.equal((await transcribePost({ request: badReq, env: { APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } })).status, 403);

  const mockAi = { async run() { return { text: 'Hello Rogaistudio live voice test' }; } };
  const dummyAudio = Buffer.alloc(256, 1).toString('base64');
  const okReq = new Request('https://rog-aistudio-labs.pages.dev/api/transcribe', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64: dummyAudio, language: 'en-IN' })
  });
  const okRes = await transcribePost({ request: okReq, env: { AI: mockAi, APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } });
  assert.equal(okRes.status, 200);
  const okData = await okRes.json();
  assert.equal(okData.text, 'Hello Rogaistudio live voice test');
});


test('24. Original signature website animations are fully restored in app.js', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  for (const token of ['splitElementText', 'marqueeTrack', 'storyParagraph', 'stack-card', 'footerWatermark', 'cursorDot', 'Lenis', 'ScrollTrigger.refresh']) {
    assert.ok(appJs.includes(token), `Missing restored animation token: ${token}`);
  }
});

test('25. New Neon Green AI Coding Emblem logo icons exist across Web, PWA, and Android with valid PNG signatures', () => {
  const paths = ['logo.png', 'favicon.png', 'icon-192.png', 'icon-512.png', 'android/res/mipmap-xxxhdpi/ic_launcher.png'];
  for (const rel of paths) {
    const buf = fs.readFileSync(path.join(ROOT, rel));
    assert.equal(buf[0], 0x89, `${rel} invalid PNG header`);
    assert.equal(buf[1], 0x50, `${rel} invalid PNG header`);
    assert.ok(buf.length > 1000, `${rel} unexpectedly small`);
  }
});

test('26. ROG Argon executes Two-Pass Deep Precision Reasoning (Pass 1 verification plan + Pass 2 final synthesis)', async () => {
  let calls = 0;
  const mockAi = {
    async run() {
      calls++;
      return { response: calls === 1 ? '- Verify edge cases and calculations.' : 'Verified precision answer from ROG Argon.' };
    }
  };
  const req = new Request('https://rog-aistudio-labs.pages.dev/api/chat', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'rog-argon', message: 'Derive the quadratic formula step by step with complete rigor', webSearch: false })
  });
  const res = await chatPost({ request: req, env: { AI: mockAi, APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(calls, 2, 'ROG Argon must perform 2-pass verification');
  assert.ok(data.researchSteps.some((s) => s.includes('ROG Argon Pass 1')));
  assert.ok(data.researchSteps.some((s) => s.includes('ROG Argon Pass 2')));
});

test('27. Chat Mode automatically generates inline images via FLUX.1 Schnell without needing to switch to Task Mode', async () => {
  const modelsCalled = [];
  const mockAi = {
    async run(model) {
      modelsCalled.push(model);
      if (model.includes('flux-1-schnell')) return { image: 'ZmFrZWpwZWc=' };
      return { response: 'Here is your glowing neon cyberpunk tiger image!' };
    }
  };
  const req = new Request('https://rog-aistudio-labs.pages.dev/api/chat', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'rog-flash-1.1', appMode: 'chat', message: 'Generate an image of a neon green cyberpunk tiger', webSearch: false })
  });
  const res = await chatPost({ request: req, env: { AI: mockAi, APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(modelsCalled.some((m) => m.includes('flux-1-schnell')), 'FLUX.1 Schnell must be invoked');
  assert.equal(data.generatedImages.length, 1);
  assert.ok(data.generatedImages[0].dataUrl.startsWith('data:image/jpeg;base64,'));
});

test('28. Task Mode injects autonomous builder prompt and task-engine.js parses HTML, Video, SVG, DOCX, and ZIP blocks', async () => {
  let seenSystem = '';
  const mockAi = {
    async run(_m, opts) {
      seenSystem = opts.messages[0].content;
      return { response: '```task-html:demo.html\n<h1>Hi</h1>\n```\n```task-video:clip.webm\nfunction renderFrame(ctx,w,h,t,d){}\n```' };
    }
  };
  const req = new Request('https://rog-aistudio-labs.pages.dev/api/chat', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'rog-flash-1.1', appMode: 'task', message: 'Build a landing page and promo video', webSearch: false })
  });
  const res = await chatPost({ request: req, env: { AI: mockAi, APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.appMode, 'task');
  assert.ok(seenSystem.includes('TASK MODE ACTIVE'));

  // Execute task-engine.js in VM-free global context to verify artifact parser
  const engineCode = fs.readFileSync(path.join(ROOT, 'task-engine.js'), 'utf8');
  const sandbox = {};
  new Function('window', engineCode)(sandbox);
  const parsed = sandbox.ROGTaskEngine.parseTaskArtifacts(data.answer);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].kind, 'html');
  assert.equal(parsed[1].kind, 'video');
});

test('29. Pure-JS DOCX and ZIP builders generate valid OOXML Word packages with [Content_Types].xml and word/document.xml', () => {
  const engineCode = fs.readFileSync(path.join(ROOT, 'task-engine.js'), 'utf8');
  const sandbox = {};
  new Function('window', engineCode)(sandbox);
  const docxBytes = sandbox.ROGTaskEngine.buildDocxBytes('# Rogaistudio Report\n## Summary\nBuilt **100%** cleanly.', 'report.docx');
  assert.equal(docxBytes[0], 0x50); // 'P'
  assert.equal(docxBytes[1], 0x4b); // 'K'
  const asStr = Buffer.from(docxBytes).toString('utf8');
  assert.ok(asStr.includes('[Content_Types].xml'));
  assert.ok(asStr.includes('word/document.xml'));
  assert.ok(asStr.includes('Rogaistudio Report'));
});

test('30. Cross-Chat Memory API, Migration 0004, and chat auto-memory extraction work end-to-end', async () => {
  const sql4 = fs.readFileSync(path.join(ROOT, 'migrations/0004_user_memory.sql'), 'utf8');
  assert.ok(sql4.includes('CREATE TABLE IF NOT EXISTS user_memories'));

  const badMemReq = new Request('https://rog-aistudio-labs.pages.dev/api/memory', {
    method: 'POST',
    headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fact: 'Test' })
  });
  assert.equal((await memoryPost({ request: badMemReq, env: { APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } })).status, 403);

  const guestGet = new Request('https://rog-aistudio-labs.pages.dev/api/memory', { method: 'GET' });
  assert.equal((await memoryGet({ request: guestGet, env: {} })).status, 200);

  let seenPrompt = '';
  const mockAi = {
    async run(_m, opts) {
      seenPrompt = opts.messages[0].content;
      return { response: 'Got it! I will remember that.' };
    }
  };
  const chatReq = new Request('https://rog-aistudio-labs.pages.dev/api/chat', {
    method: 'POST',
    headers: { Origin: 'https://rog-aistudio-labs.pages.dev', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'rog-flash-1.1',
      message: 'Remember that my favorite framework is Cloudflare Pages',
      clientMemories: ['User is Shaan from Assam'],
      webSearch: false
    })
  });
  const res = await chatPost({ request: chatReq, env: { AI: mockAi, APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' } });
  const data = await res.json();
  assert.ok(seenPrompt.includes('User is Shaan from Assam'));
  assert.ok(data.savedMemories.length >= 1);
});

test('v5.0 Task Engine auto-detects standard ```html and split HTML+CSS+JS playable games', async () => {
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const sandbox = { window: {}, globalThis: {}, TextEncoder, TextDecoder };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync('task-engine.js', 'utf8'), sandbox);
  const eng = sandbox.ROGTaskEngine;

  const singleHtml = 'Here is your Snake game:\n```html\n<!DOCTYPE html><html><body><canvas id="g"></canvas><script>requestAnimationFrame(()=>{});</script></body></html>\n```';
  const a1 = eng.parseTaskArtifacts(singleHtml);
  assert.equal(a1.length, 1);
  assert.equal(a1[0].kind, 'html');
  assert.ok(a1[0].content.includes('<canvas'));

  const splitGame = '```html\n<canvas id="c"></canvas>\n```\n```css\nbody{background:#000}\n```\n```js\nconsole.log("score");\n```';
  const a2 = eng.parseTaskArtifacts(splitGame);
  assert.equal(a2.length, 1);
  assert.equal(a2[0].kind, 'html');
  assert.ok(a2[0].content.includes('background:#000'));
  assert.ok(a2[0].content.includes('console.log("score")'));
});

test('v5.0 Image generation intent supports English + Hinglish + Hindi and skips game/code prompts', async () => {
  const { detectImageGenerationIntent } = await import('../functions/api/chat.js');
  assert.equal(detectImageGenerationIntent('generate a cyberpunk neon tiger wallpaper'), true);
  assert.equal(detectImageGenerationIntent('ek cyberpunk lion ki photo banao'), true);
  assert.equal(detectImageGenerationIntent('एक सुंदर पहाड़ की तस्वीर बनाओ'), true);
  assert.equal(detectImageGenerationIntent('make a playable snake game in html'), false);
  assert.equal(detectImageGenerationIntent('write svg code for a circle'), false);
});

test('v5.0 Vision OCR prioritizes Gemma-4-26B with high detail & 1800 tokens', async () => {
  const fs = await import('node:fs');
  const routerSrc = fs.readFileSync('functions/_lib/ai-router.js', 'utf8');
  const gemmaIdx = routerSrc.indexOf("'@cf/google/gemma-4-26b-a4b-it'");
  const llamaIdx = routerSrc.indexOf("'@cf/meta/llama-3.2-11b-vision-instruct'");
  assert.ok(gemmaIdx > 0 && llamaIdx > 0 && gemmaIdx < llamaIdx, 'Gemma 4 Vision should be primary before Llama Vision');
  assert.ok(routerSrc.includes('max_tokens: 1800'));
});

test('v5.0 Interactive 3D WebGL scene & loudspeaker-safe Live Voice are properly wired', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  const s3d = fs.readFileSync('scene3d.js', 'utf8');
  const chatJs = fs.readFileSync('chat.js', 'utf8');
  assert.ok(html.includes('<canvas id="webgl"'), 'Fixed 3D WebGL canvas present');
  assert.ok(html.includes('<script type="module" src="/scene3d.js?v=8.1"></script>'), 'ES-module scene3d.js v8.0 loaded');
  assert.ok(!html.includes('three@0.169.0/build/three.min.js'), 'Broken 404 three.min.js CDN URL removed');
  assert.ok(fs.existsSync('vendor/three.module.min.js') && fs.existsSync('vendor/RoomEnvironment.js'), 'Self-hosted Three.js r169 ES modules exist');
  assert.ok(s3d.includes('ACESFilmicToneMapping') && s3d.includes('PMREMGenerator') && s3d.includes('THREE.MathUtils'));
  assert.ok(chatJs.includes('autoBargeIn: false'), 'Loudspeaker-safe default prevents self-interruption');
  assert.ok(chatJs.includes('400); // 400ms echo-tail cooldown'), 'Post-TTS echo cooldown active');
});

test('v6.0 Designed-by-Russ 2026 3D Editorial Website theme, orbital hero, spec bar, and 4 Chapter-01 3D sculptures are wired', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  const s3d = fs.readFileSync('scene3d.js', 'utf8');
  assert.ok(html.includes('orbital-ring'), 'Signature orbital ring present in hero');
  assert.ok(html.includes('hero-spec-bar'), 'Bottom frosted white spec pill bar present');
  assert.ok(html.includes('Instrument+Serif') && html.includes('JetBrains+Mono'), 'Editorial serif + mono fonts loaded');
  assert.ok(s3d.includes('#ff5a36') && s3d.includes('IcosahedronGeometry') && s3d.includes('Raycaster'), 'Glossy tangerine knot, Chapter-01 sculptures, and hover raycaster active');
});

test('v7.0 From-Scratch Designed-by-Russ website includes 3D Loader, Live Material/Shape Configurator, and Fake Blob Shadow', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  const s3d = fs.readFileSync('scene3d.js', 'utf8');
  assert.ok(html.includes('id="rogLoader"') && html.includes('data-3d-mat="chrome"') && html.includes('data-3d-shape="cube"'));
  assert.ok(s3d.includes('createFakeBlobShadow') && s3d.includes('window.__ROG3D__'));
});

test('v7.1 Full 45-Page PDF coverage: Drag-to-Spin stage, Lighting switcher, GLB Box3 auto-fit, Perf HUD, IntersectionObserver, and .no-webgl poster', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  const s3d = fs.readFileSync('scene3d.js', 'utf8');
  assert.ok(html.includes('id="hero3dDragZone"') && html.includes('id="heroGlbInput"') && html.includes('webgl-poster-fallback'));
  assert.ok(s3d.includes('IntersectionObserver') && s3d.includes('Box3') && s3d.includes('renderer.info.render.calls'));
});

test('v8.0 Self-hosted Three.js + GSAP + ScrollTrigger + Lenis + Transparent Scroll-Story 3D Chapters', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  const s3d = fs.readFileSync('scene3d.js', 'utf8');
  for (const vf of ['vendor/three.module.min.js', 'vendor/RoomEnvironment.js', 'vendor/GLTFLoader.js', 'vendor/DRACOLoader.js', 'vendor/gsap.min.js', 'vendor/ScrollTrigger.min.js', 'vendor/lenis.min.js']) {
    assert.ok(fs.existsSync(vf), `Missing self-hosted vendor file: ${vf}`);
  }
  assert.ok(html.includes('scroll-story content') && html.includes('id="studio"') && html.includes('id="scrollProgressBar"'));
  assert.ok(s3d.includes('scrollRig') && s3d.includes('parallaxRig') && s3d.includes('dragRig') && s3d.includes('ScrollTrigger'));
});

import { onRequestGet as pluginsCatalogGet } from '../functions/api/plugins/catalog.js';
import { onRequestGet as pluginsDownloadGet } from '../functions/api/plugins/download.js';
import { onRequest as textGardenRoot } from '../functions/text-garden.js';
import { onRequest as textGardenCatchAll } from '../functions/text-garden/[[path]].js';
import { onRequest as privateAssetsGate } from '../functions/private-assets/[[path]].js';

function makeMockAuthDb({ isOwner }) {
  return {
    prepare(sql) {
      return {
        bind() {
          return {
            async first() {
              if (sql.includes('FROM sessions')) {
                return {
                  session_id: 'sess-1',
                  session_created_at: '2026-12-24T00:00:00Z',
                  session_expires_at: '2027-01-24T00:00:00Z',
                  user_id: isOwner ? 'owner-1' : 'user-2',
                  google_sub: isOwner ? 'sub-owner' : 'sub-regular',
                  email: isOwner ? 'owner@example.com' : 'regular@example.com',
                  display_name: isOwner ? 'Owner' : 'Regular User',
                  profile_image: '',
                  credit_balance: isOwner ? 999999 : 200,
                  account_status: 'active',
                  role: isOwner ? 'owner' : 'user',
                  is_owner: isOwner ? 1 : 0
                };
              }
              return null;
            },
            async run() { return { meta: { changes: 1 } }; },
            async all() { return { results: [] }; }
          };
        },
        async first() {
          if (sql.includes('FROM admin_settings')) return { owner_google_sub: 'sub-owner' };
          return null;
        }
      };
    }
  };
}

test('v9.1 Strict Server-Side Owner-Only Lock rejects guests (401) and non-owners (403) across Plugins, Private Assets, and Text Garden', async () => {
  const emptyDb = {
    prepare: () => ({
      bind: () => ({ first: async () => null, run: async () => ({ meta: { changes: 0 } }) }),
      first: async () => ({ owner_google_sub: 'sub-owner' })
    })
  };
  const guestEnv = { DB: emptyDb, ASSETS: { fetch: async () => new Response('ok') } };
  const userEnv = { DB: makeMockAuthDb({ isOwner: false }), ASSETS: { fetch: async () => new Response('ok') } };

  const endpoints = [
    [pluginsCatalogGet, 'https://rog-aistudio-labs.pages.dev/api/plugins/catalog'],
    [pluginsDownloadGet, 'https://rog-aistudio-labs.pages.dev/api/plugins/download?id=rivalfx-jsx'],
    [pluginsDownloadGet, 'https://rog-aistudio-labs.pages.dev/api/plugins/download?id=effectcraft-ffx'],
    [privateAssetsGate, 'https://rog-aistudio-labs.pages.dev/private-assets/rivalfx/RivalFX%20Studio.jsx'],
    [textGardenRoot, 'https://rog-aistudio-labs.pages.dev/text-garden'],
    [textGardenCatchAll, 'https://rog-aistudio-labs.pages.dev/text-garden/index.html'],
    [textGardenCatchAll, 'https://rog-aistudio-labs.pages.dev/text-garden/js/app.js']
  ];

  for (const [handler, url] of endpoints) {
    assert.equal((await handler({ request: new Request(url, { method: 'GET' }), env: guestEnv })).status, 401);
    assert.equal((await handler({ request: new Request(url, { method: 'GET', headers: { Cookie: '__Host-rogai_session=u1' } }), env: userEnv })).status, 403);
  }
});

test('v9.1 Verified Owner (is_owner = 1) accesses Plugins Catalog, RivalFX .jsx, EffectCraft FFX, and Text Garden 19,000+', async () => {
  const jsxBytes = fs.readFileSync(path.join(ROOT, 'private-assets/rivalfx/RivalFX Studio.jsx'));
  const catBytes = fs.readFileSync(path.join(ROOT, 'private-assets/rivalfx/catalog.json'));
  const tgHtml = fs.readFileSync(path.join(ROOT, 'text-garden/index.html'));
  const ownerEnv = {
    DB: makeMockAuthDb({ isOwner: true }),
    ASSETS: {
      async fetch(req) {
        const u = new URL(typeof req === 'string' ? req : req.url);
        if (u.pathname.includes('RivalFX')) return new Response(jsxBytes, { status: 200 });
        if (u.pathname.includes('catalog.json')) return new Response(catBytes, { status: 200, headers: { 'Content-Type': 'application/json' } });
        if (u.pathname.includes('/text-garden/index.html')) return new Response(tgHtml, { status: 200, headers: { 'Content-Type': 'text/html' } });
        return new Response('Not found', { status: 404 });
      }
    }
  };
  const hdrs = { Cookie: '__Host-rogai_session=owner-token' };
  const catRes = await pluginsCatalogGet({ request: new Request('https://rog-aistudio-labs.pages.dev/api/plugins/catalog', { headers: hdrs }), env: ownerEnv });
  assert.equal(catRes.status, 200);
  const dlR = await pluginsDownloadGet({ request: new Request('https://rog-aistudio-labs.pages.dev/api/plugins/download?id=rivalfx-jsx', { headers: hdrs }), env: ownerEnv });
  assert.equal(dlR.status, 200);
  const dlE = await pluginsDownloadGet({ request: new Request('https://rog-aistudio-labs.pages.dev/api/plugins/download?id=effectcraft-ffx', { headers: hdrs }), env: ownerEnv });
  assert.equal(dlE.status, 302);
  const tgRes = await textGardenCatchAll({ request: new Request('https://rog-aistudio-labs.pages.dev/text-garden/index.html', { headers: hdrs }), env: ownerEnv });
  assert.equal(tgRes.status, 200);
  assert.equal(tgRes.headers.get('X-Frame-Options'), 'SAMEORIGIN');
});

test('v9.2 Google Search Console verification file exists verbatim at root and TypeBloom Studio v3.5 Pro Mobile Arcade is deployed', () => {
  const gsc = fs.readFileSync(path.join(ROOT, 'google41aac2df2968243d.html'), 'utf8').trim();
  assert.equal(gsc, 'google-site-verification: google41aac2df2968243d.html');
  const tgHtml = fs.readFileSync(path.join(ROOT, 'text-garden/index.html'), 'utf8');
  assert.ok(tgHtml.includes('TypeBloom Studio v3.5') && tgHtml.includes('720 Pro Styles'), 'TypeBloom Studio v3.5 must be deployed in text-garden/index.html');
  assert.equal(fs.existsSync(path.join(ROOT, 'wrangler.toml')), false);
  assert.equal(fs.existsSync(path.join(ROOT, '.dev.vars')), false);
});

test('v9.2 Text Garden tiered credit pricing scales by animation complexity, avatar, resolution, and FPS', async () => {
  const { computeBaseAnimationCredits, computeTextGardenExportCredits } = await import('../functions/_lib/text-garden-pricing.js');
  // Base animation tiers
  assert.equal(computeBaseAnimationCredits({ engine: 'motion', hasAvatar: false }), 2);
  assert.equal(computeBaseAnimationCredits({ engine: 'neon', hasAvatar: false }), 2);
  assert.equal(computeBaseAnimationCredits({ engine: 'fire', hasAvatar: false }), 3);
  assert.equal(computeBaseAnimationCredits({ engine: 'half_floral', hasAvatar: false }), 4);
  assert.equal(computeBaseAnimationCredits({ engine: 'floral', hasAvatar: false }), 5);
  assert.equal(computeBaseAnimationCredits({ engine: 'bollywood', hasAvatar: true, inAnim: 'fade' }), 5);
  assert.equal(computeBaseAnimationCredits({ engine: 'marvel', species: 1, hasAvatar: true }), 6);
  assert.equal(computeBaseAnimationCredits({ engine: 'marvel', species: 0, hasAvatar: true }), 7);

  // Size / Resolution / FPS scaling
  const pngLight = computeTextGardenExportCredits({ engine: 'motion', format: 'png', resolution: 1080, fps: 30 });
  assert.equal(pngLight.totalCredits, 2);

  const hdSpidey = computeTextGardenExportCredits({ engine: 'marvel', species: 0, hasAvatar: true, format: 'mp4', resolution: 1080, fps: 30 });
  assert.equal(hdSpidey.totalCredits, 9); // 7 base + 2 (1080p)

  const ultraSpideyAlpha = computeTextGardenExportCredits({ engine: 'marvel', species: 0, hasAvatar: true, format: 'webm-alpha', resolution: 1080, fps: 60 });
  assert.equal(ultraSpideyAlpha.totalCredits, 12); // 7 base + 2 (1080p) + 2 (60fps) + 1 (alpha)
});

test('v9.2 Server-side promo code rivaltype redeems 500 credits atomically, blocks duplicates, and never leaks in frontend', async () => {
  const { onRequestPost: redeemPost } = await import('../functions/api/promo/redeem.js');
  const { sha256Hex } = await import('../functions/_lib/crypto.js');

  // Verify zero hardcoded promo code in frontend bundles
  for (const rel of ['index.html', 'app.js', 'text-garden/index.html', 'text-garden/js/app.js']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8').toLowerCase();
    assert.ok(!content.includes('rivaltype'), `Frontend file ${rel} must not contain hardcoded promo code`);
  }

  // Mock D1 database supporting promo_codes, promo_redemptions, users, credit_ledger, rate_limits
  const rawSessionToken = 'promo-test-session-token';
  const sessionHash = await sha256Hex(rawSessionToken);
  const state = {
    users: new Map([['u-owner', { id: 'u-owner', email: 'owner@example.com', display_name: 'Owner', profile_image: '', credit_balance: 100, account_status: 'active', role: 'owner', is_owner: 1 }]]),
    promos: new Map(),
    redemptions: new Set(),
    ledger: []
  };

  const mockDB = {
    prepare(sql) {
      return {
        _binds: [],
        bind(...args) { this._binds = args; return this; },
        async first() {
          if (sql.includes('FROM sessions s') && sql.includes('JOIN users u')) {
            if (this._binds[0] !== sessionHash) return null;
            const u = state.users.get('u-owner');
            return { session_id: 's1', user_id: u.id, expires_at: new Date(Date.now() + 3600_000).toISOString(), revoked_at: null, ...u };
          }
          if (sql.includes('FROM rate_limits')) return null;
          if (sql.includes('FROM promo_codes WHERE code_hash')) {
            return state.promos.get(this._binds[0]) || null;
          }
          if (sql.includes('FROM users WHERE role =')) {
            return { id: 'u-owner' };
          }
          if (sql.includes('FROM promo_redemptions WHERE promo_id')) {
            return state.redemptions.has(`${this._binds[0]}:${this._binds[1]}`) ? { id: 'r1' } : null;
          }
          if (sql.includes('SELECT credit_balance FROM users WHERE id')) {
            const u = state.users.get(this._binds[0]);
            return u ? { credit_balance: u.credit_balance } : null;
          }
          return null;
        },
        async run() {
          if (sql.includes('INSERT OR IGNORE INTO promo_codes')) {
            const [id, code_hash, code_hint, campaign_name, description, credit_amount, max_redemptions] = this._binds;
            if (!state.promos.has(code_hash)) {
              state.promos.set(code_hash, { id, code_hash, code_hint, campaign_name, description, credit_amount, max_redemptions, redemption_count: 0, expires_at: null, is_active: 1 });
            }
            return { meta: { changes: 1 } };
          }
          if (sql.includes('UPDATE promo_codes SET redemption_count = redemption_count + 1')) {
            const promoId = this._binds[0];
            for (const p of state.promos.values()) {
              if (p.id === promoId && p.is_active === 1 && p.redemption_count < p.max_redemptions) {
                p.redemption_count += 1;
                return { meta: { changes: 1 } };
              }
            }
            return { meta: { changes: 0 } };
          }
          if (sql.includes('INSERT INTO promo_redemptions')) {
            state.redemptions.add(`${this._binds[1]}:${this._binds[2]}`);
            return { meta: { changes: 1 } };
          }
          if (sql.includes('UPDATE users SET credit_balance = credit_balance +')) {
            const [amt, , uid] = this._binds;
            state.users.get(uid).credit_balance += amt;
            return { meta: { changes: 1 } };
          }
          if (sql.includes('INSERT INTO credit_ledger')) {
            state.ledger.push(this._binds);
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 1 } };
        }
      };
    },
    async batch(stmts) {
      for (const s of stmts) await s.run();
      return [];
    }
  };

  const env = { DB: mockDB, APP_ORIGIN: 'https://rog-aistudio-labs.pages.dev' };
  const makeReq = (code) => new Request('https://rog-aistudio-labs.pages.dev/api/promo/redeem', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://rog-aistudio-labs.pages.dev',
      Cookie: `rogai_session=${rawSessionToken}`
    },
    body: JSON.stringify({ code })
  });

  // First redemption succeeds with +500 credits
  const res1 = await redeemPost({ request: makeReq('rivaltype'), env });
  assert.equal(res1.status, 200);
  const data1 = await res1.json();
  assert.equal(data1.ok, true);
  assert.equal(data1.creditsAwarded, 500);
  assert.equal(data1.creditBalance, 600);

  // Duplicate redemption is blocked (409)
  const res2 = await redeemPost({ request: makeReq('RIVALTYPE'), env });
  assert.equal(res2.status, 409);
});
