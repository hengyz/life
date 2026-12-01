import { errorResponse, handleOptions, jsonResponse } from '../../_shared/response';
import type { Env } from '../../_shared/types';

interface AnniversaryNode {
  id: number;
  title: string;
  event_date: string;
  thumb_url: string;
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  if (request.method === 'OPTIONS') return handleOptions();
  if (request.method !== 'GET') return errorResponse('Method not allowed', 405);

  const url = new URL(request.url);
  const requestedDate = url.searchParams.get('date');
  const today =
    requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
      ? requestedDate
      : new Date().toISOString().slice(0, 10);

  const { results } = await env.DB.prepare(
    `SELECT n.id, n.title, n.event_date,
       COALESCE(
         (SELECT m.thumbnail_url FROM timeline_media m
          WHERE m.node_id = n.id AND m.type = 'image'
          ORDER BY m.sort_order ASC, m.id ASC LIMIT 1),
         n.cover_url, ''
       ) AS thumb_url
     FROM timeline_nodes n
     WHERE n.visibility = 'public'
       AND substr(n.event_date, 6) = ?
       AND n.event_date < ?
     ORDER BY n.event_date DESC
     LIMIT 5`,
  )
    .bind(today.slice(5), today)
    .all<AnniversaryNode>();

  return jsonResponse({ nodes: results || [] });
};
