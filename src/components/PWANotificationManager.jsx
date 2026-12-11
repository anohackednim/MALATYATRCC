import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bell, RefreshCw, X, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';
import { getToken } from 'firebase/messaging';
import { doc, setDoc, arrayUnion } from 'firebase/firestore';
import { db, FCM_VAPID_KEY, getFirebaseMessaging } from '../config/firebase';
import { useApp } from '../context/AppContext';

// ─────────────────────────────────────────────────────────────────────
// Yerel bildirim gönderici (Service Worker üzerinden)
// Bu fonksiyon app genelinden çağrılabilir (window'a bağlıyoruz)
// ─────────────────────────────────────────────────────────────────────
export async function sendLocalNotification({ title, body, url = '/', tag }) {
  try {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator)) return;
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const reg = await navigator.serviceWorker.ready;
    if (reg && reg.active) {
      reg.active.postMessage({
        type: 'SHOW_LOCAL_NOTIFICATION',
        payload: { title, body, url, icon: '/logo-malatya.png', tag: tag || ('trcc-' + Date.now()) }
      });
    }
  } catch (err) {
    console.warn('Bildirim gönderilemedi:', err);
  }
}

// Window'a bağla — AppContext veya herhangi bir dosyadan çağırılabilsin
if (typeof window !== 'undefined') {
  window.__trccNotify = sendLocalNotification;
}

// ─────────────────────────────────────────────────────────────────────
export default function PWANotificationManager() {
  const { currentUser, users } = useApp();
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [showNotificationPrompt, setShowNotificationPrompt] = useState(false);
  const [permissionState, setPermissionState] = useState(() => {
    if (typeof window === 'undefined') return 'unsupported';
    return 'Notification' in window ? Notification.permission : 'unsupported';
  });
  const [isUpdating, setIsUpdating] = useState(false);
  const registrationRef = useRef(null);
  const registeredTokenRef = useRef(null);

  // Kullanıcının cihaz FCM Push token'ını alıp Firestore'a kaydet (kilitli ekran bildirimleri için)
  const syncFcmToken = useCallback(async (user) => {
    try {
      if (!user || (!user.docId && !user.id)) return;
      if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) return;
      if (Notification.permission !== 'granted') return;

      const messaging = await getFirebaseMessaging();
      if (!messaging) return;

      const reg = await navigator.serviceWorker.ready;
      if (!reg) return;

      const token = await getToken(messaging, {
        vapidKey: FCM_VAPID_KEY,
        serviceWorkerRegistration: reg,
      });

      if (!token) return;
      if (typeof window !== 'undefined') {
        window.__trccHasFcmToken = true;
      }
      const matchedUser = (users || []).find((u) => String(u.id) === String(user.id));
      const docId = (matchedUser?.docId || user.docId || user.id).toString();
      const cacheKey = `${docId}:${token}`;
      if (registeredTokenRef.current === cacheKey) return;

      await setDoc(doc(db, 'users', docId), { fcmTokens: arrayUnion(token) }, { merge: true });
      registeredTokenRef.current = cacheKey;
    } catch (err) {
      console.warn('FCM token kaydı atlandı:', err?.message || err);
    }
  }, [users]);

  useEffect(() => {
    if (currentUser && permissionState === 'granted') {
      syncFcmToken(currentUser);
    }
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (registrationRef.current) {
          registrationRef.current.update().catch(() => {});
        }
        if (currentUser && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          syncFcmToken(currentUser);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [currentUser, permissionState, syncFcmToken]);

  const isIOS = typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !('MSStream' in window);

  // ── 1. Service Worker Kaydı ve Güncelleme Denetimi ──
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let refreshing = false;
    const hadController = Boolean(navigator.serviceWorker.controller);

    // Eski ana ekran kurulumu yeni sürüme geçince (controllerchange) silip yeniden yüklemeden otomatik tazele
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      if (sessionStorage.getItem('trcc_sw_auto_reloaded')) return;
      refreshing = true;
      sessionStorage.setItem('trcc_sw_auto_reloaded', '1');
      window.location.reload();
    });

    // Mesaj kanalı - SW'dan mesaj dinle
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'NEW_CONTENT_AVAILABLE') {
        setUpdateAvailable(true);
      }
    });

    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        registrationRef.current = reg;

        // Hemen güncelleme kontrolü yap
        reg.update().catch(() => {});

        // Güncelleme lifecycle
        const onUpdateFound = () => {
          const installingWorker = reg.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener('statechange', () => {
            if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // Yeni SW kuruldu ama henüz aktif değil → güncelleme var
              setUpdateAvailable(true);
            }
          });
        };

        reg.addEventListener('updatefound', onUpdateFound);

        // Zaten waiting durumunda bir SW varsa (sayfa kapanıp açıldıysa)
        if (reg.waiting && navigator.serviceWorker.controller) {
          setUpdateAvailable(true);
        }
      })
      .catch((err) => {
        console.warn('Service Worker kayıt hatası:', err);
      });

    // Her 10 dakikada bir güncelleme denetle (Netlify deploy algıla)
    const updateInterval = setInterval(() => {
      if (registrationRef.current) {
        registrationRef.current.update().catch(() => {});
      }
    }, 10 * 60 * 1000);

    return () => clearInterval(updateInterval);
  }, []);

  // ── 2. Bildirim İzin Kontrolü ──
  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'default') {
      setPermissionState(Notification.permission);
      return;
    }
    // Kullanıcı daha önce "Daha Sonra" dedi mi?
    const hasDismissed = localStorage.getItem('dismissed_notification_prompt_v2');
    if (hasDismissed) return;

    const timer = setTimeout(() => {
      setShowNotificationPrompt(true);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  // ── Güncellemeyi Uygula ──
  const handleApplyUpdate = useCallback(() => {
    setIsUpdating(true);
    const reg = registrationRef.current;
    if (reg && reg.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      // SW'dan controllerchange gelecek, sonra yenile
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      }, { once: true });
    } else {
      window.location.reload();
    }
  }, []);

  // ── Bildirim İzni İste ──
  const handleRequestPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      toast.error('Cihazınız bildirim desteklemiyor.');
      return;
    }

    try {
      const perm = await Notification.requestPermission();
      setPermissionState(perm);
      setShowNotificationPrompt(false);

      if (perm === 'granted') {
        toast.success('🔔 Bildirimler başarıyla aktifleştirildi!');
        if (currentUser) {
          syncFcmToken(currentUser);
        }
        // Test bildirimi
        setTimeout(() => {
          sendLocalNotification({
            title: 'TRCC Malatya ✅',
            body: 'Bildirimler açık! Yeni sürüş ve duyurulardan anında haberdar olacaksınız.',
            url: '/'
          });
        }, 1000);
      } else if (perm === 'denied') {
        toast.error('Bildirim izni reddedildi. Tarayıcı ayarlarından izin verebilirsiniz.');
      }
    } catch (err) {
      console.error('Bildirim izni alınırken hata:', err);
      toast.error('Bildirim izni alınamadı.');
    }
  }, [currentUser, syncFcmToken]);

  const handleDismissPrompt = useCallback(() => {
    setShowNotificationPrompt(false);
    localStorage.setItem('dismissed_notification_prompt_v2', Date.now().toString());
  }, []);

  return (
    <>
      {/* ── 🚀 NETLIFY YENİ DEPLOY / GÜNCELLEME BANNER'I ── */}
      {updateAvailable && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] w-[92%] max-w-md bg-gradient-to-r from-[#efbc4b] via-[#f9cc5e] to-[#efbc4b] text-black p-3.5 rounded-2xl shadow-[0_10px_40px_rgba(239,188,75,0.5)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <RefreshCw size={20} className={`flex-shrink-0 text-black ${isUpdating ? 'animate-spin' : ''}`} />
            <div className="min-w-0">
              <div className="font-stencil text-xs uppercase tracking-wider font-bold">🆕 YENİ GÜNCELLEME!</div>
              <div className="text-[10px] text-black/80 truncate">Panel güncellendi, yenilemek için tıklayın</div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleApplyUpdate}
              disabled={isUpdating}
              className="px-3 py-1.5 bg-black text-white font-stencil text-xs rounded-xl hover:bg-black/80 transition-all active:scale-95 disabled:opacity-60"
            >
              {isUpdating ? 'Yenileniyor...' : 'YENİLE'}
            </button>
            <button
              onClick={() => setUpdateAvailable(false)}
              className="p-1.5 bg-black/20 rounded-lg hover:bg-black/30 transition-all"
              title="Şimdi değil"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ── 🔔 BİLDİRİM İZİN İSTEĞİ ── */}
      {showNotificationPrompt && permissionState === 'default' && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] w-[92%] max-w-md bg-[#0d0d0d] border-2 border-[#efbc4b] p-4 rounded-2xl shadow-[0_15px_50px_rgba(0,0,0,0.9)] text-white fade-in">
          <button
            onClick={handleDismissPrompt}
            className="absolute top-3 right-3 text-[#666] hover:text-white p-1 rounded-lg cursor-pointer"
          >
            <X size={16} />
          </button>

          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#efbc4b22] border border-[#efbc4b] text-[#efbc4b] flex items-center justify-center flex-shrink-0 mt-0.5">
              <Bell size={22} className="animate-pulse" />
            </div>

            <div className="space-y-1 min-w-0">
              <div className="font-stencil text-white text-base leading-tight flex items-center gap-2">
                <span>KULÜP BİLDİRİMLERİ</span>
                <span className="text-[9px] font-stencil bg-[#efbc4b] text-black px-1.5 py-0.5 rounded">TAVSİYE</span>
              </div>
              <p className="text-[#888] text-xs leading-relaxed">
                Yeni sürüşler, duyurular ve kulüp haberlerinden anında haberdar olmak için bildirimleri açın.
              </p>

              {isIOS && (
                <div className="text-[10px] text-[#efbc4b] flex items-center gap-1 mt-1 font-mono">
                  <Smartphone size={12} /> iPhone: iOS 16.4+ ve Ana Ekrana Ekle gerekir.
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={handleRequestPermission}
                  className="btn-gold btn-sm flex-1 flex justify-center items-center gap-1.5 py-2 cursor-pointer"
                >
                  <Bell size={14} /> BİLDİRİMLERİ AÇ
                </button>
                <button
                  onClick={handleDismissPrompt}
                  className="btn-outline btn-sm text-[#777] py-2 cursor-pointer"
                >
                  Daha Sonra
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
