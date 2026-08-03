import {
  getExpensesForTrip,
  getStopsForTrip,
  getTripById,
  summarizeExpenses,
} from '../../_shared/trip';
import { errorResponse, handleOptions, jsonResponse } from '../../_shared/response';
import type { Env } from '../../_shared/types';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, params } = context;

  if (request.method === 'OPTIONS') return handleOptions();
  if (request.method !== 'GET') return errorResponse('Method not allowed', 405);

  const id = parseInt(params.id as string, 10);
  if (Number.isNaN(id)) return errorResponse('Invalid id', 400);

  const trip = await getTripById(env.DB, id, true);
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
};
