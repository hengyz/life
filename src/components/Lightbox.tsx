import { useEffect, useRef } from 'react';

export interface LightboxImage {
  url: string;
  caption?: string;
}

interface LightboxProps {
  images: LightboxImage[];
  index: number | null;
  onIndexChange: (index: number | null) => void;
}

export function Lightbox({ images, index, onIndexChange }: LightboxProps) {
  const touchStartX = useRef<number | null>(null);
  const total = images.length;

  useEffect(() => {
    if (index === null || total === 0) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onIndexChange(null);
      if (event.key === 'ArrowLeft') onIndexChange((index! - 1 + total) % total);
      if (event.key === 'ArrowRight') onIndexChange((index! + 1) % total);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [index, total, onIndexChange]);

  if (index === null || total === 0) return null;

  const current = images[index];

  function move(delta: number) {
    onIndexChange((index! + delta + total) % total);
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4"
      onClick={() => onIndexChange(null)}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        const start = touchStartX.current;
        touchStartX.current = null;
        if (start === null) return;
        const delta = event.changedTouches[0].clientX - start;
        if (Math.abs(delta) > 40) move(delta < 0 ? 1 : -1);
      }}
    >
      <img
        src={current.url}
        alt={current.caption || '图片预览'}
        className="max-h-full max-w-full rounded-lg object-contain"
        onClick={(event) => event.stopPropagation()}
      />

      <button
        type="button"
        aria-label="关闭预览"
        className="absolute right-4 top-4 rounded-full bg-white/20 px-3 py-1 text-sm text-white"
        onClick={() => onIndexChange(null)}
      >
        关闭
      </button>

      {total > 1 && (
        <div className="absolute inset-x-0 bottom-6 flex items-center justify-center gap-6">
          <button
            type="button"
            aria-label="上一张"
            className="rounded-full bg-white/20 px-4 py-2 text-lg text-white"
            onClick={(event) => {
              event.stopPropagation();
              move(-1);
            }}
          >
            ←
          </button>
          <span className="text-sm text-white/80">
            {index + 1} / {total}
          </span>
          <button
            type="button"
            aria-label="下一张"
            className="rounded-full bg-white/20 px-4 py-2 text-lg text-white"
            onClick={(event) => {
              event.stopPropagation();
              move(1);
            }}
          >
            →
          </button>
        </div>
      )}

      {current.caption && (
        <p className="absolute bottom-20 left-0 right-0 text-center text-sm text-white/80">
          {current.caption}
        </p>
      )}
    </div>
  );
}
