/**
 * Optimizes remote image URLs (Unsplash and Cloudinary) to serve appropriately
 * sized, modern-format (WebP/AVIF) assets instead of oversized originals.
 */
export function optimizeImageUrl(url: string | undefined | null, width: number, quality = 75): string {
  if (!url) return '';

  // Cloudinary: inject f_auto,q_auto,w_<width>,c_limit after /image/upload/
  if (url.includes('res.cloudinary.com') && url.includes('/image/upload/')) {
    const marker = '/image/upload/';
    const idx = url.indexOf(marker);
    if (idx !== -1) {
      const prefix = url.slice(0, idx + marker.length);
      const rest = url.slice(idx + marker.length);
      // Avoid duplicating if transformations are already present
      if (!rest.startsWith('f_auto') && !rest.startsWith('q_auto') && !rest.startsWith('w_')) {
        return `${prefix}f_auto,q_auto,w_${width},c_limit/${rest}`;
      }
    }
    return url;
  }

  // Unsplash: enforce w, auto=format, fit=crop, and q
  if (url.includes('images.unsplash.com')) {
    try {
      const parsed = new URL(url);
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      parsed.searchParams.set('q', String(quality));
      return parsed.toString();
    } catch {
      return url;
    }
  }

  return url;
}
