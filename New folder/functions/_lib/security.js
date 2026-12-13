// Request validation, CSRF/Origin enforcement, D1 rate limiting, Turnstile, Space ID & upload verification

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      'Pragma': 'no-cache',
      ...extraHeaders
    }
  });
}

export function getAllowedOrigin(request, env) {
  if (env && env.APP_ORIGIN) return env.APP_ORIGIN.replace(/\/+$/, '');
  return new URL(request.url).origin;
}

export function isSecureRequest(request) {
  return new URL(request.url).protocol === 'https:';
}

// Strict Origin verification for state-changing cookie-authenticated requests (CSRF defense)
export function verifySameOrigin(request, env) {
  const allowed = getAllowedOrigin(request, env);
  const origin = request.headers.get('Origin');
  if (origin) {
    return origin.replace(/\/+$/, '') === allowed;
  }
  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      return new URL(referer).origin === allowed;
    } catch {
      return false;
    }
  }
  return false;
}

export function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

export function buildCookie(name, value, { maxAge, httpOnly = true, secure = true, sameSite = 'Lax', path = '/' }) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${path}`, `SameSite=${sameSite}`];
  if (typeof maxAge === 'number') parts.push(`Max-Age=${maxAge}`);
  if (httpOnly) parts.push('HttpOnly');
  if (secure) parts.push('Secure');
  return parts.join('; ');
}

export async function enforceRateLimit(db, bucketKey, maxRequests, windowSeconds) {
  if (!db) return { allowed: true };
  const nowSec = Math.floor(Date.now() / 1000);
  const existing = await db.prepare('SELECT count, reset_at FROM rate_limits WHERE bucket_key = ?').bind(bucketKey).first();

  if (!existing || existing.reset_at <= nowSec) {
    await db
      .prepare('INSERT INTO rate_limits (bucket_key, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(bucket_key) DO UPDATE SET count = 1, reset_at = excluded.reset_at')
      .bind(bucketKey, nowSec + windowSeconds)
      .run();
    return { allowed: true, remaining: maxRequests - 1 };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, retryAfter: Math.max(1, existing.reset_at - nowSec) };
  }

  await db.prepare('UPDATE rate_limits SET count = count + 1 WHERE bucket_key = ?').bind(bucketKey).run();
  return { allowed: true, remaining: maxRequests - existing.count - 1 };
}

export async function verifyTurnstileToken(token, remoteIp, env) {
  if (!env || !env.TURNSTILE_SECRET_KEY) return { ok: true, skipped: true };
  if (!token) return { ok: false, error: 'Security challenge required.' };
  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: String(token)
  });
  if (remoteIp) body.set('remoteip', remoteIp);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body
  });
  if (!res.ok) return { ok: false, error: 'Security verification failed.' };
  const data = await res.json();
  return { ok: Boolean(data.success), error: data.success ? null : 'Security challenge failed.' };
}

// Strictly validates canonical Hugging Face Space IDs ("owner/space-name") — prevents SSRF & arbitrary URLs
export function validateCanonicalHfSpaceId(raw) {
  const trimmed = String(raw || '').trim().replace(/\/+$/, '');
  if (!trimmed || trimmed.length > 120) return null;

  let candidate = trimmed;
  const urlMatch = trimmed.match(/^https:\/\/huggingface\.co\/spaces\/([a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+)$/);
  if (urlMatch) {
    candidate = urlMatch[1];
  } else if (trimmed.includes('://') || trimmed.includes('..') || trimmed.includes('@') || trimmed.includes('?')) {
    return null;
  }

  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,48}\/[a-zA-Z0-9][a-zA-Z0-9._-]{0,64}$/.test(candidate)) {
    return null;
  }
  const [owner, space] = candidate.split('/');
  if (owner === '.' || owner === '..' || space === '.' || space === '..') return null;
  return `${owner}/${space}`;
}

// Binary magic-byte image signature verification (PNG, JPEG, WebP only; blocks SVG/HTML/active content)
export function validateImageUploadBytes(bytes, maxBytes = 10 * 1024 * 1024) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12) {
    return { valid: false, error: 'Image file is empty or malformed.' };
  }
  if (bytes.length > maxBytes) {
    return { valid: false, error: 'Image exceeds the 10 MB size limit.' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { valid: true, mime: 'image/png' };
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { valid: true, mime: 'image/jpeg' };
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return { valid: true, mime: 'image/webp' };
  }
  return { valid: false, error: 'Unsupported file format. Only PNG, JPEG, and WebP images are allowed.' };
}
