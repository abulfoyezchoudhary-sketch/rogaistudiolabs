import { requireAuth } from '../../_lib/auth.js';
import { jsonResponse } from '../../_lib/security.js';

export async function onRequestGet({ request, env }) {
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const ledger = await env.DB.prepare(
    'SELECT id, transaction_type, amount, balance_after, description, created_at FROM credit_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT 20'
  ).bind(auth.user.id).all();

  return jsonResponse({
    creditBalance: auth.user.creditBalance,
    isOwner: auth.user.isOwner,
    ledger: ledger.results || []
  });
}
