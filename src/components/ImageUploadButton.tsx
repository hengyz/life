import { useRef, useState } from 'react';
import {
  adminUploadImage,
  ApiError,
  type UploadFolder,
  type UploadImageResult,
} from '../lib/api';
import { createGalleryImage, createImageThumbnail } from '../lib/image';
import {
  MAX_PHOTO_UPLOAD_BYTES,
  MAX_PHOTO_UPLOAD_MB,
} from '../../upload.config';
import { Button } from './Button';

interface ImageUploadButtonProps {
  folder: UploadFolder;
  onUploaded?: (result: UploadImageResult) => void;
  onBatchUploaded?: (results: UploadImageResult[]) => void;
  multiple?: boolean;
  disabled?: boolean;
  label?: string;
  size?: 'sm' | 'md';
}

export function ImageUploadButton({
  folder,
  onUploaded,
  onBatchUploaded,
  multiple = false,
  disabled,
  label = '上传图片',
  size = 'sm',
}: ImageUploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;

    setError('');
    setSuccess('');

    const list = Array.from(files);
    const oversized = list.find((file) => file.size > MAX_PHOTO_UPLOAD_BYTES);
    if (oversized) {
      setError(`「${oversized.name}」超过单张 ${MAX_PHOTO_UPLOAD_MB}MB 限制`);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    const totalBytes = Math.max(
      1,
      list.reduce((sum, file) => sum + file.size, 0),
    );
    let completedBytes = 0;

    setUploading(true);
    setProgress(0);

    const uploaded: UploadImageResult[] = [];
    let failed = 0;

    try {
      for (const [index, file] of list.entries()) {
        const labelIndex = `${index + 1}/${list.length}`;
        setStatus(`正在优化第 ${labelIndex} 张主图…`);

        let galleryImage: File;
        try {
          galleryImage = await createGalleryImage(file);
        } catch {
          failed += 1;
          if (!multiple) {
            throw new Error(
              `「${file.name}」无法优化主图，请转换为 JPG、PNG、WebP 后再上传`,
            );
          }
          continue;
        }

        setStatus(`正在生成第 ${labelIndex} 张缩略图…`);
        let thumbnail: File;
        try {
          thumbnail = await createImageThumbnail(galleryImage);
        } catch {
          failed += 1;
          if (!multiple) {
            throw new Error(
              `「${file.name}」无法生成缩略图，请转换为 JPG、PNG、WebP 后再上传`,
            );
          }
          continue;
        }

        setStatus(`正在上传第 ${labelIndex} 张：${file.name}`);
        try {
          const result = await adminUploadImage(galleryImage, folder, {
            thumbnail,
            capturedAt: new Date(file.lastModified).toISOString(),
            onProgress: (loaded, total) => {
              const currentBytes = total > 0 ? (loaded / total) * file.size : loaded;
              setProgress(
                Math.min(
                  100,
                  Math.round(((completedBytes + currentBytes) / totalBytes) * 100),
                ),
              );
              if (loaded >= total) {
                setStatus(`正在处理第 ${labelIndex} 张图片…`);
              }
            },
          });
          uploaded.push(result);
          if (!multiple) onUploaded?.(result);
        } catch (err) {
          failed += 1;
          if (!multiple) {
            throw err instanceof ApiError || err instanceof Error
              ? err
              : new Error('上传失败');
          }
        }

        completedBytes += file.size;
        setProgress(Math.round((completedBytes / totalBytes) * 100));
      }

      if (multiple) {
        onBatchUploaded?.(uploaded);
        if (uploaded.length === 0 && failed > 0) {
          throw new Error('全部上传失败');
        }
        setSuccess(
          failed > 0
            ? `成功上传 ${uploaded.length} 张，${failed} 张失败`
            : `成功上传 ${uploaded.length} 张`,
        );
      } else if (uploaded.length > 0) {
        setSuccess('上传成功');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '上传失败');
    } finally {
      setUploading(false);
      setStatus('');
      setProgress(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={multiple}
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <Button
        type="button"
        variant="secondary"
        size={size}
        disabled={disabled || uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? '上传中...' : label}
      </Button>
      <p className="mt-1 text-xs text-ink/40">
        支持 JPG/PNG/WebP，单张最大 {MAX_PHOTO_UPLOAD_MB}MB
        {multiple ? '，可多选' : ''}
        。上传时会压缩主图至最长边 1600px，并生成约 480px 缩略图；原图不会保存。
      </p>
      {uploading && progress !== null && (
        <div className="mt-2 space-y-1.5" aria-live="polite">
          <div className="h-2 overflow-hidden rounded-full bg-warm-100">
            <div
              className="h-full rounded-full bg-warm-500 transition-[width] duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-ink/50">
            {status} · {progress}%
          </p>
        </div>
      )}
      {success && <p className="mt-1 text-xs text-green-600">{success}</p>}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
