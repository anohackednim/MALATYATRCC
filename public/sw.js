// TRCC Malatya Motosiklet Kulübü - PWA Service Worker v3
// ─────────────────────────────────────────────────────
// iOS 16.4+, Android Chrome, Firefox, Edge uyumlu

const CACHE_VERSION = 'trcc-v3';
const CACHE_ASSETS = ['/'];

// ── Kurulum: Hemen aktif ol ──
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return cache.addAll(CACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// ── Aktivasyon: Eski cache'leri temizle, hemen kontrol al ──
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_VERSION)
          .map((name) => caches.delete(name))
      )
    ).then(() => self.clients.claim())
  );
});

// ── SKIP_WAITING mesajını dinle (Netlify deploy sonrası anında güncelleme) ──
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  // Yerelden bildirim göndermek için mesaj
  if (event.data && event.data.type === 'SHOW_LOCAL_NOTIFICATION') {
    const { title, body, url, icon } = event.data.payload || {};
    event.waitUntil(
      self.registration.showNotification(title || 'TRCC Malatya', {
        body: body || 'Yeni bir güncelleme var!',
        icon: icon || '/logo-malatya.png',
        badge: '/logo-malatya.png',
        vibrate: [150, 50, 150],
        tag: 'trcc-notification',
        renotify: true,
        data: { url: url || '/' }
      })
    );
  }
});

// ── Network-first fetch stratejisi (uygulama dosyaları) ──
self.addEventListener('fetch', (event) => {
  // Sadece aynı origin istekleri için
  if (!event.request.url.startsWith(self.location.origin)) return;
  // POST isteklerini, Firebase isteklerini atla
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('firestore') || event.request.url.includes('googleapis')) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        // Başarılı yanıtı cache'e yaz
        if (response.ok && response.type === 'basic') {
          const responseClone = response.clone();
          caches.open(CACHE_VERSION).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Offline fallback: cache'den sun
        return caches.match(event.request).then((cached) => {
          return cached || caches.match('/');
        });
      })
  );
});

// ── Push Bildirimi Yakalama (Firebase Cloud Messaging veya Web Push API) ──
self.addEventListener('push', (event) => {
  let data = { title: 'TRCC Malatya', body: 'Kulübünüzden yeni bir haber var!' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/logo-malatya.png',
    badge: '/logo-malatya.png',
    vibrate: [150, 50, 150],
    tag: 'trcc-push-' + Date.now(),
    renotify: true,
    requireInteraction: false,
    data: { url: data.url || '/' }
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'TRCC Malatya', options)
  );
});

// ── Bildirime Tıklama Olayı ──
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Zaten açık bir sekme varsa, ona odaklan ve yönlendir
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      // Yeni pencere aç
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
