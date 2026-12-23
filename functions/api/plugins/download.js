// Server-Side Owner-Only Plugin Download Endpoint (requires is_owner = 1)
// Enforces Google OIDC + D1 single-owner HttpOnly session cookie before serving any plugin file or redirect.

import { requireOwner, writeAuditLog } from '../../_lib/auth.js';
import { jsonResponse } from '../../_lib/security.js';

const DEFAULT_EFFECTCRAFT_DRIVE_URL =
  'https://drive.google.com/uc?export=download&id=1sGhiT53rK5h530m5TsPCixAkCrXv0lVQ';

export async function onRequestGet({ request, env }) {
  const { auth, error } = await requireOwner(request, env);
  if (error) return error;

  const url = new URL(request.url);
  const pluginId = String(url.searchParams.get('id') || '').trim().toLowerCase();

  if (pluginId === 'rivalfx-jsx') {
    await writeAuditLog(env.DB, auth.user.id, 'owner_plugin_download', 'plugin', 'rivalfx-jsx', {
      filename: 'RivalFX Studio.jsx'
    }).catch(() => {});

    if (!env || !env.ASSETS) {
      return jsonResponse({ error: 'Assets binding unavailable.' }, 503);
    }

    const assetUrl = new URL('/private-assets/rivalfx/RivalFX%20Studio.jsx', url.origin);
    const assetRes = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
    if (!assetRes.ok) {
      return jsonResponse({ error: 'Plugin asset could not be loaded.' }, 404);
    }

    const headers = new Headers();
    headers.set('Content-Type', 'application/javascript; charset=utf-8');
    headers.set('Content-Disposition', 'attachment; filename="RivalFX Studio.jsx"');
    headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(assetRes.body, { status: 200, headers });
  }

  if (pluginId === 'effectcraft-ffx') {
    await writeAuditLog(env.DB, auth.user.id, 'owner_plugin_download', 'plugin', 'effectcraft-ffx', {
      filename: 'effectcraft-ffx-edition.zip'
    }).catch(() => {});

    // 1. Prefer owner-configured Cloudflare Pages secret/env URL (e.g. GitHub Release or R2 signed URL)
    const configuredUrl = env && env.EFFECTCRAFT_DOWNLOAD_URL ? String(env.EFFECTCRAFT_DOWNLOAD_URL).trim() : '';
    if (configuredUrl && /^https:\/\/.+/i.test(configuredUrl)) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: configuredUrl,
          'Cache-Control': 'no-store, no-cache, must-revalidate, private',
          'Referrer-Policy': 'no-referrer'
        }
      });
    }

    // 2. If the owner placed effectcraft-ffx-edition.zip into /private-assets/ (<= 25 MB CF Pages limit), stream it directly
    if (env && env.ASSETS) {
      try {
        const localZipUrl = new URL('/private-assets/effectcraft-ffx-edition.zip', url.origin);
        const localRes = await env.ASSETS.fetch(new Request(localZipUrl.toString(), { method: 'GET' }));
        if (localRes.ok) {
          const ct = localRes.headers.get('Content-Type') || '';
          if (!ct.includes('text/html')) {
            const headers = new Headers();
            headers.set('Content-Type', 'application/zip');
            headers.set('Content-Disposition', 'attachment; filename="effectcraft-ffx-edition.zip"');
            headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
            headers.set('X-Content-Type-Options', 'nosniff');
            return new Response(localRes.body, { status: 200, headers });
          }
        }
      } catch {}
    }

    // 3. Fallback: redirect verified owner (is_owner = 1) to private Google Drive download
    return new Response(null, {
      status: 302,
      headers: {
        Location: DEFAULT_EFFECTCRAFT_DRIVE_URL,
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        'Referrer-Policy': 'no-referrer'
      }
    });
  }

  return jsonResponse({ error: 'Unknown plugin ID. Use rivalfx-jsx or effectcraft-ffx.' }, 400);
}
