import { getPublicChatModelsList, THINKING_MODES } from '../_lib/ai-router.js';
import { jsonResponse } from '../_lib/security.js';

export async function onRequestGet({ env }) {
  const dbConfigured = Boolean(env && env.DB);
  const aiConfigured = Boolean(env && env.AI);
  const oauthConfigured = Boolean(env && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.SESSION_SECRET && env.DB);
  const r2Configured = Boolean(env && env.ATTACHMENTS_BUCKET);
  const searchProvider = env && env.BRAVE_SEARCH_API_KEY
    ? 'brave'
    : (env && env.TAVILY_API_KEY ? 'tavily' : 'duckduckgo_html');

  let dbReachable = false;
  if (dbConfigured) {
    try {
      await env.DB.prepare('SELECT 1 AS ok').first();
      dbReachable = true;
    } catch {}
  }

  return jsonResponse({
    ok: true,
    service: 'Rogaistudio AI',
    version: '3.0.0',
    timestamp: new Date().toISOString(),
    bindings: {
      dbConfigured,
      dbReachable,
      aiConfigured,
      oauthConfigured,
      r2Configured,
      searchProvider
    },
    chatModels: getPublicChatModelsList(aiConfigured),
    thinkingModes: Object.values(THINKING_MODES)
  });
}
