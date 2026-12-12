import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { db } from '../config/firebase';
import { collection, doc, setDoc, deleteDoc, onSnapshot, getDocs, getDoc, writeBatch, query, orderBy, limit, arrayRemove } from 'firebase/firestore';
import toast from 'react-hot-toast';
import LiveNotificationToast from '../components/LiveNotificationToast';

const AppContext = createContext();
export const useApp = () => useContext(AppContext);

// Firebase'in undefined değerleri reddetmesini önlemek için:
const cleanData = (obj) => {
  if (!obj) return obj;
  return JSON.parse(JSON.stringify(obj));
};

// Kullanıcı objesini Firestore'a yazarken geçici docId alanını temizle:
const sanitizeUser = (obj) => {
  if (!obj) return obj;
  const { docId: _docId, ...rest } = obj;
  return cleanData(rest);
};

const getUserDocId = (u, fallbackId) => (u?.docId || u?.id || fallbackId).toString();

export const ROLES = {
  Başkan: { label: 'Başkan', color: '#efbc4b', level: 10 },
  'AR-GE': { label: 'AR-GE', color: '#efbc4b', level: 10 },
  Koç: { label: 'Koç', color: '#efbc4b', level: 9 },
  'Yol Kaptanı': { label: 'Yol Kaptanı', color: '#efbc4b', level: 8 },
  Koordinatör: { label: 'Koordinatör', color: '#efbc4b', level: 8 },
  Sayman: { label: 'Sayman', color: '#efbc4b', level: 7 },
  Disiplin: { label: 'Disiplin', color: '#e40615', level: 6 },
  'Onursal Üye': { label: 'Onursal Üye', color: '#707070', level: 5 },
  'Genç Riders': { label: 'Genç Riders', color: '#707070', level: 4 },
  Hangaround: { label: 'Hangaround', color: '#707070', level: 3 },
  Prospect: { label: 'Prospect', color: '#707070', level: 2 },
  YTR: { label: 'YTR', color: '#707070', level: 1 },
};

export const AppProvider = ({ children }) => {
  const [users, setUsers] = useState([]);
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('trcc_currentUser');
      return saved ? JSON.parse(saved) : null;
    } catch {
      localStorage.removeItem('trcc_currentUser');
      return null;
    }
  });
  const [meetings, setMeetings] = useState([]);
  const [treasury, setTreasury] = useState({ balance: 0, transactions: [] });
  const [rides, setRides] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [kmRequests, setKmRequests] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [memberOfMonth, setMemberOfMonthState] = useState(null);
  const [guests, setGuests] = useState([]);
  const [yearlyArchives, setYearlyArchives] = useState([]);
  const [yearlyArchivesLoaded, setYearlyArchivesLoaded] = useState(false);
  const [archivedUsers, setArchivedUsers] = useState([]);
  const [adminLogs, setAdminLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activeSosAlert, setActiveSosAlert] = useState(null);

  const notifInitializedRef = useRef(false);
  const seenNotifIdsRef = useRef(new Set());
  const visibleSinceRef = useRef(Date.now());
  const currentUserRef = useRef(currentUser);
  const usersRef = useRef(users);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);
  useEffect(() => {
    usersRef.current = users;
  }, [users]);

  // Uygulama arka plandan öne döndüğünde zaman damgasını yenile (kapalıyken biriken bildirimler ekrana baloncuk olarak yağmasın)
  useEffect(() => {
    const markVisible = () => {
      if (document.visibilityState === 'visible') {
        visibleSinceRef.current = Date.now();
      }
    };
    document.addEventListener('visibilitychange', markVisible);
    window.addEventListener('focus', markVisible);
    return () => {
      document.removeEventListener('visibilitychange', markVisible);
      window.removeEventListener('focus', markVisible);
    };
  }, []);

  const getActorNick = () =>
    (currentUserRef.current?.nick || currentUser?.nick || 'Yönetim').toString().trim().toUpperCase();

  // Tüm cihazlara (açık PWA + kilitli/kapalı telefonlara FCM Push) canlı bildirim yayınla
  const broadcastNotification = async ({ id: customId = null, type = 'normal', sosData = null, title, body, url = '/', targetRoles = null, excludeUserId = null }) => {
    try {
      const id = customId || Date.now();
      const tag = `trcc-live-${id}`;
      const payload = cleanData({
        id,
        type,
        sosData: sosData || null,
        title,
        body,
        url,
        tag,
        targetRoles: targetRoles || null,
        excludeUserId: excludeUserId ? String(excludeUserId) : null,
        createdAt: new Date().toISOString(),
      });
      await setDoc(doc(db, 'notifications', id.toString()), payload);

      // Kilitli / kapalı telefonlar için Push Function'ını tetikle
      const allUsers = usersRef.current || [];
      const targetTokens = [];
      const tokenOwnerDocMap = new Map();
      allUsers.forEach((u) => {
        if (!Array.isArray(u.fcmTokens) || u.fcmTokens.length === 0) return;
        if (excludeUserId && String(u.id) === String(excludeUserId)) return;
        if (Array.isArray(targetRoles) && targetRoles.length > 0) {
          const uRoles = (u.role || '').split(',').map((r) => r.trim());
          const isArgeAndPresident = uRoles.includes('AR-GE') && targetRoles.includes('Başkan');
          const allowed = isArgeAndPresident || targetRoles.some((r) => uRoles.includes(r));
          if (!allowed) return;
        }
        const uDocId = getUserDocId(u);
        u.fcmTokens.forEach((t) => {
          if (t) {
            targetTokens.push(t);
            tokenOwnerDocMap.set(t, uDocId);
          }
        });
      });

      if (targetTokens.length > 0) {
        const pushEndpoint =
          typeof window !== 'undefined' && window.location.hostname.includes('netlify.app')
            ? '/.netlify/functions/send-push'
            : '/api/send-push';
        fetch(pushEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tokens: targetTokens,
            title,
            body,
            url,
            tag,
            type,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data && Array.isArray(data.invalidTokens) && data.invalidTokens.length > 0) {
              data.invalidTokens.forEach((badToken) => {
                const ownerDocId = tokenOwnerDocMap.get(badToken);
                if (ownerDocId) {
                  setDoc(doc(db, 'users', ownerDocId), { fcmTokens: arrayRemove(badToken) }, { merge: true }).catch(() => {});
                }
              });
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      console.warn('Bildirim yayını hatası:', err.message);
    }
  };

  // Firestore dinleyicileri
  useEffect(() => {
    const unsubUsers = onSnapshot(collection(db, 'users'), snap => {
      const now = Date.now();
      const docs = snap.docs.map(d => {
        const u = d.data();
        const isOnline = u.lastSeen ? (now - new Date(u.lastSeen).getTime() < 6 * 60 * 1000) : false;
        return { ...u, docId: d.id, isOnline };
      });
      // Senkron ref güncellemesi: ilk açılışta auto-online push'ta boş token yarışını sıfırlar
      usersRef.current = docs;
      setUsers(docs);
    });
    const unsubRides = onSnapshot(collection(db, 'rides'), snap => {
      setRides(snap.docs.map(d => ({ ...d.data(), docId: d.id })).sort((a,b) => b.id - a.id));
    });
    const unsubMeetings = onSnapshot(collection(db, 'meetings'), snap => {
      setMeetings(snap.docs.map(d => ({ ...d.data(), docId: d.id })).sort((a,b) => b.id - a.id));
    });
    const unsubAnn = onSnapshot(collection(db, 'announcements'), snap => {
      setAnnouncements(snap.docs.map(d => ({ ...d.data(), docId: d.id })).sort((a,b) => b.id - a.id));
    });
    const unsubKmReq = onSnapshot(collection(db, 'kmRequests'), snap => {
      setKmRequests(snap.docs.map(d => ({ ...d.data(), docId: d.id })).sort((a,b) => b.id - a.id));
    });
    const unsubTreasury = onSnapshot(doc(db, 'system', 'treasury'), snap => {
      if(snap.exists()){
        const data = snap.data();
        if(data.transactions) data.transactions.sort((a,b) => b.id - a.id);
        setTreasury(data);
      }
    });
    const unsubMotm = onSnapshot(doc(db, 'system', 'memberOfMonth'), snap => {
      if(snap.exists()){
        setMemberOfMonthState(snap.data());
      } else {
        setMemberOfMonthState(null);
      }
    });
    const unsubFeedbacks = onSnapshot(collection(db, 'feedbacks'), snap => {
      setFeedbacks(snap.docs.map(d => ({ ...d.data(), docId: d.id })).sort((a,b) => b.id - a.id));
    });
    const unsubArchived = onSnapshot(collection(db, 'archivedUsers'), snap => {
      setArchivedUsers(snap.docs.map(d => ({ ...d.data(), docId: d.id })).sort((a,b) => (b.archivedAt || 0) > (a.archivedAt || 0) ? 1 : -1));
    });
    const unsubAdminLogs = onSnapshot(collection(db, 'adminLogs'), snap => {
      setAdminLogs(snap.docs.map(d => ({ ...d.data(), docId: d.id })).sort((a,b) => b.id - a.id));
    });
    const unsubGuests = onSnapshot(collection(db, 'guests'), snap => {
      setGuests(snap.docs.map(d => ({ ...d.data(), docId: d.id })).sort((a,b) => (b.date || '').localeCompare(a.date || '')));
    });
    const unsubYearly = onSnapshot(collection(db, 'yearlyArchives'), snap => {
      setYearlyArchives(snap.docs.map(d => ({ ...d.data(), docId: d.id, year: d.id })));
      setYearlyArchivesLoaded(true);
    });
    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(50)),
      snap => {
        const list = snap.docs.map(d => ({ ...d.data(), docId: d.id }));
        setNotifications(list);

        // İlk yüklemede eski bildirimleri işaretle, ekrana yağdırma
        if (!notifInitializedRef.current) {
          snap.docs.forEach(d => seenNotifIdsRef.current.add(d.id));
          notifInitializedRef.current = true;
          return;
        }

        const activeUser = currentUserRef.current;
        if (!activeUser) return;

        snap.docChanges().forEach(change => {
          if (change.type !== 'added') return;
          const docId = change.doc.id;
          if (seenNotifIdsRef.current.has(docId)) return;
          seenNotifIdsRef.current.add(docId);

          const notif = change.doc.data();
          if (!notif || !notif.title) return;

          // İşlemi yapan kişinin kendi cihazına tekrar düşmesini engelle
          if (notif.excludeUserId && String(notif.excludeUserId) === String(activeUser.id)) return;

          // Rol kısıtlı bildirimse (ör: Kasa) sadece yetkili rollere göster
          if (Array.isArray(notif.targetRoles) && notif.targetRoles.length > 0) {
            const uRoles = (activeUser.role || '').split(',').map(r => r.trim());
            const isArgeAndPresidentAllowed = uRoles.includes('AR-GE') && notif.targetRoles.includes('Başkan');
            const allowed = isArgeAndPresidentAllowed || notif.targetRoles.some(r => uRoles.includes(r));
            if (!allowed) return;
          }

          const isAppVisible =
            typeof document !== 'undefined' &&
            document.visibilityState === 'visible';
          const notifTs = notif.createdAt ? new Date(notif.createdAt).getTime() : Number(notif.id || 0);
          const ageMs = Date.now() - notifTs;
          // Yalnızca kullanıcı panelde aktifken o an yeni gelen (<25 sn ve panel açıldıktan sonra oluşmuş) bildirimler baloncuk çıkarır;
          // panel kapalıyken/arka plandayken birikenler ASLA ekrana baloncuk olarak düşmez, sadece Zil'de toplanır.
          const isLiveWhileActive =
            isAppVisible &&
            !Number.isNaN(notifTs) &&
            ageMs <= 25000 &&
            notifTs >= visibleSinceRef.current - 3000;

          if (isLiveWhileActive) {
            const isSosNotif =
              notif.type === 'sos' ||
              Boolean(notif.sosData) ||
              String(notif.title || '').toUpperCase().includes('ACİL YOL YARDIMI');

            if (isSosNotif) {
              // Canlı S.O.S geldiğinde sirenli acil yardım bilgi kartını anında aç
              setActiveSosAlert({ ...notif, docId });
            } else {
              try {
                toast.custom(
                  (t) => (
                    <LiveNotificationToast
                      t={t}
                      title={notif.title}
                      body={notif.body || ''}
                      isSos={false}
                      onOpen={() => {
                        if (notif.url && notif.url.startsWith('/')) {
                          window.dispatchEvent(new CustomEvent('trcc:navigate', { detail: notif.url }));
                        }
                      }}
                    />
                  ),
                  {
                    id: notif.tag || `trcc-live-${docId}`,
                    duration: 7000,
                  }
                );
              } catch (_) {}
            }
          } else if (!isAppVisible && !Number.isNaN(notifTs) && ageMs <= 25000) {
            // Uygulama arka plandaysa ve cihazda aktif FCM Push yoksa yedek olarak yerel SW bildirimi gönder (çift bildirimi engeller)
            try {
              if (
                typeof window !== 'undefined' &&
                !window.__trccHasFcmToken &&
                typeof window.__trccNotify === 'function'
              ) {
                window.__trccNotify({
                  title: notif.title,
                  body: notif.body || '',
                  url: notif.url || '/',
                  tag: notif.tag || `trcc-live-${docId}`
                });
              }
            } catch (_) {}
          }
        });
      }
    );

    return () => {
      unsubUsers(); unsubRides(); unsubMeetings(); unsubAnn(); unsubKmReq(); unsubTreasury(); unsubMotm(); unsubFeedbacks(); unsubArchived(); unsubAdminLogs(); unsubGuests(); unsubYearly(); unsubNotifs();
    };
  }, []);

  // Geçiş/Senkronizasyon (Eğer DB boşsa Local'den aktar)
  useEffect(() => {
    const migrateData = async () => {
      try {
        const usersSnap = await getDocs(collection(db, 'users'));
        if (usersSnap.empty) {
          const raw = localStorage.getItem('trcc_v8');
          if (raw) {
            const localData = JSON.parse(raw);
            const batch = writeBatch(db);
            
            (localData.users || []).forEach(u => batch.set(doc(db, 'users', u.id.toString()), u));
            (localData.rides || []).forEach(r => batch.set(doc(db, 'rides', r.id.toString()), r));
            (localData.meetings || []).forEach(m => batch.set(doc(db, 'meetings', m.id.toString()), m));
            (localData.announcements || []).forEach(a => batch.set(doc(db, 'announcements', a.id.toString()), a));
            (localData.kmRequests || []).forEach(k => batch.set(doc(db, 'kmRequests', k.id.toString()), k));
            
            if (localData.treasury) {
               batch.set(doc(db, 'system', 'treasury'), localData.treasury);
            } else {
               batch.set(doc(db, 'system', 'treasury'), { balance: 0, transactions: [] });
            }
            await batch.commit();
          }
        }
      } catch (err) {
        console.error("Migration error:", err);
      }
    };
    migrateData();
  }, []);

  // Heartbeat (Nabız) Sistemi - Kullanıcının online durumunu Firebase'e bildirir
  useEffect(() => {
    let interval;
    if (currentUser && (currentUser.docId || currentUser.id)) {
      const docId = (currentUser.docId || currentUser.id).toString();
      const sendHeartbeat = async () => {
        try {
          await setDoc(doc(db, 'users', docId), { lastSeen: new Date().toISOString() }, { merge: true });
        } catch (e) { console.warn('Heartbeat hatası:', e.message); }
      };
      sendHeartbeat();
      interval = setInterval(sendHeartbeat, 5 * 60 * 1000); // 5 dakikada bir (kota tasarrufu)
    }
    return () => { if (interval) clearInterval(interval); };
  }, [currentUser?.docId, currentUser?.id]);

  // Otomatik oturumla panele GERÇEKTEN giren / aktif olan üye bildirimi (arka plan/hayalet sekme korumalı + 10 dk spam korumalı)
  useEffect(() => {
    if (!currentUser || !currentUser.id || users.length === 0) return;

    let pendingTimer = null;

    const scheduleOnlineNotify = () => {
      if (pendingTimer) clearTimeout(pendingTimer);
      if (typeof document === 'undefined' || document.visibilityState !== 'visible' || !document.hasFocus()) {
        return;
      }
      // 2.5 sn gerçekten panelde aktif kaldığını doğrula (telefon açılırken arka planda uyanan hayalet sekmeleri %100 engeller)
      pendingTimer = setTimeout(() => {
        try {
          if (document.visibilityState !== 'visible' || !document.hasFocus()) return;
          if (!usersRef.current || usersRef.current.length === 0) return;
          const now = Date.now();
          const lastAt = Number(localStorage.getItem('trcc_last_online_notify_at') || '0');
          if (now - lastAt < 10 * 60 * 1000) return;
          localStorage.setItem('trcc_last_online_notify_at', String(now));
          const nick = (currentUser.nick || 'Bir üye').toString().trim().toUpperCase();
          broadcastNotification({
            title: `🟢 ${nick}`,
            body: 'Panelde çevrimiçi oldu.',
            url: '/',
            excludeUserId: currentUser.id,
          });
        } catch (_) {}
      }, 2500);
    };

    const cancelPending = () => {
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        pendingTimer = null;
      }
    };

    scheduleOnlineNotify();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        scheduleOnlineNotify();
      } else {
        cancelPending();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', scheduleOnlineNotify);
    window.addEventListener('blur', cancelPending);
    return () => {
      cancelPending();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', scheduleOnlineNotify);
      window.removeEventListener('blur', cancelPending);
    };
  }, [currentUser?.id, users.length]);

  // Geçerli kullanıcı senkronizasyonu - docId veya id ile eşleştir
  useEffect(() => {
    if (currentUser) {
      const fresh = users.find(u =>
        (currentUser.docId && u.docId === currentUser.docId) ||
        (currentUser.id && String(u.id) === String(currentUser.id))
      );
      if (fresh) {
        // docId dahil tüm taze veriyi al (ama lastSeen'i abartma)
        const merged = { ...fresh };
        const currStr = JSON.stringify({ ...currentUser, lastSeen: undefined });
        const freshStr = JSON.stringify({ ...fresh, lastSeen: undefined });
        if (currStr !== freshStr) {
          setCurrentUser(merged);
          localStorage.setItem('trcc_currentUser', JSON.stringify(merged));
        }
      }
    }
  }, [users]);

  const login = async (nick, password) => {
    const norm = (s) => (s || '').replace(/[\s.]+/g, '').replace(/İ/g, 'I').replace(/i/g, 'I').replace(/ı/g, 'I').toUpperCase();
    const user = users.find(u => norm(u.nick) === norm(nick) && norm(u.password) === norm(password));
    if (!user) return { success: false, message: 'Hatalı Nick veya Şifre.' };
    if (user.status === 'Askıda') return { success: false, message: 'Hesabınız askıya alınmıştır.' };
    
    // docId (Firebase'in gerçek doküman ID'si) ile yaz
    const docId = (user.docId || user.id).toString();
    const updated = { ...user, isOnline: true, lastSeen: new Date().toISOString() };
    await setDoc(doc(db, 'users', docId), cleanData(updated));
    setCurrentUser(updated);
    localStorage.setItem('trcc_currentUser', JSON.stringify(updated));

    // Diğer tüm çevrimiçi/bildirim izni açık üyelere giriş bildirimi gönder
    localStorage.setItem('trcc_last_online_notify_at', String(Date.now()));
    const loginNick = (user.nick || 'Bir üye').toString().trim().toUpperCase();
    broadcastNotification({
      title: `🏍️ ${loginNick}`,
      body: 'Panele giriş yaptı.',
      url: '/',
      excludeUserId: user.id
    });

    return { success: true };
  };
  const logout = async () => {
    try {
      if (currentUser && (currentUser.docId || currentUser.id)) {
         await setDoc(doc(db, 'users', (currentUser.docId || currentUser.id).toString()), cleanData({ ...currentUser, isOnline: false, lastSeen: new Date().toISOString() }));
      }
    } catch (error) {
      console.error('Logout hatası:', error);
    } finally {
      setCurrentUser(null);
      localStorage.removeItem('trcc_currentUser');
    }
  };

  const requestPasswordReset = async (nick) => {
    try {
      await setDoc(doc(db, 'announcements', Date.now().toString()), cleanData({
        id: Date.now(),
        title: '🚨 ŞİFRE SIFIRLAMA TALEBİ',
        desc: `${nick.toUpperCase()} isimli üye şifresini unuttuğunu bildirdi. Lütfen Üye Yönetimi sayfasından şifresini yenileyiniz.`,
        date: new Date().toISOString().split('T')[0],
        author: 'SİSTEM BİLDİRİMİ',
        targetRole: 'Koç'
      }));
      return true;
    } catch(err) {
      return false;
    }
  };

  const changePassword = async (userId, newPassword) => {
    const user = users.find(u => String(u.id) === String(userId));
    if(user) {
      const docId = (user.docId || userId).toString();
      await setDoc(doc(db, 'users', docId), cleanData({ ...user, password: newPassword }));
    }
  };
  const hasRole = (allowedRoles) => {
    if (!currentUser) return false;
    const userRoles = (currentUser.role || '').split(',').map(r => r.trim());
    // AR-GE görevi, Başkan'ın sahip olduğu tüm yetki ve görevlere sahiptir
    if (userRoles.includes('AR-GE') && allowedRoles.includes('Başkan')) return true;
    return allowedRoles.some(r => userRoles.includes(r));
  };

  // Üye
  const addUser = async (userData) => {
    const newUser = cleanData({ ...userData, id: Date.now(), password: '123456', totalKm: 0, rideHistory: [], debt: 0 });
    await setDoc(doc(db, 'users', newUser.id.toString()), newUser);
    const actor = getActorNick();
    broadcastNotification({
      title: `👤 Yeni Üye • ${actor}`,
      body: `${actor}, ${(newUser.nick || 'Yeni üye').toUpperCase()} (${newUser.role || 'YTR'}) üyesini kulübe ekledi.`,
      url: '/members',
      excludeUserId: currentUser?.id
    });
    return newUser;
  };
  const updateUser = async (userObj, data) => {
    if (!userObj || (!userObj.docId && !userObj.id)) throw new Error('Geçersiz kullanıcı objesi');
    const docId = (userObj.docId || userObj.id).toString();
    await addAdminLog('KULLANICI_DÜZENLE', `${userObj.nick} bilgileri güncellendi.`, 'users', docId, userObj);
    await setDoc(doc(db, 'users', docId), cleanData({ ...userObj, ...data }));
    const actor = getActorNick();
    const targetNick = (data?.nick || userObj.nick || 'Üye').toString().trim().toUpperCase();
    broadcastNotification({
      title: `✏️ Üye Güncellendi • ${actor}`,
      body: `${actor}, ${targetNick} üyesinin bilgilerini güncelledi.`,
      url: '/members',
      excludeUserId: currentUser?.id
    });
  };

  const deleteUser = async (userObj) => {
    if (!userObj || (!userObj.docId && !userObj.id)) throw new Error('Geçersiz kullanıcı objesi');
    const docId = (userObj.docId || userObj.id).toString();
    await addAdminLog('KULLANICI_SİL', `${userObj.nick} kalıcı olarak silindi.`, 'users', docId, userObj);
    await deleteDoc(doc(db, 'users', docId));
  };

  const archiveUser = async (userObj) => {
    if (!userObj || (!userObj.docId && !userObj.id)) throw new Error('Geçersiz kullanıcı objesi');
    const docId = (userObj.docId || userObj.id).toString();
    const batch = writeBatch(db);
    batch.set(doc(db, 'archivedUsers', docId), cleanData({
      ...userObj,
      archivedAt: new Date().toISOString(),
      archiveReason: 'Yönetici tarafından arşivlendi'
    }));
    batch.delete(doc(db, 'users', docId));
    await batch.commit();
    await addAdminLog('KULLANICI_ARŞİVLE', `${userObj.nick} arşivlendi.`, 'users', docId, userObj);
  };

  const updateArchivedUser = async (userObj, data) => {
    if (!userObj || (!userObj.docId && !userObj.id)) throw new Error('Geçersiz kullanıcı objesi');
    const docId = (userObj.docId || userObj.id).toString();
    await setDoc(doc(db, 'archivedUsers', docId), cleanData({ ...userObj, ...data }));
  };

  const deleteArchivedUser = async (userObj) => {
    if (!userObj || (!userObj.docId && !userObj.id)) throw new Error('Geçersiz kullanıcı objesi');
    const docId = (userObj.docId || userObj.id).toString();
    await addAdminLog('ARŞİVDEN_SİL', `${userObj.nick} arşivden kalıcı olarak silindi.`, 'archivedUsers', docId, userObj);
    await deleteDoc(doc(db, 'archivedUsers', docId));
  };
  const addAdminLog = async (actionType, description, targetCollection, targetId, previousState) => {
    if (!currentUser) return;
    const log = cleanData({
      id: Date.now(),
      actionType,
      description,
      targetCollection,
      targetId,
      previousState: previousState || null,
      performedBy: currentUser.nick,
      date: new Date().toISOString(),
      rolledBack: false
    });
    await setDoc(doc(db, 'adminLogs', log.id.toString()), log);
  };

  const rollbackAdminLog = async (logId) => {
    const log = adminLogs.find(l => String(l.id) === String(logId));
    if (!log || log.rolledBack || !log.previousState || !log.targetCollection || !log.targetId) return;

    const batch = writeBatch(db);
    batch.set(doc(db, log.targetCollection, log.targetId.toString()), cleanData(log.previousState));
    if (log.actionType === 'KULLANICI_ARŞİVLE') {
      batch.delete(doc(db, 'archivedUsers', log.targetId.toString()));
    }
    batch.update(doc(db, 'adminLogs', logId.toString()), { rolledBack: true });
    await batch.commit();
    toast.success('İşlem başarıyla geri alındı!');
  };


  
  const suspendUser = async (userId) => {
    const user = users.find(u => String(u.id) === String(userId));
    if (!user) return;
    const docId = (user.docId || user.id).toString();
    await setDoc(doc(db, 'users', docId), cleanData({ ...user, status: 'Askıda', suspensionStartDate: new Date().toISOString().split('T')[0] }));
  };
  const unsuspendUser = async (userId) => {
    const user = users.find(u => String(u.id) === String(userId));
    if (!user) return;
    const docId = (user.docId || user.id).toString();
    await setDoc(doc(db, 'users', docId), cleanData({ ...user, status: 'Aktif', suspensionStartDate: null }));
  };

  // Toplantı
  const saveMeetingAttendance = async (date, attendanceMap) => {
    const batch = writeBatch(db);
    
    const updatedUsers = users.map(user => {
      if (user.status !== 'Aktif') return user;
      const status = attendanceMap[user.id] || 'Yok';
      let km = status === 'Geldi' ? 50 : status === 'Yok' ? -100 : 0;
      if (km === 0) return { ...user };
      const label = status === 'Geldi' ? `Toplantı Katılımı (${date})` : `Toplantı Devamsızlığı (${date})`;
      return {
        ...user,
        totalKm: Number(user.totalKm || 0) + Number(km),
        rideHistory: [...(user.rideHistory || []), { id: `m_${Date.now()}_${user.id}`, title: label, km, date }],
      };
    });
    
    updatedUsers.forEach(u => batch.set(doc(db, 'users', getUserDocId(u)), sanitizeUser(u)));
    
    const records = users.filter(u => u.status === 'Aktif').map(u => ({ userId: u.id, nick: u.nick, status: attendanceMap[u.id] || 'Yok' }));
    const meetingId = Date.now();
    batch.set(doc(db, 'meetings', meetingId.toString()), { id: meetingId, date, records });
    
    await batch.commit();
    const actor = getActorNick();
    broadcastNotification({
      title: `📋 Toplantı Yoklaması • ${actor}`,
      body: `${actor}, ${date} tarihli kulüp toplantısı yoklamasını işledi ve KM puanlarını güncelledi.`,
      url: '/meetings',
      excludeUserId: currentUser?.id
    });
  };
  const deleteMeeting = async (meetingId) => {
    const meeting = meetings.find(m => m.id === meetingId);
    if (!meeting) return;
    
    const batch = writeBatch(db);
    users.forEach(user => {
      const record = meeting.records?.find(r => r.userId === user.id);
      if (!record || record.status === 'Mazeretli') return; 
      
      let kmToRevert = record.status === 'Geldi' ? -50 : 100;
      const updatedHistory = (user.rideHistory || []).filter(h => !h.id.toString().startsWith(`m_`) || !h.title.includes(meeting.date));
      
      batch.set(doc(db, 'users', getUserDocId(user)), sanitizeUser({
        ...user,
        totalKm: Number(user.totalKm || 0) + Number(kmToRevert),
        rideHistory: updatedHistory,
      }));
    });
    
    batch.delete(doc(db, 'meetings', meetingId.toString()));
    await batch.commit();
  };

  // Sürüş
  const addRide = async (rideData) => {
    const newRide = { ...rideData, id: Date.now(), status: 'Bekliyor', createdAt: new Date().toISOString() };
    await setDoc(doc(db, 'rides', newRide.id.toString()), newRide);
    const actor = (rideData.author || getActorNick()).toString().trim().toUpperCase();
    broadcastNotification({
      title: `🛣️ Yeni Sürüş • ${actor}`,
      body: `${actor} ekledi: ${rideData.title || 'Yeni Sürüş'} (${rideData.km} KM)${rideData.route ? ' • ' + rideData.route : ''} — Onay bekliyor.`,
      url: '/rides',
      excludeUserId: currentUser?.id
    });
    return newRide;
  };
  const approveRide = async (rideId) => {
    const ride = rides.find(r => r.id === rideId);
    if (!ride || ride.status === 'Onaylandı') return;
    
    const batch = writeBatch(db);
    users.forEach(u => {
      if (!ride.participants.map(String).includes(String(u.id))) return;
      batch.set(doc(db, 'users', getUserDocId(u)), sanitizeUser({
        ...u,
        totalKm: Number(u.totalKm || 0) + Number(ride.km),
        rideHistory: [...(u.rideHistory || []), { id: `r_${rideId}`, title: ride.title, km: ride.km, date: ride.date || new Date().toISOString().split('T')[0] }],
      }));
    });
    batch.set(doc(db, 'rides', rideId.toString()), { ...ride, status: 'Onaylandı' });
    await batch.commit();
    const actor = getActorNick();
    broadcastNotification({
      title: `🏍️ Sürüş Onaylandı • ${actor}`,
      body: `${actor} onayladı: ${ride.title || 'Kulüp Sürüşü'} (+${ride.km} KM)${ride.route ? ' • ' + ride.route : ''}`,
      url: '/rides',
      excludeUserId: currentUser?.id
    });
  };
  const deleteRide = async (rideId) => {
    const ride = rides.find(r => r.id === rideId);
    if (!ride) return;
    
    const batch = writeBatch(db);
    
    if (ride.status === 'Onaylandı') {
      users.forEach(user => {
        if (!ride.participants.map(String).includes(String(user.id))) return;
        
        const historyIndex = (user.rideHistory || []).findIndex(h => h.id === `r_${rideId}` || h.id === `r_${rideId}_${user.id}`);
        let updatedHistory = [...(user.rideHistory || [])];
        if (historyIndex > -1) {
          updatedHistory.splice(historyIndex, 1);
        }
        
        // Sadece silinen sürüşün KM'sini düş (toplantı ve bireysel KM'leri koru)
        const nextTotalKm = Number(user.totalKm || 0) - Number(ride.km || 0);

        batch.set(doc(db, 'users', getUserDocId(user)), sanitizeUser({
          ...user,
          totalKm: nextTotalKm,
          rideHistory: updatedHistory,
        }));
      });
    }
    
    batch.delete(doc(db, 'rides', rideId.toString()));
    await batch.commit();
    const actor = getActorNick();
    broadcastNotification({
      title: `🗑️ Sürüş Silindi • ${actor}`,
      body: `${actor}, "${ride.title || 'Sürüş'}" (${ride.km} KM) kaydını kaldırdı.`,
      url: '/rides',
      excludeUserId: currentUser?.id
    });
    toast.success('Sürüş tamamen silindi ve tüm KMler geri alındı.');
  };

  const updateRide = async (rideId, newKm, newTitle, newRoute) => {
    const ride = rides.find(r => r.id === rideId);
    if (!ride) return;

    const batch = writeBatch(db);
    const parsedKm = Number(newKm);
    const kmDiff = parsedKm - ride.km;

    batch.update(doc(db, 'rides', rideId.toString()), {
      km: parsedKm,
      title: newTitle,
      route: newRoute || ''
    });

    if (ride.status === 'Onaylandı') {
      users.forEach(user => {
        if (!ride.participants.map(String).includes(String(user.id))) return;
        
        const historyIndex = (user.rideHistory || []).findIndex(h => h.id === `r_${rideId}` || h.id === `r_${rideId}_${user.id}`);
        let updatedHistory = [...(user.rideHistory || [])];
        if (historyIndex > -1) {
          updatedHistory[historyIndex] = {
            ...updatedHistory[historyIndex],
            title: newTitle,
            km: parsedKm
          };
        }
        
        // Sadece KM farkını yansıt (toplantı ve bireysel KM'leri koru)
        const nextTotalKm = Number(user.totalKm || 0) + Number(kmDiff);
        
        batch.update(doc(db, 'users', getUserDocId(user)), cleanData({
          totalKm: nextTotalKm,
          rideHistory: updatedHistory,
        }));
      });
    }

    await batch.commit();
    const actor = getActorNick();
    broadcastNotification({
      title: `✏️ Sürüş Güncellendi • ${actor}`,
      body: `${actor} düzenledi: ${newTitle || ride.title} (${parsedKm} KM)${newRoute ? ' • ' + newRoute : ''}`,
      url: '/rides',
      excludeUserId: currentUser?.id
    });
    toast.success('Sürüş başarıyla güncellendi.');
  };

  // Manuel KM Talepleri
  const addKmRequest = async (userId, km, description, author) => {
    const req = { id: Date.now(), userId, km: Number(km), description, author, status: 'Bekliyor', date: new Date().toISOString() };
    await setDoc(doc(db, 'kmRequests', req.id.toString()), req);
    const actor = (author || getActorNick()).toString().trim().toUpperCase();
    broadcastNotification({
      title: `📏 Yeni KM Talebi • ${actor}`,
      body: `${actor}: ${description || 'Sürüş KM talebi'} (+${km} KM) onay bekliyor.`,
      url: '/km-management',
      targetRoles: ['Başkan', 'Koç', 'Yol Kaptanı'],
      excludeUserId: currentUser?.id
    });
  };
  const approveKmRequest = async (reqId) => {
    const req = kmRequests.find(r => r.id === reqId);
    if (!req || req.status !== 'Bekliyor') return;
    
    const batch = writeBatch(db);
    const user = users.find(u => String(u.id) === String(req.userId));
    if(user) {
      batch.set(doc(db, 'users', getUserDocId(user)), sanitizeUser({
        ...user,
        totalKm: Number(user.totalKm || 0) + Number(req.km),
        rideHistory: [...(user.rideHistory || []), { id: `kmreq_${reqId}`, title: req.description, km: req.km, date: new Date().toISOString().split('T')[0] }],
      }));
    }
    batch.set(doc(db, 'kmRequests', reqId.toString()), { ...req, status: 'Onaylandı' });
    await batch.commit();
    const actor = getActorNick();
    broadcastNotification({
      title: `✅ KM Onaylandı • ${actor}`,
      body: `${actor}, ${(user?.nick || 'Üye').toUpperCase()} için +${req.km} KM onayladı${req.description ? ' (' + req.description + ')' : ''}.`,
      url: '/rides',
      excludeUserId: currentUser?.id
    });
  };
  const rejectKmRequest = async (reqId) => {
    const req = kmRequests.find(r => r.id === reqId);
    if(req) await setDoc(doc(db, 'kmRequests', reqId.toString()), { ...req, status: 'Reddedildi' });
  };

  const updateKmRequest = async (reqId, newKm, newDescription, newRoute) => {
    try {
      const req = kmRequests.find(r => r.id === reqId);
      if (!req) {
        toast.error("Düzenlenecek kayıt bulunamadı!");
        return;
      }

      const batch = writeBatch(db);
      const parsedKm = Number(newKm);

      // kmRequests Güncelleme
      batch.update(doc(db, 'kmRequests', reqId.toString()), {
        km: parsedKm,
        description: newDescription,
        route: newRoute || ''
      });

      if (req.status === 'Onaylandı') {
        const user = users.find(u => String(u.id) === String(req.userId));
        if (user) {
          // totalKm Güncelleme (eskiyi çıkar, yenisini ekle)
          const kmDiff = parsedKm - req.km;
          
          // rideHistory Güncelleme
          const historyIndex = (user.rideHistory || []).findIndex(h => 
            h.id === `kmreq_${reqId}` || 
            (req.linkedRideId && h.id === `r_${req.linkedRideId}_${user.id}`) ||
            h.id === `kmreq_legacy_${reqId}` ||
            h.id === `kmreq_legacy_missing_${reqId}` ||
            (h.title === req.description && h.km === req.km)
          );

          let updatedHistory = [...(user.rideHistory || [])];
          if (historyIndex > -1) {
            updatedHistory[historyIndex] = {
              ...updatedHistory[historyIndex],
              title: newDescription,
              km: parsedKm
            };
          }

          batch.update(doc(db, 'users', getUserDocId(user)), cleanData({
            totalKm: Number(user.totalKm || 0) + Number(kmDiff),
            rideHistory: updatedHistory
          }));
        }

        // Eğer linkedRideId varsa, rides tablosundaki ilgili sürüşü de güncelle
        if (req.linkedRideId) {
          batch.update(doc(db, 'rides', req.linkedRideId.toString()), {
            km: parsedKm,
            title: newDescription,
            route: newRoute || ''
          });
        }
      }

      await batch.commit();
      const actor = getActorNick();
      broadcastNotification({
        title: `✏️ KM Kaydı Güncellendi • ${actor}`,
        body: `${actor} düzenledi: ${newDescription || req.description || 'KM Kaydı'} (${parsedKm} KM)${newRoute ? ' • ' + newRoute : ''}`,
        url: '/rides',
        excludeUserId: currentUser?.id
      });
      toast.success("Kayıt başarıyla güncellendi!");
    } catch (error) {
      console.error("Güncelleme hatası:", error);
      toast.error("Güncelleme sırasında bir hata oluştu.");
    }
  };

  const deleteKmRequest = async (reqId) => {
    try {
      const req = kmRequests.find(r => r.id === reqId);
      if (!req) {
        toast.error("Silinecek kayıt bulunamadı veya daha önce silinmiş!");
        return;
      }
      
      const batch = writeBatch(db);
      
      if (req.status === 'Onaylandı') {
        const user = users.find(u => String(u.id) === String(req.userId));
        if (user) {
          const historyIndex = (user.rideHistory || []).findIndex(h => 
            h.id === `kmreq_${reqId}` || 
            (req.linkedRideId && h.id === `r_${req.linkedRideId}_${user.id}`) ||
            (h.title === req.description && h.km === req.km)
          );
          
          let updatedHistory = [...(user.rideHistory || [])];
          if (historyIndex > -1) {
            updatedHistory.splice(historyIndex, 1);
          }
          
          batch.set(doc(db, 'users', getUserDocId(user)), sanitizeUser({
            ...user,
            totalKm: Number(user.totalKm || 0) - Number(req.km),
            rideHistory: updatedHistory
          }));
        }
      }
      
      if (req.linkedRideId) {
        const linkedRide = rides.find(r => r.id === req.linkedRideId);
        if (linkedRide) {
           const updatedParticipants = linkedRide.participants.filter(pid => pid !== req.userId);
           if (updatedParticipants.length === 0) {
             batch.delete(doc(db, 'rides', req.linkedRideId.toString()));
           } else {
             batch.update(doc(db, 'rides', req.linkedRideId.toString()), { participants: updatedParticipants });
           }
        }
      }
      
      batch.delete(doc(db, 'kmRequests', reqId.toString()));
      await batch.commit();
      toast.success("Kayıt başarıyla silindi ve KM geri alındı!");
    } catch (err) {
      console.error("deleteKmRequest hatası:", err);
      toast.error("Silme başarısız: " + err.message);
    }
  };
  const applyKmToUsers = async (userIds, km, title, route, author) => {
    const timeNow = Date.now();
    const batch = writeBatch(db);
    const dateStr = new Date().toISOString().split('T')[0];
    
    // Aynı gün, aynı başlık ve aynı KM ile oluşturulmuş manuel bir sürüş var mı?
    const existingRide = rides.find(r => 
      r.isManual === true &&
      r.date === dateStr &&
      (r.title || '').trim().toLowerCase() === (title || 'Manuel KM Girişi').trim().toLowerCase() &&
      Number(r.km) === Number(km)
    );

    let rideId = timeNow;
    
    if (existingRide) {
      rideId = existingRide.id;
      // Mevcut katılımcıları ve yeni katılımcıları birleştir (tekrarsız)
      const mergedParticipants = [...new Set([...(existingRide.participants || []).map(String), ...userIds.map(String)])];
      batch.update(doc(db, 'rides', rideId.toString()), {
        participants: mergedParticipants
      });
    } else {
      batch.set(doc(db, 'rides', rideId.toString()), {
        id: rideId,
        title: title || 'Manuel KM Girişi',
        route: route || 'Belirtilmedi',
        km: Number(km),
        participants: userIds.map(String),
        status: 'Onaylandı',
        author: author,
        date: dateStr,
        createdAt: new Date().toISOString(),
        isManual: true
      });
    }
    
    userIds.forEach((uid, index) => {
      const reqId = timeNow + index + 1;
      const desc = route ? `${title} (${route})` : title;
      const req = { id: reqId, userId: uid, km: Number(km), description: desc, author, status: 'Onaylandı', date: new Date().toISOString(), linkedRideId: rideId };
      batch.set(doc(db, 'kmRequests', reqId.toString()), req);
      
      const user = users.find(u => String(u.id) === String(uid));
      if(user) {
        batch.set(doc(db, 'users', getUserDocId(user)), sanitizeUser({
          ...user,
          totalKm: Number(user.totalKm || 0) + Number(km),
          rideHistory: [...(user.rideHistory || []), { id: `r_${rideId}_${uid}`, title: title, km: Number(km), date: new Date().toISOString().split('T')[0] }],
        }));
      }
    });
    await batch.commit();
    broadcastNotification({
      title: '⚡ KM İşlemi Yapıldı',
      body: `${author || currentUser?.nick || 'Yönetim'}: ${title || 'KM Güncellemesi'} (${km >= 0 ? '+' : ''}${km} KM • ${userIds.length} üye)`,
      url: '/rides',
      excludeUserId: currentUser?.id
    });
    return rideId;
  };
  const deleteUserRideHistory = async (userId, historyId) => {
    const user = users.find(u => String(u.id) === String(userId));
    if (!user) return;
    const historyRecord = (user.rideHistory || []).find(h => h.id === historyId);
    if (!historyRecord) return;
    
    await setDoc(doc(db, 'users', getUserDocId(user, userId)), sanitizeUser({
      ...user,
      totalKm: Number(user.totalKm || 0) - Number(historyRecord.km),
      rideHistory: (user.rideHistory || []).filter(h => h.id !== historyId),
    }));
  };

  // Kasa
  const addTransaction = async (type, amount, description) => {
    const tx = { id: Date.now(), date: new Date().toISOString(), type, amount: Number(amount), description };
    const newBalance = type === 'Gelir' ? treasury.balance + Number(amount) : treasury.balance - Number(amount);
    await setDoc(doc(db, 'system', 'treasury'), {
      balance: newBalance,
      transactions: [tx, ...treasury.transactions]
    });
    const actor = getActorNick();
    broadcastNotification({
      title: `💰 Kasa ${type} • ${actor}`,
      body: `${actor}: ${Number(amount).toLocaleString('tr-TR')} TL — ${description}`,
      url: '/treasury',
      targetRoles: ['Başkan', 'Sayman'],
      excludeUserId: currentUser?.id
    });
  };
  const deleteTransaction = async (txId) => {
    const tx = treasury.transactions.find(t => t.id === txId);
    if (!tx) return;
    const newBalance = tx.type === 'Gelir' ? treasury.balance - tx.amount : treasury.balance + tx.amount;
    await setDoc(doc(db, 'system', 'treasury'), {
      balance: newBalance,
      transactions: treasury.transactions.filter(t => t.id !== txId)
    });
  };
  const assignDebt = async (userId, amount, description) => {
    const user = users.find(u => String(u.id) === String(userId));
    if(user) {
      const docId = getUserDocId(user, userId);
      const newDesc = description
        ? (user.debtDesc ? `${user.debtDesc} | ${description}` : description)
        : (user.debtDesc || '');
      await setDoc(doc(db, 'users', docId), sanitizeUser({
        ...user,
        debt: (user.debt || 0) + Number(amount),
        debtDesc: newDesc
      }));
    }
  };
  const collectDebt = async (userId) => {
    const user = users.find(u => String(u.id) === String(userId));
    if (!user || !user.debt) return;
    
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', getUserDocId(user, userId)), sanitizeUser({ ...user, debt: 0, debtDesc: '' }));
    
    const tx = { id: Date.now(), date: new Date().toISOString(), type: 'Gelir', amount: user.debt, description: `${user.nick} — Aidat/Borç Tahsilatı` };
    batch.set(doc(db, 'system', 'treasury'), cleanData({
      balance: treasury.balance + user.debt,
      transactions: [tx, ...treasury.transactions]
    }));
    
    await batch.commit();
  };
  const promoteUserRole = async (userId, newRole, fieldToUpdate) => {
    const user = users.find(u => String(u.id) === String(userId));
    if (!user) return;
    
    await setDoc(doc(db, 'users', getUserDocId(user, userId)), sanitizeUser({ 
      ...user, 
      role: newRole, 
      [fieldToUpdate]: new Date().toISOString().split('T')[0] 
    }));
    const actor = getActorNick();
    broadcastNotification({
      title: `🎖️ Görev / Yelek Güncellemesi • ${actor}`,
      body: `${actor}, ${(user.nick || 'Üye').toUpperCase()} üyesinin görevini "${newRole}" olarak güncelledi.`,
      url: '/members',
      excludeUserId: currentUser?.id
    });
  };

  const cancelDebt = async (userId) => {
    const user = users.find(u => String(u.id) === String(userId));
    if(user) await setDoc(doc(db, 'users', getUserDocId(user, userId)), sanitizeUser({ ...user, debt: 0, debtDesc: '' }));
  };

  const addMonthlyDues = async (amount) => {
    const batch = writeBatch(db);
    const activeUsers = users.filter(u => u.status === 'Aktif');
    activeUsers.forEach(u => {
      batch.set(doc(db, 'users', getUserDocId(u)), sanitizeUser({ ...u, debt: (u.debt || 0) + Number(amount) }));
    });
    await batch.commit();
  };

  const removeMonthlyDues = async (amount) => {
    const batch = writeBatch(db);
    const activeUsers = users.filter(u => u.status === 'Aktif');
    activeUsers.forEach(u => {
      const newDebt = Math.max(0, (u.debt || 0) - Number(amount));
      batch.set(doc(db, 'users', getUserDocId(u)), sanitizeUser({ ...u, debt: newDebt }));
    });
    await batch.commit();
  };

  const assignReceivable = async (userId, amount, description) => {
    const user = users.find(u => String(u.id) === String(userId));
    if(user) {
      const docId = getUserDocId(user, userId);
      const newDesc = user.receivableDesc ? user.receivableDesc + ' | ' + description : description;
      await setDoc(doc(db, 'users', docId), sanitizeUser({ 
        ...user, 
        receivable: (user.receivable || 0) + Number(amount),
        receivableDesc: newDesc 
      }));
    }
  };

  const collectReceivable = async (userId) => {
    const user = users.find(u => String(u.id) === String(userId));
    if (!user || !user.receivable) return;
    
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', getUserDocId(user, userId)), sanitizeUser({ ...user, receivable: 0, receivableDesc: '' }));
    
    const tx = { id: Date.now(), date: new Date().toISOString(), type: 'Gider', amount: user.receivable, description: `${user.nick} — Kulüpten Alacağın Ödenmesi` };
    batch.set(doc(db, 'system', 'treasury'), cleanData({
      balance: treasury.balance - user.receivable,
      transactions: [tx, ...treasury.transactions]
    }));
    
    await batch.commit();
  };

  const cancelReceivable = async (userId) => {
    const user = users.find(u => String(u.id) === String(userId));
    if(user) await setDoc(doc(db, 'users', getUserDocId(user, userId)), sanitizeUser({ ...user, receivable: 0, receivableDesc: '' }));
  };

  // Duyurular
  const addAnnouncement = async (data, author) => {
    const a = { ...data, id: Date.now(), author };
    if (data.targetRole) a.targetRole = data.targetRole;
    await setDoc(doc(db, 'announcements', a.id.toString()), a);
    const actor = (author && author !== 'YÖNETİM' && author !== 'SİSTEM' ? author : getActorNick()).toString().trim().toUpperCase();
    const isEv = data.isEvent !== false && !data.isMotm;
    const notifTitle = isEv ? `📅 Yeni Etkinlik • ${actor}` : `📢 Yeni Duyuru • ${actor}`;
    const notifBody = data.title
      ? `${data.title}${data.location ? ' • 📍 ' + data.location : ''}${data.date ? ' (' + data.date.substring(0, 10) + ')' : ''}`
      : `${actor} yeni bir kulüp duyurusu yayınladı!`;
    broadcastNotification({
      title: notifTitle,
      body: notifBody,
      url: '/announcements',
      targetRoles: data.targetRole ? [data.targetRole] : null,
      excludeUserId: currentUser?.id
    });
  };
  const deleteAnnouncement = async (id) => {
    const existing = announcements.find(a => String(a.id) === String(id));
    await deleteDoc(doc(db, 'announcements', id.toString()));
    if (existing) {
      const actor = getActorNick();
      const isEv = existing.isEvent !== false && !existing.isMotm;
      broadcastNotification({
        title: `🗑️ ${isEv ? 'Etkinlik' : 'Duyuru'} Kaldırıldı • ${actor}`,
        body: `${actor}, "${existing.title || 'Kayıt'}" duyurusunu kaldırdı.`,
        url: '/announcements',
        excludeUserId: currentUser?.id
      });
    }
  };
  const updateAnnouncement = async (id, data) => {
    // Katılım butonu tıklaması veya otomatik Ayın Üyesi onarımı hariç tüm düzenlemelerde düzenleyen bilgisini kaydet ve bildir
    const keys = Object.keys(data || {});
    const isAttendanceOnly = keys.length === 1 && keys[0] === 'attendance';
    const isContentEdit = keys.length > 0 && !isAttendanceOnly && !data.isMotm;
    const payload = isContentEdit
      ? { ...data, updatedBy: currentUser?.nick || 'Yönetim', updatedAt: new Date().toISOString() }
      : data;
    await setDoc(doc(db, 'announcements', id.toString()), payload, { merge: true });
    if (isContentEdit) {
      const existing = announcements.find(a => String(a.id) === String(id));
      const actor = getActorNick();
      const isEv = (data.isEvent ?? existing?.isEvent) !== false;
      broadcastNotification({
        title: `✏️ ${isEv ? 'Etkinlik' : 'Duyuru'} Güncellendi • ${actor}`,
        body: `${actor} güncelledi: ${data.title || existing?.title || 'Kulüp Duyurusu'}${data.location ? ' • 📍 ' + data.location : ''}`,
        url: '/announcements',
        targetRoles: (data.targetRole || existing?.targetRole) ? [data.targetRole || existing?.targetRole] : null,
        excludeUserId: currentUser?.id
      });
    }
  };

  // Ayın Üyesi
  const setMemberOfMonth = async (userId, month, reason, revealDate, hideDate) => {
    await setDoc(doc(db, 'system', 'memberOfMonth'), {
      userId,
      month,
      reason,
      revealDate: revealDate || null,   // "15" gibi - ayın kaçında duyurulsun
      hideDate: hideDate || null,       // "25" gibi - ayın kaçına kadar görünsün
      announced: false,
      createdAt: new Date().toISOString(),
      createdBy: currentUser?.nick || 'Başkan'
    });
  };
  const updateMemberOfMonth = async (data) => {
    await setDoc(doc(db, 'system', 'memberOfMonth'), data, { merge: true });
  };

  // Talepler (Feedbacks)
  const addFeedback = async (data) => {
    const feedback = { ...data, id: Date.now(), status: 'Bekliyor', date: new Date().toISOString() };
    await setDoc(doc(db, 'feedbacks', feedback.id.toString()), feedback);
    const actor = (data?.author || getActorNick()).toString().trim().toUpperCase();
    broadcastNotification({
      title: `💡 Yeni Talep • ${actor}`,
      body: `${actor}: ${data?.title || data?.message || 'Yeni geri bildirim gönderdi.'}`,
      url: '/feedbacks',
      targetRoles: ['Başkan'],
      excludeUserId: currentUser?.id
    });
  };
  const deleteFeedback = async (id) => {
    await deleteDoc(doc(db, 'feedbacks', id.toString()));
  };

  // Kardeşlik Köprüsü (Bize Gelen Misafirler & Bizim Gittiklerimiz)
  const addGuest = async (guestData) => {
    const id = Date.now();
    const docRef = doc(db, 'guests', id.toString());
    const direction = guestData.direction === 'outgoing' ? 'outgoing' : 'incoming';
    const newGuest = cleanData({
      id,
      ...guestData,
      direction,
      addedBy: currentUser?.nick || 'Yönetim',
      createdAt: new Date().toISOString()
    });
    await setDoc(docRef, newGuest);
    const isOutgoing = direction === 'outgoing';
    addAdminLog(
      isOutgoing ? 'ZİYARET_EKLENDİ' : 'MİSAFİR_EKLENDİ',
      `${currentUser?.nick} ${isOutgoing ? 'yeni ziyaret kaydı' : 'yeni misafir kaydı'} ekledi: ${guestData.location || ''} (${guestData.guestNames || ''})`
    );
    const actor = getActorNick();
    broadcastNotification({
      title: isOutgoing ? `🏍️ Yeni Ziyaret • ${actor}` : `🤝 Yeni Misafir • ${actor}`,
      body: isOutgoing
        ? `${actor} ekledi: ${guestData.location || 'Temsilcilik'} ziyareti (${guestData.guestCount || 1} üye) — ${guestData.guestNames || ''}`
        : `${actor} ekledi: ${guestData.location || 'Malatya'} (${guestData.guestCount || 1} misafir) — ${guestData.guestNames || ''}`,
      url: '/guests',
      excludeUserId: currentUser?.id
    });
  };

  const updateGuest = async (id, updatedFields) => {
    const target = guests.find(g => g.id === id || g.docId === id);
    const docId = target?.docId || id.toString();
    const docRef = doc(db, 'guests', docId);
    await setDoc(docRef, cleanData({ ...target, ...updatedFields }), { merge: true });
    addAdminLog('MİSAFİR_GÜNCELLENDİ', `${currentUser?.nick} misafir kaydını güncelledi: ${updatedFields.location || target?.location || ''}`);
    const actor = getActorNick();
    broadcastNotification({
      title: `✏️ Kardeşlik Köprüsü Güncellendi • ${actor}`,
      body: `${actor} düzenledi: ${updatedFields.location || target?.location || 'Kayıt'} (${updatedFields.guestNames || target?.guestNames || ''})`,
      url: '/guests',
      excludeUserId: currentUser?.id
    });
  };

  const deleteGuest = async (id) => {
    const target = guests.find(g => g.id === id || g.docId === id);
    const docId = target?.docId || id.toString();
    await deleteDoc(doc(db, 'guests', docId));
    addAdminLog('MİSAFİR_SİLİNDİ', `${currentUser?.nick} misafir kaydını sildi`);
    const actor = getActorNick();
    broadcastNotification({
      title: `🗑️ Kardeşlik Köprüsü Kaydı Silindi • ${actor}`,
      body: `${actor}, ${target?.location || 'Kardeşlik Köprüsü'} kaydını sildi.`,
      url: '/guests',
      excludeUserId: currentUser?.id
    });
  };

  // Yıllık Rapor Oluşturma & Yıl Sonu Devri
  const generateYearlyReport = (targetYearStr = '2026') => {
    const currentYearStr = new Date().getFullYear().toString();
    const isCurrentActiveYear = targetYearStr === currentYearStr;

    const activeUsers = users.filter(u => u.status === 'Aktif');
    const activeMembersCount = activeUsers.length;

    const yearRides = rides.filter(r => (r.date || '').startsWith(targetYearStr));
    const totalRideKmFromRides = yearRides.reduce((acc, r) => acc + (parseInt(r.km, 10) || 0), 0);

    // Eğer seçilen yıl aktif yıl ise (2026), Ana Sayfadaki toplam KM'yi kullan.
    // Eğer gelecek bir yıl ise (2027), veriler 0 olarak başlasın!
    const totalMembersKm = isCurrentActiveYear ? activeUsers.reduce((s, u) => s + (parseInt(u.totalKm, 10) || 0), 0) : 0;
    const totalRideKm = isCurrentActiveYear ? Math.max(totalMembersKm, totalRideKmFromRides) : totalRideKmFromRides;

    const monthlyKmTrend = Array(12).fill(0);
    const monthlyRidesTrend = Array(12).fill(0);

    yearRides.forEach(r => {
      if (r.date) {
        const m = parseInt(r.date.substring(5, 7), 10) - 1;
        if (m >= 0 && m < 12) {
          monthlyKmTrend[m] += parseInt(r.km, 10) || 0;
          monthlyRidesTrend[m] += 1;
        }
      }
    });

    // Aylık KM dağılımı senkronizasyonu
    const currentSum = monthlyKmTrend.reduce((a, b) => a + b, 0);
    if (currentSum > 0 && totalRideKm > currentSum) {
      const ratio = totalRideKm / currentSum;
      for (let i = 0; i < 12; i++) {
        monthlyKmTrend[i] = Math.round(monthlyKmTrend[i] * ratio);
      }
    } else if (currentSum === 0 && totalRideKm > 0) {
      const perMonth = Math.round(totalRideKm / 12);
      for (let i = 0; i < 12; i++) {
        monthlyKmTrend[i] = perMonth;
      }
    }

    // Yılın KM Şampiyonları (Aktif yıl için KM yapan üyeler, 2027 gibi gelecek yıllar için tamamen boş)
    const topKmUsers = isCurrentActiveYear
      ? [...users]
          .filter(u => u.status === 'Aktif' && (u.totalKm || 0) > 0)
          .sort((a, b) => (b.totalKm || 0) - (a.totalKm || 0))
          .slice(0, 5)
          .map(u => ({
            id: u.id,
            docId: u.docId,
            nick: u.nick,
            name: u.name,
            role: u.role,
            avatar: u.avatar || null,
            km: u.totalKm || 0,
            totalKm: u.totalKm || 0,
            rideHistory: u.rideHistory || []
          }))
      : [];

    const yearMeetings = meetings.filter(m => (m.date || '').startsWith(targetYearStr));
    let totalGeldi = 0, totalMazeretli = 0, totalYok = 0;
    const memberAttendanceMap = {};

    yearMeetings.forEach(m => {
      (m.records || []).forEach(r => {
        if (r.status === 'Geldi') {
          totalGeldi++;
          memberAttendanceMap[r.nick] = (memberAttendanceMap[r.nick] || 0) + 1;
        } else if (r.status === 'Mazeretli') {
          totalMazeretli++;
        } else if (r.status === 'Yok') {
          totalYok++;
        }
      });
    });

    const topDisciplinedUsers = yearMeetings.length > 0
      ? Object.entries(memberAttendanceMap)
          .map(([nick, count]) => {
            const u = users.find(x => x.nick === nick);
            return { nick, count, name: u?.name || '', role: u?.role || 'Üye', avatar: u?.avatar || null };
          })
          .sort((a, b) => b.count - a.count)
          .slice(0, 5)
      : [];

    // Tüm Üyelerin Yıllık Performans ve Katılım Dökümü (Eksiksiz Kulüp Kadrosu)
    const allMembersStats = (users || []).map(u => {
      const uIdStr = u.id ? String(u.id) : '';
      const uDocIdStr = u.docId ? String(u.docId) : '';
      const uNickLower = (u.nick || '').toLowerCase();
      const uNameLower = (u.name || '').toLowerCase();

      // Bu üyenin yıl içindeki sürüş sayısı
      const ridesCount = yearRides.filter(r => {
        if (!r.participants || !Array.isArray(r.participants)) return false;
        return r.participants.some(p => {
          const pStr = String(p).toLowerCase();
          return pStr === uIdStr || (uDocIdStr && pStr === uDocIdStr) || (uNickLower && pStr === uNickLower) || (uNameLower && pStr === uNameLower);
        });
      }).length;

      // Bu üyenin yıl içindeki toplantı katılımı
      let meetingsAttended = 0;
      let meetingsMazeretli = 0;
      let meetingsYok = 0;
      yearMeetings.forEach(m => {
        const rec = (m.records || []).find(r => 
          (r.userId && (String(r.userId) === uIdStr || (uDocIdStr && String(r.userId) === uDocIdStr))) ||
          (r.nick && uNickLower && r.nick.toLowerCase() === uNickLower)
        );
        if (rec) {
          if (rec.status === 'Geldi') meetingsAttended++;
          else if (rec.status === 'Mazeretli') meetingsMazeretli++;
          else if (rec.status === 'Yok') meetingsYok++;
        }
      });

      const totalKm = isCurrentActiveYear ? (parseInt(u.totalKm, 10) || 0) : (parseInt(u.lastYearKm, 10) || 0);
      const totalMeetingsCount = yearMeetings.length;
      const attendanceRate = totalMeetingsCount > 0 
        ? Math.round((meetingsAttended / totalMeetingsCount) * 100) 
        : 100;

      const estimatedLitres = Math.round((totalKm / 100) * 4.5);
      const estimatedFuelCost = Math.round(estimatedLitres * 43.5);

      return {
        id: u.id,
        docId: u.docId,
        nick: u.nick || 'İsimsiz',
        name: u.name || '',
        role: u.role || 'Üye',
        extraDuties: u.extraDuties || '',
        status: u.status || 'Aktif',
        avatar: u.avatar || null,
        bike: u.bike || null,
        joinDate: u.joinDate || '',
        hangaroundDate: u.hangaroundDate || '',
        prospectDate: u.prospectDate || '',
        vestDate: u.vestDate || '',
        totalKm,
        km: totalKm,
        ridesCount,
        meetingsAttended,
        meetingsMazeretli,
        meetingsYok,
        totalMeetingsCount,
        attendanceRate,
        estimatedLitres,
        estimatedFuelCost,
        rideHistory: u.rideHistory || []
      };
    }).sort((a, b) => {
      if (b.totalKm !== a.totalKm) return b.totalKm - a.totalKm;
      if (b.meetingsAttended !== a.meetingsAttended) return b.meetingsAttended - a.meetingsAttended;
      return (a.nick || '').localeCompare(b.nick || '', 'tr');
    });

    const yearGuests = guests.filter(g => (g.date || '').startsWith(targetYearStr));
    const totalGuestCount = yearGuests.reduce((acc, g) => acc + (parseInt(g.guestCount, 10) || 1), 0);
    const monthlyGuestsTrend = Array(12).fill(0);
    yearGuests.forEach(g => {
      if (g.date) {
        const m = parseInt(g.date.substring(5, 7), 10) - 1;
        if (m >= 0 && m < 12) {
          monthlyGuestsTrend[m] += parseInt(g.guestCount, 10) || 1;
        }
      }
    });

    const motmAnnouncements = announcements.filter(a =>
      (a.date || '').startsWith(targetYearStr) &&
      a.title && (a.title.includes('AYIN ÜYESİ') || a.title.includes('AYIN UYESI'))
    );

    const yearTransactions = (treasury?.transactions || []).filter(t => (t.date || '').startsWith(targetYearStr));
    const totalIncome = yearTransactions.filter(t => t.type === 'Gelir' || t.type === 'Tahsilat').reduce((acc, t) => acc + (parseFloat(t.amount) || 0), 0);
    const totalExpense = yearTransactions.filter(t => t.type === 'Gider').reduce((acc, t) => acc + (parseFloat(t.amount) || 0), 0);

    // Aylık Yakıt Hesaplaması (Ortalama 4.5 Litre / 100 KM - Pompa Ort. 43.5 ₺)
    const monthlyFuelLitres = Array(12).fill(0);
    const monthlyFuelCosts = Array(12).fill(0);

    for (let i = 0; i < 12; i++) {
      const mKm = monthlyKmTrend[i] || 0;
      const litres = Math.round((mKm / 100) * 4.5);
      monthlyFuelLitres[i] = litres;
      monthlyFuelCosts[i] = Math.round(litres * 43.5);
    }

    const estimatedLitres = monthlyFuelLitres.reduce((a, b) => a + b, 0);
    const estimatedFuelCost = monthlyFuelCosts.reduce((a, b) => a + b, 0);

    // Toplantı ortalama katılım hesabı
    const averageAttendancePerMeeting = yearMeetings.length > 0
      ? (totalGeldi / yearMeetings.length).toFixed(1)
      : '0';

    // Özel Unvanlar: Gece Kartalı (Gece sürüşü en çok olan) & Yol Kurdu (Tek seferde en yüksek KM sürüşü)
    const nightCounts = {};
    let maxSingleRide = null;
    yearRides.forEach(r => {
      const rKm = parseInt(r.km, 10) || 0;
      if (rKm > 0 && (!maxSingleRide || rKm > (parseInt(maxSingleRide.km, 10) || 0))) {
        maxSingleRide = r;
      }
      const text = `${r.title || ''} ${r.route || ''}`.toLowerCase();
      const isNight = text.includes('gece') || text.includes('night') || text.includes('akşam');
      if (isNight && Array.isArray(r.participants)) {
        r.participants.forEach(p => {
          const matched = users.find(u => String(u.id) === String(p) || (u.docId && String(u.docId) === String(p)));
          if (matched) {
            nightCounts[matched.nick] = (nightCounts[matched.nick] || 0) + 1;
          }
        });
      }
    });

    const nightTop = Object.entries(nightCounts).sort((a, b) => b[1] - a[1])[0];
    const nightRider = nightTop
      ? { nick: nightTop[0], count: nightTop[1] }
      : (allMembersStats.filter(m => m.ridesCount > 0).sort((a, b) => b.ridesCount - a.ridesCount)[0]
          ? {
              nick: allMembersStats.filter(m => m.ridesCount > 0).sort((a, b) => b.ridesCount - a.ridesCount)[0].nick,
              count: allMembersStats.filter(m => m.ridesCount > 0).sort((a, b) => b.ridesCount - a.ridesCount)[0].ridesCount,
              isGeneralRides: true
            }
          : null);

    let ironButt = null;
    if (maxSingleRide) {
      const firstPart = Array.isArray(maxSingleRide.participants) && maxSingleRide.participants.length > 0
        ? users.find(u => String(u.id) === String(maxSingleRide.participants[0]) || (u.docId && String(u.docId) === String(maxSingleRide.participants[0])))
        : null;
      ironButt = {
        nick: maxSingleRide.participants?.length > 1
          ? `${maxSingleRide.title || 'Grup Sürüşü'} (${maxSingleRide.participants.length} Üye)`
          : (firstPart?.nick || maxSingleRide.title || 'Kayıtlı Sürüş'),
        km: parseInt(maxSingleRide.km, 10) || 0,
        title: maxSingleRide.title || ''
      };
    }

    return {
      year: targetYearStr,
      generatedAt: new Date().toISOString(),
      generatedBy: currentUser?.nick || 'Başkan',
      stats: {
        totalRideKm,
        totalRidesCount: yearRides.length,
        totalMeetingsCount: yearMeetings.length,
        activeMembersCount,
        totalGuestsCount: totalGuestCount,
        guestVisitsCount: yearGuests.length,
        totalIncome,
        totalExpense,
        estimatedLitres,
        estimatedFuelCost,
        totalLitres: estimatedLitres,
        totalFuelCost: estimatedFuelCost,
        averageAttendancePerMeeting,
      },
      trends: {
        monthlyKmTrend,
        monthlyRidesTrend,
        monthlyGuestsTrend,
        monthlyFuelLitres,
        monthlyFuelCosts,
      },
      hallOfFame: {
        topKmUsers,
        topDisciplinedUsers,
        nightRider,
        ironButt,
        motmChronology: motmAnnouncements.map(a => ({ title: a.title, date: a.date, desc: a.desc })),
      },
      allMembersStats,
      attendanceSummary: {
        totalGeldi,
        totalMazeretli,
        totalYok,
        totalMeetingsCount: yearMeetings.length,
        averageAttendancePerMeeting,
        attendanceRate: (totalGeldi + totalMazeretli + totalYok) > 0
          ? Math.round((totalGeldi / (totalGeldi + totalMazeretli + totalYok)) * 100)
          : 100,
      }
    };
  };

  const runYearEndRollover = async (targetYearStr = '2026', isAutomatic = false) => {
    const report = generateYearlyReport(targetYearStr);
    const nextYearStr = (parseInt(targetYearStr, 10) + 1).toString();

    const archiveData = cleanData({
      year: targetYearStr,
      archivedAt: new Date().toISOString(),
      archivedBy: isAutomatic ? '1 Ocak Sistemi (Otomatik)' : (currentUser?.nick || 'Başkan'),
      report,
      rides: rides.filter(r => (r.date || '').startsWith(targetYearStr)),
      announcements: announcements.filter(a => (a.date || '').startsWith(targetYearStr)),
      kmRequests: kmRequests.filter(k => (k.date || '').startsWith(targetYearStr)),
      guests: guests.filter(g => (g.date || '').startsWith(targetYearStr)),
      meetings: meetings.filter(m => (m.date || '').startsWith(targetYearStr)),
    });

    await setDoc(doc(db, 'yearlyArchives', targetYearStr), archiveData);

    // Üyelerin KM sayaçlarını yeni yıl için sıfırla (Profil, Borç/Alacak ve Rol KORUNUR)
    const batch = writeBatch(db);
    users.forEach(u => {
      const uRef = doc(db, 'users', u.docId || u.id.toString());
      batch.update(uRef, { lastYearKm: u.totalKm || 0, totalKm: 0 });
    });
    await batch.commit();

    // 📣 1. Otomatik Resmi Kulüp Duyurusu Yayınla
    const annId = Date.now();
    const annTitle = `🏆 ${targetYearStr} YILI RESMİ FAALİYET KÜTÜĞÜ VE RAPORU YAYINLANDI!`;
    const annDesc = `Değerli TRCC Malatya Ailesi,\n\n${targetYearStr} motosiklet sezonumuz başarıyla tamamlanmış, tüm sürüşlerimiz, toplantılarımız ve kardeşliğimiz kulüp kütüğüne işlenmiştir.\n\n${targetYearStr} yılına ait detaylı faaliyet ve performans raporunu ARŞİV sayfamızdan inceleyebilir ve resmi A4 PDF dokümanını cihazınıza indirebilirsiniz.\n\n${nextYearStr} yeni sezonu için tüm üyelerimizin kilometre sayaçları sıfırlanmıştır.\n\nYeni sezonda kazasız belasız, rüzgarı bol sürüşler dileriz! Tekerinize taş değmesin!\n\n— TRCC MALATYA YÖNETİMİ`;

    await setDoc(doc(db, 'announcements', annId.toString()), cleanData({
      id: annId,
      title: annTitle,
      desc: annDesc,
      date: new Date().toISOString().split('T')[0],
      author: 'TRCC YÖNETİMİ',
      isEvent: false
    }));

    // 📲 2. Tüm Cihazlara PWA Bildirimi Yayınla
    broadcastNotification({
      title: `🏆 TRCC MALATYA • ${targetYearStr} Yıllık Raporu Yayında!`,
      body: `${targetYearStr} Yılı Faaliyet Kütüğü hazır. İncelemek ve PDF indirmek için dokunun.`,
      url: '/yearly-report'
    });

    // 📜 3. Resmi İşlem Logu Kaydet
    addAdminLog(
      isAutomatic ? 'OTOMATIK_YIL_SONU_DEVRI' : 'YIL_SONU_DEVRI',
      isAutomatic
        ? `1 Ocak sistemi tarafından ${targetYearStr} yılı otomatik olarak kütüğe arşivlendi, resmi duyuru asıldı ve ${nextYearStr} yeni sezonu başlatıldı.`
        : `${currentUser?.nick || 'Başkan'} tarafından ${targetYearStr} yılı devri yapıldı, duyuru asıldı ve ${nextYearStr} dönemi başlatıldı.`,
      'yearlyArchives',
      targetYearStr
    );

    toast.success(`🎉 ${targetYearStr} Yılı Başarıyla Arşivlendi! ${nextYearStr} dönemi başlatıldı.`);
  };

  // ── 1 OCAK OTOMATİK YIL DEVRİ TETİKLEYİCİSİ ──
  const autoRolloverLockRef = useRef(false);

  useEffect(() => {
    if (!users.length || !yearlyArchivesLoaded || autoRolloverLockRef.current) return;
    if (!hasRole(['Başkan'])) return;

    const checkAutoRollover = async () => {
      const now = new Date();
      const currentYear = now.getFullYear();
      const previousYear = (currentYear - 1).toString();

      // Sadece 2026 sonrasındaki yeni yıllarda (yani 2027 ve sonrası 1 Ocak geldiğinde)
      if (currentYear <= 2026) return;

      // Önceki yılın arşivi yerel listede zaten var mı?
      const alreadyArchived = yearlyArchives.some(y => y.year === previousYear);
      if (alreadyArchived) return;

      // Çift tetiklenmeyi önlemek için kilit
      const lockKey = `auto_rollover_in_progress_${previousYear}`;
      if (sessionStorage.getItem(lockKey)) return;
      sessionStorage.setItem(lockKey, 'true');
      autoRolloverLockRef.current = true;

      try {
        // Firestore üzerinden canlı doğrulama (race condition koruması)
        const existingSnap = await getDoc(doc(db, 'yearlyArchives', previousYear));
        if (existingSnap.exists()) {
          return;
        }
        console.log(`[TRCC SİSTEM] 1 Ocak devri tetiklendi. ${previousYear} yılı arşive aktarılıyor...`);
        await runYearEndRollover(previousYear, true);
      } catch (err) {
        console.error('[TRCC SİSTEM] Otomatik devir hatası:', err);
        sessionStorage.removeItem(lockKey);
        autoRolloverLockRef.current = false;
      }
    };

    checkAutoRollover();
  }, [users.length, yearlyArchives, yearlyArchivesLoaded, currentUser?.role]);

  const value = {
    users, currentUser, setCurrentUser,
    meetings, rides, treasury, announcements, kmRequests,
    // Auth
    login, logout, changePassword, requestPasswordReset,
    // Rol
    hasRole,
    // Üye
    addUser, updateUser, deleteUser, archiveUser, suspendUser, unsuspendUser, promoteUserRole,
    // Toplantı
    saveMeetingAttendance, deleteMeeting,
    // Sürüş & KM
    addRide, approveRide, deleteRide, updateRide,
    addKmRequest,
    approveKmRequest,
    rejectKmRequest,
    deleteKmRequest,
    updateKmRequest, applyKmToUsers, deleteUserRideHistory,
    // Kasa
    addTransaction, deleteTransaction, 
    assignDebt, collectDebt, cancelDebt, 
    assignReceivable, collectReceivable, cancelReceivable, addMonthlyDues, removeMonthlyDues,
    // Duyuru
    addAnnouncement, deleteAnnouncement, updateAnnouncement,
    // Talepler (Feedbacks)
    feedbacks,
    // Ayın Üyesi
    memberOfMonth, setMemberOfMonth, updateMemberOfMonth,
    addFeedback, deleteFeedback,
    // Misafirler
    guests, addGuest, updateGuest, deleteGuest,
    // Yıllık Arşiv & Devir
    yearlyArchives, generateYearlyReport, runYearEndRollover,
    archivedUsers, updateArchivedUser, deleteArchivedUser,
    adminLogs, addAdminLog, rollbackAdminLog,
    notifications, broadcastNotification,
    activeSosAlert, setActiveSosAlert
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
