import { getAuthenticatedSession } from '../../_lib/auth.js';
import { jsonResponse } from '../../_lib/security.js';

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

  return jsonResponse({
    authenticated: true,
    oauthConfigured,
    turnstileSiteKey,
    user: {
      displayName: auth.user.displayName,
      email: auth.user.email,
      profileImage: auth.user.profileImage,
      creditBalance: auth.user.creditBalance,
      role: auth.user.role,
      isOwner: auth.user.isOwner
    },
    recentRuns: jobsRes.results || [],
    customSpaces: spacesRes.results || []
  });
}
