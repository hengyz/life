import { useState } from 'react';
import type { TimelineMedia } from '../lib/types';
import { Lightbox } from './Lightbox';
import { VideoPlayer } from './VideoPlayer';

interface MediaGridProps {
  media: TimelineMedia[];
  compact?: boolean;
  limit?: number;
}

export function MediaGrid({ media, compact, limit }: MediaGridProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  if (!media.length) return null;

  const images = media.filter((m) => m.type === 'image');
  const videos = media.filter((m) => m.type === 'video');
  const visibleImages = limit ? images.slice(0, limit) : images;
  const hiddenCount = images.length - visibleImages.length;

  const gridClass = compact
    ? 'grid grid-cols-3 gap-1.5'
    : visibleImages.length === 1
      ? 'grid grid-cols-1'
      : visibleImages.length === 2
        ? 'grid grid-cols-2 gap-2'
        : 'grid grid-cols-3 gap-2';

  return (
    <div className="space-y-3">
      {images.length > 0 && (
        <div className={gridClass}>
          {visibleImages.map((img, index) => (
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
              {index === visibleImages.length - 1 && hiddenCount > 0 && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-base font-semibold text-white">
                  +{hiddenCount}
                </span>
              )}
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
