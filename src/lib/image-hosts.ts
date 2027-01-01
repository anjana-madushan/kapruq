/**
 * Hosts whose product images go through Next's image optimiser (resized, modern formats).
 * Used by next.config.ts (images.remotePatterns) and by ProductImage, so both agree.
 * Kapruka serves images from its own CDN and, for some products, from Shopify's.
 */
export const OPTIMIZED_IMAGE_HOSTS = [
  { hostname: '**.kapruka.com', pathname: '/**' },
  { hostname: 'cdn.shopify.com', pathname: '/s/files/**' },
] as const;

/**
 * Whether `url` matches OPTIMIZED_IMAGE_HOSTS. Images from any other host are shown
 * unoptimised instead, because next/image throws (and breaks the page) for hosts that
 * aren't configured.
 */
export function isOptimizedImageUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;

  return OPTIMIZED_IMAGE_HOSTS.some(({ hostname, pathname }) => {
    const hostOk = hostname.startsWith('**.')
      ? parsed.hostname.endsWith(hostname.slice(2)) // any subdomain
      : parsed.hostname === hostname;
    const pathOk = parsed.pathname.startsWith(pathname.replace(/\*\*$/, ''));
    return hostOk && pathOk;
  });
}
