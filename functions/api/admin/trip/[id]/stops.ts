import { requireAdmin } from '../../../../_shared/auth';
import { getStopsForTrip, getTripById, mapTripStop } from '../../../../_shared/trip';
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
    const items = await getStopsForTrip(env.DB, tripId);
    return jsonResponse({ trip, items });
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

    if (!body.location) return errorResponse('location is required', 400);

    const result = await env.DB
      .prepare(
        `INSERT INTO trip_stops
          (trip_id, day_number, stop_date, location, lodging, mileage_note, notes, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        tripId,
        Number(body.day_number) || 1,
        body.stop_date ?? '',
        body.location,
        body.lodging ?? '',
        body.mileage_note ?? '',
        body.notes ?? '',
        typeof body.sort_order === 'number' ? body.sort_order : 0,
      )
      .run();

    const row = await env.DB
      .prepare('SELECT * FROM trip_stops WHERE id = ?')
      .bind(result.meta.last_row_id)
      .first<Record<string, unknown>>();

    return jsonResponse(mapTripStop(row!), 201);
  }

  return errorResponse('Method not allowed', 405);
};
