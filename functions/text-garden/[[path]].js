// Strict Server-Side Owner-Only Gate for ALL /text-garden/* assets (HTML, CSS, JS)
// Guests receive 401, non-owner users receive 403 — TypeBloom Studio files are never served without is_owner = 1.

import { requireOwner, ownerDeniedHtmlResponse } from '../_lib/auth.js';

export async function onRequest({ request, env }) {
  const { error } = await requireOwner(request, env);
  if (error) {
    const accept = request.headers.get('Accept') || '';
    const url = new URL(request.url);
    const isHtmlReq = accept.includes('text/html') || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
    if (isHtmlReq) {
      const title = error.status === 401 ? 'Owner Sign-In Required' : 'Owner-Only Access (is_owner = 1)';
      const detail =
        error.status === 401
          ? 'Text Garden (TypeBloom Studio) is protected server-side. Please sign in with the verified owner Google account.'
          : 'Forbidden: Only the Rogaistudio owner (is_owner = 1) can access Text Garden.';
      return ownerDeniedHtmlResponse(error.status, title, detail);
    }
    return error;
  }

  if (!env || !env.ASSETS) {
    return new Response('Assets binding unavailable', { status: 503 });
  }

  const url = new URL(request.url);
  let targetPath = url.pathname;
  if (targetPath === '/text-garden/' || targetPath === '/text-garden') {
    targetPath = '/text-garden/index.html';
  }
  const assetReq = new Request(new URL(targetPath, url.origin).toString(), { method: 'GET' });
  const res = await env.ASSETS.fetch(assetReq);
  const headers = new Headers(res.headers);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'SAMEORIGIN');
  if (targetPath.endsWith('.html')) {
    headers.set(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'self'; base-uri 'self'"
    );
  }
  return new Response(res.body, { status: res.status, headers });
}
