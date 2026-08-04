import {
  MAX_PHOTO_UPLOAD_BYTES,
} from '../../upload.config';

/** Object key prefix in shared R2 bucket `photos`. */
export const R2_PREFIX = 'life';

/** Subfolders under `life/` for each module. */
export const R2_FOLDERS = {
  dog: '狗狗',
  prep: '备婚',
  trip: '自驾',
} as const;

export type R2Folder = keyof typeof R2_FOLDERS;

export const R2_MAX_IMAGE_SIZE = MAX_PHOTO_UPLOAD_BYTES;

export const R2_ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const R2_THUMBNAIL_TYPES = new Set(['image/webp', 'image/jpeg']);
export const R2_MAX_THUMBNAIL_SIZE = 2 * 1024 * 1024;

export function isR2Folder(value: string): value is R2Folder {
  return value in R2_FOLDERS;
}

export function buildR2Key(folder: R2Folder, relativePath: string): string {
  return `${R2_PREFIX}/${R2_FOLDERS[folder]}/${relativePath}`;
}

export function r2PublicUrl(env: { R2_PUBLIC_URL?: string }, key: string): string | null {
  if (!env.R2_PUBLIC_URL) return null;
  return `${env.R2_PUBLIC_URL.replace(/\/$/, '')}/${key}`;
}

export function extFromImageType(type: string): string {
  const map: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  return map[type] || 'jpg';
}

export function r2KeyFromUrl(url: string, publicBase?: string): string | null {
  if (!publicBase) return null;
  try {
    const base = publicBase.replace(/\/$/, '');
    if (!url.startsWith(base + '/')) return null;
    return url.slice(base.length + 1);
  } catch {
    return null;
  }
}
