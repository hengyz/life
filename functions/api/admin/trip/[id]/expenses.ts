import { requireAdmin } from '../../../../_shared/auth';
import {
  getExpensesForTrip,
  getTripById,
  mapTripExpense,
  summarizeExpenses,
} from '../../../../_shared/trip';
import { errorResponse, handleOptions, jsonResponse } from '../../../../_shared/response';
import type { Env } from '../../../../_shared/types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, params } = context;
  const tripId = parseInt(params.id as string, 10);

  if (request.method === 'OPTIONS') return handleOptions();
  if (Number.isNaN(tripId)) return errorResponse('Invalid id', 400);

  const authError = await requireAdmin(request, env);
  if (authError) return authError;

  if (request.method === 'GET') {
    const trip = await getTripById(env.DB, tripId, false);
    if (!trip) return errorResponse('Trip not found', 404);
    const items = await getExpensesForTrip(env.DB, tripId);
    return jsonResponse({ trip, items, summary: summarizeExpenses(items) });
  }

  if (request.method === 'POST') {
    const trip = await getTripById(env.DB, tripId, false);
    if (!trip) return errorResponse('Trip not found', 404);

    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON body', 400);
    }

    if (!body.name) return errorResponse('name is required', 400);

    const result = await env.DB
      .prepare(
        `INSERT INTO trip_expenses
          (trip_id, category, name, amount, expense_date, notes, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        tripId,
        body.category ?? '',
        body.name,
        Number(body.amount) || 0,
        body.expense_date ?? '',
        body.notes ?? '',
        typeof body.sort_order === 'number' ? body.sort_order : 0,
      )
      .run();

    const row = await env.DB
      .prepare('SELECT * FROM trip_expenses WHERE id = ?')
      .bind(result.meta.last_row_id)
      .first<Record<string, unknown>>();

    return jsonResponse(mapTripExpense(row!), 201);
  }

  return errorResponse('Method not allowed', 405);
};
