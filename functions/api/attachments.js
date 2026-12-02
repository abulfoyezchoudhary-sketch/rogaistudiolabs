import { getAuthenticatedSession } from '../_lib/auth.js';
import { runPageVisionAnalysis } from '../_lib/ai-router.js';
import { enforceRateLimit, jsonResponse, validateImageUploadBytes, verifySameOrigin } from '../_lib/security.js';

const MAX_PAGES = 20;
const MAX_PAGE_BYTES = 5 * 1024 * 1024; // 5 MB per compressed page

function getActorKey(auth, request) {
  if (auth && auth.user && auth.user.id) return auth.user.id;
  const ip = request.headers.get('CF-Connecting-IP') || 'guest';
  return `guest:${ip.slice(0, 48)}`;
}

function decodeBase64ToBytes(dataUrl) {
  const clean = String(dataUrl || '').replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '').trim();
  if (!clean || clean.length > 7_000_000) return null;
  try {
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

export async function onRequestGet({ request, env }) {
  const auth = await getAuthenticatedSession(request, env);
  const actorId = getActorKey(auth, request);
  const url = new URL(request.url);
  const batchId = String(url.searchParams.get('batchId') || '').trim();
  if (!batchId || !env || !env.DB) {
    return jsonResponse({ error: 'Batch ID is required.' }, 400);
  }
  const batch = await env.DB.prepare('SELECT id, user_id, total_pages, created_at, expires_at FROM attachment_batches WHERE id = ? AND user_id = ?')
    .bind(batchId, actorId).first();
  if (!batch) {
    return jsonResponse({ error: 'Attachment batch not found or access denied.' }, 404);
  }
  const pagesRes = await env.DB.prepare(
    'SELECT id, page_number, filename, mime_type, byte_size, extracted_text, status, vision_engine FROM attachment_pages WHERE batch_id = ? AND user_id = ? ORDER BY page_number ASC'
  ).bind(batchId, actorId).all();
  return jsonResponse({ ok: true, batch, pages: pagesRes.results || [] });
}

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const auth = await getAuthenticatedSession(request, env);
  const actorId = getActorKey(auth, request);

  if (env && env.DB) {
    const rl = await enforceRateLimit(env.DB, `att:${actorId}`, 80, 300);
    if (!rl.allowed) {
      return jsonResponse({ error: 'Upload rate limit reached. Please wait a moment.' }, 429);
    }
  }

  const body = await request.json().catch(() => ({}));
  const batchId = String(body.batchId || '').trim() || crypto.randomUUID();
  const pageNumber = Number(body.pageNumber || 1);
  const totalPages = Number(body.totalPages || 1);
  const filename = String(body.filename || `page-${pageNumber}.jpg`).replace(/[^\w.\- ()]/g, '_').slice(0, 100);
  const userHint = String(body.userHint || '').slice(0, 240);
  const extractedPdfText = typeof body.extractedPdfText === 'string' ? body.extractedPdfText.trim().slice(0, 12000) : '';
  const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';

  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > MAX_PAGES) {
    return jsonResponse({ error: `Page number must be between 1 and ${MAX_PAGES}.` }, 400);
  }
  if (!Number.isInteger(totalPages) || totalPages < 1 || totalPages > MAX_PAGES) {
    return jsonResponse({ error: `A maximum of ${MAX_PAGES} pages per message is supported.` }, 400);
  }

  let mimeType = 'application/pdf';
  let byteSize = extractedPdfText.length;
  let finalText = '';
  let status = 'ready';
  let visionEngine = 'pdf-text';

  if (imageBase64) {
    const bytes = decodeBase64ToBytes(imageBase64);
    const check = validateImageUploadBytes(bytes, MAX_PAGE_BYTES);
    if (!check.valid) {
      return jsonResponse({ error: check.error }, 400);
    }
    mimeType = check.mime;
    byteSize = bytes.length;

    if (env && env.AI) {
      const vision = await runPageVisionAnalysis(env, bytes, mimeType, pageNumber, totalPages, filename, userHint);
      finalText = extractedPdfText
        ? `${extractedPdfText}\n\n[Visual / Diagram Notes]\n${vision.text}`
        : vision.text;
      status = vision.status;
      visionEngine = vision.engine;
    } else if (extractedPdfText) {
      finalText = extractedPdfText;
      visionEngine = 'pdf-text-only';
    } else {
      return jsonResponse({ error: 'Cloudflare Workers AI binding (AI) is required for image/page Vision scanning.' }, 503);
    }
  } else if (extractedPdfText) {
    finalText = extractedPdfText;
  } else {
    return jsonResponse({ error: 'A valid image (PNG, JPEG, WebP) or PDF page content is required.' }, 400);
  }

  const now = new Date();
  const nowIso = now.toISOString();
  const expiresIso = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString(); // 2-hour ephemeral retention

  if (env && env.DB) {
    try {
      const existingBatch = await env.DB.prepare('SELECT id, user_id FROM attachment_batches WHERE id = ?').bind(batchId).first();
      if (existingBatch && existingBatch.user_id !== actorId) {
        return jsonResponse({ error: 'Access denied to this attachment batch.' }, 403);
      }
      if (!existingBatch) {
        await env.DB.prepare(
          'INSERT INTO attachment_batches (id, user_id, conversation_id, total_pages, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
        ).bind(batchId, actorId, String(body.conversationId || ''), totalPages, nowIso, expiresIso).run();
      } else {
        await env.DB.prepare('UPDATE attachment_batches SET total_pages = ? WHERE id = ? AND user_id = ?')
          .bind(totalPages, batchId, actorId).run();
      }

      await env.DB.prepare(
        `INSERT INTO attachment_pages (id, batch_id, user_id, page_number, filename, mime_type, byte_size, extracted_text, status, vision_engine, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(batch_id, page_number) DO UPDATE SET
           filename = excluded.filename,
           mime_type = excluded.mime_type,
           byte_size = excluded.byte_size,
           extracted_text = excluded.extracted_text,
           status = excluded.status,
           vision_engine = excluded.vision_engine`
      ).bind(
        crypto.randomUUID(), batchId, actorId, pageNumber, filename, mimeType, byteSize,
        finalText.slice(0, 14000), status, visionEngine, nowIso
      ).run();
    } catch {
      // Allow stateless operation if Migration 0003 hasn't been run yet
    }
  }

  return jsonResponse({
    ok: true,
    batchId,
    pageNumber,
    totalPages,
    filename,
    mimeType,
    byteSize,
    status,
    visionEngine,
    extractedText: finalText.slice(0, 14000)
  });
}

export async function onRequestDelete({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const auth = await getAuthenticatedSession(request, env);
  const actorId = getActorKey(auth, request);
  const url = new URL(request.url);
  const batchId = String(url.searchParams.get('batchId') || '').trim();
  const pageNum = url.searchParams.get('pageNumber');

  if (!batchId || !env || !env.DB) {
    return jsonResponse({ error: 'Batch ID is required.' }, 400);
  }
  try {
    if (pageNum) {
      await env.DB.prepare('DELETE FROM attachment_pages WHERE batch_id = ? AND user_id = ? AND page_number = ?')
        .bind(batchId, actorId, Number(pageNum)).run();
    } else {
      await env.DB.prepare('DELETE FROM attachment_batches WHERE id = ? AND user_id = ?')
        .bind(batchId, actorId).run();
    }
  } catch {}
  return jsonResponse({ ok: true });
}
