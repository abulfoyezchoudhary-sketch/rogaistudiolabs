import { requireAuth } from '../../_lib/auth.js';
import { jsonResponse, verifySameOrigin } from '../../_lib/security.js';

export async function onRequestPost({ request, env }) {
  if (!verifySameOrigin(request, env)) {
    return jsonResponse({ error: 'Invalid request origin.' }, 403);
  }
  const { auth, error } = await requireAuth(request, env);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const jobId = String(body.jobId || '').trim();
  const outcome = body.outcome === 'completed' ? 'completed' : 'failed';
  if (!jobId) return jsonResponse({ error: 'Missing jobId.' }, 400);

  const nowIso = new Date().toISOString();
  const job = await env.DB.prepare(
    'SELECT id, status, credits_reserved FROM generation_jobs WHERE id = ? AND user_id = ?'
  ).bind(jobId, auth.user.id).first();

  if (!job) return jsonResponse({ error: 'Job not found.' }, 404);
  if (job.status !== 'reserved') {
    const bal = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
    return jsonResponse({ ok: true, status: job.status, creditBalance: bal.credit_balance });
  }

  if (outcome === 'completed') {
    await env.DB.prepare('UPDATE generation_jobs SET status = ?, credits_charged = credits_reserved, completed_at = ? WHERE id = ? AND status = ?')
      .bind('completed', nowIso, jobId, 'reserved')
      .run();
  } else {
    const upd = await env.DB.prepare('UPDATE generation_jobs SET status = ?, completed_at = ? WHERE id = ? AND status = ?')
      .bind('refunded', nowIso, jobId, 'reserved')
      .run();

    if (upd.meta && upd.meta.changes === 1 && job.credits_reserved > 0) {
      await env.DB.batch([
        env.DB.prepare('UPDATE users SET credit_balance = credit_balance + ?, updated_at = ? WHERE id = ?')
          .bind(job.credits_reserved, nowIso, auth.user.id),
        env.DB.prepare(
          `INSERT INTO credit_ledger (id, user_id, transaction_type, amount, balance_after, reference_id, idempotency_key, created_at, description)
           VALUES (?, ?, 'generation_refund', ?, (SELECT credit_balance FROM users WHERE id = ?), ?, ?, ?, ?)`
        ).bind(crypto.randomUUID(), auth.user.id, job.credits_reserved, auth.user.id, jobId, `refund:${jobId}`, nowIso, 'Automatic refund for failed generation')
      ]);
    }
  }

  const bal = await env.DB.prepare('SELECT credit_balance FROM users WHERE id = ?').bind(auth.user.id).first();
  return jsonResponse({ ok: true, status: outcome === 'completed' ? 'completed' : 'refunded', creditBalance: bal.credit_balance });
}
