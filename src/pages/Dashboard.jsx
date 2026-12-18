import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ShieldAlert, Users, Bike, MapPin, ChevronRight, ChevronUp, ChevronDown, CheckCircle2, XCircle, HelpCircle, Megaphone, X, Calendar, Wallet, TrendingUp, Trash2, Cloud, Sun, CloudRain, Snowflake, ScrollText, BookOpen, Crown, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { GENEL_TUZUK_KURALLARI, IC_TUZUK_KURALLARI } from '../data/rulesData';


export default function Dashboard() {
  const { currentUser, users, meetings, treasury, rides, announcements, addAnnouncement, deleteAnnouncement, updateAnnouncement, hasRole, memberOfMonth, updateMemberOfMonth, kmRequests } = useApp();
  const [showAllExpenses, setShowAllExpenses] = useState(false);
  const [showExpenseArchive, setShowExpenseArchive] = useState(false);
  const [selectedUserForRides, setSelectedUserForRides] = useState(null);

  const navigate = useNavigate();
  const canSeeDebtors = hasRole(['Başkan', 'Sayman']);
  const canAnnounce = hasRole(['Başkan', 'Yol Kaptanı', 'Koordinatör', 'Disiplin', 'Koç', 'Sayman']);
  const isPresident = hasRole(['Başkan']);

  const [randomGenelRule, setRandomGenelRule] = useState(null);
  const [randomIcRule, setRandomIcRule] = useState(null);
  const currentMonthStr = new Date().toISOString().substring(0, 7);

  const [weather, setWeather] = useState(null);

  useEffect(() => {
    setRandomGenelRule(GENEL_TUZUK_KURALLARI[Math.floor(Math.random() * GENEL_TUZUK_KURALLARI.length)]);
    setRandomIcRule(IC_TUZUK_KURALLARI[Math.floor(Math.random() * IC_TUZUK_KURALLARI.length)]);

    const fetchWeather = () => {
      fetch('https://api.open-meteo.com/v1/forecast?latitude=38.3552&longitude=38.3095&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m')
        .then(r => r.json())
        .then(d => {
          if(d.current) setWeather(d.current);
        })
        .catch(() => {});
    };

    fetchWeather();
    const weatherInterval = setInterval(fetchWeather, 30 * 60 * 1000); // Her 30 dakikada bir yenile
    
    return () => clearInterval(weatherInterval);
  }, []);

  const getWeatherIcon = (code) => {
    if (!code && code !== 0) return <Cloud size={20} />;
    if (code === 0 || code === 1) return <Sun size={20} className="text-[#efbc4b]" />;
    if (code === 2 || code === 3) return <Cloud size={20} className="text-gray-300" />;
    if (code >= 51 && code <= 67) return <CloudRain size={20} className="text-blue-400" />;
    if (code >= 71 && code <= 82) return <Snowflake size={20} className="text-white" />;
    return <Cloud size={20} className="text-gray-400" />;
  };

  const getWeatherIconBig = (code) => {
    if (!code && code !== 0) return <Cloud size={60} className="text-gray-400 drop-shadow-[0_0_25px_rgba(156,163,175,0.4)]" />;
    if (code === 0 || code === 1) return <Sun size={60} className="text-[#efbc4b] drop-shadow-[0_0_25px_rgba(239,188,75,0.4)]" />;
    if (code === 2 || code === 3) return <Cloud size={60} className="text-gray-300 drop-shadow-[0_0_25px_rgba(209,213,219,0.4)]" />;
    if (code >= 51 && code <= 67) return <CloudRain size={60} className="text-blue-400 drop-shadow-[0_0_25px_rgba(96,165,250,0.4)]" />;
    if (code >= 71 && code <= 82) return <Snowflake size={60} className="text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.4)]" />;
    return <Cloud size={60} className="text-gray-400 drop-shadow-[0_0_25px_rgba(156,163,175,0.4)]" />;
  };

  const getWeatherText = (code) => {
    if (!code && code !== 0) return 'Bulutlu';
    if (code === 0 || code === 1) return 'Güneşli / Açık';
    if (code === 2 || code === 3) return 'Parçalı Bulutlu';
    if (code >= 51 && code <= 67) return 'Yağmurlu';
    if (code >= 71 && code <= 82) return 'Karlı';
    return 'Kapalı';
  };

  const getRiderAdvice = (temp, code) => {
    // Öncelikle yağış ve kar kontrolü
    if (code >= 51 && code <= 67) return "ZEMİN ISLAK, FREN MESAFESİNİ UZATIN VE YAĞMURLUK ŞART!";
    if (code >= 71 && code <= 82) return "BUZLANMA TEHLİKESİ! ZORUNLU DEĞİLSENİZ SÜRÜŞÜ ERTELEYİN.";
    
    // Sıcaklık bazlı tavsiyeler
    if (temp <= 5) return "DONDURUCU SOĞUK! KIŞLIK EKİPMAN, İÇLİK VE KALIN ELDİVEN ŞART.";
    if (temp > 5 && temp <= 12) return "HAVA SERİN, RÜZGAR KESİCİ EKİPMANLARINIZI KUŞANIN.";
    if (temp > 12 && temp <= 22) return "SÜRÜŞ İÇİN İDEAL SERİNLİK. LASTİKLERİ ISITMAYI UNUTMAYIN.";
    if (temp > 22 && temp <= 28) return "MÜKEMMEL SÜRÜŞ HAVASI! RÜZGARIN TADINI ÇIKARIN.";
    if (temp > 28 && temp <= 35) return "SICAKLIK YÜKSEK! YAZLIK FİLELİ MONT VE BOL SU TÜKETİMİ ÖNEMLİ.";
    if (temp > 35) return "KAVURUCU SICAK! ASFALT ERİMESİNE DİKKAT EDİN, SIK MOLA VERİN.";
    return "GÜVENLİ SÜRÜŞLER, TEKERİNİZE TAŞ DEĞMESİN!";
  };

  const handleAddAnn = (data) => {
    addAnnouncement(data, currentUser?.nick || 'Yönetim');
    toast.success('Duyuru yayınlandı.');
  };

  const handleAttendance = (annId, status) => {
    const ann = announcements.find(a => a.id === annId);
    if (!ann) return;
    
    const uid = String(currentUser.id);
    let newAttendance = {};
    // Mevcut attendance'daki tüm key'leri String'e çevir
    Object.entries(ann.attendance || {}).forEach(([k, v]) => {
      newAttendance[String(k)] = v;
    });
    
    if (newAttendance[uid] === status) {
      delete newAttendance[uid]; // Aynı seçeneğe tekrar basınca kaldır
    } else {
      newAttendance[uid] = status;
    }
    
    updateAnnouncement(annId, { attendance: newAttendance });
  };

  const isMotmAnnouncement = (a) =>
    Boolean(a?.isMotm) ||
    (a?.title || '').toUpperCase().includes('AYIN ÜYESİ') ||
    (a?.title || '').toUpperCase().includes('AYIN UYESI');

  const getMotmEndDateStr = (monthStr, hideDateVal) => {
    const [y, m] = (monthStr || new Date().toISOString().substring(0, 7)).split('-').map(Number);
    const lastDayOfMonth = new Date(y, m, 0).getDate();
    const clampedDay = Math.min(Math.max(parseInt(hideDateVal || '25', 10) || 25, 1), lastDayOfMonth);
    return `${y}-${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  };

  // Ayın Üyesi Otomatik Duyuru & Mevcut Ayın Üyesi Duyurusunu Düzeltme (Duyuru tipi + bitiş tarihine kadar aktif tutma)
  useEffect(() => {
    if (!memberOfMonth || !isPresident || memberOfMonth.month !== currentMonthStr || !memberOfMonth.userId) return;
    const today = new Date();
    const revealDay = parseInt(memberOfMonth.revealDate || '15', 10);
    const hideDay   = parseInt(memberOfMonth.hideDate   || '25', 10);
    const motmUser = users.find(u => String(u.id) === String(memberOfMonth.userId));
    if (!motmUser) return;

    const title = `🏆 AYIN ÜYESİ: ${motmUser.nick.toUpperCase()}`;
    const endDateStr = getMotmEndDateStr(currentMonthStr, hideDay);
    const existingAnn = announcements.find(a =>
      (a.isMotm && a.motmMonth === currentMonthStr) ||
      (a.title === title && (a.date || '').startsWith(currentMonthStr))
    );

    // Mevcut Ayın Üyesi duyurusu eski formatta (Etkinlik veya bitiş tarihi eski) kaldıysa otomatik onar
    if (existingAnn && (existingAnn.isEvent !== false || existingAnn.date !== endDateStr || !existingAnn.isMotm)) {
      updateAnnouncement(existingAnn.id, {
        isEvent: false,
        isMotm: true,
        motmMonth: currentMonthStr,
        date: endDateStr,
      });
      return;
    }

    if (!memberOfMonth.announced && today.getDate() >= revealDay && today.getDate() <= hideDay) {
      if (!existingAnn) {
        addAnnouncement({
          title,
          isEvent: false,
          isMotm: true,
          motmMonth: currentMonthStr,
          date: endDateStr,
          desc: `Başkanımızın takdiriyle bu ayın üyesi ${motmUser.nick.toUpperCase()} seçilmiştir!\n\nGerekçe: ${memberOfMonth.reason}`
        }, 'YÖNETİM');
        updateMemberOfMonth({ announced: true });
      }
    }
  }, [memberOfMonth, users, announcements, currentMonthStr, isPresident]);

  const handleShareAnnouncementWhatsApp = (ann) => {
    const isEv = ann.isEvent !== false && !isMotmAnnouncement(ann);
    const lines = [];

    if (isEv) {
      lines.push('🏍️ *TRCC MALATYA • ETKİNLİK DUYURUSU*');
      lines.push('━━━━━━━━━━━━━━━━━━');
      if (ann.title) lines.push(`📌 *${ann.title.toUpperCase()}*`);
      lines.push('');
      if (ann.date) {
        const d = new Date(ann.date);
        const datePart = d.toLocaleDateString('tr-TR', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
          weekday: 'long',
        });
        lines.push(`📅 *Tarih:* ${datePart}`);
        if (ann.date.includes('T')) {
          const timePart = d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
          lines.push(`⏰ *Saat:* ${timePart}`);
        }
      }
      if (ann.location) lines.push(`📍 *Buluşma Yeri:* ${ann.location}`);
      if (ann.author) lines.push(`👤 *Yayınlayan:* ${ann.author}`);
      if (ann.updatedBy) lines.push(`✏️ *Düzenleyen:* ${ann.updatedBy}`);
      if (ann.desc) {
        lines.push('');
        lines.push('📝 *Detaylar:*');
        lines.push(ann.desc.trim());
      }
      lines.push('');
      lines.push('━━━━━━━━━━━━━━━━━━');
      lines.push('🏁 _TRCC Malatya • Birimiz Hepimiz_');
    } else {
      lines.push('📢 *TRCC MALATYA • DUYURU*');
      lines.push('━━━━━━━━━━━━━━━━━━');
      if (ann.title) lines.push(`📌 *${ann.title.toUpperCase()}*`);
      if (ann.author) lines.push(`👤 *Yayınlayan:* ${ann.author}`);
      if (ann.updatedBy) lines.push(`✏️ *Düzenleyen:* ${ann.updatedBy}`);
      if (ann.desc) {
        lines.push('');
        lines.push(ann.desc.trim());
      }
      lines.push('');
      lines.push('━━━━━━━━━━━━━━━━━━');
      lines.push('🏍️ _TRCC Malatya • Birimiz Hepimiz_');
    }

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
  };

  // Aktif duyurular: tarihi bugün/geçmiş olmayan, tam datetime karşılaştırması ile (Ayın Üyesi belirlenen bitiş gününe kadar aktif kalır)
  const activeAnnouncements = announcements.filter(a => {
    if (a.targetRole && !hasRole([a.targetRole])) return false;
    if (isMotmAnnouncement(a) && memberOfMonth && memberOfMonth.month === currentMonthStr && memberOfMonth.userId) {
      const revealDay = parseInt(memberOfMonth.revealDate || '15', 10);
      const hideDay   = parseInt(memberOfMonth.hideDate   || '25', 10);
      const todayDay  = new Date().getDate();
      const motmUser  = users.find(u => String(u.id) === String(memberOfMonth.userId));
      const matchesCurrentMotm = (a.motmMonth === currentMonthStr) || (motmUser && (a.title || '').toUpperCase().includes(motmUser.nick.toUpperCase()));
      if (matchesCurrentMotm) {
        return (todayDay >= revealDay || memberOfMonth.announced) && todayDay <= hideDay;
      }
    }
    // Tarihi varsa: etkinlik/duyuru saatiyle birlikte geçtiyse gösterme
    if (a.date) {
      // datetime-local format (2026-07-28T19:00) veya sadece tarih (2026-07-28)
      const annDate = a.date.length > 10 ? new Date(a.date) : new Date(a.date + 'T23:59:59');
      if (annDate < new Date()) return false;
    }
    return true;
  });
  const lastSeenAnnId = Number(localStorage.getItem('trcc_seen_ann_id') || '0');
  const hasNewAnnouncements = activeAnnouncements.some(a => Number(a.id || 0) > lastSeenAnnId);

  const stats = useMemo(() => ({
    activeUsers: users.filter(u => u.status === 'Aktif').length,
    onlineUsers: users.filter(u => u.status === 'Aktif' && u.isOnline).length,
    suspendedUsers: users.filter(u => u.status === 'Askıda').length,
    totalKm: users.reduce((s, u) => s + (u.totalKm || 0), 0),
    topRider: [...users].sort((a, b) => (b.totalKm || 0) - (a.totalKm || 0))[0],
    debtors: users.filter(u => u.debt > 0),
  }), [users]);

  const { activeUsers, onlineUsers, suspendedUsers, totalKm, topRider, debtors } = stats;

  const myKm = currentUser?.totalKm || 0;
  const myDebt = currentUser?.debt || 0;
  const myRec = currentUser?.receivable || 0;
  const myRidesCount = useMemo(() =>
    (currentUser?.rideHistory || []).filter(h => !h.id.toString().startsWith('m_')).length,
    [currentUser?.rideHistory]
  );
  const myMeetingsCount = useMemo(() =>
    (currentUser?.rideHistory || []).filter(h => h.id.toString().startsWith('m_')).length,
    [currentUser?.rideHistory]
  );

  const recentMeetings = useMemo(() => meetings.slice(0, 3), [meetings]);
  const recentRides = useMemo(() => rides.slice(0, 3), [rides]);
  
  // Kulüp Giderleri Düzenlemesi (Son 1 hafta ve Arşiv)
  const { allExpenses, activeExpenses, archivedExpenses } = useMemo(() => {
    const oneWeekAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const all = treasury.transactions.filter(t => t.type === 'Gider').sort((a,b) => new Date(b.date) - new Date(a.date));
    return {
      allExpenses: all,
      activeExpenses: all.filter(t => new Date(t.date).getTime() >= oneWeekAgo),
      archivedExpenses: all.filter(t => new Date(t.date).getTime() < oneWeekAgo),
    };
  }, [treasury.transactions]);

  const displayedExpenses = showAllExpenses ? activeExpenses : activeExpenses.slice(0, 2);

  // --- Hiyerarşi Geri Sayım Hesaplamaları ---
  const upcomingPromotions = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const result = [];
    users.forEach(u => {
      if (u.role?.includes('Hangaround') && u.hangaroundDate) {
        const targetDate = new Date(u.hangaroundDate);
        targetDate.setMonth(targetDate.getMonth() + 1);
        const diffDays = Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0) result.push({ user: u, type: 'PROSPECT', targetDate, daysLeft: diffDays });
      }
      if (u.role?.includes('Prospect') && u.prospectDate) {
        const targetDate = new Date(u.prospectDate);
        targetDate.setMonth(targetDate.getMonth() + 6);
        const diffDays = Math.ceil((targetDate - now) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0) result.push({ user: u, type: 'YTR (YELEK)', targetDate, daysLeft: diffDays });
      }
    });
    return result.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [users]);

  const myPromotions = useMemo(() =>
    upcomingPromotions.filter(p => String(p.user.id) === String(currentUser?.id)),
    [upcomingPromotions, currentUser?.id]
  );
  const canSeePromotions = hasRole(['Başkan', 'Koç', 'Koordinatör', 'Yol Kaptanı', 'Disiplin']);

  // Otomatik Duyuru Tetikleyici (Sadece yetkili girdiğinde tarar)
  useEffect(() => {
    if (canAnnounce && users.length > 0) {
      users.forEach(u => {
        if (u.role?.includes('Hangaround') && u.hangaroundDate) {
          const target = new Date(u.hangaroundDate);
          target.setMonth(target.getMonth() + 1);
          const diffDays = Math.ceil((target - new Date()) / (1000 * 60 * 60 * 24));
          if (diffDays === 0) {
            const title = `🚨 PROSPECT ADAYI: ${u.nick.toUpperCase()}`;
            if (!announcements.find(a => a.title === title)) {
              addAnnouncement({
                title,
                date: new Date().toISOString().split('T')[0],
                desc: `${u.nick.toUpperCase()} isimli üyemizin Hangaround süresi (1 ay) bugün itibariyle dolmuştur. Prospect olması yönetimin takdirine sunulmuştur.`
              }, 'SİSTEM');
            }
          }
        }
      });
    }
  }, [users, announcements, canAnnounce]);

  return (
    <div className="space-y-8">
      {/* Başlık */}
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-8">
        <div>
          <h1 className="page-title text-3xl">TRCC MALATYA KULÜP PANELİ</h1>
          <p className="page-sub text-sm">
            Hoş geldin, <span className="text-[#efbc4b]">{currentUser?.nick}</span> —{' '}
            {new Date().toLocaleDateString('tr-TR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Kişisel Geri Sayım (Kendi Profili) */}
      {myPromotions.length > 0 && (
        <div>
          <div className="font-stencil text-[#555] text-xs mb-3">HİYERARŞİ SÜRECİM</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myPromotions.map((p, idx) => (
              <div key={idx} className="card p-4 border-l-4 border-l-[#efbc4b] bg-gradient-to-r from-[#efbc4b11] to-transparent">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs text-[#efbc4b] font-stencil mb-1">HEDEF: {p.type}</div>
                    <div className="text-white text-sm">Terfi Tarihi: {p.targetDate.toLocaleDateString('tr-TR')}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-stencil text-[#efbc4b] drop-shadow-[0_0_8px_rgba(239,188,75,0.4)]">{p.daysLeft}</div>
                    <div className="text-[10px] text-[#888]">GÜN KALDI</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── BU AYIN ÜYESİ KARTI (TÜM ÜYELERE GÖRÜNÜR) ── */}
      {(() => {
        if (!memberOfMonth || memberOfMonth.month !== currentMonthStr || !memberOfMonth.userId) return null;
        const revealDay = parseInt(memberOfMonth.revealDate || '15', 10);
        const hideDay   = parseInt(memberOfMonth.hideDate   || '25', 10);
        const todayDay  = new Date().getDate();

        // ⛔ Bitiş günü geçildiyse (ve kullanıcı Başkan değilse) Dashboard kartını da otomatik kapat
        if (todayDay > hideDay && !isPresident) return null;

        // Henüz duyuru günü gelmediyse ve duyurulmadıysa (ve başkan değilse) gösterme
        const isStartReached = todayDay >= revealDay || memberOfMonth.announced;
        if (!isStartReached && !isPresident) return null;

        const motmUser = users.find(u => String(u.id) === String(memberOfMonth.userId));
        if (!motmUser) return null;

        return (
          <div className="card border-2 border-[#efbc4b] shadow-[0_0_30px_rgba(239,188,75,0.25)] relative overflow-hidden bg-gradient-to-r from-[#efbc4b18] via-[#0a0a0a] to-[#0a0a0a] fade-in">
            <div className="absolute top-0 right-0 w-36 h-36 bg-[#efbc4b15] rounded-full blur-3xl pointer-events-none" />
            <div className="p-5 sm:p-6 relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4 border-b border-[#efbc4b33] pb-3">
                <div className="flex items-center gap-2 text-[#efbc4b] font-stencil text-base sm:text-lg tracking-wider min-w-0">
                  <Crown className="text-[#efbc4b] shrink-0" size={22} /> <span className="break-words">🏆 BU AYIN ÜYESİ ({currentMonthStr})</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="badge-gold text-xs font-stencil px-3 py-1">TEBRİKLER</span>
                  {isPresident && (
                    <button
                      onClick={() => navigate('/member-of-month')}
                      className="btn-outline btn-sm text-xs py-1 px-3 border-[#efbc4b44] hover:bg-[#efbc4b] hover:text-black transition-all"
                    >
                      👑 Yönet
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-row items-center gap-4 sm:gap-5">
                {/* Avatar */}
                <div className="relative flex-shrink-0">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 border-[#efbc4b] overflow-hidden bg-[#222] shadow-[0_0_25px_rgba(239,188,75,0.4)] flex items-center justify-center">
                    {motmUser.avatar
                      ? <img src={motmUser.avatar} className="w-full h-full object-cover" alt={motmUser.nick} />
                      : <span className="text-3xl sm:text-4xl text-[#efbc4b] font-stencil">{motmUser.nick?.charAt(0)}</span>}
                  </div>
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[#efbc4b] text-black font-stencil text-[9px] sm:text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-widest shadow-md whitespace-nowrap font-bold">
                    AYIN ÜYESİ 🏆
                  </div>
                </div>

                {/* Bilgiler */}
                <div className="flex-1 min-w-0 text-left">
                  <div className="font-stencil text-white text-2xl sm:text-4xl tracking-wide drop-shadow-[0_0_12px_rgba(239,188,75,0.3)] truncate">
                    {motmUser.nick}
                  </div>
                  <div className="text-[#efbc4b] text-xs font-stencil mt-0.5">{motmUser.name} — {motmUser.role}</div>

                  {memberOfMonth.reason && (
                    <div className="mt-2.5 p-2.5 sm:p-3 bg-[#0a0a0a88] border border-[#efbc4b22] rounded-xl text-[#ccc] text-xs sm:text-sm italic leading-relaxed">
                      “{memberOfMonth.reason}”
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Hava Durumu */}
      {weather && (
        <div>
          <div className="font-stencil text-[#555] text-xs mb-3">HAVA DURUMU (MALATYA)</div>
          <div className="card overflow-hidden relative group">
            <div className="absolute inset-0 bg-gradient-to-br from-[#1a1a1a] to-[#0a0a0a]" />
            <div className="relative p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[#efbc4b] mb-1">
                  {getWeatherIcon(weather.weather_code)}
                  <span className="font-stencil text-[11px] tracking-wider">CANLI VERİ</span>
                </div>
                <div className="text-3xl font-stencil text-white mb-1">
                  {Math.round(weather.temperature_2m)}°C 
                  <span className="text-[#888] text-lg font-sans ml-2">{getWeatherText(weather.weather_code)}</span>
                </div>
                <div className="text-xs text-[#555] mb-2.5">
                  Rüzgar: <span className="text-[#ccc]">{Math.round(weather.wind_speed_10m)} km/h</span> 
                  <span className="mx-2">•</span> 
                  Nem: <span className="text-[#ccc]">%{weather.relative_humidity_2m}</span>
                </div>
                <div className="text-[#efbc4b] text-[10px] font-stencil bg-[#efbc4b11] px-2 py-1.5 rounded inline-block border border-[#efbc4b33]">
                  💡 TAVSİYE: {getRiderAdvice(weather.temperature_2m, weather.weather_code)}
                </div>
              </div>
              <div className="flex items-center justify-center opacity-80 mix-blend-screen w-16 h-16 md:w-auto md:h-auto">
                {getWeatherIconBig(weather.weather_code)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Kişisel KM kartları */}
      <div>
        <div className="font-stencil text-[#555] text-xs mb-3">KİŞİSEL DURUMUM</div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <div onClick={() => navigate('/rides')} className="stat-card p-3 md:p-4 flex items-center gap-3 md:gap-4 cursor-pointer hover:border-[#efbc4b55] transition-all">
            <div className="stat-icon bg-[#efbc4b11] shrink-0">
              <Bike size={22} className="text-[#efbc4b]" />
            </div>
            <div className="min-w-0">
              <div className="text-[#555] text-[10px] md:text-xs font-stencil">ŞAHSİ KM</div>
              <div className="text-white text-lg md:text-2xl font-stencil mt-0.5 truncate">
                {myKm.toLocaleString('tr-TR')} <span className="text-xs md:text-sm text-[#555] font-normal">km</span>
              </div>
            </div>
          </div>

          <div onClick={() => navigate('/rides')} className="stat-card p-3 md:p-4 flex items-center gap-3 md:gap-4 cursor-pointer hover:border-[#efbc4b55] transition-all">
            <div className="stat-icon bg-[#efbc4b11] shrink-0">
              <MapPin size={22} className="text-[#efbc4b]" />
            </div>
            <div className="min-w-0">
              <div className="text-[#555] text-[10px] md:text-xs font-stencil">SÜRÜŞ SAYIM</div>
              <div className="text-white text-lg md:text-2xl font-stencil mt-0.5 truncate">
                {myRidesCount}
              </div>
            </div>
          </div>

          <div onClick={() => navigate('/meetings')} className="stat-card p-3 md:p-4 flex items-center gap-3 md:gap-4 cursor-pointer hover:border-[#efbc4b55] transition-all">
            <div className="stat-icon bg-[#efbc4b11] shrink-0">
              <TrendingUp size={22} className="text-[#efbc4b]" />
            </div>
            <div className="min-w-0">
              <div className="text-[#555] text-[10px] md:text-xs font-stencil">TOPLANTI</div>
              <div className="text-white text-lg md:text-2xl font-stencil mt-0.5 truncate">
                {myMeetingsCount}
              </div>
            </div>
          </div>

          <div onClick={() => navigate('/treasury')} className={`stat-card p-3 md:p-4 flex items-center gap-3 md:gap-4 cursor-pointer hover:border-[#efbc4b55] transition-all ${(myDebt > 0 || myRec > 0) ? (myDebt > 0 ? 'border-[#e4061533]' : 'border-[#16a34a33]') : ''}`}>
            <div className={`stat-icon shrink-0 ${myDebt > 0 ? 'bg-[#e4061511]' : myRec > 0 ? 'bg-[#16a34a11]' : 'bg-[#1a1a1a]'}`}>
              <Wallet size={22} className={myDebt > 0 ? 'text-[#e40615]' : myRec > 0 ? 'text-[#16a34a]' : 'text-[#444]'} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[#555] text-[10px] md:text-xs font-stencil">MALİ DURUM</div>
              {myDebt === 0 && myRec === 0 ? (
                <div className="text-xs sm:text-sm md:text-base font-stencil mt-0.5 text-white truncate opacity-90">HESAP TEMİZ</div>
              ) : myDebt > 0 && myRec > 0 ? (
                <div className="flex flex-col mt-0.5 min-w-0 leading-tight">
                  <div className="text-[11px] md:text-xs font-stencil text-[#e40615] truncate">B: {myDebt.toLocaleString('tr-TR')} ₺</div>
                  <div className="text-[11px] md:text-xs font-stencil text-[#16a34a] truncate">A: {myRec.toLocaleString('tr-TR')} ₺</div>
                </div>
              ) : myDebt > 0 ? (
                <div className="flex flex-wrap items-baseline gap-x-1.5 mt-0.5 min-w-0">
                  <span className="text-sm sm:text-base md:text-lg font-stencil text-[#e40615] truncate">-{myDebt.toLocaleString('tr-TR')} ₺</span>
                  <span className="text-[10px] text-[#e40615] opacity-80 font-stencil tracking-wider shrink-0">BORÇ</span>
                </div>
              ) : (
                <div className="flex flex-wrap items-baseline gap-x-1.5 mt-0.5 min-w-0">
                  <span className="text-sm sm:text-base md:text-lg font-stencil text-[#16a34a] truncate">+{myRec.toLocaleString('tr-TR')} ₺</span>
                  <span className="text-[10px] text-[#16a34a] opacity-80 font-stencil tracking-wider shrink-0">ALACAK</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Kulüp İstatistikleri */}
      <div>
        <div className="font-stencil text-[#555] text-xs mb-3">KULÜP GENELİ</div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <div onClick={() => navigate('/members')} className="stat-card p-3 md:p-4 flex items-center gap-3 md:gap-4 cursor-pointer hover:border-[#efbc4b55] transition-all">
            <div className="stat-icon bg-[#efbc4b11] shrink-0"><Users size={20} className="text-[#efbc4b]" /></div>
            <div className="min-w-0">
              <div className="text-[#555] text-[10px] md:text-xs font-stencil">AKTİF ÜYE</div>
              <div className="text-white text-lg md:text-xl font-stencil mt-0.5 truncate">{activeUsers}</div>
            </div>
          </div>
          <div onClick={() => navigate('/rides')} className="stat-card p-3 md:p-4 flex items-center gap-3 md:gap-4 cursor-pointer hover:border-[#efbc4b55] transition-all">
            <div className="stat-icon bg-[#efbc4b11] shrink-0"><Bike size={20} className="text-[#efbc4b]" /></div>
            <div className="min-w-0">
              <div className="text-[#555] text-[10px] md:text-xs font-stencil">TOPLAM KM</div>
              <div className="text-white text-lg md:text-xl font-stencil mt-0.5 truncate">{totalKm.toLocaleString('tr-TR')}</div>
            </div>
          </div>
          <div onClick={() => navigate('/rides')} className="stat-card p-3 md:p-4 flex items-center gap-3 md:gap-4 cursor-pointer hover:border-[#efbc4b55] transition-all">
            <div className="stat-icon bg-[#efbc4b11] shrink-0"><MapPin size={20} className="text-[#efbc4b]" /></div>
            <div className="min-w-0">
              <div className="text-[#555] text-[10px] md:text-xs font-stencil">SÜRÜŞ</div>
              <div className="text-white text-lg md:text-xl font-stencil mt-0.5 truncate">{rides.length}</div>
            </div>
          </div>
          <div onClick={() => navigate('/meetings')} className="stat-card p-3 md:p-4 flex items-center gap-3 md:gap-4 cursor-pointer hover:border-[#efbc4b55] transition-all">
            <div className="stat-icon bg-[#efbc4b11] shrink-0"><TrendingUp size={20} className="text-[#efbc4b]" /></div>
            <div className="min-w-0">
              <div className="text-[#555] text-[10px] md:text-xs font-stencil">TOPLANTI</div>
              <div className="text-white text-lg md:text-xl font-stencil mt-0.5 truncate">{meetings.length}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Alt Bölüm - Masaüstünde Dengeli 2 Kolon */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* KM Sıralaması */}
        <div className="card">
          <div className="card-header">
            <span className="font-stencil text-[#efbc4b]">KM SIRALAMASI</span>
            <span className="badge-gold">{users.filter(u => (u.totalKm || 0) > 0).length} Üye</span>
          </div>
          <div>
            {[...users]
              .filter(u => (u.totalKm || 0) > 0)
              .sort((a, b) => (b.totalKm || 0) - (a.totalKm || 0))
              .map((user, i) => {
                const isMe = user.id === currentUser?.id;
                const maxKm = topRider?.totalKm || 1;
                const pct = Math.round(((user.totalKm || 0) / maxKm) * 100);
                return (
                  <div 
                    key={user.id} 
                    onClick={() => setSelectedUserForRides(user)}
                    className={`flex items-center gap-4 px-5 py-3 border-b border-[#111] last:border-0 cursor-pointer hover:bg-[#181818] transition-all group ${isMe ? 'bg-[#efbc4b08]' : ''}`}
                    title={`${user.nick} sürüş geçmişini görmek için tıklayın`}
                  >
                    <div className={`w-6 text-center font-stencil text-sm shrink-0 ${i === 0 ? 'text-[#efbc4b]' : 'text-[#444]'}`}>
                      {i + 1}
                    </div>
                    <div className="w-8 h-8 rounded-full border border-[#222] bg-[#1a1a1a] flex items-center justify-center font-stencil text-xs text-[#efbc4b] shrink-0 overflow-hidden">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.nick} className="w-full h-full object-cover" />
                      ) : (
                        (user?.nick ? String(user.nick).charAt(0) : '?')
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className={`font-stencil text-sm flex items-center gap-1.5 min-w-0 ${isMe ? 'text-[#efbc4b]' : 'text-white'}`}>
                          <span className="truncate">{user.nick}</span>
                          {i === 0 && <Crown size={14} className="text-[#efbc4b] -mt-0.5 shrink-0 drop-shadow-[0_0_5px_rgba(239,188,75,0.5)]" />}
                          {isMe && <span className="text-[10px] text-[#efbc4b66] shrink-0">(SEN)</span>}
                        </span>
                        <span className="text-[#efbc4b] text-xs font-stencil flex items-center gap-1 shrink-0 whitespace-nowrap group-hover:translate-x-0.5 transition-transform">
                          {(user.totalKm || 0).toLocaleString('tr-TR')} km <ChevronRight size={12} className="opacity-40 group-hover:opacity-100 shrink-0" />
                        </span>
                      </div>
                      <div className="h-1 bg-[#1a1a1a] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            background: i === 0 ? '#efbc4b' : isMe ? '#efbc4b88' : '#2a2a2a',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Sağ Sütun */}
        <div className="space-y-4">
          {/* Duyurular Kartı */}
          <div className="card border-[#efbc4b33]">
            <div className="card-header bg-[#efbc4b11]">
              <span className="font-stencil text-[#efbc4b] flex items-center gap-2">
                <Megaphone size={16} /> 
                KULÜP DUYURULARI
                {hasNewAnnouncements && <span className="w-2.5 h-2.5 bg-[#e40615] rounded-full animate-pulse ml-2" title="Yeni duyurular var!"></span>}
              </span>
            </div>
            <div className="p-4 space-y-3">
              {activeAnnouncements.length === 0 ? (
                <div className="text-center text-[#555] text-sm">Şu an için aktif bir duyuru bulunmuyor.</div>
              ) : (
                activeAnnouncements.map(ann => {
                  const isNew = Number(ann.id || 0) > lastSeenAnnId;
                  const myStatus = currentUser?.id != null
                    ? (ann.attendance?.[String(currentUser.id)] ?? ann.attendance?.[currentUser.id])
                    : undefined;
                  
                  // Katılım listelerini hesapla
                  const att = ann.attendance || {};
                  const katilanlar = Object.entries(att).filter(([uid, st]) => st === 'Katılıyorum').map(([uid]) => users.find(u => String(u.id) === String(uid))?.nick || 'Bilinmeyen');
                  const katilmayanlar = Object.entries(att).filter(([uid, st]) => st === 'Katılmıyorum').map(([uid]) => users.find(u => String(u.id) === String(uid))?.nick || 'Bilinmeyen');
                  const belirsizler = Object.entries(att).filter(([uid, st]) => st === 'Belirsiz').map(([uid]) => users.find(u => String(u.id) === String(uid))?.nick || 'Bilinmeyen');

                  const isMotm = isMotmAnnouncement(ann);
                  const isEv = ann.isEvent !== false && !isMotm;
                  const motmCardUser = isMotm
                    ? (
                        (memberOfMonth?.userId && ann.motmMonth === memberOfMonth.month
                          ? (users || []).find(u => String(u.id) === String(memberOfMonth.userId))
                          : null) ||
                        (users || []).find(u => u.nick && (ann.title || '').toUpperCase().includes(u.nick.toUpperCase()))
                      )
                    : null;
                  return (
                    <div
                      key={ann.id}
                      className={`p-4 rounded-xl border relative overflow-hidden flex flex-col ${
                        isMotm
                          ? 'bg-gradient-to-b from-[#efbc4b14] to-[#0d0d0d] border-[#efbc4b55]'
                          : isEv
                            ? 'bg-gradient-to-b from-[#efbc4b0c] to-[#0d0d0d] border-[#efbc4b33]'
                            : 'bg-gradient-to-b from-[#151515] to-[#0d0d0d] border-[#222]'
                      }`}
                    >
                      {isNew && <div className="absolute top-0 right-0 w-1 h-full bg-[#e40615] shadow-[0_0_8px_#e40615]"></div>}

                      {/* Üst Bar: Sol Tür Etiketi, Sağ WP + Sil */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className={`text-[10px] font-stencil px-2 py-0.5 rounded-full ${
                          isMotm
                            ? 'bg-[#efbc4b] text-black'
                            : isEv
                              ? 'bg-[#efbc4b22] text-[#efbc4b] border border-[#efbc4b44]'
                              : 'bg-[#1a1a1a] text-[#bbb] border border-[#2a2a2a]'
                        }`}>
                          {isMotm ? '🏆 AYIN ÜYESİ' : isEv ? '📅 ETKİNLİK' : '📢 DUYURU'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleShareAnnouncementWhatsApp(ann)}
                            className="px-2 py-0.5 rounded-md bg-[#16a34a1a] border border-[#16a34a55] text-[#4ade80] hover:bg-[#16a34a] hover:text-white transition-colors flex items-center gap-1 text-[10px] font-stencil cursor-pointer"
                            title="WhatsApp Grubunda Paylaş"
                          >
                            <MessageCircle size={11} />
                            <span>WP</span>
                          </button>
                          {canAnnounce && (
                            <button onClick={() => {
                              const doDel = typeof window !== 'undefined' && window.confirm
                                ? window.confirm('Bu duyuruyu silmek istediğinize emin misiniz?')
                                : true;
                              if (doDel) {
                                deleteAnnouncement(ann.id);
                                toast.success('Duyuru silindi.');
                              }
                            }} className="text-[#555] hover:text-[#e40615] transition-colors p-1 cursor-pointer">
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Ortalanmış Logo (Ayın Üyesinde Profil Fotoğrafı) + Başlık + Yayınlayan / Düzenleyen */}
                      <div className="flex flex-col items-center text-center pb-2.5">
                        {isMotm ? (
                          <div className="w-14 h-14 rounded-full border-2 border-[#efbc4b] overflow-hidden bg-[#161616] flex items-center justify-center mb-2 shadow-[0_0_16px_rgba(239,188,75,0.35)]">
                            {motmCardUser?.avatar ? (
                              <img
                                src={motmCardUser.avatar}
                                alt={motmCardUser.nick || 'Ayın Üyesi'}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="font-stencil text-[#efbc4b] text-xl">
                                {motmCardUser?.nick?.charAt(0)?.toUpperCase() || '🏆'}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#141414] border border-[#efbc4b33] flex items-center justify-center mb-2 shadow-[0_0_12px_rgba(239,188,75,0.12)]">
                            <img
                              src="/logo-malatya.png"
                              alt="TRCC Malatya"
                              className="w-7 h-7 object-contain"
                              onError={(e) => { e.target.style.display = 'none'; }}
                            />
                          </div>
                        )}
                        {ann.title && (
                          <div className={`font-stencil text-base leading-snug ${isEv || isMotm ? 'text-[#efbc4b]' : 'text-white'}`}>
                            {ann.title}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center justify-center gap-x-2 mt-1 text-[10px] font-stencil">
                          {ann.author && (
                            <span className="text-[#888]">
                              Yayınlayan: <strong className="text-[#efbc4b]">{ann.author}</strong>
                            </span>
                          )}
                          {ann.updatedBy && (
                            <span className="text-[#666]">
                              • Düzenleyen: <strong className="text-[#bbb]">{ann.updatedBy}</strong>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Açıklama — Sol baştan okunaklı */}
                      {ann.desc && (
                        <p className="text-sm text-gray-200 leading-relaxed whitespace-pre-wrap text-left border-t border-[#1e1e1e] pt-2.5">
                          {ann.desc}
                        </p>
                      )}

                      {/* Etkinlik Tarih & Konum Rozetleri */}
                      {isEv && (ann.date || ann.location) && (
                        <div className="flex flex-wrap items-center justify-center gap-2 mt-3 pt-2.5 border-t border-[#1e1e1e] text-[11px]">
                          {ann.date && (
                            <span className="px-2 py-0.5 rounded bg-[#141414] border border-[#242424] text-[#efbc4b] font-mono">
                              📅 {ann.date.includes('T')
                                ? `${new Date(ann.date).toLocaleDateString('tr-TR')} • ${new Date(ann.date).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`
                                : new Date(ann.date).toLocaleDateString('tr-TR')}
                            </span>
                          )}
                          {ann.location && (
                            <span className="px-2 py-0.5 rounded bg-[#141414] border border-[#242424] text-white">
                              📍 {ann.location}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Katılım Durumu Seçenekleri (Sadece Etkinliklerde, Ayın Üyesi hariç) */}
                      {ann.isEvent !== false && !isMotmAnnouncement(ann) && (
                        <>
                          <div className="mt-2 pt-2 border-t border-[#222]">
                            <div className="font-stencil text-[#555] text-[10px] mb-1.5">KATILIM DURUMUNUZ:</div>
                            <div className="flex flex-wrap gap-1.5">
                              <button onClick={() => handleAttendance(ann.id, 'Katılıyorum')} className={`btn btn-xs !py-1 !px-2 ${myStatus === 'Katılıyorum' ? 'bg-[#16a34a] text-white' : 'bg-[#1a1a1a] text-[#888] hover:bg-[#16a34a] hover:text-white border-0'}`}>
                                <CheckCircle2 size={11} /> KATILIYORUM
                              </button>
                              <button onClick={() => handleAttendance(ann.id, 'Katılmıyorum')} className={`btn btn-xs !py-1 !px-2 ${myStatus === 'Katılmıyorum' ? 'bg-[#e40615] text-white' : 'bg-[#1a1a1a] text-[#888] hover:bg-[#e40615] hover:text-white border-0'}`}>
                                <XCircle size={11} /> KATILMIYORUM
                              </button>
                              <button onClick={() => handleAttendance(ann.id, 'Belirsiz')} className={`btn btn-xs !py-1 !px-2 ${myStatus === 'Belirsiz' ? 'bg-[#efbc4b] text-black' : 'bg-[#1a1a1a] text-[#888] hover:bg-[#efbc4b] hover:text-black border-0'}`}>
                                <HelpCircle size={11} /> BELİRSİZ
                              </button>
                            </div>
                          </div>

                          {/* Katılımcı Listesi */}
                          {(katilanlar.length > 0 || katilmayanlar.length > 0 || belirsizler.length > 0) && (
                            <div className="mt-2 bg-[#0a0a0a] rounded p-2 text-[10px] flex flex-col gap-1 opacity-80">
                              {katilanlar.length > 0 && <div><span className="text-[#16a34a] font-stencil">GELENLER ({katilanlar.length}):</span> <span className="text-[#888]">{katilanlar.join(', ')}</span></div>}
                              {katilmayanlar.length > 0 && <div><span className="text-[#e40615] font-stencil">GELMEYENLER ({katilmayanlar.length}):</span> <span className="text-[#888]">{katilmayanlar.join(', ')}</span></div>}
                              {belirsizler.length > 0 && <div><span className="text-[#efbc4b] font-stencil">BELİRSİZ ({belirsizler.length}):</span> <span className="text-[#888]">{belirsizler.join(', ')}</span></div>}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })
              )}
              

            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="font-stencil text-[#efbc4b]">SON TOPLANTILAR</span>
            </div>
            <div>
              {recentMeetings.length === 0 ? (
                <div className="px-5 py-8 text-center text-[#444] text-sm">Henüz toplantı kaydı yok.</div>
              ) : recentMeetings.map(m => {
                const geldi = m.records?.filter(r => r.status === 'Geldi').length ?? 0;
                const yok = m.records?.filter(r => r.status === 'Yok').length ?? 0;
                return (
                  <div key={m.id} className="flex items-center justify-between px-5 py-3.5 border-b border-[#111] last:border-0">
                    <div className="font-stencil text-sm text-white">{m.date}</div>
                    <div className="flex gap-3 text-xs font-stencil">
                      <span className="text-green-400">{geldi} GELDİ</span>
                      <span className="text-[#e40615]">{yok} YOK</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <span className="font-stencil text-[#efbc4b]">KULÜP GİDERLERİ (SON 1 HAFTA)</span>
            </div>
            <div className="custom-scrollbar">
              {activeExpenses.length === 0 ? (
                <div className="px-5 py-6 text-center text-[#444] text-sm">Son 1 haftada gider kaydı yok.</div>
              ) : (
                <>
                  {displayedExpenses.map(t => (
                    <div key={t.id} className="flex items-center justify-between px-5 py-3 border-b border-[#111] last:border-0">
                      <div className="flex-1 min-w-0 pr-4">
                        <div className="text-white text-sm truncate">{t.description}</div>
                        <div className="text-[#555] text-xs font-stencil mt-0.5">{new Date(t.date).toLocaleDateString('tr-TR')}</div>
                      </div>
                      <span className="font-stencil text-[#e40615] whitespace-nowrap">-{t.amount.toLocaleString('tr-TR')} ₺</span>
                    </div>
                  ))}
                  {activeExpenses.length > 2 && (
                    <button 
                      onClick={() => setShowAllExpenses(!showAllExpenses)} 
                      className="w-full text-center py-2 mt-1 text-[#888] hover:text-[#efbc4b] font-stencil text-xs bg-[#111] transition-colors"
                    >
                      {showAllExpenses ? "GİZLE" : `DAHA FAZLA (${activeExpenses.length - 2})`}
                    </button>
                  )}
                </>
              )}
            </div>
            
            {archivedExpenses.length > 0 && (
              <div className="border-t border-[#111]">
                <button 
                  onClick={() => setShowExpenseArchive(!showExpenseArchive)}
                  className="w-full flex items-center justify-between px-5 py-3 text-[#555] hover:text-[#efbc4b] font-stencil transition-colors"
                >
                  <span>GİDER ARŞİVİ (1 HAFTADAN ESKİLER)</span>
                  {showExpenseArchive ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {showExpenseArchive && (
                  <div className="bg-[#0a0a0a] max-h-48 overflow-y-auto custom-scrollbar p-2">
                    {archivedExpenses.map(t => (
                      <div key={t.id} className="flex items-center justify-between px-3 py-2 opacity-70 hover:opacity-100 transition-opacity">
                        <div className="flex-1 min-w-0 pr-4">
                          <div className="text-white text-xs truncate">{t.description}</div>
                          <div className="text-[#444] text-[10px] font-stencil">{new Date(t.date).toLocaleDateString('tr-TR')}</div>
                        </div>
                        <span className="font-stencil text-[#e40615] text-sm whitespace-nowrap">-{t.amount.toLocaleString('tr-TR')} ₺</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {debtors.length > 0 && canSeeDebtors && (
            <div className="card border-[#e4061522]">
              <div className="card-header">
                <span className="font-stencil text-[#e40615]">BORÇLU ÜYELER</span>
                <span className="badge-red">{debtors.length} kişi</span>
              </div>
              <div>
                {debtors.map(u => (
                  <div key={u.id} className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-[#111] last:border-0">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-full border border-[#222] bg-[#1a1a1a] flex items-center justify-center font-stencil text-xs text-[#efbc4b] shrink-0 overflow-hidden">
                        {u.avatar ? (
                          <img src={u.avatar} alt={u.nick} className="w-full h-full object-cover" />
                        ) : (
                          (u?.nick ? String(u.nick).charAt(0) : '?')
                        )}
                      </div>
                      <span className="font-stencil text-sm text-white truncate">{u.nick}</span>
                    </div>
                    <span className="font-stencil text-sm text-[#e40615] shrink-0 whitespace-nowrap">{u.debt.toLocaleString('tr-TR')} ₺</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Akılda Kalıcı Tüzük Maddeleri */}
      <div className="mt-6 mb-6">
        <div className="font-stencil text-[#555] text-xs mb-3">BUNLARI UNUTMA! (TÜZÜK HATIRLATMALARI)</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {randomGenelRule && (
            <div className="card p-5 border-l-4 border-l-[#efbc4b] bg-gradient-to-r from-[#efbc4b0a] to-transparent">
              <div className="flex items-center gap-2 mb-3 text-[#efbc4b]">
                <ScrollText size={16} />
                <span className="font-stencil text-xs uppercase">{randomGenelRule.title} (GENEL TÜZÜK)</span>
              </div>
              <ul className="space-y-2 text-sm text-gray-300">
                {randomGenelRule.items.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-[#efbc4b] mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {randomIcRule && (
            <div className="card p-5 border-l-4 border-l-[#e40615] bg-gradient-to-r from-[#e406150a] to-transparent">
              <div className="flex items-center gap-2 mb-3 text-[#e40615]">
                <BookOpen size={16} />
                <span className="font-stencil text-xs uppercase">{randomIcRule.title} (İÇ TÜZÜK)</span>
              </div>
              <ul className="space-y-2 text-sm text-gray-300">
                {randomIcRule.items.map((item, idx) => (
                  <li key={idx} className="flex gap-2">
                    <span className="text-[#e40615] mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* YÖNETİM İÇİN: Tüm Üyelerin Hiyerarşi Geri Sayımları */}
      {canSeePromotions && upcomingPromotions.length > 0 && (
        <div className="mt-6 mb-6">
          <div className="font-stencil text-[#efbc4b] text-sm mb-3 flex items-center gap-2">
            <Crown size={16} /> YAKLAŞAN TERFİLER
          </div>
          <div className="card overflow-hidden">
            <div className="divide-y divide-[#1a1a1a]">
              {upcomingPromotions.map((p, idx) => (
                <div key={idx} className="p-4 flex items-center justify-between gap-3 bg-[#0a0a0a] hover:bg-[#111] transition-colors">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-full bg-[#1a1a1a] border border-[#222] flex items-center justify-center font-stencil text-[#efbc4b] shrink-0 overflow-hidden">
                      {p.user.avatar ? <img src={p.user.avatar} className="w-full h-full rounded-full object-cover" /> : (p.user?.nick ? String(p.user.nick).charAt(0) : '?')}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-white font-stencil truncate">{p.user.nick} <span className="text-xs text-[#555] font-sans">({p.user.name})</span></div>
                      <div className="text-xs text-[#efbc4b] mt-0.5 break-words">Hedef: {p.type} — {p.targetDate.toLocaleDateString('tr-TR')}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xl font-stencil text-white">{p.daysLeft}</div>
                    <div className="text-[10px] text-[#555]">GÜN</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sürücü Sürüş Detay Modalı */}
      {selectedUserForRides && (
        <UserRidesModal 
          user={selectedUserForRides} 
          rides={rides} 
          kmRequests={kmRequests} 
          onClose={() => setSelectedUserForRides(null)} 
        />
      )}

    </div>
  );
}

// ── Sürücü Sürüş Geçmişi ve Katılım Detay Modalı ──
function UserRidesModal({ user, rides = [], kmRequests = [], onClose }) {
  if (!user) return null;

  const uId = user.id ? String(user.id) : null;
  const uDocId = user.docId ? String(user.docId) : null;
  const uNick = user.nick ? user.nick.toLowerCase() : '';
  const uName = user.name ? user.name.toLowerCase() : '';

  // Toplu sürüşler: Sürüşün katılımcıları arasında bu üyenin ID, docId, Nick veya Adı var mı?
  const userRides = (rides || []).filter(r => {
    if (!r.participants || !Array.isArray(r.participants)) return false;
    return r.participants.some(p => {
      const pStr = String(p).toLowerCase();
      if (uId && String(p) === uId) return true;
      if (uDocId && String(p) === uDocId) return true;
      if (uNick && pStr === uNick) return true;
      if (uName && pStr === uName) return true;
      return false;
    });
  });

  // Münferit onaylı KM talepleri (rides ile zaten bağlı olanları tekrar sayma):
  const rideIdSet = new Set(userRides.map(r => String(r.id)));
  const userKmRequests = (kmRequests || []).filter(k => {
    if (k.status !== 'Onaylandı') return false;
    if (k.linkedRideId && rideIdSet.has(String(k.linkedRideId))) return false;
    const reqUserId = k.userId ? String(k.userId) : null;
    const reqNick = k.nick ? k.nick.toLowerCase() : '';
    if (uId && reqUserId === uId) return true;
    if (uDocId && reqUserId === uDocId) return true;
    if (uNick && reqNick === uNick) return true;
    return false;
  });

  // Profilindeki diğer kayıtlar (sürüş/kmRequest ile zaten listelenenleri hariç tut)
  const kmReqIdSet = new Set(userKmRequests.map(k => String(k.id)));
  const legacyHistory = (user.rideHistory || []).filter(h => {
    const hid = String(h.id || '');
    if (hid.startsWith('r_')) {
      const parts = hid.split('_');
      if (parts[1] && rideIdSet.has(parts[1])) return false;
    }
    if (hid.startsWith('kmreq_')) {
      const reqPart = hid.replace('kmreq_', '');
      if (kmReqIdSet.has(reqPart)) return false;
    }
    return true;
  });

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div className="modal max-w-lg w-full bg-[#0d0d0d] border-2 border-[#efbc4b44] shadow-[0_0_60px_rgba(239,188,75,0.25)] text-white" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header border-b border-[#1f1f1f] bg-[#111] p-4 flex justify-between items-center gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-11 h-11 rounded-full border-2 border-[#efbc4b] bg-[#222] flex items-center justify-center font-stencil text-[#efbc4b] text-lg overflow-hidden flex-shrink-0">
              {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" alt={user.nick} /> : user.nick?.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-stencil text-lg text-white flex flex-wrap items-center gap-x-2">
                <span className="truncate">{user.nick}</span>
                {user.name && <span className="text-[#888] text-xs font-normal truncate">({user.name})</span>}
              </div>
              <div className="text-[10px] text-[#efbc4b] font-stencil uppercase break-words">{user.role || 'Kulüp Üyesi'} • SÜRÜŞ GEÇMİŞİ VE KATILIM DÖKÜMÜ</div>
            </div>
          </div>
          <button onClick={onClose} className="text-[#555] hover:text-white p-2 rounded-lg bg-[#1a1a1a] transition-colors shrink-0">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body p-5 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {/* İstatistik Özet Kartları */}
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-[#141414] border border-[#efbc4b33] p-3 rounded-xl">
              <div className="text-2xl font-stencil text-[#efbc4b]">{(user.totalKm || user.km || 0).toLocaleString('tr-TR')} KM</div>
              <div className="text-[10px] text-[#777] font-stencil mt-0.5">TOPLAM SÜRÜŞ SAYAÇ</div>
            </div>
            <div className="bg-[#141414] border border-[#222] p-3 rounded-xl">
              <div className="text-2xl font-stencil text-white">{userRides.length + userKmRequests.length + legacyHistory.length}</div>
              <div className="text-[10px] text-[#777] font-stencil mt-0.5">KAYITLI SÜRÜŞ İŞLEMİ</div>
            </div>
          </div>

          {/* Toplu Sürüşler */}
          {userRides.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-stencil text-[#efbc4b] flex items-center gap-1.5 border-b border-[#222] pb-1.5">
                <MapPin size={14} /> KULÜP TOPLU SÜRÜŞLERİ ({userRides.length})
              </div>
              {userRides.map((ride, idx) => (
                <div key={ride.id || idx} className="p-3 bg-[#111] border border-[#1f1f1f] rounded-xl flex items-center justify-between gap-3 hover:border-[#efbc4b44] transition-all">
                  <div className="min-w-0 flex-1">
                    <div className="font-stencil text-white text-sm flex items-start gap-1.5">
                      <span className="text-[#efbc4b] shrink-0">📍</span> <span className="break-words">{ride.title}</span>
                    </div>
                    <div className="text-[11px] text-[#777] mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span>📅 {ride.date || 'Tarih yok'}</span>
                      {ride.route && <span className="break-words">🛣️ {ride.route}</span>}
                    </div>
                  </div>
                  <div className="font-stencil text-sm text-[#efbc4b] bg-[#efbc4b15] px-3 py-1 rounded-lg border border-[#efbc4b33] shrink-0 whitespace-nowrap">
                    +{ride.km} KM
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Bireysel KM Talepleri */}
          {userKmRequests.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-stencil text-[#16a34a] flex items-center gap-1.5 border-b border-[#222] pb-1.5">
                <CheckCircle2 size={14} /> BİREYSEL KM İŞLEMLERİ ({userKmRequests.length})
              </div>
              {userKmRequests.map((req, idx) => (
                <div key={req.id || idx} className="p-3 bg-[#111] border border-[#1f1f1f] rounded-xl flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-white text-xs font-semibold break-words">{req.description || req.desc || 'Bireysel Sürüş KM'}</div>
                    <div className="text-[10px] text-[#666] mt-0.5">{req.date}</div>
                  </div>
                  <div className="font-stencil text-xs text-[#16a34a] bg-[#16a34a15] px-2.5 py-1 rounded-lg border border-[#16a34a33] shrink-0 whitespace-nowrap">
                    +{req.km} KM
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Kayıtlı Sürüş Geçmişi (Legacy History) */}
          {legacyHistory.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-stencil text-[#888] flex items-center gap-1.5 border-b border-[#222] pb-1.5">
                <Calendar size={14} /> DİĞER KAYITLI SÜRÜŞ GEÇMİŞİ ({legacyHistory.length})
              </div>
              {legacyHistory.map((rec, idx) => (
                <div key={rec.id || idx} className="p-3 bg-[#111] border border-[#1f1f1f] rounded-xl flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-white text-xs font-semibold break-words">{rec.title}</div>
                    {rec.date && <div className="text-[10px] text-[#666] mt-0.5">{rec.date}</div>}
                  </div>
                  <div className={`font-stencil text-xs px-2.5 py-1 rounded-lg border shrink-0 whitespace-nowrap ${rec.km >= 0 ? 'text-[#efbc4b] bg-[#efbc4b15] border-[#efbc4b33]' : 'text-[#e40615] bg-[#e4061515] border-[#e4061533]'}`}>
                    {rec.km >= 0 ? '+' : ''}{rec.km} KM
                  </div>
                </div>
              ))}
            </div>
          )}

          {userRides.length === 0 && userKmRequests.length === 0 && legacyHistory.length === 0 && (
            <div className="text-[#666] text-xs font-stencil text-center py-6 bg-[#111] rounded-xl border border-[#1a1a1a]">
              Bu üyeye ait detaylı sürüş kaydı henüz bulunmuyor.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
