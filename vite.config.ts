import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const DAY = 60 * 60 * 24;

// Mirrors the /tmdb-img route in vercel.json so the image fallback also works in dev and preview
const tmdbImageProxy = {
  '/tmdb-img': {
    target: 'https://image.tmdb.org',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/tmdb-img/, '/t/p'),
  },
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'JoyFlix',
        short_name: 'JoyFlix',
        description: 'Browse movies and TV shows, keep a list, and pick up where you left off.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#1A1322',
        theme_color: '#1A1322',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/tmdb-img\//],
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // TMDB data: show fresh results online, last-seen results offline
            urlPattern: /^https:\/\/api\.themoviedb\.org\//,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'tmdb-api',
              networkTimeoutSeconds: 4,
              expiration: { maxEntries: 400, maxAgeSeconds: 7 * DAY },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Posters and backdrops never change for a given path
            urlPattern: /^https:\/\/image\.tmdb\.org\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tmdb-images',
              expiration: { maxEntries: 300, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true },
              // Images are requested without CORS: TMDB only sends Access-Control-Allow-Origin when an
              // Origin header is present and omits Vary: Origin, so a CORS <img> breaks whenever the
              // browser already holds a non-CORS copy. Opaque (status 0) responses must be cacheable.
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Same images relayed through our own origin when the CDN is unreachable
            urlPattern: /\/tmdb-img\//,
            handler: 'CacheFirst',
            options: {
              cacheName: 'tmdb-images-relay',
              expiration: { maxEntries: 300, maxAgeSeconds: 30 * DAY, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 365 * DAY },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    proxy: tmdbImageProxy,
  },
  preview: {
    proxy: tmdbImageProxy,
  },
  envPrefix: ['VITE_', 'TAURI_'],
  build: {
    target: 'esnext',
    outDir: 'dist',
  },
});
