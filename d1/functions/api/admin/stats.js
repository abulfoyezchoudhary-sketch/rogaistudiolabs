import { requireOwner } from '../../_lib/auth.js';
import { jsonResponse } from '../../_lib/security.js';

export async function onRequestGet({ request, env }) {
  const { error } = await requireOwner(request, env);
  if (error) return error;

  const [usersCount, jobsCount, promosCount, ledgerSum, audits] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(credit_balance), 0) AS total_credits FROM users').first(),
    env.DB.prepare('SELECT COUNT(*) AS total FROM generation_jobs').first(),
    env.DB.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(redemption_count), 0) AS redemptions FROM promo_codes').first(),
    env.DB.prepare("SELECT COALESCE(SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END), 0) AS granted, COALESCE(SUM(CASE WHEN amount < 0 THEN -amount ELSE 0 END), 0) AS spent FROM credit_ledger").first(),
    env.DB.prepare('SELECT id, action, target_type, target_id, created_at, metadata FROM audit_logs ORDER BY created_at DESC LIMIT 20').all()
  ]);

  return jsonResponse({
    users: usersCount ? usersCount.total : 0,
    totalBalances: usersCount ? usersCount.total_credits : 0,
    totalGenerations: jobsCount ? jobsCount.total : 0,
    totalPromos: promosCount ? promosCount.total : 0,
    totalRedemptions: promosCount ? promosCount.redemptions : 0,
    creditsGranted: ledgerSum ? ledgerSum.granted : 0,
    creditsSpent: ledgerSum ? ledgerSum.spent : 0,
    recentAuditLogs: audits.results || []
  });
}
