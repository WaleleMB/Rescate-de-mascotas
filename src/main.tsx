import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

interface PeriodicSyncManagerLike {
  register(tag: string, options?: { minInterval: number }): Promise<void>;
}

type ExtendedServiceWorkerRegistration = ServiceWorkerRegistration & {
  periodicSync?: PeriodicSyncManagerLike;
};

let activeRegistration: ExtendedServiceWorkerRegistration | null = null;

function registerBackgroundCapabilities(registration: ExtendedServiceWorkerRegistration) {
  if ('sync' in registration) {
    registration.sync.register('patitas-sync').catch(() => {});
  }

  if ('periodicSync' in registration && registration.periodicSync && 'permissions' in navigator) {
    navigator.permissions
      .query({ name: 'periodic-background-sync' as PermissionName })
      .then((status) => {
        if (status.state === 'granted') {
          return registration.periodicSync?.register('patitas-periodic-refresh', {
            minInterval: 12 * 60 * 60 * 1000,
          });
        }
      })
      .catch(() => {});
  }

  if ('PushManager' in window && 'pushManager' in registration) {
    registration.pushManager.getSubscription().catch(() => null);
  }
}

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return;
    const extReg = registration as ExtendedServiceWorkerRegistration;
    activeRegistration = extReg;
    registerBackgroundCapabilities(extReg);
  },
});

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (activeRegistration?.sync) {
      activeRegistration.sync.register('patitas-sync').catch(() => {});
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
