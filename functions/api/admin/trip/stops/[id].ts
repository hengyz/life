import { requireAdmin } from '../../../../_shared/auth';
import { mapTripStop } from '../../../../_shared/trip';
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
      .prepare('SELECT * FROM trip_stops WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (!existing) return errorResponse('Stop not found', 404);

    await env.DB
      .prepare(
        `UPDATE trip_stops
         SET day_number = ?, stop_date = ?, location = ?, lodging = ?,
             mileage_note = ?, notes = ?, sort_order = ?, updated_at = datetime('now')
         WHERE id = ?`,
      )
      .bind(
        body.day_number !== undefined ? Number(body.day_number) || 1 : existing.day_number,
        body.stop_date ?? existing.stop_date,
        body.location ?? existing.location,
        body.lodging ?? existing.lodging,
        body.mileage_note ?? existing.mileage_note,
        body.notes ?? existing.notes,
        body.sort_order !== undefined ? body.sort_order : existing.sort_order,
        id,
      )
      .run();

    const row = await env.DB
      .prepare('SELECT * FROM trip_stops WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();

    return jsonResponse(mapTripStop(row!));
  }

  if (request.method === 'DELETE') {
    const result = await env.DB.prepare('DELETE FROM trip_stops WHERE id = ?').bind(id).run();
    if (!result.meta.changes) return errorResponse('Stop not found', 404);
    return jsonResponse({ success: true });
  }

  return errorResponse('Method not allowed', 405);
};
