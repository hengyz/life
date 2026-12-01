import { getMediaForNodes, mapNode } from '../_shared/db';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/response';
import type { Env, TimelineNode } from '../_shared/types';

interface TimelineCursor {
  eventDate: string;
  sortOrder: number;
  id: number;
}

/**
 * Cursor is `event_date|sort_order|id` so nodes sharing a date are neither
 * skipped nor repeated. A bare date is still accepted from older links.
 */
function parseCursor(raw: string, order: 'ASC' | 'DESC'): TimelineCursor | null {
  const parts = raw.split('|');
  if (parts.length === 1) {
    // Legacy date-only cursor: exclude the whole last date, as before.
    const bound = order === 'ASC' ? Number.MAX_SAFE_INTEGER : -Number.MAX_SAFE_INTEGER;
    return { eventDate: parts[0], sortOrder: bound, id: bound };
  }
  if (parts.length !== 3) return null;

  const [eventDate, sortOrderRaw, idRaw] = parts;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) return null;

  const sortOrder = Number(sortOrderRaw);
  const id = Number(idRaw);
  if (!Number.isFinite(sortOrder) || !Number.isFinite(id)) return null;

  return { eventDate, sortOrder, id };
}

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (request.method === 'OPTIONS') return handleOptions();
  if (request.method !== 'GET') return errorResponse('Method not allowed', 405);

  const url = new URL(request.url);
  const order = url.searchParams.get('order') === 'asc' ? 'ASC' : 'DESC';
  const requestedLimit = parseInt(url.searchParams.get('limit') || '20', 10);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), 100)
    : 20;
  const rawCursor = url.searchParams.get('cursor');

  let query = `
    SELECT * FROM timeline_nodes
    WHERE visibility = 'public'
  `;
  const params: (string | number)[] = [];

  const tag = url.searchParams.get('tag');
  if (tag) {
    query += `
      AND EXISTS (
        SELECT 1 FROM json_each(timeline_nodes.tags) WHERE value = ?
      )
    `;
    params.push(tag);
  }

  if (rawCursor) {
    const cursor = parseCursor(rawCursor, order);
    if (!cursor) return errorResponse('Invalid cursor', 400);

    const comparator = order === 'DESC' ? '<' : '>';
    query += `
      AND (
        event_date ${comparator} ?
        OR (event_date = ? AND sort_order ${comparator} ?)
        OR (event_date = ? AND sort_order = ? AND id ${comparator} ?)
      )
    `;
    params.push(
      cursor.eventDate,
      cursor.eventDate,
      cursor.sortOrder,
      cursor.eventDate,
      cursor.sortOrder,
      cursor.id,
    );
  }

  query += ` ORDER BY event_date ${order}, sort_order ${order}, id ${order} LIMIT ?`;
  params.push(limit + 1);

  const stmt = env.DB.prepare(query);
  const { results } = await stmt.bind(...params).all<Record<string, unknown>>();

  const rows = results || [];
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const nodeIds = pageRows.map((r) => r.id as number);
  const mediaMap = await getMediaForNodes(env.DB, nodeIds);

  const nodes: TimelineNode[] = pageRows.map((row) =>
    mapNode(row, mediaMap.get(row.id as number) || []),
  );

  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow
      ? `${lastRow.event_date}|${lastRow.sort_order}|${lastRow.id}`
      : null;

  return jsonResponse({
    nodes,
    nextCursor,
    hasMore,
  });
};
