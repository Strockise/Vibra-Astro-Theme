/** Normalizes a pathname so `/about-us`, `/about-us/` and `/about-us/index.html` compare equal. */
const normalize = (p: string) => p.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/+$/, '') || '/';

/** True when `href` points at the page being rendered. */
export function isCurrent(href: string, pathname: string): boolean {
  if (!href.startsWith('/')) return false;
  return normalize(href.split('#')[0]) === normalize(pathname);
}

/** Class list of a navigation link, with the template's `w--current` state on the current page. */
export function linkClass(href: string, pathname: string, base: string): string {
  return isCurrent(href, pathname) ? `${base} w--current` : base;
}

/** `aria-current="page"` for a link that points at the current page. */
export function currentAttrs(href: string, pathname: string) {
  return isCurrent(href, pathname) ? { 'aria-current': 'page' as const } : {};
}
