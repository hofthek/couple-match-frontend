/* Notifications push, chargées par le service worker généré (workbox importScripts). */

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const url = data.url || '/app';

  event.waitUntil((async () => {
    // La discussion est déjà ouverte à l'écran : inutile d'afficher une notification.
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const visible = windows.some((w) => w.visibilityState === 'visible' && new URL(w.url).pathname === url);
    if (visible) return;

    await self.registration.showNotification(data.title || 'CoupleMatch', {
      body: data.body || '',
      icon: '/pwa-192x192.png',
      badge: '/notification-badge.png',
      tag: data.tag,
      renotify: Boolean(data.tag),
      data: { url },
    });
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/app', self.location.origin).href;

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find((w) => new URL(w.url).origin === self.location.origin);
    if (existing) {
      await existing.focus();
      if ('navigate' in existing) return existing.navigate(url);
      return undefined;
    }
    return self.clients.openWindow(url);
  })());
});
