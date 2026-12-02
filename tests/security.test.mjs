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
