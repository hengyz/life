/** R2 object key for thumbnail sibling, e.g. life/狗狗/foo.jpg → life/狗狗/foo_thumb.webp */
export function buildThumbnailKey(
  originalKey: string,
  extension: 'webp' | 'jpg' = 'webp',
): string {
  const slash = originalKey.lastIndexOf('/');
  const dir = slash >= 0 ? originalKey.slice(0, slash + 1) : '';
  const filename = slash >= 0 ? originalKey.slice(slash + 1) : originalKey;
  const dot = filename.lastIndexOf('.');
  const base = dot >= 0 ? filename.slice(0, dot) : filename;
  return `${dir}${base}_thumb.${extension}`;
}
