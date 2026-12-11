import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA, type ManifestOptions} from 'vite-plugin-pwa';

const pwaManifest = {
  id: '/',
  name: 'Patitas a Casa - Red de Rescate y Adopción',
  short_name: 'Patitas',
  description:
    'Plataforma integral de rescate, adopción responsable, geolocalización de mascotas perdidas y gestión para refugios y adoptantes.',
  lang: 'es-AR',
  dir: 'ltr',
  theme_color: '#C85A32',
  background_color: '#FAF7F2',
  display: 'standalone',
  display_override: ['window-controls-overlay', 'tabbed', 'standalone', 'minimal-ui'],
  tab_strip: {
    home_tab: {
      url: '/',
    },
    new_tab_button: {
      url: '/?tab=mapa',
    },
  },
  orientation: 'portrait-primary',
  start_url: '/',
  scope: '/',
  prefer_related_applications: false,
  launch_handler: {
    client_mode: ['navigate-existing', 'auto'],
  },
  categories: ['lifestyle', 'social', 'utilities'],
  edge_side_panel: {
    preferred_width: 480,
  },
  share_target: {
    action: '/?tab=perdidos',
    method: 'GET',
    params: {
      title: 'share_title',
      text: 'share_text',
      url: 'share_url',
    },
  },
  protocol_handlers: [
    {
      protocol: 'web+patitas',
      url: '/?tab=feed&pet=%s',
    },
  ],
  file_handlers: [
    {
      action: '/?tab=perdidos',
      accept: {
        'image/*': ['.png', '.jpg', '.jpeg', '.webp'],
      },
    },
  ],
  icons: [
    {
      src: '/pwa-192x192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/pwa-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: '/pwa-maskable-192x192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'maskable',
    },
    {
      src: '/pwa-maskable-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
  screenshots: [
    {
      src: '/screenshot-mobile.png',
      sizes: '540x960',
      type: 'image/png',
      form_factor: 'narrow',
      label: 'Catálogo de adopciones y alertas SOS en Android',
    },
    {
      src: '/screenshot-desktop.png',
      sizes: '1280x720',
      type: 'image/png',
      form_factor: 'wide',
      label: 'Vista de escritorio con mapa de refugios y Patitas AI',
    },
  ],
  shortcuts: [
    {
      name: 'Explorar Adopciones',
      short_name: 'Explorar',
      description: 'Ver perros y gatos disponibles para adopción',
      url: '/?tab=feed',
      icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
    },
    {
      name: 'Mapa de Refugios',
      short_name: 'Mapa',
      description: 'Buscar refugios y mascotas cercanas en el mapa',
      url: '/?tab=mapa',
      icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
    },
    {
      name: 'SOS Mascotas Perdidas',
      short_name: 'SOS',
      description: 'Consultar o publicar alertas de mascotas perdidas',
      url: '/?tab=perdidos',
      icons: [{src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png'}],
    },
  ],
} as Partial<ManifestOptions>;

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        injectRegister: 'inline',
        manifestFilename: 'manifest.json',
        includeAssets: [],
        manifest: pwaManifest,
        injectManifest: {
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          globPatterns: [
            '**/*.{js,css,html,ico,svg,jpg,jpeg,woff,woff2}',
            'pwa-*.png',
            'apple-touch-icon.png',
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
