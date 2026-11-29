/**
 * Service Worker for Web Push API & Real-Time Chair Availability Notifications
 * LA BARBERÍA RD · CABALLERO LAB
 */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Standard Web Push API event listener (for VAPID server push payloads)
self.addEventListener('push', (event) => {
  let payload = {
    title: '¡Tu Silla está Libre en LA BARBERÍA RD!',
    body: 'El barbero que seleccionaste acaba de terminar su corte. ¡Agenda o pasa a la silla ahora!',
    chairId: 'chair-2',
    tag: 'chair-free-alert',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      tag: payload.tag || `chair-free-${payload.chairId}`,
      renotify: true,
      vibrate: [180, 80, 180],
      data: {
        chairId: payload.chairId,
        url: self.location.origin,
      },
    })
  );
});

// Client-to-ServiceWorker message listener for instant local/BroadcastChannel Push alerts
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CHAIR_FREED_PUSH') {
    const { title, body, chairId } = event.data.payload;
    event.waitUntil(
      self.registration.showNotification(title, {
        body,
        tag: `chair-free-${chairId}-${Date.now()}`,
        vibrate: [200, 100, 200],
        data: {
          chairId,
          url: self.location.origin,
        },
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetChairId = event.notification.data?.chairId;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({
            type: 'NOTIFICATION_CHAIR_CLICKED',
            chairId: targetChairId,
          });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
    })
  );
});
