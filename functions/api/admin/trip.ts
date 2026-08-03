import { requireAdmin } from '../../_shared/auth';
import {
  getTripSummaries,
  listTrips,
  mapTrip,
  normalizeTripStatus,
  normalizeVisibility,
  serializeRegions,
} from '../../_shared/trip';
import { errorResponse, handleOptions, jsonResponse } from '../../_shared/response';
import type { Env } from '../../_shared/types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (request.method === 'OPTIONS') return handleOptions();

  const authError = await requireAdmin(request, env);
  if (authError) return authError;

  if (request.method === 'GET') {
    const trips = await listTrips(env.DB, false);
    const items = await getTripSummaries(env.DB, trips);
    return jsonResponse({ trips: items });
  }

  if (request.method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = await request.json();
    } catch {
      return errorResponse('Invalid JSON body', 400);
    }

    if (!body.title) return errorResponse('title is required', 400);

    const status = normalizeTripStatus(body.status);
    const visibility = normalizeVisibility(body.visibility);
    const sortOrder = typeof body.sort_order === 'number' ? body.sort_order : 0;

    const result = await env.DB
      .prepare(
        `INSERT INTO trips
          (title, description, cover_url, start_date, end_date, regions, status, visibility, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        body.title,
        body.description ?? '',
        body.cover_url ?? '',
        body.start_date ?? '',
        body.end_date ?? '',
        serializeRegions(body.regions),
        status,
        visibility,
        sortOrder,
      )
      .run();

    const row = await env.DB
      .prepare('SELECT * FROM trips WHERE id = ?')
      .bind(result.meta.last_row_id)
      .first<Record<string, unknown>>();

    return jsonResponse(mapTrip(row!), 201);
  }

  return errorResponse('Method not allowed', 405);
};
