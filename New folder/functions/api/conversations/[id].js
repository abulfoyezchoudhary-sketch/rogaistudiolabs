import { requireAuth } from '../../_lib/auth.js';
import { jsonResponse, verifySameOrigin } from '../../_lib/security.js';

export async function onRequestGet({ request, env, params }) {
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const convId = String((params && params.id) || '').trim();
  if (!convId) return jsonResponse({ error: 'Conversation ID required.' }, 400);

  const conv = await env.DB.prepare(
    'SELECT id, title, model_id, thinking_mode, folder_name, is_pinned, created_at, updated_at FROM conversations WHERE id = ? AND user_id = ?'
  ).bind(convId, auth.user.id).first();

  if (!conv) {
    return jsonResponse({ error: 'Conversation not found.' }, 404);
  }

  const msgsRes = await env.DB.prepare(
    'SELECT id, role, content, model_id, engine_model, fallback_used, thinking_mode, sources_json, research_steps_json, attachment_summary_json, created_at FROM conversation_messages WHERE conversation_id = ? AND user_id = ? ORDER BY created_at ASC LIMIT 200'
  ).bind(convId, auth.user.id).all();

  const messages = (msgsRes.results || []).map((m) => {
    let sources = [];
    let researchSteps = [];
    let attachments = [];
    try { sources = JSON.parse(m.sources_json || '[]'); } catch {}
    try { researchSteps = JSON.parse(m.research_steps_json || '[]'); } catch {}
    try { attachments = JSON.parse(m.attachment_summary_json || '[]'); } catch {}
    return {
      id: m.id,
      role: m.role,
      content: m.content,
      modelId: m.model_id,
      engineModel: m.engine_model,
      fallbackUsed: Boolean(m.fallback_used),
      thinkingMode: m.thinking_mode,
      sources,
      researchSteps,
      attachments,
      createdAt: m.created_at
    };
  });

  return jsonResponse({ ok: true, conversation: conv, messages });
}

export async function onRequestPatch({ request, env, params }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const convId = String((params && params.id) || '').trim();
  const existing = await env.DB.prepare('SELECT id, title, folder_name, is_pinned, model_id, thinking_mode FROM conversations WHERE id = ? AND user_id = ?')
    .bind(convId, auth.user.id).first();
  if (!existing) return jsonResponse({ error: 'Conversation not found.' }, 404);

  const body = await request.json().catch(() => ({}));
  const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 120) : existing.title;
  const folderName = typeof body.folderName === 'string' ? body.folderName.trim().slice(0, 48) : existing.folder_name;
  const isPinned = typeof body.isPinned === 'boolean' ? (body.isPinned ? 1 : 0) : existing.is_pinned;
  const modelId = typeof body.modelId === 'string' && body.modelId.trim() ? body.modelId.trim().slice(0, 40) : existing.model_id;
  const thinkingMode = typeof body.thinkingMode === 'string' && body.thinkingMode.trim() ? body.thinkingMode.trim().slice(0, 24) : existing.thinking_mode;
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    'UPDATE conversations SET title = ?, folder_name = ?, is_pinned = ?, model_id = ?, thinking_mode = ?, updated_at = ? WHERE id = ? AND user_id = ?'
  ).bind(title, folderName, isPinned, modelId, thinkingMode, nowIso, convId, auth.user.id).run();

  return jsonResponse({
    ok: true,
    conversation: { id: convId, title, folder_name: folderName, is_pinned: isPinned, model_id: modelId, thinking_mode: thinkingMode, updated_at: nowIso }
  });
}

export async function onRequestDelete({ request, env, params }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const convId = String((params && params.id) || '').trim();
  const url = new URL(request.url);
  const messageId = String(url.searchParams.get('messageId') || '').trim();

  if (messageId) {
    const res = await env.DB.prepare('DELETE FROM conversation_messages WHERE id = ? AND conversation_id = ? AND user_id = ?')
      .bind(messageId, convId, auth.user.id).run();
    if (!res.meta || res.meta.changes === 0) {
      return jsonResponse({ error: 'Message not found.' }, 404);
    }
    return jsonResponse({ ok: true, deletedMessageId: messageId });
  }

  const res = await env.DB.prepare('DELETE FROM conversations WHERE id = ? AND user_id = ?')
    .bind(convId, auth.user.id).run();
  if (!res.meta || res.meta.changes === 0) {
    return jsonResponse({ error: 'Conversation not found.' }, 404);
  }
  return jsonResponse({ ok: true, deletedConversationId: convId });
}
