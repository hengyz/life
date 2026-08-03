import { requireAdmin } from '../../../_shared/auth';
import {
  getExpensesForTrip,
  getStopsForTrip,
  getTripById,
  mapTrip,
  normalizeTripStatus,
  normalizeVisibility,
  serializeRegions,
  summarizeExpenses,
} from '../../../_shared/trip';
import { errorResponse, handleOptions, jsonResponse } from '../../../_shared/response';
import type { Env } from '../../../_shared/types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, params } = context;
  const id = parseInt(params.id as string, 10);

  if (request.method === 'OPTIONS') return handleOptions();
  if (Number.isNaN(id)) return errorResponse('Invalid id', 400);

  const authError = await requireAdmin(request, env);
  if (authError) return authError;

  if (request.method === 'GET') {
    const trip = await getTripById(env.DB, id, false);
    if (!trip) return errorResponse('Trip not found', 404);

    const [stops, expenses] = await Promise.all([
      getStopsForTrip(env.DB, id),
      getExpensesForTrip(env.DB, id),
    ]);

    return jsonResponse({
      trip,
      stop_count: stops.length,
      expense_summary: summarizeExpenses(expenses),
    });
  }

  if (request.method === 'PUT') {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON body', 400);
    }

    const existing = await env.DB
      .prepare('SELECT * FROM trips WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!existing) return errorResponse('Trip not found', 404);

    const status = normalizeTripStatus(body.status, normalizeTripStatus(existing.status));
    const visibility = normalizeVisibility(
      body.visibility,
      normalizeVisibility(existing.visibility),
    );

    await env.DB
      .prepare(
        `UPDATE trips
         SET title = ?, description = ?, cover_url = ?, start_date = ?, end_date = ?,
             regions = ?, status = ?, visibility = ?, sort_order = ?,
             updated_at = datetime('now')
         WHERE id = ?`,
      )
      .bind(
        body.title ?? existing.title,
        body.description ?? existing.description,
        body.cover_url ?? existing.cover_url,
        body.start_date ?? existing.start_date,
        body.end_date ?? existing.end_date,
        body.regions !== undefined
          ? serializeRegions(body.regions)
          : (existing.regions as string),
        status,
        visibility,
        body.sort_order !== undefined ? body.sort_order : existing.sort_order,
        id,
      )
      .run();

    const row = await env.DB
      .prepare('SELECT * FROM trips WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();

    return jsonResponse(mapTrip(row!));
  }

  if (request.method === 'DELETE') {
    const result = await env.DB.prepare('DELETE FROM trips WHERE id = ?').bind(id).run();
    if (!result.meta.changes) return errorResponse('Trip not found', 404);
    return jsonResponse({ success: true });
  }

  return errorResponse('Method not allowed', 405);
};
