import { getAuthenticatedSession, requireAuth } from '../../_lib/auth.js';
import { jsonResponse, verifySameOrigin } from '../../_lib/security.js';

export async function onRequestGet({ request, env }) {
  const auth = await getAuthenticatedSession(request, env);
  const turnstileSiteKey = env && env.TURNSTILE_SITE_KEY ? String(env.TURNSTILE_SITE_KEY) : '';
  const oauthConfigured = Boolean(env && env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.SESSION_SECRET && env.DB);

  if (!auth) {
    return jsonResponse({ authenticated: false, oauthConfigured, turnstileSiteKey });
  }

  const [jobsRes, spacesRes] = await Promise.all([
    env.DB.prepare(
      'SELECT id, model_id, provider, mode, status, credits_charged, created_at FROM generation_jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT 12'
    ).bind(auth.user.id).all(),
    env.DB.prepare(
      'SELECT id, name, space_id, section, mode, created_at FROM user_custom_spaces WHERE user_id = ? ORDER BY created_at DESC'
    ).bind(auth.user.id).all()
  ]);

  let prefs = { customDisplayName: '', theme: 'dark', defaultModel: 'rog-flash-1.1', defaultThinkingMode: 'auto' };
  try {
    const pRow = await env.DB.prepare(
      'SELECT custom_display_name, theme, default_model, default_thinking_mode FROM user_preferences WHERE user_id = ?'
    ).bind(auth.user.id).first();
    if (pRow) {
      prefs = {
        customDisplayName: pRow.custom_display_name || '',
        theme: pRow.theme === 'light' ? 'light' : 'dark',
        defaultModel: pRow.default_model || 'rog-flash-1.1',
        defaultThinkingMode: pRow.default_thinking_mode || 'auto'
      };
    }
  } catch {}

  return jsonResponse({
    authenticated: true,
    oauthConfigured,
    turnstileSiteKey,
    user: {
      displayName: prefs.customDisplayName || auth.user.displayName,
      googleDisplayName: auth.user.displayName,
      email: auth.user.email,
      profileImage: auth.user.profileImage,
      creditBalance: auth.user.creditBalance,
      role: auth.user.role,
      isOwner: auth.user.isOwner,
      is_owner: auth.user.isOwner ? 1 : 0
    },
    preferences: prefs,
    recentRuns: jobsRes.results || [],
    customSpaces: spacesRes.results || []
  });
}

export async function onRequestPatch({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const customDisplayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
  const theme = body.theme === 'light' ? 'light' : 'dark';
  const defaultModel = ['rog-flash-1.1', 'rog-hydrogen', 'rog-argon'].includes(body.defaultModel)
    ? body.defaultModel : 'rog-flash-1.1';
  const defaultThinkingMode = ['auto', 'quick', 'think', 'deep', 'research'].includes(body.defaultThinkingMode)
    ? body.defaultThinkingMode : 'auto';
  const nowIso = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO user_preferences (user_id, custom_display_name, theme, default_model, default_thinking_mode, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       custom_display_name = excluded.custom_display_name,
       theme = excluded.theme,
       default_model = excluded.default_model,
       default_thinking_mode = excluded.default_thinking_mode,
       updated_at = excluded.updated_at`
  ).bind(auth.user.id, customDisplayName, theme, defaultModel, defaultThinkingMode, nowIso).run();

  return jsonResponse({
    ok: true,
    preferences: { customDisplayName, theme, defaultModel, defaultThinkingMode }
  });
}
