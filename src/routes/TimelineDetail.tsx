import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lightbox } from '../components/Lightbox';
import { MediaGrid } from '../components/MediaGrid';
import { fetchTimelineNode } from '../lib/api';
import { formatDate } from '../lib/date';
import { setPageMeta } from '../lib/meta';
import type { TimelineNode } from '../lib/types';

export function TimelineDetail() {
  const { id } = useParams<{ id: string }>();
  const [node, setNode] = useState<TimelineNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [heroIndex, setHeroIndex] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchTimelineNode(parseInt(id, 10))
      .then(setNode)
      .catch((err) => setError(err.message || '加载失败'))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!node) return;
    const image = node.media?.find((m) => m.type === 'image')?.url || node.cover_url;
    setPageMeta({
      title: `${node.title} · 光影生活`,
      description:
        node.content?.slice(0, 100) || `${formatDate(node.event_date)} 的成长记录`,
      image,
    });
    return () => setPageMeta({ title: '光影生活', description: '记录光影里的每一天' });
  }, [node]);

  useEffect(() => {
    setHeroIndex(null);
  }, [id]);

  if (loading) {
    return (
      <div className="page-container flex min-h-dvh items-center justify-center">
        <p className="text-ink/40">加载中...</p>
      </div>
    );
  }

  if (error || !node) {
    return (
      <div className="page-container min-h-dvh">
        <Link to="/dog/timeline" className="text-sm text-warm-600">
          ← 返回时间轴
        </Link>
        <p className="mt-8 text-center text-ink/50">{error || '记录不存在'}</p>
      </div>
    );
  }

  const images = node.media?.filter((m) => m.type === 'image') || [];
  const heroFromMedia = images.length > 0;
  const heroUrl = heroFromMedia ? images[0].url : node.cover_url;
  const lightboxImages = heroFromMedia
    ? images.map((m) => ({ url: m.url, caption: m.caption }))
    : node.cover_url
      ? [{ url: node.cover_url }]
      : [];
  const gridMedia = heroFromMedia ? (node.media || []).slice(1) : node.media;

  return (
    <div className="page-container min-h-dvh">
      <Link to="/dog/timeline" className="mb-6 inline-block text-sm text-warm-600">
        ← 返回时间轴
      </Link>

      <article className="overflow-hidden rounded-2xl bg-white shadow-card">
        {heroUrl && (
          <button type="button" className="block w-full" onClick={() => setHeroIndex(0)}>
            <img src={heroUrl} alt={node.title} className="h-48 w-full object-cover" />
          </button>
        )}

        <div className="p-5">
          <time className="text-sm font-medium text-warm-600">
            {formatDate(node.event_date)}
          </time>
          <h1 className="mt-2 text-2xl font-bold text-ink">{node.title}</h1>

          {node.location && (
            <p className="mt-2 text-sm text-ink/50">📍 {node.location}</p>
          )}

          {node.content && (
            <p className="mt-4 whitespace-pre-wrap text-base leading-relaxed text-ink/80">
              {node.content}
            </p>
          )}

          {node.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {node.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-warm-50 px-3 py-1 text-sm text-warm-700"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {gridMedia && gridMedia.length > 0 && (
            <div className="mt-6">
              <MediaGrid media={gridMedia} />
            </div>
          )}
        </div>
      </article>

      {(node.prev || node.next) && (
        <nav className="mt-6 flex justify-between gap-4 text-sm">
          {node.prev ? (
            <Link to={`/dog/timeline/${node.prev.id}`} className="text-warm-600">
              ← 更新：{node.prev.title}
            </Link>
          ) : (
            <span />
          )}
          {node.next ? (
            <Link
              to={`/dog/timeline/${node.next.id}`}
              className="text-right text-warm-600"
            >
              更早：{node.next.title} →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}

      <Lightbox images={lightboxImages} index={heroIndex} onIndexChange={setHeroIndex} />
    </div>
  );
}
