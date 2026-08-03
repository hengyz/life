import { requireAdmin } from '../../../../_shared/auth';
import { mapTripExpense } from '../../../../_shared/trip';
import { errorResponse, handleOptions, jsonResponse } from '../../../../_shared/response';
import type { Env } from '../../../../_shared/types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, params } = context;
  const id = parseInt(params.id as string, 10);

  if (request.method === 'OPTIONS') return handleOptions();
  if (Number.isNaN(id)) return errorResponse('Invalid id', 400);

  const authError = await requireAdmin(request, env);
  if (authError) return authError;

  if (request.method === 'PUT') {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON body', 400);
    }

    const existing = await env.DB
      .prepare('SELECT * FROM trip_expenses WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!existing) return errorResponse('Expense not found', 404);

    await env.DB
      .prepare(
        `UPDATE trip_expenses
         SET category = ?, name = ?, amount = ?, expense_date = ?,
             notes = ?, sort_order = ?, updated_at = datetime('now')
         WHERE id = ?`,
      )
      .bind(
        body.category ?? existing.category,
        body.name ?? existing.name,
        body.amount !== undefined ? Number(body.amount) : existing.amount,
        body.expense_date ?? existing.expense_date,
        body.notes ?? existing.notes,
        body.sort_order !== undefined ? body.sort_order : existing.sort_order,
        id,
      )
      .run();

    const row = await env.DB
      .prepare('SELECT * FROM trip_expenses WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();

    return jsonResponse(mapTripExpense(row!));
  }

  if (request.method === 'DELETE') {
    const result = await env.DB.prepare('DELETE FROM trip_expenses WHERE id = ?').bind(id).run();
    if (!result.meta.changes) return errorResponse('Expense not found', 404);
    return jsonResponse({ success: true });
  }

  return errorResponse('Method not allowed', 405);
};
