import type { MetadataRoute } from 'next';

/** Web app manifest: name, colours and icons used when KapruQ is added to a home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KapruQ — Your Sri Lankan Shopping Concierge',
    short_name: 'KapruQ',
    description: 'AI-powered shopping assistant for Kapruka. Discover, compare, and order with ease.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#10b981',
    icons: [
      // Served from public/ (only convention-named files in app/ are served).
      { src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
