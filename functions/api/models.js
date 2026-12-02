import { MODEL_CATALOG } from '../_lib/models.js';
import { getPublicChatModelsList, THINKING_MODES } from '../_lib/ai-router.js';
import { getAuthenticatedSession } from '../_lib/auth.js';
import { jsonResponse } from '../_lib/security.js';

export async function onRequestGet({ request, env }) {
  const auth = await getAuthenticatedSession(request, env);
  let customSpaces = [];
  if (auth && env && env.DB) {
    try {
      const res = await env.DB.prepare(
        'SELECT id, name, space_id, section, mode FROM user_custom_spaces WHERE user_id = ? ORDER BY created_at DESC'
      ).bind(auth.user.id).all();
      customSpaces = (res.results || []).map((row) => ({
        id: `custom-${row.id}`,
        name: row.name,
        creator: row.space_id.split('/')[0],
        provider: 'hf',
        section: row.section,
        mode: row.mode,
        apiEndpoint: 'AUTO',
        tier: 'Private Custom Space',
        credits: row.section === 'video' ? 20 : (row.mode === 'i2i' ? 12 : 8),
        license: 'Third-Party Space (Verify License)',
        licenseUrl: `https://huggingface.co/spaces/${row.space_id}`,
        commercialNote: 'User-added external Space. Verify license on Hugging Face.',
        spaceId: row.space_id,
        spaceUrl: `https://huggingface.co/spaces/${row.space_id}`,
        embedUrl: `https://${row.space_id.replace('/', '-').toLowerCase().replace(/[^a-z0-9-]/g, '-')}.hf.space`,
        summary: `Private user Space (${row.space_id}). Prompts are sent directly to Hugging Face.`,
        status: 'custom',
        isCustom: true
      }));
    } catch {}
  }

  return jsonResponse({
    models: [...customSpaces, ...MODEL_CATALOG],
    chatModels: getPublicChatModelsList(Boolean(env && env.AI)),
    thinkingModes: Object.values(THINKING_MODES)
  });
}
