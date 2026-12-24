import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import BirthdayCelebration from './BirthdayCelebration';
import RoadsideSosModal from './RoadsideSosModal';
import SosAlertModal from './SosAlertModal';
import { useApp } from '../context/AppContext';
import {
  LayoutDashboard, Users, MapPin, Megaphone,
  CalendarCheck, Wallet, LogOut, ChevronRight, Cake, ScrollText, Menu, X, Archive, Lightbulb, ShieldAlert, Crown, HeartHandshake, AlertTriangle, Bell, CheckCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';

const SECRET_SALUTES = [
  (nick) => ({
    title: `🏍️ ${nick}`,
    body: 'Nörüyonuz gardaşlar, eyi misiniz? Tekeriniz düz bassın, yolunuz açık olsun!',
  }),
  (nick) => ({
    title: `🍑 ${nick}`,
    body: 'Gardaşlarım cümleten selamün aleyküm! İşiniz rast gitsin, muhabbetiniz daim olsun!',
  }),
  (nick) => ({
    title: `🔥 ${nick}`,
    body: 'Hey maşallah TRCC Malatya! Depolar dolu, yüzler gülsün gardaşlar!',
  }),
  (nick) => ({
    title: `☕ ${nick}`,
    body: "Bi ara toplanak da Gece Gündüz'de çay içek gardaşlar, hepinize kucak dolusu selamlar!",
  }),
  (nick) => ({
    title: `☕ ${nick}`,
    body: "Motorları ısıtın gardaşlar, Coffy'de bi kahve molası yakışır! Eyi günler herkese!",
  }),
  (nick) => ({
    title: `☕ ${nick}`,
    body: "Espressolab'da muhabbet zamanı geldi gardaşlar, müsait olanlar ses versin!",
  }),
  (nick) => ({
    title: `⚡ ${nick}`,
    body: '44 plaka yollarda! Kazasız belasız, bol kilometreli günler dilerim gardaşlar!',
  }),
  (nick) => ({
    title: `🦅 ${nick}`,
    body: 'Kimler ayakta, kimler yolda? Birimiz hepimiz, selam olsun tüm aileye!',
  }),
  (nick) => ({
    title: `🔊 ${nick}`,
    body: "Sesimiz Beydağı'ndan duyulsun! Eyi günler, hayırlı işler TRCC Malatya!",
  }),
  (nick) => ({
    title: `🛣️ ${nick}`,
    body: 'Rüzgarınız serin, asfaltınız düz, tekeriniz hep sağlam bassın gardaşlar!',
  }),
  (nick) => ({
    title: `💛 ${nick}`,
    body: 'Gardaşlık başka bi şey! Nerede olursanız olun kalbimiz bir, yolumuz bir!',
  }),
  (nick) => ({
    title: `🏁 ${nick}`,
    body: 'Makineler ısınsın, yelekler hazır olsun! Cümleten hayırlı günler 44 ailesi!',
  }),
  (nick) => ({
    title: `🤝 ${nick}`,
    body: 'Nörüyonuz canlar, özledik valla! İlk fırsatta konvoyu dizip yola düşek!',
  }),
  (nick) => ({
    title: `🌅 ${nick}`,
    body: 'Gününüz aydın, işiniz bereketli, tekeriniz düz bassın TRCC Malatya!',
  }),
  (nick) => ({
    title: `💨 ${nick}`,
    body: "Malatya'nın rüzgarı sert, dostluğu mert olur! Selam olsun tüm kardeşlere!",
  }),
  (nick) => ({
    title: `✨ ${nick}`,
    body: 'Aklıma düştünüz gardaşlar, bi hal hatır sorayım dedim. Eyi bakın kendinize!',
  }),
];

const NAV = [
  { path: '/',             icon: LayoutDashboard, label: 'Genel Bakış',       exact: true,  roles: null },
  { path: '/members',      icon: Users,           label: 'Üye Listesi',       exact: false, roles: null },
  { path: '/rides',        icon: MapPin,          label: 'Sürüşler',          exact: false, roles: null },
  { path: '/km-management',icon: MapPin,          label: 'KM İşlemleri',      exact: false, roles: ['Koç', 'Başkan', 'Yol Kaptanı'] },
  { path: '/announcements',icon: Megaphone,       label: 'Etkinlikler & Duyurular', exact: false, roles: null },
  { path: '/guests',       icon: HeartHandshake,  label: 'Kardeşlik Köprüsü', exact: false, roles: null },
  { path: '/archive',      icon: Archive,         label: 'ARŞİV',             exact: false, roles: null },
  { path: '/meetings',     icon: CalendarCheck,    label: 'Toplantı & Yoklama',exact: false, roles: ['Koordinatör', 'Başkan', 'Koç'] },
  { path: '/treasury',     icon: Wallet,           label: 'Kasa',              exact: false, roles: ['Başkan', 'Sayman'] },
  { path: '/birthdays',    icon: Cake,            label: 'Doğum Günleri',     exact: false, roles: null },
  { path: '/rules',        icon: ScrollText,      label: 'Kulüp Tüzüğü',      exact: false, roles: null },
  { path: '/admin-logs',   icon: ShieldAlert,     label: 'İşlem Logları',     exact: false, roles: ['Başkan', 'Koç'] },
  { path: '/member-of-month', icon: Crown,          label: 'Ayın Üyesi Yönetimi', exact: false, roles: ['Başkan'] },
];

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout, hasRole, announcements, users, memberOfMonth, feedbacks, notifications, broadcastNotification, activeSosAlert, setActiveSosAlert } = useApp();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showMotm, setShowMotm] = useState(false);
  const [motmUser, setMotmUser] = useState(null);
  const [showOnlineModal, setShowOnlineModal] = useState(false);
  const [showSosModal, setShowSosModal] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [lastSeenAnnId, setLastSeenAnnId] = useState(() => Number(localStorage.getItem('trcc_seen_ann_id') || '0'));
  const [lastSeenNotifAt, setLastSeenNotifAt] = useState(() => Number(localStorage.getItem('trcc_seen_notif_at') || '0'));
  const [prevSeenNotifAt, setPrevSeenNotifAt] = useState(() => Number(localStorage.getItem('trcc_seen_notif_at') || '0'));
  const mainScrollRef = useRef(null);
  const lastSaluteIdxRef = useRef(-1);

  const handleSecretLogoSalute = async () => {
    if (!currentUser || !broadcastNotification) return;
    const now = Date.now();
    const lastSent = Number(localStorage.getItem('trcc_last_salute_at') || '0');
    const waitSec = Math.ceil((45000 - (now - lastSent)) / 1000);
    if (now - lastSent < 45000) {
      toast(`Selamın az önce yola çıktı, ${waitSec} sn sonra tekrar gönderebilirsin! 🏍️`, { icon: '⏳' });
      return;
    }

    let idx = Math.floor(Math.random() * SECRET_SALUTES.length);
    if (idx === lastSaluteIdxRef.current && SECRET_SALUTES.length > 1) {
      idx = (idx + 1) % SECRET_SALUTES.length;
    }
    lastSaluteIdxRef.current = idx;
    localStorage.setItem('trcc_last_salute_at', String(now));

    const nick = (currentUser.nick || currentUser.name || 'Bir Kardeş').toString().trim().toUpperCase();
    const salute = SECRET_SALUTES[idx](nick);

    await broadcastNotification({
      title: salute.title,
      body: salute.body,
      url: '/',
      excludeUserId: currentUser.id,
    });

    toast.success(`Selamın gitti: ${salute.body}`, { duration: 3500 });
  };

  const scrollMainToTop = () => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
    window.scrollTo(0, 0);
  };

  useEffect(() => {
    scrollMainToTop();
  }, [location.pathname, location.search]);

  // Bildirim baloncuğuna tıklandığında ilgili sayfaya yönlendir
  useEffect(() => {
    const onNav = (e) => {
      if (e.detail && typeof e.detail === 'string') {
        navigate(e.detail);
        scrollMainToTop();
      }
    };
    window.addEventListener('trcc:navigate', onNav);
    return () => window.removeEventListener('trcc:navigate', onNav);
  }, [navigate]);

  // Telefon bildiriminden ?sos=<id> ile gelindiyse Acil SOS Bilgi Kartını anında aç
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sosParam = params.get('sos');
    if (!sosParam || !notifications || notifications.length === 0) return;
    const found = notifications.find(
      (n) => String(n.id) === String(sosParam) || String(n.docId) === String(sosParam)
    );
    if (found) {
      setActiveSosAlert(found);
      navigate(location.pathname, { replace: true });
    }
  }, [location.search, location.pathname, notifications, navigate, setActiveSosAlert]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Filtrelenmiş menü (Rol yetkilerine göre)
  const visibleNav = NAV.filter(item => {
    if (!item.roles) return true;
    return hasRole(item.roles);
  });

  useEffect(() => {
    if (!memberOfMonth || !users.length || !memberOfMonth.userId) return;
    const today = new Date();
    const currentMonthStr = today.toISOString().substring(0, 7);
    if (memberOfMonth.month !== currentMonthStr) return;

    const revealDay = parseInt(memberOfMonth.revealDate || '15', 10);
    const hideDay   = parseInt(memberOfMonth.hideDate   || '25', 10);
    const todayDay  = today.getDate();

    // ⛔ BİTİŞ GÜNÜNÜ GEÇTİYDSE POP-UP SİSTEMİ OTOMATİK OLARAK TAMAMEN KAPATIR
    if (todayDay > hideDay) return;

    // 🚀 Duyuru zamanı: Başkan "Şimdi Duyur"a bastıysa VEYA bugün duyuru başlangıç gününü geçtiyse göster
    const isStartDayReached = todayDay >= revealDay;
    const isAnnounced = memberOfMonth.announced;

    if (!isAnnounced && !isStartDayReached) return;

    const seenKey = `seenMotm_${currentMonthStr}_${memberOfMonth.userId}_${memberOfMonth.announced ? 'ann' : 'rev'}`;
    if (localStorage.getItem(seenKey)) return;

    const u = users.find(x => String(x.id) === String(memberOfMonth.userId));
    if (!u) return;

    setMotmUser(u);
    setShowMotm(true);
    localStorage.setItem(seenKey, 'true');

    // Şaşaalı Konfeti Patlaması
    confetti({
      particleCount: 220,
      spread: 110,
      origin: { y: 0.2 },
      colors: ['#efbc4b', '#ffffff', '#e40615', '#ffd700', '#ff6b35']
    });
    setTimeout(() => confetti({
      particleCount: 140,
      spread: 80,
      origin: { y: 0.3, x: 0.2 },
      colors: ['#efbc4b', '#fff', '#e40615']
    }), 700);
    setTimeout(() => confetti({
      particleCount: 140,
      spread: 80,
      origin: { y: 0.3, x: 0.8 },
      colors: ['#efbc4b', '#fff', '#e40615']
    }), 1400);
  }, [memberOfMonth, users]);

  // Online Tracking: AppContext'teki heartbeat sistemi bunu zaten hallediyor.

  const getDaysUntilBirthday = (birthDate) => {
    if (!birthDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const bDate = new Date(birthDate);
    let nextBday = new Date(today.getFullYear(), bDate.getMonth(), bDate.getDate());
    if (nextBday < today) {
      nextBday.setFullYear(today.getFullYear() + 1);
    }
    const diffTime = nextBday - today;
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const getAge = (birthDate) => {
    if (!birthDate) return '?';
    const today = new Date();
    const bDate = new Date(birthDate);
    let age = today.getFullYear() - bDate.getFullYear();
    const m = today.getMonth() - bDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < bDate.getDate())) {
      age--;
    }
    return age;
  };

  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick(t => t + 1), 60000);
    return () => clearInterval(timer);
  }, []);

  const bdayItems = useMemo(() => {
    return (users || [])
      .filter(u => u.status === 'Aktif' && u.birthDate)
      .map(u => {
        const daysLeft = getDaysUntilBirthday(u.birthDate);
        const currentAge = getAge(u.birthDate);
        return { ...u, daysLeft, ageToTurn: daysLeft === 0 ? currentAge : currentAge + 1 };
      })
      .filter(u => u.daysLeft !== null && u.daysLeft <= 7)
      .map(u => ({
        id: `bday-${u.id}`,
        text: u.daysLeft === 0 
          ? `🎂 BUGÜN ${(u.nick || '').toUpperCase()}'IN DOĞUM GÜNÜ! İYİ Kİ DOĞDUN! (${u.ageToTurn}. YAŞ)`
          : `🎂 İYİ Kİ DOĞDUN ${(u.nick || '').toUpperCase()}! (Doğum gününe ${u.daysLeft} gün kaldı)`
      }));
  }, [users, tick]);

  const unreadFeedbacksCount = useMemo(() => 
    (feedbacks || []).filter(f => f.status !== 'Çözüldü').length,
    [feedbacks]
  );

  const annItems = useMemo(() => {
    return announcements?.filter(a => {
      if (!a.date) return false; // Tarihi olmayan duyurular kayan yazıda gözükmesin
      const annDate = a.date.length > 10 ? new Date(a.date) : new Date(a.date + 'T23:59:59');
      return annDate >= new Date(); // Sadece gelecektekiler
    }).map(a => {
      const parts = [];
      if (a.title) parts.push(`📌 ${a.title.toUpperCase()}`);
      if (a.isEvent !== false && a.date) {
        const d = new Date(a.date);
        const dateStr = a.date.includes('T')
          ? d.toLocaleDateString('tr-TR') + ' ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
          : d.toLocaleDateString('tr-TR');
        parts.push(`📅 ${dateStr}`);
      }
      if (a.location) parts.push(`📍 ${a.location}`);
      if (a.desc) parts.push(`💬 ${a.desc.substring(0, 60)}${a.desc.length > 60 ? '...' : ''}`);
      return {
        id: `ann-${a.id}`,
        text: parts.join(' | ')
      };
    }) || [];
  }, [announcements, tick]);

  const marqueeItems = useMemo(() => [...bdayItems, ...annItems], [bdayItems, annItems]);

  const latestActiveAnnId = useMemo(() => {
    const visible = (announcements || []).filter(a => {
      if (a.targetRole && !hasRole([a.targetRole])) return false;
      if (a.date) {
        const annDate = a.date.length > 10 ? new Date(a.date) : new Date(a.date + 'T23:59:59');
        if (annDate < new Date()) return false;
      }
      return true;
    });
    return visible.reduce((max, a) => Math.max(max, Number(a.id || 0)), 0);
  }, [announcements, hasRole, tick]);

  // Kullanıcı duyurular sayfasına girdiğinde bildirimi okundu olarak işaretle
  useEffect(() => {
    if (location.pathname === '/announcements' && latestActiveAnnId > lastSeenAnnId) {
      localStorage.setItem('trcc_seen_ann_id', String(latestActiveAnnId));
      setLastSeenAnnId(latestActiveAnnId);
    }
  }, [location.pathname, latestActiveAnnId, lastSeenAnnId]);

  const hasNewAnnouncements = latestActiveAnnId > lastSeenAnnId;

  const activeUsersList = useMemo(() => {
    const now = Date.now();
    return (users || []).filter(u => {
      if (!u.lastSeen) return false;
      const lastSeenMs = typeof u.lastSeen === 'number' ? u.lastSeen : new Date(u.lastSeen).getTime();
      return (now - lastSeenMs) < 6 * 60 * 1000; // 6 dakika (heartbeat 5dk)
    });
  }, [users, tick]);
  const onlineCount = activeUsersList.length;

  const visibleNotifications = useMemo(() => {
    const myId = currentUser?.id != null ? String(currentUser.id) : '';
    return (notifications || []).filter((n) => {
      if (!n || !n.title) return false;
      if (Array.isArray(n.targetUserIds) && n.targetUserIds.length > 0) {
        return Boolean(myId) && n.targetUserIds.map(String).includes(myId);
      }
      if (Array.isArray(n.targetRoles) && n.targetRoles.length > 0) {
        return hasRole(n.targetRoles);
      }
      return true;
    });
  }, [notifications, hasRole, currentUser?.id]);

  const unreadNotifCount = useMemo(() => {
    const myId = currentUser?.id ? String(currentUser.id) : '';
    return visibleNotifications.filter((n) => {
      if (myId && n.excludeUserId && String(n.excludeUserId) === myId) return false;
      const ts = n.createdAt ? new Date(n.createdAt).getTime() : Number(n.id || 0);
      return ts > lastSeenNotifAt;
    }).length;
  }, [visibleNotifications, lastSeenNotifAt, currentUser?.id]);

  const handleOpenNotifications = () => {
    setPrevSeenNotifAt(lastSeenNotifAt);
    setShowNotifModal(true);
    const latestTs = visibleNotifications.reduce((max, n) => {
      const ts = n.createdAt ? new Date(n.createdAt).getTime() : Number(n.id || 0);
      return Math.max(max, ts);
    }, Date.now());
    localStorage.setItem('trcc_seen_notif_at', String(latestTs));
    setLastSeenNotifAt(latestTs);
  };

  const formatNotifTime = (isoOrId) => {
    const ms = typeof isoOrId === 'string' ? new Date(isoOrId).getTime() : Number(isoOrId || 0);
    if (!ms || Number.isNaN(ms)) return '';
    const diffMin = Math.floor((Date.now() - ms) / 60000);
    if (diffMin < 1) return 'Az önce';
    if (diffMin < 60) return `${diffMin} dk önce`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} sa önce`;
    return new Date(ms).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }) + ' ' + new Date(ms).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] bg-[#080808] overflow-hidden relative">
      
      {/* ── Mobile Top Header (Hamburger + Logo) ── */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] bg-[#0a0a0a] border-b border-[#1a1a1a] z-30 flex-shrink-0">
        <button 
          onClick={(e) => {
            e.preventDefault();
            setIsMobileMenuOpen(prev => !prev);
          }}
          className="text-white w-11 h-11 -ml-2 rounded-xl active:bg-[#222] flex items-center justify-center cursor-pointer z-50 select-none touch-manipulation"
          aria-label="Menü"
        >
          <Menu size={24} />
        </button>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleOpenNotifications}
            className="relative w-9 h-9 rounded-xl bg-[#141414] border border-[#222] text-[#ccc] active:bg-[#222] hover:border-[#efbc4b55] hover:text-[#efbc4b] flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Bildirimler"
            title="Bildirimler"
          >
            <Bell size={17} />
            {unreadNotifCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#e40615] text-white text-[9px] font-bold flex items-center justify-center shadow-[0_0_8px_rgba(228,6,21,0.7)]">
                {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
              </span>
            )}
          </button>
          <div className="flex flex-col items-end">
            <div className="font-stencil text-[#efbc4b] text-sm leading-none">malatyatrcc</div>
            <div className="text-[10px] text-[#888] font-stencil mt-1 flex items-center gap-1.5 cursor-pointer hover:text-white" onClick={() => setShowOnlineModal(true)}>
              <span>AKTİF: {(users || []).filter(u => u.status === 'Aktif').length}</span>
              <span className="w-1 h-1 rounded-full bg-[#16a34a] animate-pulse"></span>
              <span className="text-[#16a34a]">ONLİNE: {onlineCount}</span>
            </div>
          </div>
          <img
            src="/logo-malatya.png"
            alt="Logo"
            onClick={handleSecretLogoSalute}
            className="w-8 h-8 object-contain drop-shadow-[0_0_10px_rgba(239,188,75,0.2)] cursor-pointer active:scale-90 transition-transform select-none"
          />
        </div>
      </div>

      {/* ── Mobile Overlay ── */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 md:hidden" 
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* ── Sidebar (Desktop & Mobile) ── */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 flex flex-col flex-shrink-0 bg-[#0a0a0a] border-r border-[#1a1a1a] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:pt-0 md:pb-0 transform transition-transform duration-300 md:relative md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        {/* Kapat butonu (Mobilde) */}
        <button 
          onClick={() => setIsMobileMenuOpen(false)} 
          className="md:hidden absolute top-[max(1rem,calc(env(safe-area-inset-top)+0.5rem))] right-4 text-[#555] hover:text-white w-10 h-10 flex items-center justify-center rounded-xl active:bg-[#222] touch-manipulation cursor-pointer"
        >
          <X size={20} />
        </button>
        
        {/* Logo */}
        <div className="px-6 py-6 flex flex-col items-center border-b border-[#1a1a1a] mt-4 md:mt-0">
          <div className="w-24 h-24 mb-3 flex items-center justify-center relative">
            <img
              src="/logo-malatya.png"
              alt="TRCC Malatya"
              onClick={handleSecretLogoSalute}
              className="w-full h-full object-contain drop-shadow-[0_0_20px_rgba(239,188,75,0.25)] cursor-pointer active:scale-95 transition-transform select-none"
              onError={e => { e.target.style.display = 'none'; }}
            />
          </div>
          <div className="font-stencil text-[#efbc4b] text-base leading-tight text-center">TRCC MALATYA</div>
          <div className="text-[#888] text-[10px] font-stencil mt-1 flex items-center gap-1.5 cursor-pointer hover:text-white" onClick={() => setShowOnlineModal(true)}>
            <span>AKTİF: {(users || []).filter(u => u.status === 'Aktif').length}</span>
            <span className="w-1 h-1 rounded-full bg-[#16a34a] animate-pulse"></span>
            <span className="text-[#16a34a]">ONLİNE: {onlineCount}</span>
          </div>
          <div className="text-[#2a2a2a] text-[10px] mt-2 font-stencil tracking-widest">BİRİMİZ HEPİMİZ</div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-3 space-y-0.5 overflow-y-auto">
          {visibleNav.map(({ path, icon: Icon, label, exact }) => (
            <NavLink
              key={path}
              to={path}
              end={exact}
              onClick={() => { setIsMobileMenuOpen(false); scrollMainToTop(); }}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon size={15} />
              <span className="flex-1">{label}</span>
              {path === '/announcements' && hasNewAnnouncements && (
                <span className="w-2 h-2 bg-[#e40615] rounded-full animate-pulse mr-2" title="Yeni etkinlik/duyuru var!"></span>
              )}
              <ChevronRight size={11} className="opacity-20" />
            </NavLink>
          ))}
          <NavLink
            to="/feedbacks"
            onClick={() => { setIsMobileMenuOpen(false); scrollMainToTop(); }}
            className={({ isActive }) => `nav-link !text-[#efbc4b] hover:!bg-[#efbc4b11] text-left ${isActive ? 'bg-[#efbc4b22]' : ''}`}
          >
            <Lightbulb size={15} />
            <span className="flex-1">Geliştiriciye Yaz</span>
            {unreadFeedbacksCount > 0 && (
              <span className="w-5 h-5 bg-[#e40615] text-white text-[10px] rounded-full flex items-center justify-center font-bold mr-2">
                {unreadFeedbacksCount}
              </span>
            )}
            <ChevronRight size={11} className="opacity-20" />
          </NavLink>
        </nav>

        {/* Kullanıcı + SOS + Çıkış */}
        <div className="border-t border-[#1a1a1a] p-4 space-y-2.5">
          <button
            onClick={() => { setShowSosModal(true); setIsMobileMenuOpen(false); }}
            className="w-full py-2 px-3 rounded-xl bg-[#e4061518] border border-[#e4061544] text-[#f87171] hover:bg-[#e40615] hover:text-white transition-all font-stencil text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <AlertTriangle size={14} /> ACİL YOL YARDIMI (SOS)
          </button>
          <div className="flex items-center gap-3 px-2 pt-1">
            <div className="w-9 h-9 rounded-full bg-[#1a1a1a] border border-[#222] flex items-center justify-center font-stencil text-[#efbc4b] text-xs flex-shrink-0 overflow-hidden">
              {currentUser?.avatar ? (
                <img src={currentUser.avatar} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                currentUser?.nick?.charAt(0) || '?'
              )}
            </div>
            <div className="min-w-0">
              <div className="text-white text-xs font-semibold truncate">{currentUser?.nick}</div>
              <div className="text-[#444] text-[10px] font-stencil">{currentUser?.role}</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { navigate('/profile'); setIsMobileMenuOpen(false); scrollMainToTop(); }} className="btn-outline btn-full btn-sm">
              Profilim
            </button>
            <button onClick={handleLogout} className="btn-ghost btn-full btn-sm bg-[#1a1a1a]">
              <LogOut size={13} />
              Çıkış
            </button>
          </div>
        </div>
      </aside>

      {/* ── İçerik ── */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative h-[100dvh]">
        <BirthdayCelebration />
        
        <header className="hidden md:flex h-13 border-b border-[#141414] bg-[#0a0a0a] items-center px-8 justify-between flex-shrink-0" style={{ minHeight: '52px' }}>
          <div className="font-stencil text-[#1e1e1e] text-xl">" BİRİMİZ HEPİMİZ "</div>
          <div className="flex items-center gap-6">
            <div className="text-[#333] text-xs font-stencil">{currentUser?.name}</div>
            <div className="text-[#2a2a2a] text-[10px] font-mono hidden lg:block">
              {new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
            </div>
            <div className="flex items-center gap-1.5 text-[#1e1e1e] text-[10px] font-stencil hidden xl:flex cursor-pointer" onClick={() => setShowOnlineModal(true)}>
              <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a] animate-pulse"></span>
              <span className="text-[#16a34a]">{onlineCount} online</span>
            </div>
            <button
              onClick={handleOpenNotifications}
              className="relative w-9 h-9 rounded-xl bg-[#141414] border border-[#222] text-[#999] hover:border-[#efbc4b55] hover:text-[#efbc4b] flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Bildirimler"
              title="Bildirimler"
            >
              <Bell size={16} />
              {unreadNotifCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#e40615] text-white text-[9px] font-bold flex items-center justify-center shadow-[0_0_8px_rgba(228,6,21,0.7)]">
                  {unreadNotifCount > 99 ? '99+' : unreadNotifCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {marqueeItems.length > 0 && (
          <div className="marquee-container">
            <div className="animate-marquee whitespace-nowrap text-[13px] font-mono font-bold tracking-widest flex items-center gap-12 text-[#efbc4b]">
              {marqueeItems.map((item, idx) => (
                <span key={item.id || idx}>{item.text}</span>
              ))}
              {marqueeItems.map((item, idx) => (
                <span key={(item.id || idx) + '-dup'}>{item.text}</span>
              ))}
            </div>
          </div>
        )}

        <div ref={mainScrollRef} data-main-scroll="true" className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <div className="max-w-screen-xl mx-auto">
            <Outlet />
          </div>
        </div>

        {showMotm && motmUser && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setShowMotm(false)}
          >
            <div
              className="relative w-full max-w-sm max-h-[90vh] overflow-y-auto bg-[#0d0d0d] rounded-3xl border-2 border-[#efbc4b] shadow-[0_0_80px_rgba(239,188,75,0.4)] fade-in"
              onClick={e => e.stopPropagation()}
            >
              {/* Altın parlayıcı arka plan */}
              <div className="absolute inset-0 bg-gradient-to-b from-[#efbc4b18] via-transparent to-[#efbc4b08] pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#efbc4b] to-transparent" />

              {/* Kapat */}
              <button
                onClick={() => setShowMotm(false)}
                className="absolute top-4 right-4 z-20 text-[#555] hover:text-white w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#1a1a1a] transition-all"
              >
                <X size={18} />
              </button>

              <div className="relative z-10 px-8 py-10 text-center">
                {/* Rozet */}
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#efbc4b] text-black rounded-full font-stencil text-xs mb-6 tracking-widest">
                  🏆 AYIN ÜYESİ
                </div>

                {/* Avatar halkası */}
                <div className="relative mx-auto w-32 h-32 mb-5">
                  {/* Dış pulse halka */}
                  <div className="absolute inset-0 rounded-full border-2 border-[#efbc4b44] animate-ping" style={{ animationDuration: '2s' }} />
                  {/* Orta halka */}
                  <div className="absolute inset-1 rounded-full border-2 border-[#efbc4b88]" />
                  {/* Avatar */}
                  <div className="absolute inset-2 rounded-full overflow-hidden bg-[#222] border-2 border-[#efbc4b]">
                    {motmUser.avatar
                      ? <img src={motmUser.avatar} className="w-full h-full object-cover" alt={motmUser.nick} />
                      : <span className="flex items-center justify-center h-full text-5xl text-[#efbc4b] font-stencil">{motmUser?.nick ? String(motmUser.nick).charAt(0) : '?'}</span>}
                  </div>
                  {/* Altın yaldız yıldız */}
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-8 h-8 bg-[#efbc4b] rounded-full flex items-center justify-center text-black text-lg shadow-[0_0_12px_rgba(239,188,75,0.6)]">
                    🏆
                  </div>
                </div>

                {/* İsim */}
                <div className="font-stencil text-white text-4xl mb-1 drop-shadow-[0_0_12px_rgba(239,188,75,0.3)]">
                  {motmUser.nick}
                </div>
                <div className="text-[#efbc4b66] text-xs font-stencil mb-4">{motmUser.name}</div>

                {/* Altın ayırıcı */}
                <div className="gold-divider mb-4" />

                {/* Gerekçe */}
                <div className="text-[#999] text-sm italic leading-relaxed px-2">
                  “{memberOfMonth?.reason}”
                </div>


              </div>
            </div>
          </div>
        )}

        {/* Online Kullanıcılar Modalı */}
        {showOnlineModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setShowOnlineModal(false)}>
            <div className="bg-[#111] border border-[#222] p-6 rounded-2xl w-full max-w-xs" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4">
                <div className="font-stencil text-[#efbc4b] text-lg flex items-center gap-2">
                  <div className="w-2 h-2 bg-[#16a34a] rounded-full animate-pulse"></div>
                  ONLİNE ({onlineCount})
                </div>
                <button onClick={() => setShowOnlineModal(false)} className="text-[#555] hover:text-white"><X size={18} /></button>
              </div>
              <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                {activeUsersList.length === 0 ? (
                  <div className="text-center py-6 text-[#555]">Şu an kimse online değil.</div>
                ) : (
                  activeUsersList.map(u => (
                    <div key={u.id} className="flex items-center gap-3 p-2 bg-[#0a0a0a] rounded-lg border border-[#1a1a1a]">
                      <div className="w-8 h-8 rounded-full border border-[#16a34a] flex items-center justify-center overflow-hidden text-[10px] text-[#efbc4b] font-stencil">
                        {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" /> : (u?.nick ? String(u.nick).charAt(0) : '?')}
                      </div>
                      <div className="text-white text-xs font-stencil">{u.nick}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
        {showSosModal && <RoadsideSosModal onClose={() => setShowSosModal(false)} />}
        {activeSosAlert && (
          <SosAlertModal
            notification={activeSosAlert}
            onClose={() => setActiveSosAlert(null)}
          />
        )}

        {/* Bildirim Merkezi Modalı (Zil) */}
        {showNotifModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4" onClick={() => setShowNotifModal(false)}>
            <div
              className="bg-[#0d0d0d] border border-[#242424] rounded-2xl w-full max-w-md max-h-[82vh] flex flex-col overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.9)] fade-in"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-[#1c1c1c] bg-[#111]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#efbc4b18] border border-[#efbc4b44] flex items-center justify-center text-[#efbc4b]">
                    <Bell size={16} />
                  </div>
                  <div>
                    <div className="font-stencil text-[#efbc4b] text-base leading-none">BİLDİRİMLER</div>
                    <div className="text-[10px] text-[#666] mt-0.5">Son {visibleNotifications.length} kayıt</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[#4ade80] font-stencil flex items-center gap-1 px-2 py-1 rounded-md bg-[#16a34a15] border border-[#16a34a33]">
                    <CheckCheck size={12} /> Okundu
                  </span>
                  <button
                    onClick={() => setShowNotifModal(false)}
                    className="w-8 h-8 rounded-lg bg-[#1a1a1a] text-[#777] hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                {visibleNotifications.length === 0 ? (
                  <div className="text-center py-14 space-y-2">
                    <Bell size={32} className="mx-auto text-[#262626]" />
                    <div className="font-stencil text-sm text-[#555]">Henüz bildirim bulunmuyor.</div>
                  </div>
                ) : (
                  visibleNotifications.map((n) => {
                    const ts = n.createdAt ? new Date(n.createdAt).getTime() : Number(n.id || 0);
                    const isMine = currentUser?.id && n.excludeUserId && String(n.excludeUserId) === String(currentUser.id);
                    const isFresh = !isMine && ts > prevSeenNotifAt;
                    const isSosItem =
                      n.type === 'sos' ||
                      Boolean(n.sosData) ||
                      String(n.title || '').toUpperCase().includes('ACİL YOL YARDIMI');
                    return (
                      <div
                        key={n.docId || n.id}
                        onClick={() => {
                          setShowNotifModal(false);
                          if (isSosItem) {
                            setActiveSosAlert(n);
                            return;
                          }
                          if (n.url && n.url.startsWith('/')) {
                            navigate(n.url);
                            scrollMainToTop();
                          }
                        }}
                        className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                          isSosItem
                            ? 'bg-[#e4061518] border-[#e40615] hover:bg-[#e4061528]'
                            : isFresh
                              ? 'bg-[#efbc4b0d] border-[#efbc4b44] hover:border-[#efbc4b88]'
                              : 'bg-[#121212] border-[#1e1e1e] hover:border-[#333]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className={`text-xs font-semibold leading-snug flex items-center gap-1.5 flex-wrap ${isSosItem ? 'text-[#f87171]' : isFresh ? 'text-[#efbc4b]' : 'text-white'}`}>
                            <span>{n.title}</span>
                            {isSosItem && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#e40615] text-white font-stencil">KONUM &amp; ARA</span>
                            )}
                            {isMine && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#1f1f1f] text-[#888] font-stencil">SEN</span>
                            )}
                          </div>
                          <span className="text-[10px] text-[#666] font-mono whitespace-nowrap flex-shrink-0">
                            {formatNotifTime(n.createdAt || n.id)}
                          </span>
                        </div>
                        {n.body && (
                          <div className="text-xs text-[#aaa] mt-1 leading-relaxed">
                            {n.body}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
