interface PageMeta {
  title: string;
  description?: string;
  image?: string;
}

const DEFAULT_DESCRIPTION = '光影生活 - 记录光影里的每一天';

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

export function setPageMeta({ title, description, image }: PageMeta) {
  const summary = description || DEFAULT_DESCRIPTION;
  document.title = title;
  setMeta('name', 'description', summary);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', summary);
  if (image) setMeta('property', 'og:image', image);
}
