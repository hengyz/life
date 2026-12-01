import { useState } from 'react';
import type { TimelineMedia } from '../lib/types';
import { Lightbox } from './Lightbox';
import { VideoPlayer } from './VideoPlayer';

interface MediaGridProps {
  media: TimelineMedia[];
  compact?: boolean;
}

export function MediaGrid({ media, compact }: MediaGridProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  if (!media.length) return null;

  const images = media.filter((m) => m.type === 'image');
  const videos = media.filter((m) => m.type === 'video');

  const gridClass = compact
    ? 'grid grid-cols-3 gap-1.5'
    : images.length === 1
      ? 'grid grid-cols-1'
      : images.length === 2
        ? 'grid grid-cols-2 gap-2'
        : 'grid grid-cols-3 gap-2';

  return (
    <div className="space-y-3">
      {images.length > 0 && (
        <div className={gridClass}>
          {images.map((img, index) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setPreviewIndex(index)}
              className="group relative aspect-square overflow-hidden rounded-xl bg-warm-100"
            >
              <img
                src={img.thumbnail_url || img.url}
                alt={img.caption || ''}
                className="h-full w-full object-cover transition-transform group-hover:scale-105"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}

      {videos.map((vid) => (
        <VideoPlayer
          key={vid.id}
          src={vid.url}
          poster={vid.thumbnail_url || undefined}
          caption={vid.caption || undefined}
        />
      ))}

      <Lightbox
        images={images.map((img) => ({ url: img.url, caption: img.caption }))}
        index={previewIndex}
        onIndexChange={setPreviewIndex}
      />
    </div>
  );
}
