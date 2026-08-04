import { requireAdmin } from '../../../_shared/auth';
import {
  buildUniquePhotoKey,
  formatPhotoFilename,
  resolveCaptureDate,
} from '../../../_shared/photo-date';
import {
  extFromImageType,
  isR2Folder,
  R2_ALLOWED_IMAGE_TYPES,
  R2_MAX_THUMBNAIL_SIZE,
  R2_THUMBNAIL_TYPES,
  r2PublicUrl,
} from '../../../_shared/r2';
import { errorResponse, handleOptions, jsonResponse } from '../../../_shared/response';
import { buildThumbnailKey } from '../../../_shared/thumbnail';
import type { Env } from '../../../_shared/types';
import {
  MAX_PHOTO_UPLOAD_BYTES,
  MAX_PHOTO_UPLOAD_MB,
} from '../../../../upload.config';

export const onRequest: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  if (request.method === 'OPTIONS') return handleOptions();
  if (request.method !== 'POST') return errorResponse('Method not allowed', 405);

  const authError = await requireAdmin(request, env);
  if (authError) return authError;

  if (!env.MEDIA) {
    return errorResponse('R2 未绑定，请在 Pages Functions 中绑定 MEDIA', 503);
  }

  if (!env.R2_PUBLIC_URL) {
    return errorResponse(
      '请先在环境变量中配置 R2_PUBLIC_URL（如 https://photos.guangying.world）',
      503,
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse('无效的上传数据', 400);
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return errorResponse('请选择图片文件', 400);
  }

  if (!R2_ALLOWED_IMAGE_TYPES.has(file.type)) {
    return errorResponse('仅支持 JPG、PNG、WebP 格式', 400);
  }

  if (file.size > MAX_PHOTO_UPLOAD_BYTES) {
    return errorResponse(`图片大小不能超过 ${MAX_PHOTO_UPLOAD_MB}MB`, 400);
  }

  const thumbnail = formData.get('thumbnail');
  if (!(thumbnail instanceof File) || !R2_THUMBNAIL_TYPES.has(thumbnail.type)) {
    return errorResponse('未收到有效缩略图，请重新选择图片后上传', 422);
  }
  if (thumbnail.size > R2_MAX_THUMBNAIL_SIZE) {
    return errorResponse('缩略图文件过大，请先压缩原图后重试', 422);
  }

  const folder = formData.get('folder')?.toString().trim() || '';
  if (!isR2Folder(folder)) {
    return errorResponse('folder 必须是 dog（狗狗）、prep（备婚）或 trip（自驾）', 400);
  }

  const ext = extFromImageType(file.type);
  const capturedAtHint = formData.get('capturedAt')?.toString() || null;

  const buffer = await file.arrayBuffer();
  const thumbnailBuffer = await thumbnail.arrayBuffer();
  const captureDate = resolveCaptureDate(buffer, file.type, capturedAtHint);
  const baseName = formatPhotoFilename(captureDate);
  const key = await buildUniquePhotoKey(env, folder, baseName, ext);

  await env.MEDIA.put(key, buffer, {
    httpMetadata: { contentType: file.type },
  });

  const thumbKey = buildThumbnailKey(
    key,
    thumbnail.type === 'image/webp' ? 'webp' : 'jpg',
  );
  try {
    await env.MEDIA.put(thumbKey, thumbnailBuffer, {
      httpMetadata: { contentType: thumbnail.type },
    });
  } catch {
    await env.MEDIA.delete(key).catch(() => undefined);
    return errorResponse('缩略图保存失败，请稍后重试', 502);
  }

  const url = r2PublicUrl(env, key)!;
  const thumbnailUrl = r2PublicUrl(env, thumbKey)!;

  return jsonResponse({ url, thumbnail_url: thumbnailUrl, key }, 201);
};
