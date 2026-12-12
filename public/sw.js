// TRCC Malatya Motosiklet Kulübü - PWA Service Worker v3
// ─────────────────────────────────────────────────────
// iOS 16.4+, Android Chrome, Firefox, Edge uyumlu

const CACHE_VERSION = 'trcc-v8';
const CACHE_ASSETS = ['/'];
const recentNotifTags = new Map();

function isDuplicateTag(tag) {
  if (!tag) return false;
  const now = Date.now();
  for (const [k, ts] of recentNotifTags.entries()) {
    if (now - ts > 60000) recentNotifTags.delete(k);
  }
  if (recentNotifTags.has(tag)) return true;
  recentNotifTags.set(tag, now);
  return false;
}

// ── Kurulum: Cache hazırla ve eski ana ekran kurulumlarının otomatik güncellenmesi için hemen aktif ol ──
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => {
      return cache.addAll(CACHE_ASSETS);
    })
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
    const { title, body, url, icon, tag } = event.data.payload || {};
    const finalTag = tag || ('trcc-notif-' + Date.now());
    if (isDuplicateTag(finalTag)) return;
    event.waitUntil(
      self.registration.showNotification(title || 'TRCC Malatya', {
        body: body || 'Yeni bir güncelleme var!',
        icon: icon || '/logo-malatya.png',
        badge: '/logo-malatya.png',
        vibrate: [150, 50, 150],
        tag: finalTag,
        renotify: false,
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

// ── Push Bildirimi Yakalama (Firebase Cloud Messaging HTTP v1 veya Web Push API) ──
self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title =
    payload.notification?.title ||
    payload.data?.title ||
    payload.title ||
    'TRCC Malatya';
  const body =
    payload.notification?.body ||
    payload.data?.body ||
    payload.body ||
    'Kulübünüzden yeni bir haber var!';
  const url =
    payload.data?.url ||
    payload.fcmOptions?.link ||
    payload.url ||
    '/';
  const tag =
    payload.data?.tag ||
    payload.notification?.tag ||
    ('trcc-push-' + Date.now());

  const isSos =
    payload.data?.type === 'sos' ||
    String(title).toUpperCase().includes('ACİL YOL YARDIMI') ||
    String(title).toUpperCase().includes('S.O.S');

  const options = {
    body,
    icon: '/logo-malatya.png',
    badge: '/logo-malatya.png',
    // SOS için gerçek Mors Kodu (... --- ...) titreşimi ve ekranda kalıcı acil uyarı
    vibrate: isSos
      ? [180, 90, 180, 90, 180, 220, 480, 120, 480, 120, 480, 220, 180, 90, 180, 90, 180]
      : [150, 50, 150],
    tag,
    renotify: isSos,
    requireInteraction: isSos,
    data: { url, isSos }
  };

  if (isDuplicateTag(tag)) return;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Kullanıcı şu an uygulamanın içindeyse (ekran açık ve odaklanmış) uygulama içi baloncuk zaten gösteriliyor; telefona çift düşmesin
      const hasFocusedApp = clientList.some(
        (c) => c.url.includes(self.location.origin) && c.visibilityState === 'visible' && c.focused
      );
      if (hasFocusedApp) return;
      return self.registration.showNotification(title, options);
    })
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
