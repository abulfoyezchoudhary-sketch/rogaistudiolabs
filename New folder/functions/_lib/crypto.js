// Cryptographic & Google OIDC RS256 JWKS verification utilities (Cloudflare Workers Web Crypto API)

const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
let jwksCache = { keys: null, expiresAt: 0 };

export function randomBytes(length = 32) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return bytes;
}

export function toHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function base64UrlEncode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlDecodeToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function randomToken(byteLength = 32) {
  return base64UrlEncode(randomBytes(byteLength));
}

export async function sha256Hex(input) {
  const data = new TextEncoder().encode(String(input));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return toHex(new Uint8Array(digest));
}

export async function sha256Base64Url(input) {
  const data = new TextEncoder().encode(String(input));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(new Uint8Array(digest));
}

export function timingSafeEqual(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  return diff === 0;
}

export async function hmacSign(payloadStr, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadStr));
  return base64UrlEncode(new Uint8Array(sig));
}

export async function hmacVerify(payloadStr, sigB64Url, secret) {
  if (!payloadStr || !sigB64Url || !secret) return false;
  const expected = await hmacSign(payloadStr, secret);
  return timingSafeEqual(expected, sigB64Url);
}

// Unpredictable CSPRNG promo code (excludes ambiguous 0/O/1/I/L characters)
export function generateSecurePromoCode() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(12);
  let chars = '';
  for (let i = 0; i < 12; i++) {
    chars += alphabet[bytes[i] % alphabet.length];
  }
  return `ROGAI-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

export function normalizePromoCode(raw) {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

async function getGoogleJwks(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && jwksCache.keys && now < jwksCache.expiresAt) {
    return jwksCache.keys;
  }
  const res = await fetch(GOOGLE_JWKS_URL);
  if (!res.ok) throw new Error('Unable to fetch Google OIDC signing keys.');
  const json = await res.json();
  jwksCache = { keys: json.keys || [], expiresAt: now + 3600 * 1000 };
  return jwksCache.keys;
}

export async function verifyGoogleIdToken(idToken, { expectedClientId, expectedNonce, jwksOverride = null }) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed Google ID token.');

  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(new TextDecoder().decode(base64UrlDecodeToBytes(headerB64)));
  const claims = JSON.parse(new TextDecoder().decode(base64UrlDecodeToBytes(payloadB64)));

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported ID token algorithm.');
  }

  let keys = jwksOverride || (await getGoogleJwks(false));
  let jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk && !jwksOverride) {
    keys = await getGoogleJwks(true);
    jwk = keys.find((k) => k.kid === header.kid);
  }
  if (!jwk) throw new Error('Google signing key not found.');

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signingInput = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signature = base64UrlDecodeToBytes(sigB64);
  const validSig = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, signingInput);
  if (!validSig) throw new Error('Invalid Google ID token signature.');

  const nowSec = Math.floor(Date.now() / 1000);
  if (claims.iss !== 'https://accounts.google.com' && claims.iss !== 'accounts.google.com') {
    throw new Error('Invalid token issuer.');
  }
  if (claims.aud !== expectedClientId) {
    throw new Error('Invalid token audience.');
  }
  if (typeof claims.exp !== 'number' || claims.exp <= nowSec) {
    throw new Error('Google ID token has expired.');
  }
  if (expectedNonce && claims.nonce !== expectedNonce) {
    throw new Error('OAuth nonce mismatch.');
  }
  if (claims.email_verified !== true || !claims.email || !claims.sub) {
    throw new Error('Verified Google email and subject are required.');
  }

  return {
    sub: String(claims.sub),
    email: String(claims.email).toLowerCase(),
    name: String(claims.name || claims.email.split('@')[0]),
    picture: String(claims.picture || '')
  };
}

async function deriveAesKey(secret) {
  const raw = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(secret)));
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function encryptSecret(plaintext, secret) {
  const key = await deriveAesKey(secret);
  const iv = randomBytes(12);
  const ct = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(String(plaintext))
  );
  return {
    ciphertext: base64UrlEncode(new Uint8Array(ct)),
    iv: base64UrlEncode(iv)
  };
}

export async function decryptSecret(ciphertextB64, ivB64, secret) {
  const key = await deriveAesKey(secret);
  const iv = base64UrlDecodeToBytes(ivB64);
  const ct = base64UrlDecodeToBytes(ciphertextB64);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return new TextDecoder().decode(pt);
}
