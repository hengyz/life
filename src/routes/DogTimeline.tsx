import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/Button';
import { Timeline } from '../components/Timeline';
import { fetchTimeline } from '../lib/api';
import type { TimelineNode } from '../lib/types';

export function DogTimeline() {
  const [nodes, setNodes] = useState<TimelineNode[]>([]);
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [tag, setTag] = useState<string | null>(null);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadTimeline = useCallback(
    async (reset = false, currentCursor?: string | null) => {
      if (reset) setLoading(true);
      else setLoadingMore(true);

      try {
        const data = await fetchTimeline({
          order,
          limit: 20,
          tag: tag || undefined,
          cursor: reset ? undefined : currentCursor || undefined,
        });

        setNodes((prev) => (reset ? data.nodes : [...prev, ...data.nodes]));
        setAvailableTags((prev) =>
          Array.from(new Set([...prev, ...data.nodes.flatMap((node) => node.tags)])),
        );
        setCursor(data.nextCursor);
        setHasMore(data.hasMore);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [order, tag],
  );

  useEffect(() => {
    setCursor(null);
    setNodes([]);
    loadTimeline(true);
  }, [order, tag, loadTimeline]);

  function toggleOrder() {
    setOrder((current) => (current === 'desc' ? 'asc' : 'desc'));
  }

  const groups = useMemo(() => {
    const byYear = new Map<string, TimelineNode[]>();
    for (const node of nodes) {
      const year = node.event_date.slice(0, 4) || '未知';
      const list = byYear.get(year) || [];
      list.push(node);
      byYear.set(year, list);
    }
    return Array.from(byYear, ([year, items]) => ({ year, items }));
  }, [nodes]);

  if (loading) {
    return (
      <div className="page-container flex min-h-dvh items-center justify-center">
        <p className="text-ink/40">加载中...</p>
      </div>
    );
  }

  return (
    <div className="page-container min-h-dvh">
      <div className="mb-6 flex items-center justify-between">
        <Link to="/dog" className="text-sm text-warm-600">
          ← 返回
        </Link>
        <Button variant="secondary" size="sm" onClick={toggleOrder}>
          {order === 'desc' ? '最新在前' : '最早在前'}
        </Button>
      </div>

      <h1 className="mb-4 text-2xl font-bold text-ink">成长时间轴</h1>

      {availableTags.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTag(null)}
            className={`rounded-full px-3 py-1 text-sm transition-colors ${
              tag === null
                ? 'bg-warm-600 text-white'
                : 'bg-warm-50 text-warm-700 hover:bg-warm-100'
            }`}
          >
            全部
          </button>
          {availableTags.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTag(item)}
              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                tag === item
                  ? 'bg-warm-600 text-white'
                  : 'bg-warm-50 text-warm-700 hover:bg-warm-100'
              }`}
            >
              #{item}
            </button>
          ))}
        </div>
      )}

      {nodes.length === 0 ? (
        <Timeline nodes={[]} />
      ) : (
        groups.map((group) => (
          <section key={group.year} className="mb-8">
            <h2 className="mb-3 text-lg font-semibold text-ink">{group.year} 年</h2>
            <Timeline nodes={group.items} />
          </section>
        ))
      )}

      {hasMore && (
        <div className="mt-4 text-center">
          <Button
            variant="secondary"
            onClick={() => loadTimeline(false, cursor)}
            disabled={loadingMore}
          >
            {loadingMore ? '加载中...' : '加载更多'}
          </Button>
        </div>
      )}
    </div>
  );
}
