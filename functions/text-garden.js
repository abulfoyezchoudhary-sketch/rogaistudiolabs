// Strict Server-Side Owner-Only Gate for /text-garden (exact root path)
import { requireOwner, ownerDeniedHtmlResponse } from './_lib/auth.js';

export async function onRequest({ request, env }) {
  const { error } = await requireOwner(request, env);
  if (error) {
    const accept = request.headers.get('Accept') || '';
    if (accept.includes('text/html')) {
      const title = error.status === 401 ? 'Owner Sign-In Required' : 'Owner-Only Access (is_owner = 1)';
      const detail =
        error.status === 401
          ? 'Text Garden (TypeBloom Studio) is locked to the Rogaistudio owner account. Sign in with the owner Google account to continue.'
          : 'Your account does not have owner privileges (is_owner = 1). Only the Rogaistudio owner can open Text Garden.';
      return ownerDeniedHtmlResponse(error.status, title, detail);
    }
    return error;
  }

  const url = new URL(request.url);
  if (!url.pathname.endsWith('/')) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${url.origin}/text-garden/`,
        'Cache-Control': 'no-store, private'
      }
    });
  }

  const assetUrl = new URL('/text-garden/index.html', url.origin);
  const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'"
  );
  return new Response(res.body, { status: res.status, headers });
}
