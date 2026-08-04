const THUMBNAIL_MAX_EDGE = 480;
const THUMBNAIL_QUALITY = 0.82;
const GALLERY_MAX_EDGE = 1600;
const GALLERY_QUALITY = 0.8;

function imageFileName(
  name: string,
  suffix: 'thumb' | 'gallery',
  extension: 'webp' | 'jpg',
): string {
  const lastDot = name.lastIndexOf('.');
  const base = lastDot > 0 ? name.slice(0, lastDot) : name;
  return `${base}_${suffix}.${extension}`;
}

async function loadImage(file: File): Promise<HTMLImageElement> {
  const objectUrl = URL.createObjectURL(file);

  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('图片无法解码'));
      image.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: 'image/webp' | 'image/jpeg',
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((result) => resolve(result), type, quality);
  });
}

async function createResizedImage(
  file: File,
  maxEdge: number,
  quality: number,
  suffix: 'thumb' | 'gallery',
): Promise<File> {
  const image = await loadImage(file);
  const scale = Math.min(1, maxEdge / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('浏览器无法生成缩略图');

  context.drawImage(image, 0, 0, width, height);
  const webp = await canvasToBlob(canvas, 'image/webp', quality);
  const blob =
    webp?.type === 'image/webp'
      ? webp
      : await canvasToBlob(canvas, 'image/jpeg', quality);
  if (!blob || (blob.type !== 'image/webp' && blob.type !== 'image/jpeg')) {
    throw new Error('浏览器无法生成优化图片');
  }

  const extension = blob.type === 'image/webp' ? 'webp' : 'jpg';
  return new File([blob], imageFileName(file.name, suffix, extension), {
    type: blob.type,
    lastModified: file.lastModified,
  });
}

/** Generate a small thumbnail in the browser, preferring WebP with JPEG fallback. */
export function createImageThumbnail(file: File): Promise<File> {
  return createResizedImage(file, THUMBNAIL_MAX_EDGE, THUMBNAIL_QUALITY, 'thumb');
}

/** Generate the display image before upload (longest edge 1600px). */
export function createGalleryImage(file: File): Promise<File> {
  return createResizedImage(file, GALLERY_MAX_EDGE, GALLERY_QUALITY, 'gallery');
}
