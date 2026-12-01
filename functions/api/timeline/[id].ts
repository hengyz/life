import { getNodeById } from '../../_shared/db';
import { errorResponse, handleOptions, jsonResponse } from '../../_shared/response';
import type { Env } from '../../_shared/types';

interface Neighbor {
  id: number;
  title: string;
  event_date: string;
}

interface NodePosition {
  event_date: string;
  sort_order: number;
  id: number;
}

/** Find the closest public node before/after the given position. */
async function findNeighbor(
  db: D1Database,
  node: NodePosition,
  comparator: '>' | '<',
  order: 'ASC' | 'DESC',
): Promise<Neighbor | null> {
  return db
    .prepare(
      `SELECT id, title, event_date FROM timeline_nodes
       WHERE visibility = 'public'
         AND (
           event_date ${comparator} ?
           OR (event_date = ? AND sort_order ${comparator} ?)
           OR (event_date = ? AND sort_order = ? AND id ${comparator} ?)
         )
       ORDER BY event_date ${order}, sort_order ${order}, id ${order}
       LIMIT 1`,
    )
    .bind(
      node.event_date,
      node.event_date,
      node.sort_order,
      node.event_date,
      node.sort_order,
      node.id,
    )
    .first<Neighbor>();
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env, params } = context;

  if (request.method === 'OPTIONS') return handleOptions();
  if (request.method !== 'GET') return errorResponse('Method not allowed', 405);

  const id = parseInt(params.id as string, 10);
  if (isNaN(id)) return errorResponse('Invalid id', 400);

  const node = await getNodeById(env.DB, id, true);
  if (!node) return errorResponse('Node not found', 404);

  const [prev, next] = await Promise.all([
    findNeighbor(env.DB, node, '>', 'ASC'),
    findNeighbor(env.DB, node, '<', 'DESC'),
  ]);

  return jsonResponse({ ...node, prev, next });
};
