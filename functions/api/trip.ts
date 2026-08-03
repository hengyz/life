import {
  getTripSummaries,
  listTrips,
} from '../_shared/trip';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/response';
import type { Env } from '../_shared/types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (request.method === 'OPTIONS') return handleOptions();
  if (request.method !== 'GET') return errorResponse('Method not allowed', 405);

  const trips = await listTrips(env.DB, true);
  const items = await getTripSummaries(env.DB, trips);
  return jsonResponse({ trips: items });
};
