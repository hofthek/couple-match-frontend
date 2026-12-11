import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

const BG = '#0b0712'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // Nouvelle version : le service worker se met à jour en arrière-plan et
      // s'applique à la prochaine ouverture, sans recharger une page en cours
      // (un questionnaire à moitié rempli ne doit pas être perdu).
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['favicon.ico', 'icon.svg', 'apple-touch-icon-180x180.png', 'notification-badge.png'],
      manifest: {
        id: '/app',
        name: 'CoupleMatch – Compatibilité de couple',
        short_name: 'CoupleMatch',
        description: 'Testez votre compatibilité à deux, chaque jour, avec un coach pour avancer ensemble.',
        lang: 'fr',
        dir: 'ltr',
        start_url: '/app',
        scope: '/',
        display: 'standalone',
        background_color: BG,
        theme_color: BG,
        categories: ['lifestyle', 'social'],
        icons: [
          { src: '/pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: '/maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Question du jour', short_name: 'Du jour', url: '/app/daily', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Passer le test', short_name: 'Test', url: '/app/questionnaire', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Coach', short_name: 'Coach', url: '/app/coach', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] },
          { name: 'Historique', short_name: 'Historique', url: '/app/history', icons: [{ src: '/pwa-192x192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // Les écrans de démarrage iOS (40 images) ne servent qu'une fois par appareil :
        // iOS les lit lui-même, inutile de tous les mettre en cache.
        globIgnores: ['splash/apple-splash-*'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        // Réception des notifications push et clic sur une notification (public/push-sw.js).
        importScripts: ['/push-sw.js'],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
