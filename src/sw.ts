import { clientsClaim } from 'workbox-core';
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import {
  CacheFirst,
  NetworkOnly,
  StaleWhileRevalidate,
} from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { BackgroundSyncPlugin } from 'workbox-background-sync';

interface PrecacheEntry {
  url: string;
  revision: string | null;
}

interface SWExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SWSyncEvent extends SWExtendableEvent {
  tag: string;
  lastChance: boolean;
}

interface SWPeriodicSyncEvent extends SWExtendableEvent {
  tag: string;
}

interface SWPushEvent extends SWExtendableEvent {
  data?: {
    text(): string;
    json<T = unknown>(): T;
  } | null;
}

interface SWNotificationClickEvent extends SWExtendableEvent {
  notification: {
    data?: { url?: string };
    close(): void;
  };
}

interface SWClient {
  url: string;
  focus(): Promise<SWClient>;
  postMessage(message: unknown): void;
}

interface SWGlobalScope {
  __WB_MANIFEST: Array<PrecacheEntry | string>;
  skipWaiting(): Promise<void>;
  location: Location;
  clients: {
    matchAll(options?: { type?: string; includeUncontrolled?: boolean }): Promise<SWClient[]>;
    openWindow(url: string): Promise<SWClient | null>;
  };
  registration: {
    showNotification(
      title: string,
      options?: {
        body?: string;
        icon?: string;
        badge?: string;
        tag?: string;
        data?: { url?: string };
      }
    ): Promise<void>;
  };
  addEventListener(type: 'install', listener: (event: SWExtendableEvent) => void): void;
  addEventListener(type: 'activate', listener: (event: SWExtendableEvent) => void): void;
  addEventListener(type: 'sync', listener: (event: SWSyncEvent) => void): void;
  addEventListener(type: 'periodicsync', listener: (event: SWPeriodicSyncEvent) => void): void;
  addEventListener(type: 'push', listener: (event: SWPushEvent) => void): void;
  addEventListener(type: 'notificationclick', listener: (event: SWNotificationClickEvent) => void): void;
}

declare global {
  interface Window {
    __WB_MANIFEST: Array<PrecacheEntry | string>;
  }
}

// Immediate activation & client control
(self as unknown as SWGlobalScope).skipWaiting();
clientsClaim();

// Precache static app shell and assets injected by VitePWA
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// SPA navigation fallback (excluding backend API and Firebase auth helper routes)
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//, /^\/__\//],
  })
);

// Background Sync queue for offline POST mutations
const bgSyncPlugin = new BackgroundSyncPlugin('patitas-offline-sync', {
  maxRetentionTime: 24 * 60, // Retry for up to 24 hours
});

registerRoute(
  /^\/api\/.*/i,
  new NetworkOnly({
    plugins: [bgSyncPlugin],
  }),
  'POST'
);

// Live GET API endpoints stay NetworkOnly
registerRoute(/^\/api\/.*/i, new NetworkOnly(), 'GET');

// Google Fonts caching
registerRoute(
  /^https:\/\/fonts\.googleapis\.com\/.*/i,
  new CacheFirst({
    cacheName: 'google-fonts-stylesheets',
    plugins: [
      new ExpirationPlugin({ maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

registerRoute(
  /^https:\/\/fonts\.gstatic\.com\/.*/i,
  new CacheFirst({
    cacheName: 'google-fonts-webfonts',
    plugins: [
      new ExpirationPlugin({ maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

// Esri map tiles caching for offline resilience
registerRoute(
  /^https:\/\/server\.arcgisonline\.com\/.*/i,
  new StaleWhileRevalidate({
    cacheName: 'esri-map-tiles',
    plugins: [
      new ExpirationPlugin({ maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 7 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

// Pet & shelter photos caching
registerRoute(
  /^https:\/\/(images\.unsplash\.com|firebasestorage\.googleapis\.com)\/.*/i,
  new StaleWhileRevalidate({
    cacheName: 'pet-photos-cache',
    plugins: [
      new ExpirationPlugin({ maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 14 }),
      new CacheableResponsePlugin({ statuses: [0, 200] }),
    ],
  })
);

// Background Sync listener
(self as unknown as SWGlobalScope).addEventListener('sync', (event) => {
  if (event.tag === 'patitas-sync') {
    event.waitUntil(
      (self as unknown as SWGlobalScope).clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((clients) => {
          clients.forEach((client) => client.postMessage({ type: 'PATITAS_SYNC_COMPLETE' }));
        })
    );
  }
});

// Periodic Background Sync listener for refreshing shell and alerts
(self as unknown as SWGlobalScope).addEventListener('periodicsync', (event) => {
  if (event.tag === 'patitas-periodic-refresh') {
    event.waitUntil(
      caches.open('patitas-periodic-shell').then((cache) =>
        Promise.allSettled([
          cache.add('/manifest.json'),
          cache.add('/'),
        ])
      )
    );
  }
});

// Push Notifications listener (SOS lost-pet alerts & adoption updates)
(self as unknown as SWGlobalScope).addEventListener('push', (event) => {
  let title = 'Patitas a Casa';
  let body = 'Tenés una nueva alerta de rescate o actualización de adopción.';
  let url = '/?tab=perdidos';

  if (event.data) {
    try {
      const payload = event.data.json<{ title?: string; body?: string; url?: string }>();
      if (payload.title) title = payload.title;
      if (payload.body) body = payload.body;
      if (payload.url) url = payload.url;
    } catch {
      const rawText = event.data.text();
      if (rawText) body = rawText;
    }
  }

  event.waitUntil(
    (self as unknown as SWGlobalScope).registration.showNotification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: 'patitas-alert',
      data: { url },
    })
  );
});

// Notification click handler: focus existing window or open target tab
(self as unknown as SWGlobalScope).addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    (self as unknown as SWGlobalScope).clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            return client.focus();
          }
        }
        return (self as unknown as SWGlobalScope).clients.openWindow(targetUrl);
      })
  );
});
