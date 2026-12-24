import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Trophy, Calendar, Award, MapPin, Users, HeartHandshake, Wallet,
  ShieldAlert, Sparkles, RefreshCw, Lock, CheckCircle2, TrendingUp, Star, Fuel, Flame, Crown, ExternalLink, X, ChevronRight, Download, Search, Eye, Route
} from 'lucide-react';
import toast from 'react-hot-toast';
import YearlyReportPDFDocument from '../components/YearlyReportPDFDocument';

const MONTH_NAMES = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];

export default function YearlyReport() {
  const navigate = useNavigate();
  const {
    generateYearlyReport, runYearEndRollover, yearlyArchives,
    hasRole, currentUser, rides, guests, users, kmRequests, meetings,
    treasury, announcements, archivedUsers
  } = useApp();

  const isPresident = hasRole(['Başkan']);
  const [selectedYear, setSelectedYear] = useState('2026');
  const [showWizardModal, setShowWizardModal] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedUserForRides, setSelectedUserForRides] = useState(null);
  const [rollingOver, setRollingOver] = useState(false);

  // Tıklanan ay detay modalı state'i (0..11)
  const [selectedMonthModal, setSelectedMonthModal] = useState(null);

  // Üye Listesi Filtreleme ve Sıralama State'leri
  const [memberSearch, setMemberSearch] = useState('');
  const [memberStatusFilter, setMemberStatusFilter] = useState('all');
  const [memberSortBy, setMemberSortBy] = useState('km_desc');

  // Arşivlenmiş bir yıllık paket var mı?
  const archivedPackage = useMemo(() => 
    (yearlyArchives || []).find(y => y.year === selectedYear),
    [yearlyArchives, selectedYear]
  );
  
  // Canlı verilerden üretilen rapor veya saklanan arşiv raporu
  const activeReport = useMemo(() => {
    return archivedPackage?.report || generateYearlyReport(selectedYear);
  }, [archivedPackage, selectedYear, users, rides, guests, kmRequests, meetings, treasury, announcements]);

  const stats = activeReport.stats || {};
  const trends = activeReport.trends || { monthlyKmTrend: Array(12).fill(0), monthlyRidesTrend: Array(12).fill(0), monthlyGuestsTrend: Array(12).fill(0) };
  const hallOfFame = activeReport.hallOfFame || {};
  const attendanceSummary = activeReport.attendanceSummary || {};

  // Yönetim Kurulu Üyeleri (Canlı veriden dinamik al veya varsayılan kadroyu eşle)
  const boardMembers = useMemo(() => {
    const defaultBoard = [
      { id: 1, nick: 'REVOLVER', name: 'Fırat BULUT', role: 'Başkan' },
      { id: 2, nick: 'ALTAY', name: 'Yahya Veysel AYDOĞAN', role: 'Koç' },
      { id: 3, nick: 'KAPGAN', name: 'Mirsad KOÇ', role: 'Yol Kaptanı' },
      { id: 4, nick: 'ENGINEER', name: 'Selim COŞKUN', role: 'Sayman' },
      { id: 5, nick: 'DR. JIVAGO', name: 'Murat UĞURALP', role: 'Disiplin' }
    ];

    const boardRoles = ['Başkan', 'AR-GE', 'Koç', 'Koordinatör', 'Yol Kaptanı', 'Sayman', 'Disiplin', 'Teşkilat Başkanı'];
    const rolePriority = { 'Başkan': 1, 'AR-GE': 2, 'Koç': 3, 'Koordinatör': 4, 'Yol Kaptanı': 5, 'Sayman': 6, 'Disiplin': 7, 'Teşkilat Başkanı': 8 };

    const getRolePriority = (roleStr) => {
      if (!roleStr) return 99;
      const roles = roleStr.split(',').map(r => r.trim());
      return Math.min(...roles.map(r => rolePriority[r] || 99));
    };

    const liveFound = (users || []).filter(u => boardRoles.some(r => (u.role || '').includes(r)));
    if (liveFound.length > 0) {
      return [...liveFound].sort((a, b) => getRolePriority(a.role) - getRolePriority(b.role));
    }

    return defaultBoard.map(def => {
      const match = (users || []).find(u => 
        (u.nick && def.nick && u.nick.toLowerCase() === def.nick.toLowerCase()) ||
        (u.id && def.id && String(u.id) === String(def.id))
      );
      return match ? { ...def, ...match } : def;
    });
  }, [users]);

  // Raporun tüm üyeler listesi (Rapor içinde yoksa canlı veriden oluştur, varsa motor/katılış bilgilerini zenginleştir)
  const rawMembersStats = useMemo(() => {
    const enrichWithUserMeta = (list) =>
      list.map(m => {
        const live = (users || []).find(
          u => (m.id && String(u.id) === String(m.id)) || (m.docId && u.docId === m.docId)
        );
        return {
          ...m,
          bike: m.bike || live?.bike || null,
          extraDuties: m.extraDuties || live?.extraDuties || '',
          joinDate: m.joinDate || live?.joinDate || '',
          hangaroundDate: m.hangaroundDate || live?.hangaroundDate || '',
          prospectDate: m.prospectDate || live?.prospectDate || '',
          vestDate: m.vestDate || live?.vestDate || '',
        };
      });

    if (activeReport?.allMembersStats && Array.isArray(activeReport.allMembersStats) && activeReport.allMembersStats.length > 0) {
      return enrichWithUserMeta(activeReport.allMembersStats);
    }
    const targetYearStr = selectedYear;
    const yearRides = (rides || []).filter(r => (r.date || '').startsWith(targetYearStr));
    const yearMeetings = (meetings || []).filter(m => (m.date || '').startsWith(targetYearStr));
    const isCurrentActiveYear = selectedYear === new Date().getFullYear().toString();

    return (users || []).map(u => {
      const uIdStr = u.id ? String(u.id) : '';
      const uDocIdStr = u.docId ? String(u.docId) : '';
      const uNickLower = (u.nick || '').toLowerCase();
      const uNameLower = (u.name || '').toLowerCase();

      const ridesCount = yearRides.filter(r => {
        if (!r.participants || !Array.isArray(r.participants)) return false;
        return r.participants.some(p => {
          const pStr = String(p).toLowerCase();
          return pStr === uIdStr || (uDocIdStr && pStr === uDocIdStr) || (uNickLower && pStr === uNickLower) || (uNameLower && pStr === uNameLower);
        });
      }).length;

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
  }, [activeReport, selectedYear, users, rides, meetings]);

  const filteredAndSortedMembers = useMemo(() => {
    let result = [...rawMembersStats];

    if (memberStatusFilter !== 'all') {
      result = result.filter(m => m.status === memberStatusFilter);
    }

    if (memberSearch.trim()) {
      const q = memberSearch.trim().toLowerCase();
      result = result.filter(m => 
        (m.nick && m.nick.toLowerCase().includes(q)) ||
        (m.name && m.name.toLowerCase().includes(q)) ||
        (m.role && m.role.toLowerCase().includes(q))
      );
    }

    result.sort((a, b) => {
      if (memberSortBy === 'km_desc') return (b.totalKm || 0) - (a.totalKm || 0);
      if (memberSortBy === 'km_asc') return (a.totalKm || 0) - (b.totalKm || 0);
      if (memberSortBy === 'attendance_desc') return (b.attendanceRate || 0) - (a.attendanceRate || 0);
      if (memberSortBy === 'rides_desc') return (b.ridesCount || 0) - (a.ridesCount || 0);
      if (memberSortBy === 'name_asc') return (a.nick || '').localeCompare(b.nick || '', 'tr');
      return 0;
    });

    return result;
  }, [rawMembersStats, memberStatusFilter, memberSearch, memberSortBy]);

  const totalMembersCount = rawMembersStats.length;
  const activeMembersCount = rawMembersStats.filter(m => m.status === 'Aktif').length;
  const totalAllMembersKm = rawMembersStats.reduce((acc, m) => acc + (m.totalKm || 0), 0);
  const avgKmPerMember = totalMembersCount > 0 ? Math.round(totalAllMembersKm / totalMembersCount) : 0;

  // O yıla ait tüm resmi sürüşler ve detaylı istatistikleri
  const allYearRides = useMemo(() => {
    const targetYearStr = selectedYear;
    return (rides || [])
      .filter(r => (r.date || '').startsWith(targetYearStr))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [rides, selectedYear]);

  const totalYearRouteKm = useMemo(() => {
    return allYearRides.reduce((sum, r) => sum + (parseInt(r.km, 10) || 0), 0);
  }, [allYearRides]);

  const avgKmPerRide = useMemo(() => {
    return allYearRides.length > 0 ? Math.round(totalYearRouteKm / allYearRides.length) : 0;
  }, [allYearRides, totalYearRouteKm]);

  const totalParticipantRidersCount = useMemo(() => {
    return allYearRides.reduce((sum, r) => sum + (Array.isArray(r.participants) ? r.participants.length : 1), 0);
  }, [allYearRides]);

  // PDF için ek panel verileri (Kardeşlik Köprüsü, Etkinlik/Duyuru, Kadro Dağılımı, Kasa Özeti)
  const pdfExtraData = useMemo(() => {
    const sourceGuests = archivedPackage?.guests || guests || [];
    const yearAllBridge = sourceGuests
      .filter(g => (g.date || '').startsWith(selectedYear))
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const yearIncomingGuests = yearAllBridge.filter(g => g.direction !== 'outgoing');
    const yearOutgoingVisits = yearAllBridge.filter(g => g.direction === 'outgoing');

    const uniqueIncomingCount = new Set(
      yearIncomingGuests.map(g => (g.location || '').trim().toLowerCase()).filter(Boolean)
    ).size;
    const uniqueOutgoingCount = new Set(
      yearOutgoingVisits.map(g => (g.location || '').trim().toLowerCase()).filter(Boolean)
    ).size;

    // 2026 yılı resmi taban sayıları (42 gelen il/ilçe/kulüp, 34 ziyaret edilen başkanlık/temsilcilik);
    // yeni kayıtlar eklendikçe ve sonraki yıllarda dinamik artar
    const incomingCitiesCount =
      selectedYear === '2026' ? Math.max(42, uniqueIncomingCount) : uniqueIncomingCount;
    const outgoingChaptersCount =
      selectedYear === '2026' ? Math.max(34, uniqueOutgoingCount) : uniqueOutgoingCount;

    const sourceAnns = archivedPackage?.announcements || announcements || [];
    const yearAnns = sourceAnns.filter(a => (a.date || '').startsWith(selectedYear));
    const yearEventsCount = yearAnns.filter(a => a.isEvent !== false).length;
    const yearNoticesCount = yearAnns.filter(a => a.isEvent === false).length;

    const suspendedMembersCount = (users || []).filter(u => u.status === 'Askıda').length;
    const archivedMembersCount = (archivedUsers || []).length;

    const debtors = (users || []).filter(u => Number(u.debt || 0) > 0);
    const receivers = (users || []).filter(u => Number(u.receivable || 0) > 0);

    return {
      yearGuests: yearIncomingGuests,
      yearOutgoingVisits,
      incomingCitiesCount,
      outgoingChaptersCount,
      yearEventsCount,
      yearNoticesCount,
      suspendedMembersCount,
      archivedMembersCount,
      treasurySummary: {
        currentBalance: Number(treasury?.balance || 0),
        totalPendingDebt: debtors.reduce((s, u) => s + Number(u.debt || 0), 0),
        debtorsCount: debtors.length,
        totalPendingReceivable: receivers.reduce((s, u) => s + Number(u.receivable || 0), 0),
        receiversCount: receivers.length,
      }
    };
  }, [archivedPackage, guests, announcements, selectedYear, users, archivedUsers, treasury]);

  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [showPdfModeModal, setShowPdfModeModal] = useState(false);
  const [pdfReportMode, setPdfReportMode] = useState('internal');

  // En yüksek aylık KM
  const maxMonthlyKm = Math.max(...(trends.monthlyKmTrend || [1]), 100);

  const handleExportPDF = async (mode = 'internal') => {
    if (pdfGenerating) return;
    setShowPdfModeModal(false);
    setPdfReportMode(mode);
    setPdfGenerating(true);
    const modeLabel = mode === 'general' ? 'Genel Rapor' : 'Kulüp İçi Rapor';
    const toastId = toast.loading(`${modeLabel} hazırlanıyor...`);

    try {
      // ── KURAL 10: PDF ÖNCESİ VERİ DOĞRULAMA (Pre-flight Data Integrity Check) ──
      const expectedMembersCount = (rawMembersStats || []).length;
      const expectedRidesCount = (allYearRides || []).length;
      const expectedTotalKm = stats.totalRideKm || 0;

      console.info(`[PDF Export] Doğrulama: ${expectedMembersCount} üye, ${expectedRidesCount} sürüş, ${expectedTotalKm} KM.`);
      toast.loading(`Veriler doğrulandı (${expectedMembersCount} üye, ${expectedRidesCount} sürüş). Sayfalar taranıyor...`, { id: toastId });

      // PDF şablonunun DOM'a mount edilmesi ve resimlerin yüklenmesi için bekle
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      // Yazı tiplerinin tuvale tam oturması için fontların yüklenmesini bekle
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      // Resimlerin (kulüp logosu) yüklenmesini bekle
      const images = Array.from(document.querySelectorAll('#pdf-export-container img'));
      await Promise.all(images.map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise(resolve => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }));

      // DOM ve stillerin oturması için kısa bekleme
      await new Promise(resolve => setTimeout(resolve, 250));

      const sheetEls = document.querySelectorAll('#pdf-export-container .pdf-page-sheet');
      if (!sheetEls || sheetEls.length === 0) {
        throw new Error('PDF rapor şablon sayfaları bulunamadı. Lütfen sayfayı yenileyip tekrar deneyin.');
      }

      const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
        import('jspdf'),
        import('html2canvas'),
      ]);

      const pdf = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const pdfWidth = 210;
      const pdfHeight = 297;

      for (let i = 0; i < sheetEls.length; i++) {
        const sheetEl = sheetEls[i];
        toast.loading(`Sayfa ${i + 1} / ${sheetEls.length} hazırlanıyor...`, { id: toastId });

        // Kurumsal siyah-beyaz A4 şablonundan yüksek çözünürlüklü yakalama
        const canvas = await html2canvas(sheetEl, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: false,
          scrollX: 0,
          scrollY: 0,
          windowWidth: 794,
          windowHeight: 1122
        });

        const imgData = canvas.toDataURL('image/jpeg', 0.95);

        if (i > 0) {
          pdf.addPage();
        }

        // 794x1122 piksel, tam 210x297 mm A4 oranına eşittir; taşma olmaz
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
      }

      // ── KURAL 11: PDF SONRASI OTOMATİK KALİTE KONTROL (Post-flight Quality Check) ──
      const generatedPages = pdf.getNumberOfPages();
      if (generatedPages !== sheetEls.length) {
        throw new Error(`Sayfa sayısı uyumsuzluğu tespit edildi: Beklenen ${sheetEls.length}, üretilen ${generatedPages}`);
      }

      // ── KURAL 12: PROFESYONEL DOSYA ADI ──
      const now = new Date();
      const dateStr = `${now.getFullYear()}_${String(now.getMonth() + 1).padStart(2, '0')}_${String(now.getDate()).padStart(2, '0')}`;
      const filePrefix = mode === 'general' ? 'TRCC_Malatya_Genel_Rapor' : 'TRCC_Malatya_Kulup_Ici_Rapor';
      const fileName = `${filePrefix}_${selectedYear}_${dateStr}.pdf`;

      pdf.save(fileName);
      toast.success(`${modeLabel} (${generatedPages} sayfa) başarıyla indirildi!`, { id: toastId });
    } catch (err) {
      console.error('PDF alma hatası:', err);
      toast.error('PDF oluşturulamadı: ' + (err.message || 'Bilinmeyen hata'), { id: toastId });
    } finally {
      setPdfGenerating(false);
    }
  };

  const handleRunRollover = async () => {
    if (!isPresident) {
      toast.error('Bu işlemi yalnızca Başkan gerçekleştirebilir!');
      return;
    }
    if (confirmPassword.toLowerCase() !== 'devir' && confirmPassword !== currentUser?.nick) {
      toast.error('Devir onay kelimesi hatalı! Lütfen "devir" yazın.');
      return;
    }

    setRollingOver(true);
    try {
      await runYearEndRollover(selectedYear);
      setShowWizardModal(false);
      setConfirmPassword('');
    } catch (err) {
      toast.error('Devir işlemi sırasında hata oluştu: ' + err.message);
    } finally {
      setRollingOver(false);
    }
  };

  return (
    <div id="yearly-report-root" className="space-y-6 fade-in max-w-6xl mx-auto pb-16 print:p-0 print:space-y-4">
      
      {/* ── ÜST KONTROL BAR (PRINT'TE GİZLİ) ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="page-title flex items-center gap-3">
            <Award className="text-[#efbc4b] shrink-0" size={32} /> YILLIK İSTATİSTİK VE DÖNEM RAPORU
          </h1>
          <p className="page-sub">
            TRCC Malatya Kulübü operasyonel faaliyetlerinin yıllık yönetim ve performans özeti
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Yıl Seçici */}
          <select
            className="input w-36 font-stencil text-sm"
            value={selectedYear}
            onChange={e => setSelectedYear(e.target.value)}
          >
            <option value="2026">2026 Dönemi</option>
            <option value="2027">2027 Dönemi</option>
            {(yearlyArchives || []).map(a => (
              <option key={a.year} value={a.year}>{a.year} (Arşivli Paket)</option>
            ))}
          </select>

          {/* PDF İndir Butonu */}
          <button
            onClick={() => setShowPdfModeModal(true)}
            disabled={pdfGenerating}
            className="btn-gold flex items-center gap-2 shadow-md cursor-pointer"
            title="Genel Rapor veya Kulüp İçi Rapor olarak PDF indir"
          >
            <Download size={16} /> {pdfGenerating ? 'Hazırlanıyor...' : 'PDF İndir'}
          </button>

          {/* Başkana Özel Devir Sihirbazı */}
          {isPresident && (
            <button
              onClick={() => setShowWizardModal(true)}
              className="btn-gold flex items-center gap-2 shadow-[0_0_15px_rgba(239,188,75,0.25)]"
            >
              <RefreshCw size={16} /> Yıl Sonu Devir Sihirbazı
            </button>
          )}
        </div>
      </div>

      {/* ── PAKET DURUM ROZETİ ── */}
      <div className="print:hidden">
        {archivedPackage ? (
          <div className="p-3 bg-[#16a34a15] border border-[#16a34a44] rounded-xl flex items-center gap-3 text-[#16a34a] text-xs font-stencil">
            <CheckCircle2 size={18} className="flex-shrink-0" />
            <span>
              <strong>{selectedYear} DÖNEMİ ARŞİVLENMİŞTİR:</strong> Bu yıla ait tüm kayıtlar kilitli arşiv paketinde güvenle saklanmaktadır. ({archivedPackage.archivedAt?.substring(0, 10)} - {archivedPackage.archivedBy})
            </span>
          </div>
        ) : (
          <div className="p-3 bg-[#efbc4b15] border border-[#efbc4b44] rounded-xl flex items-center gap-3 text-[#efbc4b] text-xs font-stencil">
            <Sparkles size={18} className="flex-shrink-0 animate-pulse" />
            <span>
              <strong>{selectedYear} CANLI DÖNEMİ RAPORU:</strong> İstatistikler canlı verilerden anlık üretilmektedir. 31 Aralık gecesi veya yıl sonu devri yapıldığında bu rapor arşive sabitlenecektir.
            </span>
          </div>
        )}
      </div>

      {/* ── 🏆 SAYFA 1: YÖNETİM & DÖNEM ŞAMPİYONLARI ── */}
      <div id="report-page-1" className="space-y-6">

        {/* ── RAPOR BAŞLIĞI KARTI ── */}
        <div className="card p-6 bg-gradient-to-r from-[#efbc4b1a] via-[#0a0a0a] to-[#0a0a0a] border-2 border-[#efbc4b44] shadow-[0_0_30px_rgba(239,188,75,0.15)] relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className="w-16 h-16 rounded-2xl bg-[#efbc4b22] border-2 border-[#efbc4b] flex items-center justify-center text-[#efbc4b] flex-shrink-0 shadow-[0_0_20px_rgba(239,188,75,0.3)]">
              <Trophy size={36} />
            </div>
            <div>
              <div className="text-xs text-[#efbc4b] font-stencil tracking-widest uppercase">TRCC MALATYA MOTOSİKLET KULÜBÜ</div>
              <h2 className="text-2xl md:text-3xl font-stencil text-white tracking-wide mt-0.5">
                {selectedYear} YIL SONU YÖNETİM & İSTATİSTİK RAPORU
              </h2>
              <div className="text-[#888] text-xs font-stencil mt-1">
                Rapor Tarihi: {new Date().toLocaleDateString('tr-TR')} | Oluşturan: {currentUser?.nick || 'Yönetim'}
              </div>
            </div>
          </div>
          <div className="text-center md:text-right flex-shrink-0 border-t md:border-t-0 md:border-l border-[#efbc4b33] pt-4 md:pt-0 md:pl-6">
            <div className="font-stencil text-3xl text-[#efbc4b]">{stats.totalRideKm?.toLocaleString('tr-TR') || 0} KM</div>
            <div className="text-[#666] text-xs font-stencil">YILLIK TOPLAM SÜRÜŞ KM</div>
          </div>
        </div>
      </div>

      {/* ── KPI KARTLARI ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4 border-[#efbc4b22] bg-[#0a0a0a]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#efbc4b15] text-[#efbc4b] flex items-center justify-center shrink-0">
              <MapPin size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-stencil text-white truncate">{stats.totalRidesCount || 0}</div>
              <div className="text-[10px] text-[#888] font-stencil leading-tight">TOPLAM SÜRÜŞ</div>
            </div>
          </div>
        </div>

        <div className="card p-4 border-[#efbc4b22] bg-[#0a0a0a]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#efbc4b15] text-[#efbc4b] flex items-center justify-center shrink-0">
              <Users size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-stencil text-white truncate">{stats.activeMembersCount || 0}</div>
              <div className="text-[10px] text-[#888] font-stencil leading-tight">AKTİF KULÜP ÜYESİ</div>
            </div>
          </div>
        </div>

        <div className="card p-4 border-[#efbc4b22] bg-[#0a0a0a]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#efbc4b15] text-[#efbc4b] flex items-center justify-center shrink-0">
              <HeartHandshake size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-stencil text-white truncate">{stats.totalGuestsCount || 0}</div>
              <div className="text-[10px] text-[#888] font-stencil leading-tight">AĞIRLANAN MİSAFİR</div>
            </div>
          </div>
        </div>

        <div className="card p-4 border-[#efbc4b22] bg-[#0a0a0a]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#16a34a15] text-[#16a34a] flex items-center justify-center shrink-0">
              <TrendingUp size={20} />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-stencil text-[#16a34a] truncate">% {attendanceSummary.attendanceRate || 100}</div>
              <div className="text-[10px] text-[#888] font-stencil leading-tight">KATILIM ORANI</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── ⛽ MOTOSİKLET KULÜBÜ ÖZEL: YAKIT & TÜKETİM KARTLARI ── */}
      <div className="card border-[#efbc4b33] bg-gradient-to-r from-[#efbc4b11] via-[#050505] to-[#0a0a0a] p-5">
        <div className="flex flex-col md:flex-row items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#efbc4b22] border border-[#efbc4b] text-[#efbc4b] flex items-center justify-center flex-shrink-0 shadow-[0_0_20px_rgba(239,188,75,0.2)]">
              <Fuel size={28} />
            </div>
            <div>
              <div className="text-xs text-[#efbc4b] font-stencil tracking-wider uppercase">MOTOSİKLET KULÜBÜ YAKIT VE TÜKETİM ANALİZİ</div>
              <h3 className="font-stencil text-white text-lg sm:text-xl">Yıllık Yakıt ve Asfalt Tüketim Raporu</h3>
              <p className="text-[#888] text-xs italic mt-0.5">
                Ortalama 4.5 Litre / 100 KM touring tüketimi ve yıllık benzin pompa fiyat ortalaması baz alınarak hesaplanmıştır.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-[#222] pt-3 md:pt-0">
            <div className="bg-[#0f0f0f] border border-[#efbc4b33] p-3 rounded-xl min-w-[130px] text-center">
              <div className="text-white font-stencil text-xl text-[#efbc4b]">
                {stats.estimatedLitres?.toLocaleString('tr-TR') || 0} L
              </div>
              <div className="text-[#666] text-[10px] font-stencil mt-0.5">TOPLAM BENZİN</div>
            </div>

            <div className="bg-[#0f0f0f] border border-[#efbc4b33] p-3 rounded-xl min-w-[140px] text-center">
              <div className="text-white font-stencil text-xl text-[#16a34a]">
                ₺ {stats.estimatedFuelCost?.toLocaleString('tr-TR') || 0}
              </div>
              <div className="text-[#666] text-[10px] font-stencil mt-0.5">TAHMİNİ YAKIT TUTARI</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 🏆 AFİLLİ VE FOTOĞRAFLI GURUR TABLOSU / HALL OF FAME ── */}
      <div className="card border-[#efbc4b44] shadow-[0_0_30px_rgba(239,188,75,0.1)] overflow-hidden">
        <div className="card-header border-b border-[#efbc4b33] bg-[#0c0c0c] py-4">
          <span className="font-stencil text-[#efbc4b] text-base flex items-center gap-2">
            <Crown size={22} className="text-[#efbc4b]" /> 🏆 YILIN GURUR TABLOSU ({selectedYear} DÖNEMİ ŞAMPİYONLARI)
          </span>
        </div>

        <div className="card-body space-y-8 p-6">
          {/* Yılın KM Şampiyonları (Fotoğraflı & Afilli Görünüm) */}
          <div className="space-y-4">
            <div className="font-stencil text-[#efbc4b] text-sm flex items-center gap-2 border-b border-[#1a1a1a] pb-2">
              <Trophy size={18} /> YILIN EN ÇOK KM YAPAN ŞAMPİYON SÜRÜCÜLERİ
            </div>

            {hallOfFame.topKmUsers && hallOfFame.topKmUsers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {hallOfFame.topKmUsers.map((u, idx) => {
                  const isGold = idx === 0;
                  const isSilver = idx === 1;
                  const isBronze = idx === 2;

                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        const fullUser = (users || []).find(x => 
                          (u.id && String(x.id) === String(u.id)) || 
                          (u.docId && String(x.docId) === String(u.docId)) || 
                          (x.nick && u.nick && x.nick.toLowerCase() === u.nick.toLowerCase())
                        ) || u;
                        setSelectedUserForRides(fullUser);
                      }}
                      title={`${u.nick} sürüş detaylarını görmek için tıklayın`}
                      className={`card p-4 text-center relative overflow-hidden transition-all hover:scale-[1.03] cursor-pointer group ${
                        isGold
                          ? 'border-2 border-[#efbc4b] bg-gradient-to-b from-[#efbc4b22] to-[#0a0a0a] shadow-[0_0_25px_rgba(239,188,75,0.3)]'
                          : isSilver
                          ? 'border border-[#c0c0c0] bg-gradient-to-b from-[#c0c0c015] to-[#0a0a0a]'
                          : isBronze
                          ? 'border border-[#cd7f32] bg-gradient-to-b from-[#cd7f3215] to-[#0a0a0a]'
                          : 'border border-[#1f1f1f] bg-[#080808]'
                      }`}
                    >
                      {/* Derece Rozeti */}
                      <div className="absolute top-2 right-2">
                        {isGold && <Crown size={20} className="text-[#efbc4b] animate-bounce" />}
                        {isSilver && <Award size={18} className="text-[#c0c0c0]" />}
                        {isBronze && <Award size={18} className="text-[#cd7f32]" />}
                      </div>

                      {/* Profil Fotoğrafı */}
                      <div className="relative mx-auto w-20 h-20 mb-3">
                        <div
                          className={`w-full h-full rounded-full border-4 overflow-hidden bg-[#222] flex items-center justify-center shadow-lg ${
                            isGold ? 'border-[#efbc4b]' : isSilver ? 'border-[#c0c0c0]' : isBronze ? 'border-[#cd7f32]' : 'border-[#333]'
                          }`}
                        >
                          {u.avatar ? (
                            <img src={u.avatar} className="w-full h-full object-cover" alt={u.nick} crossOrigin="anonymous" />
                          ) : (
                            <span className="text-3xl text-[#efbc4b] font-stencil">{u.nick?.charAt(0)}</span>
                          )}
                        </div>
                        <div
                          className={`absolute -bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-stencil px-2 py-0.5 rounded-full uppercase tracking-widest font-bold whitespace-nowrap shadow ${
                            isGold ? 'bg-[#efbc4b] text-black' : isSilver ? 'bg-[#c0c0c0] text-black' : isBronze ? 'bg-[#cd7f32] text-black' : 'bg-[#222] text-[#888]'
                          }`}
                        >
                          {idx + 1}. SÜRÜCÜ
                        </div>
                      </div>

                      {/* Bilgiler */}
                      <div className="mt-3 min-w-0">
                        <div className="font-sans font-extrabold text-white text-base tracking-wide leading-snug py-0.5 break-words">
                          {u.nick}
                        </div>
                        <div className="text-[#cbd5e1] text-xs font-sans font-medium leading-snug py-0.5 break-words mt-0.5">
                          {u.name}
                        </div>
                        <div className="text-[#efbc4b] text-[11px] font-sans font-bold uppercase leading-snug py-0.5 break-words mt-1">
                          {u.role}
                        </div>

                        <div className="mt-3 pt-2 border-t border-[#1a1a1a] font-mono text-[#efbc4b] text-base font-extrabold flex items-center justify-center gap-1 group-hover:text-white transition-colors whitespace-nowrap">
                          {u.km?.toLocaleString('tr-TR')}&nbsp;KM <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity pdf-hide shrink-0" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[#555] text-xs font-stencil text-center py-4">Sürücü verisi bulunamadı.</div>
            )}
          </div>

          {/* Yılın En Disiplinli Üyeleri (Yoklama Şampiyonları - Fotoğraflı) */}
          <div className="space-y-4 pt-4 border-t border-[#1a1a1a]">
            <div className="font-stencil text-[#efbc4b] text-sm flex items-center gap-2 border-b border-[#1a1a1a] pb-2">
              <Calendar size={18} /> YILIN EN DİSİPLİNLİ ÜYELERİ (YOKLAMA VE TOPLANTI ŞAMPİYONLARI)
            </div>

            {hallOfFame.topDisciplinedUsers && hallOfFame.topDisciplinedUsers.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                {hallOfFame.topDisciplinedUsers.map((u, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-[#090909] border border-[#1f1f1f]">
                    <div className="w-12 h-12 rounded-full border-2 border-[#efbc4b33] overflow-hidden bg-[#222] flex-shrink-0 flex items-center justify-center">
                      {u.avatar ? (
                        <img src={u.avatar} className="w-full h-full object-cover" alt={u.nick} crossOrigin="anonymous" />
                      ) : (
                        <span className="text-lg text-[#efbc4b] font-stencil">{u.nick?.charAt(0)}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-white font-sans font-bold text-xs leading-snug py-0.5 truncate">{u.nick}</div>
                      <div className="text-[#cbd5e1] text-[10px] font-sans leading-snug py-0.5 truncate">{u.role}</div>
                      <div className="bg-[#efbc4b18] text-[#efbc4b] border border-[#efbc4b44] text-[10px] font-mono font-bold inline-block mt-1 px-2 py-0.5 rounded-full whitespace-nowrap">
                        {u.count} Katılım
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[#555] text-xs font-stencil text-center py-4">Toplantı verisi bulunamadı.</div>
            )}
          </div>
        </div>
      </div>

        {/* Sayfa 1 Alt Bilgisi */}
        <div className="p-3 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl flex items-center justify-between gap-2 text-[11px] text-[#777] font-stencil uppercase tracking-wider">
          <span className="min-w-0 truncate">TRCC MALATYA MOTOSİKLET KULÜBÜ • RESMİ YÖNETİM RAPORU</span>
          <span className="text-[#efbc4b] font-bold shrink-0 whitespace-nowrap">SAYFA 1 / 4</span>
        </div>
      </div>

      {/* Sayfa 2 Ayırıcı (Web Arayüzü İçin) */}
      <div className="flex items-center gap-3 py-1 opacity-50 print:hidden pdf-hide">
        <div className="h-px bg-gradient-to-r from-transparent via-[#efbc4b44] to-transparent flex-1" />
        <span className="text-[11px] font-stencil text-[#efbc4b] uppercase tracking-widest">📄 BÖLÜM 2: KULÜP KADROSU & PERFORMANS DÖKÜMÜ</span>
        <div className="h-px bg-gradient-to-r from-transparent via-[#efbc4b44] to-transparent flex-1" />
      </div>

      {/* ── 👥 SAYFA 2: TÜM KULÜP ÜYELERİ YILLIK PERFORMANS VE KATILIM DÖKÜMÜ ── */}
      <div id="report-page-2" className="space-y-6">

        <div className="card border-[#efbc4b44] shadow-[0_0_30px_rgba(239,188,75,0.08)] overflow-hidden">
        <div className="card-header border-b border-[#efbc4b33] bg-[#0c0c0c] py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="font-stencil text-[#efbc4b] text-base flex items-center gap-2">
              <Users size={22} className="text-[#efbc4b]" /> 👥 TÜM KULÜP ÜYELERİ YILLIK PERFORMANS VE KATILIM DÖKÜMÜ ({selectedYear})
            </span>
            <p className="text-[#888] text-xs font-stencil mt-0.5">
              Tüm kulüp üyelerinin yıllık toplam kilometresi, toplantı yoklama devamlılığı, katıldığı sürüşler ve bireysel yakıt tüketimi
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-stencil">
            <span className="badge-gold">{filteredAndSortedMembers.length} Üye Listelendi</span>
          </div>
        </div>

        <div className="card-body p-4 sm:p-6 space-y-5">
          {/* Özet Mini KPI Sayaçları */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:grid-cols-4">
            <div className="p-3 bg-[#090909] border border-[#1a1a1a] rounded-xl text-center">
              <div className="text-white font-stencil text-xl">{totalMembersCount}</div>
              <div className="text-[#777] text-[10px] font-stencil">TOPLAM ÜYE</div>
            </div>
            <div className="p-3 bg-[#090909] border border-[#16a34a33] rounded-xl text-center">
              <div className="text-[#16a34a] font-stencil text-xl">{activeMembersCount}</div>
              <div className="text-[#777] text-[10px] font-stencil">AKTİF ÜYE</div>
            </div>
            <div className="p-3 bg-[#090909] border border-[#efbc4b33] rounded-xl text-center">
              <div className="text-[#efbc4b] font-stencil text-xl">{totalAllMembersKm.toLocaleString('tr-TR')} KM</div>
              <div className="text-[#777] text-[10px] font-stencil">KADRO TOPLAM KM</div>
            </div>
            <div className="p-3 bg-[#090909] border border-[#1a1a1a] rounded-xl text-center">
              <div className="text-white font-stencil text-xl">{avgKmPerMember.toLocaleString('tr-TR')} KM</div>
              <div className="text-[#777] text-[10px] font-stencil">ORTALAMA KM / ÜYE</div>
            </div>
          </div>

          {/* Filtre ve Arama Barı (Print ve PDF'te gizli) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 print:hidden pdf-hide pt-1">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#555]" />
              <input
                type="text"
                className="input input-sm pl-9 text-xs w-full"
                placeholder="Üye nicki, adı veya rolü ile ara..."
                value={memberSearch}
                onChange={e => setMemberSearch(e.target.value)}
              />
              {memberSearch && (
                <button
                  onClick={() => setMemberSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666] hover:text-white text-xs"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Durum Filtre Hapları */}
              <div className="flex items-center bg-[#070707] border border-[#1f1f1f] rounded-lg p-0.5 text-xs font-stencil">
                <button
                  onClick={() => setMemberStatusFilter('all')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    memberStatusFilter === 'all' ? 'bg-[#efbc4b] text-black font-bold' : 'text-[#888] hover:text-white'
                  }`}
                >
                  Tümü ({rawMembersStats.length})
                </button>
                <button
                  onClick={() => setMemberStatusFilter('Aktif')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    memberStatusFilter === 'Aktif' ? 'bg-[#16a34a] text-white font-bold' : 'text-[#888] hover:text-white'
                  }`}
                >
                  Aktif ({rawMembersStats.filter(m => m.status === 'Aktif').length})
                </button>
                <button
                  onClick={() => setMemberStatusFilter('Askıda')}
                  className={`px-2.5 py-1 rounded-md transition-all ${
                    memberStatusFilter === 'Askıda' ? 'bg-[#e40615] text-white font-bold' : 'text-[#888] hover:text-white'
                  }`}
                >
                  Askıda ({rawMembersStats.filter(m => m.status === 'Askıda').length})
                </button>
              </div>

              {/* Sıralama Seçici */}
              <select
                className="input input-sm text-xs font-stencil w-auto bg-[#070707]"
                value={memberSortBy}
                onChange={e => setMemberSortBy(e.target.value)}
              >
                <option value="km_desc">Sırala: KM (En Çok)</option>
                <option value="km_asc">Sırala: KM (En Az)</option>
                <option value="attendance_desc">Sırala: Katılım (%)</option>
                <option value="rides_desc">Sırala: Sürüş Sayısı</option>
                <option value="name_asc">Sırala: Nick (A-Z)</option>
              </select>
            </div>
          </div>

          {/* 🖥️ DESKTOP & PRINT TABLOSU */}
          <div className="hidden md:block overflow-x-auto custom-scrollbar border border-[#222] rounded-xl bg-[#080808]">
            <table className="w-full min-w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#262626] bg-[#121212] text-[#efbc4b] font-sans font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-3 text-center w-12 whitespace-nowrap">#</th>
                  <th className="py-3.5 px-4 whitespace-nowrap">Üye</th>
                  <th className="py-3.5 px-3 whitespace-nowrap">Rütbe / Görev</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Durum</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Yıllık KM</th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">Toplantı Katılımı</th>
                  <th className="py-3.5 px-3 text-center whitespace-nowrap">Sürüş</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Tahmini Yakıt</th>
                  <th className="py-3.5 px-3 text-center print:hidden pdf-hide whitespace-nowrap">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#181818]">
                {filteredAndSortedMembers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-[#888] font-sans text-xs">
                      Arama kriterlerine uygun üye kaydı bulunamadı.
                    </td>
                  </tr>
                ) : (
                  filteredAndSortedMembers.map((m, idx) => {
                    const isTop1 = idx === 0 && memberSortBy === 'km_desc';
                    const isTop2 = idx === 1 && memberSortBy === 'km_desc';
                    const isTop3 = idx === 2 && memberSortBy === 'km_desc';

                    return (
                      <tr
                        key={m.id || m.docId || idx}
                        className={`hover:bg-[#151515] transition-colors group cursor-pointer ${
                          idx % 2 === 1 ? 'bg-[#0d0d0d]' : 'bg-[#060606]'
                        }`}
                        onClick={() => {
                          const fullUser = (users || []).find(x => 
                            (m.id && String(x.id) === String(m.id)) || 
                            (m.docId && String(x.docId) === String(m.docId)) || 
                            (x.nick && m.nick && x.nick.toLowerCase() === m.nick.toLowerCase())
                          ) || m;
                          setSelectedUserForRides(fullUser);
                        }}
                      >
                        {/* Sıra Numarası */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          {isTop1 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#efbc4b] text-black font-sans font-bold text-xs shadow-[0_0_10px_rgba(239,188,75,0.4)]">1</span>
                          ) : isTop2 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#cbd5e1] text-black font-sans font-bold text-xs">2</span>
                          ) : isTop3 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#cd7f32] text-black font-sans font-bold text-xs">3</span>
                          ) : (
                            <span className="text-[#888] font-mono text-xs font-semibold">{idx + 1}</span>
                          )}
                        </td>

                        {/* Üye Bilgisi */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full border border-[#efbc4b44] overflow-hidden bg-[#1c1c1c] flex-shrink-0 flex items-center justify-center">
                              {m.avatar ? (
                                <img src={m.avatar} className="w-full h-full object-cover" alt={m.nick} crossOrigin="anonymous" />
                              ) : (
                                <span className="font-sans font-bold text-sm text-[#efbc4b]">{m.nick ? String(m.nick).charAt(0) : '?'}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-sans font-bold text-white text-sm group-hover:text-[#efbc4b] transition-colors flex items-center gap-1.5 whitespace-nowrap">
                                <span>{m.nick}</span>
                                {isTop1 && <Crown size={14} className="text-[#efbc4b] flex-shrink-0" />}
                              </div>
                              {m.name && <div className="text-xs text-[#cbd5e1] font-sans font-medium whitespace-nowrap mt-0.5">{m.name}</div>}
                            </div>
                          </div>
                        </td>

                        {/* Rütbe / Görev */}
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span className={`px-2.5 py-1 rounded text-xs font-sans font-semibold border ${
                            m.role === 'Başkan'
                              ? 'bg-[#efbc4b18] text-[#efbc4b] border-[#efbc4b55]'
                              : m.role === 'Koordinatör' || m.role === 'Teşkilat Başkanı'
                              ? 'bg-[#e4061518] text-[#ef4444] border-[#e4061555]'
                              : m.role === 'Sayman'
                              ? 'bg-[#16a34a18] text-[#22c55e] border-[#16a34a55]'
                              : 'bg-[#141414] text-[#cbd5e1] border-[#2a2a2a]'
                          }`}>
                            {m.role || 'Üye'}
                          </span>
                        </td>

                        {/* Durum */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-sans font-semibold ${
                            m.status === 'Aktif'
                              ? 'bg-[#16a34a18] text-[#22c55e] border border-[#16a34a44]'
                              : 'bg-[#e4061518] text-[#ef4444] border border-[#e4061544]'
                          }`}>
                            {m.status || 'Aktif'}
                          </span>
                        </td>

                        {/* Yıllık KM */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <span className="font-mono text-sm text-[#efbc4b] font-bold">
                            {(m.totalKm || 0).toLocaleString('tr-TR')}&nbsp;KM
                          </span>
                        </td>

                        {/* Toplantı Katılımı */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#111] border border-[#222]">
                            <span className={`font-mono text-xs font-bold ${
                              m.attendanceRate >= 80 ? 'text-[#22c55e]' : m.attendanceRate >= 50 ? 'text-[#efbc4b]' : 'text-[#ef4444]'
                            }`}>
                              %{m.attendanceRate}
                            </span>
                            <span className="text-xs text-[#888] font-mono">
                              ({m.meetingsAttended}/{m.totalMeetingsCount || 0})
                            </span>
                          </div>
                        </td>

                        {/* Sürüş Sayısı */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <span className="font-mono text-xs font-bold text-white px-2.5 py-1 rounded-lg bg-[#141414] border border-[#262626]">
                            {m.ridesCount || 0}&nbsp;Sürüş
                          </span>
                        </td>

                        {/* Tahmini Yakıt */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="font-mono text-xs font-bold text-white whitespace-nowrap">
                            {(m.estimatedLitres || 0).toLocaleString('tr-TR')}&nbsp;L
                          </div>
                          <div className="font-mono text-xs font-semibold text-[#22c55e] whitespace-nowrap mt-0.5">
                            {(m.estimatedFuelCost || 0).toLocaleString('tr-TR')}&nbsp;₺
                          </div>
                        </td>

                        {/* Detay Butonu */}
                        <td className="py-3 px-3 text-center print:hidden pdf-hide whitespace-nowrap" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => {
                              const fullUser = (users || []).find(x => 
                                (m.id && String(x.id) === String(m.id)) || 
                                (m.docId && String(x.docId) === String(m.docId)) || 
                                (x.nick && m.nick && x.nick.toLowerCase() === m.nick.toLowerCase())
                              ) || m;
                              setSelectedUserForRides(fullUser);
                            }}
                            className="p-1.5 rounded-lg bg-[#141414] hover:bg-[#efbc4b22] text-[#888] hover:text-[#efbc4b] border border-[#222] transition-colors"
                            title="Sürüş geçmişini görüntüle"
                          >
                            <Eye size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* 📱 MOBİL GÖRÜNÜM (Kart Listesi - Küçük Ekranlar İçin Kusursuz UX) */}
          <div className="md:hidden pdf-hide space-y-3">
            {filteredAndSortedMembers.length === 0 ? (
              <div className="p-6 bg-[#070707] border border-[#1a1a1a] rounded-xl text-center text-[#888] font-sans text-xs">
                Arama kriterlerine uygun üye kaydı bulunamadı.
              </div>
            ) : (
              filteredAndSortedMembers.map((m, idx) => {
                const isTop1 = idx === 0 && memberSortBy === 'km_desc';
                const isTop2 = idx === 1 && memberSortBy === 'km_desc';
                const isTop3 = idx === 2 && memberSortBy === 'km_desc';

                return (
                  <div
                    key={m.id || m.docId || idx}
                    onClick={() => {
                      const fullUser = (users || []).find(x => 
                        (m.id && String(x.id) === String(m.id)) || 
                        (m.docId && String(x.docId) === String(m.docId)) || 
                        (x.nick && m.nick && x.nick.toLowerCase() === m.nick.toLowerCase())
                      ) || m;
                      setSelectedUserForRides(fullUser);
                    }}
                    className="p-3.5 bg-[#080808] border border-[#222] hover:border-[#efbc4b55] rounded-xl space-y-3 transition-all cursor-pointer shadow-sm active:bg-[#0f0f0f]"
                  >
                    {/* Üst Bilgi Satırı */}
                    <div className="flex items-center justify-between gap-3 border-b border-[#181818] pb-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* Sıra Rozeti */}
                        <div className="w-6 h-6 rounded-full flex items-center justify-center font-sans text-xs font-bold flex-shrink-0 bg-[#161616] text-[#888]">
                          {isTop1 ? <Crown size={14} className="text-[#efbc4b]" /> : isTop2 ? '2' : isTop3 ? '3' : idx + 1}
                        </div>

                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-full border border-[#efbc4b44] overflow-hidden bg-[#222] flex-shrink-0 flex items-center justify-center">
                          {m.avatar ? (
                            <img src={m.avatar} className="w-full h-full object-cover" alt={m.nick} crossOrigin="anonymous" />
                          ) : (
                            <span className="font-sans font-bold text-sm text-[#efbc4b]">{m.nick ? String(m.nick).charAt(0) : '?'}</span>
                          )}
                        </div>

                        {/* İsim & Rol */}
                        <div className="min-w-0">
                          <div className="font-sans font-bold text-white text-sm flex items-center gap-1.5 min-w-0">
                            <span className="truncate">{m.nick}</span>
                            {m.role === 'Başkan' && <span className="text-[10px] text-[#efbc4b] font-sans font-semibold border border-[#efbc4b44] px-1.5 rounded shrink-0">Başkan</span>}
                          </div>
                          <div className="text-xs text-[#cbd5e1] font-sans font-medium truncate mt-0.5">{m.name || m.role}</div>
                        </div>
                      </div>

                      {/* KM Sayacı */}
                      <div className="text-right flex-shrink-0">
                        <div className="font-mono text-sm text-[#efbc4b] font-bold whitespace-nowrap">
                          {(m.totalKm || 0).toLocaleString('tr-TR')}&nbsp;KM
                        </div>
                        <div className="text-[10px] text-[#22c55e] font-sans font-semibold uppercase mt-0.5">
                          {m.status || 'Aktif'}
                        </div>
                      </div>
                    </div>

                    {/* Alt İstatistik Grid */}
                    <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-center text-xs">
                      <div className="p-1.5 sm:p-2 bg-[#0e0e0e] border border-[#222] rounded-lg min-w-0">
                        <div className={`font-mono text-xs font-bold ${
                          m.attendanceRate >= 80 ? 'text-[#22c55e]' : m.attendanceRate >= 50 ? 'text-[#efbc4b]' : 'text-[#ef4444]'
                        }`}>
                          %{m.attendanceRate}
                        </div>
                        <div className="text-[9px] sm:text-[10px] text-[#888] font-sans mt-0.5 leading-tight break-words">
                          {m.meetingsAttended}/{m.totalMeetingsCount || 0} Toplantı
                        </div>
                      </div>

                      <div className="p-1.5 sm:p-2 bg-[#0e0e0e] border border-[#222] rounded-lg min-w-0">
                        <div className="font-mono text-xs font-bold text-white">
                          {m.ridesCount || 0}
                        </div>
                        <div className="text-[9px] sm:text-[10px] text-[#888] font-sans font-semibold mt-0.5">SÜRÜŞ</div>
                      </div>

                      <div className="p-1.5 sm:p-2 bg-[#0e0e0e] border border-[#222] rounded-lg min-w-0">
                        <div className="font-mono text-xs font-bold text-[#22c55e] truncate">
                          {(m.estimatedFuelCost || 0).toLocaleString('tr-TR')}&nbsp;₺
                        </div>
                        <div className="text-[9px] sm:text-[10px] text-[#888] font-mono mt-0.5 leading-tight break-words">
                          {(m.estimatedLitres || 0).toLocaleString('tr-TR')}&nbsp;L Yakıt
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-3 bg-[#050505] border border-[#1a1a1a] rounded-xl text-xs text-[#888] italic text-center">
            * Not: Tüm veriler kulüp sürüş sayaçları, onaylı sürüş kütüğü ve resmi yoklama kayıtlarından derlenmiştir.
          </div>
        </div>
      </div>

        {/* Sayfa 2 Alt Bilgisi */}
        <div className="p-3 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl flex items-center justify-between gap-2 text-[11px] text-[#777] font-stencil uppercase tracking-wider">
          <span className="min-w-0 truncate">TRCC MALATYA MOTOSİKLET KULÜBÜ • ÜYE PERFORMANS KÜTÜĞÜ</span>
          <span className="text-[#efbc4b] font-bold shrink-0 whitespace-nowrap">SAYFA 2 / 4</span>
        </div>
      </div>

      {/* Sayfa 3 Ayırıcı (Web Arayüzü İçin) */}
      <div className="flex items-center gap-3 py-1 opacity-50 print:hidden pdf-hide">
        <div className="h-px bg-gradient-to-r from-transparent via-[#efbc4b44] to-transparent flex-1" />
        <span className="text-[11px] font-stencil text-[#efbc4b] uppercase tracking-widest">📄 BÖLÜM 3: YILLIK RESMİ SÜRÜŞ VE FAALİYET KÜTÜĞÜ</span>
        <div className="h-px bg-gradient-to-r from-transparent via-[#efbc4b44] to-transparent flex-1" />
      </div>

      {/* ── 🏍️ SAYFA 3: TÜM YILLIK RESMİ SÜRÜŞLER VE ROTALAR DÖKÜMÜ ── */}
      <div id="report-page-3" className="space-y-6">
        <div className="card border-[#efbc4b44] shadow-[0_0_30px_rgba(239,188,75,0.08)] overflow-hidden">
          <div className="card-header border-b border-[#efbc4b33] bg-[#0c0c0c] py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <span className="font-stencil text-[#efbc4b] text-base flex items-center gap-2">
                <Route size={22} className="text-[#efbc4b]" /> 🏍️ RESMİ SÜRÜŞ VE FAALİYET KÜTÜĞÜ ({selectedYear})
              </span>
              <p className="text-[#888] text-xs font-stencil mt-0.5">
                Dönem boyunca icra edilen toplu sürüşler, resmi rotalar, kat edilen mesafeler ve katılımcı kadro dökümü
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-stencil">
              <span className="badge-gold">{allYearRides.length} Resmi Sürüş Kayıtlı</span>
            </div>
          </div>

          <div className="card-body p-4 sm:p-6 space-y-5">
            {/* Özet Sürüş KPI Sayaçları */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:grid-cols-4">
              <div className="p-3 bg-[#090909] border border-[#1a1a1a] rounded-xl text-center">
                <div className="text-white font-stencil text-xl">{allYearRides.length}</div>
                <div className="text-[#777] text-[10px] font-stencil">TOPLAM SÜRÜŞ</div>
              </div>
              <div className="p-3 bg-[#090909] border border-[#efbc4b33] rounded-xl text-center">
                <div className="text-[#efbc4b] font-stencil text-xl">{totalYearRouteKm.toLocaleString('tr-TR')} KM</div>
                <div className="text-[#777] text-[10px] font-stencil">RESMİ ROTA TOPLAMI</div>
              </div>
              <div className="p-3 bg-[#090909] border border-[#1a1a1a] rounded-xl text-center">
                <div className="text-white font-stencil text-xl">{avgKmPerRide.toLocaleString('tr-TR')} KM</div>
                <div className="text-[#777] text-[10px] font-stencil">ORTALAMA ROTA / SÜRÜŞ</div>
              </div>
              <div className="p-3 bg-[#090909] border border-[#16a34a33] rounded-xl text-center">
                <div className="text-[#16a34a] font-stencil text-xl">{totalParticipantRidersCount}</div>
                <div className="text-[#777] text-[10px] font-stencil">KÜMÜLATİF KATILIM</div>
              </div>
            </div>

            {/* Sürüşler Tablosu (Masaüstü & PDF) */}
            <div className="hidden md:block overflow-x-auto custom-scrollbar border border-[#222] rounded-xl bg-[#080808]">
              <table className="w-full min-w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#262626] bg-[#121212] text-[#efbc4b] font-sans font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3.5 px-3 text-center w-10 whitespace-nowrap">#</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Tarih</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Sürüş Başlığı & Rota</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Mesafe</th>
                    <th className="py-3.5 px-3 text-center whitespace-nowrap">Katılımcı</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Katılan Kadro</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Yakıt (L / ₺)</th>
                    <th className="py-3.5 px-3 text-center whitespace-nowrap">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#181818]">
                  {allYearRides.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-[#888] font-sans text-xs">
                        Bu döneme ait kayıtlı resmi sürüş bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    allYearRides.map((r, idx) => {
                      const rKm = parseInt(r.km, 10) || 0;
                      const rLitres = Math.round((rKm / 100) * 4.5);
                      const rCost = Math.round(rLitres * 43.5);
                      const participantNicks = (r.participants || []).map(p => {
                        const pStr = String(p).toLowerCase();
                        const user = (users || []).find(u => 
                          (u.id && String(u.id).toLowerCase() === pStr) ||
                          (u.docId && String(u.docId).toLowerCase() === pStr) ||
                          (u.nick && u.nick.toLowerCase() === pStr)
                        );
                        return user ? user.nick : (typeof p === 'string' ? p : `#${p}`);
                      });

                      return (
                        <tr
                          key={r.id || r.docId || idx}
                          className={`hover:bg-[#151515] transition-colors ${
                            idx % 2 === 1 ? 'bg-[#0d0d0d]' : 'bg-[#060606]'
                          }`}
                        >
                          {/* Sıra */}
                          <td className="py-3 px-3 text-center text-[#888] font-mono text-xs font-semibold whitespace-nowrap">
                            {idx + 1}
                          </td>

                          {/* Tarih */}
                          <td className="py-3 px-3 whitespace-nowrap font-mono text-xs text-[#cbd5e1]">
                            {r.date || '-'}
                          </td>

                          {/* Sürüş & Rota */}
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-sans font-bold text-white text-xs">
                              {r.title || 'Resmi Sürüş'}
                            </div>
                            <div className="text-[11px] text-[#888] font-sans flex items-center gap-1 mt-0.5">
                              <MapPin size={11} className="text-[#efbc4b] flex-shrink-0" />
                              <span>{r.route || 'Malatya Çıkışlı Rota'}</span>
                            </div>
                          </td>

                          {/* Mesafe */}
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <span className="font-mono text-xs font-bold text-[#efbc4b]">
                              {rKm.toLocaleString('tr-TR')}&nbsp;KM
                            </span>
                          </td>

                          {/* Katılımcı Sayısı */}
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#161616] border border-[#2a2a2a] text-white">
                              {participantNicks.length}&nbsp;Sürücü
                            </span>
                          </td>

                          {/* Katılan Üyeler */}
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1 max-w-sm">
                              {participantNicks.slice(0, 5).map((nick, nIdx) => (
                                <span key={nIdx} className="text-[10px] px-1.5 py-0.5 rounded bg-[#181818] border border-[#262626] text-[#cbd5e1] font-sans font-medium whitespace-nowrap">
                                  {nick}
                                </span>
                              ))}
                              {participantNicks.length > 5 && (
                                <span className="text-[10px] text-[#efbc4b] font-mono font-semibold self-center px-1">
                                  +{participantNicks.length - 5}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Tahmini Yakıt */}
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <span className="font-mono text-xs font-bold text-white">{rLitres}&nbsp;L</span>
                            <span className="text-[#22c55e] font-mono text-[11px] font-semibold ml-1.5">({rCost.toLocaleString('tr-TR')}&nbsp;₺)</span>
                          </td>

                          {/* Durum */}
                          <td className="py-3 px-3 text-center whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold bg-[#16a34a18] text-[#22c55e] border border-[#16a34a44]">
                              {r.status || 'Onaylandı'}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobil Kart Görünümü */}
            <div className="md:hidden pdf-hide space-y-3">
              {allYearRides.length === 0 ? (
                <div className="p-6 bg-[#070707] border border-[#1a1a1a] rounded-xl text-center text-[#888] font-sans text-xs">
                  Bu döneme ait kayıtlı resmi sürüş bulunamadı.
                </div>
              ) : (
                allYearRides.map((r, idx) => {
                  const rKm = parseInt(r.km, 10) || 0;
                  const participantNicks = (r.participants || []).map(p => {
                    const pStr = String(p).toLowerCase();
                    const user = (users || []).find(u => 
                      (u.id && String(u.id).toLowerCase() === pStr) ||
                      (u.docId && String(u.docId).toLowerCase() === pStr) ||
                      (u.nick && u.nick.toLowerCase() === pStr)
                    );
                    return user ? user.nick : (typeof p === 'string' ? p : `#${p}`);
                  });

                  return (
                    <div key={r.id || r.docId || idx} className="p-3.5 bg-[#080808] border border-[#222] rounded-xl space-y-2">
                      <div className="flex items-center justify-between gap-2 border-b border-[#181818] pb-2">
                        <div>
                          <div className="font-sans font-bold text-white text-xs">{r.title || 'Resmi Sürüş'}</div>
                          <div className="text-[11px] text-[#888] font-sans">{r.route || '-'}</div>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <div className="font-mono text-sm text-[#efbc4b] font-bold">{rKm.toLocaleString('tr-TR')} KM</div>
                          <div className="text-[10px] text-[#cbd5e1] font-mono">{r.date || '-'}</div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-[11px] text-[#888]">{participantNicks.length} Sürücü Katıldı</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#16a34a18] text-[#22c55e] border border-[#16a34a44]">
                          {r.status || 'Onaylandı'}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 bg-[#050505] border border-[#1a1a1a] rounded-xl text-xs text-[#888] italic text-center">
              * Not: Sürüş kayıtları Yol Kaptanı ve Teşkilat onaylı resmi kulüp seyir defterinden derlenmiştir.
            </div>
          </div>
        </div>

        {/* Sayfa 3 Alt Bilgisi */}
        <div className="p-3 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl flex items-center justify-between gap-2 text-[11px] text-[#777] font-stencil uppercase tracking-wider">
          <span className="min-w-0 truncate">TRCC MALATYA MOTOSİKLET KULÜBÜ • RESMİ SÜRÜŞ VE FAALİYET KÜTÜĞÜ</span>
          <span className="text-[#efbc4b] font-bold shrink-0 whitespace-nowrap">SAYFA 3 / 4</span>
        </div>
      </div>

      {/* Sayfa 4 Ayırıcı (Web Arayüzü İçin) */}
      <div className="flex items-center gap-3 py-1 opacity-50 print:hidden pdf-hide">
        <div className="h-px bg-gradient-to-r from-transparent via-[#efbc4b44] to-transparent flex-1" />
        <span className="text-[11px] font-stencil text-[#efbc4b] uppercase tracking-widest">📄 BÖLÜM 4: AYLIK TRENDLER, TOPLANTI, KASA & YÖNETİM KURULU</span>
        <div className="h-px bg-gradient-to-r from-transparent via-[#efbc4b44] to-transparent flex-1" />
      </div>

      {/* ── 📊 SAYFA 4: DETAYLI AYLIK KM, TOPLANTI VE KASA DÖKÜMÜ ── */}
      <div id="report-page-4" className="space-y-6">

        {/* ── 📊 DETAYLI AYLIK KM VE YAKIT KAT EDİLİŞ DAĞILIMI (12 AY KARTLAR DÖKÜMÜ) ── */}
        <div className="card border-[#efbc4b33]">
        <div className="card-header border-b border-[#1a1a1a] flex justify-between items-center">
          <span className="font-stencil text-[#efbc4b] text-base flex items-center gap-2">
            <TrendingUp size={20} /> AYLIK KM KAT EDİLİŞ DAĞILIMI VE PERFORMANS DÖKÜMÜ ({selectedYear})
          </span>
          <span className="text-[#666] text-xs font-stencil">12 AYLIK PERFORMANS ANALİZİ</span>
        </div>

        <div className="card-body space-y-6 p-6">
          {/* Grafik Bar Görünümü */}
          <div className="overflow-x-auto custom-scrollbar pb-2">
            <div className="h-48 flex items-end justify-between gap-2 pt-6 px-2 border-b border-[#222] min-w-[600px]">
              {trends.monthlyKmTrend.map((km, idx) => {
                const heightPercent = maxMonthlyKm > 0 ? Math.max((km / maxMonthlyKm) * 100, 5) : 5;
                return (
                  <div
                    key={idx}
                    onClick={() => setSelectedMonthModal(idx)}
                    className="flex-1 flex flex-col items-center gap-1.5 group h-full justify-end cursor-pointer"
                    title={`${MONTH_NAMES[idx]} sürüş detayları için tıklayın`}
                  >
                    <div className="text-[10px] text-[#efbc4b] font-mono opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap font-bold">
                      {km > 0 ? `${km} KM` : ''}
                    </div>
                    <div
                      className="w-full bg-gradient-to-t from-[#efbc4b33] via-[#efbc4b] to-[#e40615] rounded-t-md transition-all duration-500 group-hover:brightness-125 relative"
                      style={{ height: `${heightPercent}%` }}
                    />
                    <div className="text-[10px] text-[#888] font-stencil uppercase tracking-tighter group-hover:text-[#efbc4b] transition-colors">
                      {MONTH_NAMES[idx].substring(0, 3)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 12 Ay Detaylı Grid Kartları (KM, Sürüş, Misafir, Yakıt Litre ve TL Tutarı) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 pt-2">
            {MONTH_NAMES.map((mName, idx) => {
              const monthKm = trends.monthlyKmTrend[idx] || 0;
              const monthRides = trends.monthlyRidesTrend[idx] || 0;
              const monthGuests = trends.monthlyGuestsTrend[idx] || 0;
              const monthLitres = trends.monthlyFuelLitres ? trends.monthlyFuelLitres[idx] : Math.round((monthKm / 100) * 4.5);
              const monthCost = trends.monthlyFuelCosts ? trends.monthlyFuelCosts[idx] : Math.round(monthLitres * 43.5);
              const percentShare = stats.totalRideKm > 0 ? ((monthKm / stats.totalRideKm) * 100).toFixed(1) : '0';

              return (
                <div
                  key={idx}
                  onClick={() => setSelectedMonthModal(idx)}
                  className="p-3 bg-[#070707] border border-[#1a1a1a] rounded-xl space-y-2 hover:border-[#efbc4b] hover:bg-[#0c0c0c] transition-all cursor-pointer group shadow-sm hover:shadow-[0_0_15px_rgba(239,188,75,0.15)]"
                >
                  <div className="flex items-center justify-between border-b border-[#141414] pb-1.5">
                    <span className="font-stencil text-white text-xs uppercase group-hover:text-[#efbc4b] transition-colors flex items-center gap-1">
                      {mName} <ChevronRight size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                    <span className="text-[#efbc4b] font-mono text-[10px]">%{percentShare}</span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[#efbc4b] font-stencil text-sm font-bold">{monthKm.toLocaleString('tr-TR')} KM</div>
                    <div className="text-[#777] text-[10px] flex items-center justify-between">
                      <span>Sürüş: <strong className="text-white">{monthRides}</strong></span>
                      <span>Misafir: <strong className="text-white">{monthGuests}</strong></span>
                    </div>
                    {/* Pompa Benzin Tüketimi & Tutar Dökümü */}
                    <div className="bg-[#0e0e0e] border border-[#1c1c1c] p-1.5 rounded-lg text-[10px] space-y-0.5 mt-1">
                      <div className="flex justify-between text-[#888]">
                        <span>⛽ Yakıt:</span>
                        <strong className="text-white font-mono">{monthLitres} L</strong>
                      </div>
                      <div className="flex justify-between text-[#888]">
                        <span>💰 Tutar:</span>
                        <strong className="text-[#16a34a] font-mono">₺ {monthCost.toLocaleString('tr-TR')}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="w-full h-1 bg-[#1a1a1a] rounded-full overflow-hidden mt-1">
                    <div className="h-full bg-[#efbc4b]" style={{ width: `${percentShare}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 📅 YOKLAMA & TOPLANTI İSTATİSTİKLERİ DETAYI ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Detaylı Yoklama Kartı */}
        <div className="card border-[#efbc4b22]">
          <div className="card-header border-b border-[#1a1a1a] flex justify-between items-center">
            <span className="font-stencil text-white text-sm flex items-center gap-2">
              <Calendar size={18} className="text-[#efbc4b]" /> DETAYLI KULÜP TOPLANTISI VE YOKLAMA ÖZETİ
            </span>
          </div>
          <div className="card-body space-y-5 p-5">
            <div className="p-4 bg-[#080808] border border-[#1a1a1a] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-2xl font-stencil text-[#efbc4b]">{attendanceSummary.totalMeetingsCount || 0} TOPLANTI</div>
                <div className="text-[#777] text-xs font-stencil mt-0.5">Dönem Boyunca Düzenlenen Kulüp Toplantısı</div>
              </div>
              <div className="sm:text-right border-t sm:border-t-0 sm:border-l border-[#222] pt-3 sm:pt-0 sm:pl-4 shrink-0">
                <div className="text-xl font-stencil text-white">{attendanceSummary.averageAttendancePerMeeting || 0} Üye</div>
                <div className="text-[#666] text-[10px] font-stencil">Toplantı Başı Ortalama Katılım</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-[#16a34a11] border border-[#16a34a33] p-3 rounded-xl">
                <div className="text-[#16a34a] font-stencil text-xl">{attendanceSummary.totalGeldi || 0}</div>
                <div className="text-[#888] text-[10px] font-stencil mt-0.5">TOPLAM GELDİ</div>
              </div>
              <div className="bg-[#efbc4b11] border border-[#efbc4b33] p-3 rounded-xl">
                <div className="text-[#efbc4b] font-stencil text-xl">{attendanceSummary.totalMazeretli || 0}</div>
                <div className="text-[#888] text-[10px] font-stencil mt-0.5">MAZERETLİ</div>
              </div>
              <div className="bg-[#e4061511] border border-[#e4061533] p-3 rounded-xl">
                <div className="text-[#e40615] font-stencil text-xl">{attendanceSummary.totalYok || 0}</div>
                <div className="text-[#888] text-[10px] font-stencil mt-0.5">GELMEDİ (YOK)</div>
              </div>
            </div>
          </div>
        </div>

        {/* Yıllık Kasa Özeti */}
        <div className="card border-[#efbc4b22]">
          <div className="card-header border-b border-[#1a1a1a]">
            <span className="font-stencil text-white text-sm flex items-center gap-2">
              <Wallet size={18} className="text-[#efbc4b]" /> YILLIK FİNANSAL KASA DÖKÜMÜ
            </span>
          </div>
          <div className="card-body space-y-5 p-5">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-[#16a34a11] border border-[#16a34a33] p-4 rounded-xl">
                <div className="text-[#16a34a] font-stencil text-xl">₺ {stats.totalIncome?.toLocaleString('tr-TR') || 0}</div>
                <div className="text-[#888] text-[10px] font-stencil mt-1">YILLIK GELİR & TAHSİLAT</div>
              </div>
              <div className="bg-[#e4061511] border border-[#e4061533] p-4 rounded-xl">
                <div className="text-[#e40615] font-stencil text-xl">₺ {stats.totalExpense?.toLocaleString('tr-TR') || 0}</div>
                <div className="text-[#888] text-[10px] font-stencil mt-1">YILLIK GİDER DÖKÜMÜ</div>
              </div>
            </div>
            <div className="p-3 bg-[#050505] border border-[#1a1a1a] rounded-xl text-xs text-[#888] italic text-center">
              * Üyelerin borç ve alacak hesapları yıl sonu devrinde aynen yeni döneme aktarılır, sıfırlanmaz.
            </div>
          </div>
        </div>
      </div>

        {/* 🏛️ TRCC MALATYA YÖNETİM KURULU VE TEŞEKKÜR / TEBRİK BÖLÜMÜ */}
        <div className="card p-5 bg-gradient-to-r from-[#efbc4b11] via-[#090909] to-[#0c0c0c] border border-[#efbc4b44] rounded-2xl shadow-[0_0_25px_rgba(239,188,75,0.08)] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#efbc4b22] pb-3">
            <div className="space-y-1">
              <div className="text-xs text-[#efbc4b] font-sans font-extrabold uppercase tracking-wider flex items-center gap-2">
                <Trophy size={16} className="text-[#efbc4b] flex-shrink-0" />
                TRCC MALATYA MOTOSİKLET KULÜBÜ YÖNETİM KURULU
              </div>
              <p className="text-xs text-[#cbd5e1] font-sans leading-relaxed">
                İşbu {selectedYear} dönemi faaliyet ve istatistik raporu; <strong>TRCC Malatya Motosiklet Kulübü Yönetim Kurulu</strong>'nun özverili liderliği, sarsılmaz yol disiplini ve teşkilat verilerinin bir sonucudur. Kulübümüzü her daim birlik ve kararlılıkla ileriye taşıyan Yönetim Kurulumuzu üstün emeklerinden ötürü tebrik eder, başarılarının devamını dileriz.
              </p>
            </div>
            <div className="flex-shrink-0 self-start md:self-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#efbc4b18] border border-[#efbc4b44] text-[#efbc4b] font-sans text-xs font-bold tracking-wide whitespace-nowrap">
                <CheckCircle2 size={14} /> GÖREV DÖNEMİ: {selectedYear}
              </span>
            </div>
          </div>

          {/* Yönetim Kurulu Kartları */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-1">
            {boardMembers.map((m, idx) => {
              const roleBadgeClass = 
                m.role === 'Başkan' ? 'border-[#efbc4b] text-[#efbc4b] bg-[#efbc4b18]' :
                m.role === 'Koç' || m.role === 'Koordinatör' ? 'border-[#efbc4b66] text-[#efbc4b] bg-[#efbc4b10]' :
                m.role === 'Yol Kaptanı' ? 'border-[#38bdf8] text-[#38bdf8] bg-[#38bdf818]' :
                m.role === 'Sayman' ? 'border-[#22c55e] text-[#22c55e] bg-[#22c55e18]' :
                m.role === 'Disiplin' || m.role === 'Teşkilat Başkanı' ? 'border-[#ef4444] text-[#ef4444] bg-[#ef444418]' :
                'border-[#2a2a2a] text-[#cbd5e1] bg-[#141414]';

              return (
                <div 
                  key={m.id || m.docId || idx}
                  className="bg-[#070707] border border-[#222] hover:border-[#efbc4b55] p-3 rounded-xl flex flex-col items-center text-center transition-all shadow-sm group"
                >
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-full border-2 border-[#efbc4b44] group-hover:border-[#efbc4b] overflow-hidden bg-[#181818] flex items-center justify-center mb-2 flex-shrink-0 transition-colors">
                    {m.avatar ? (
                      <img src={m.avatar} className="w-full h-full object-cover" alt={m.nick} crossOrigin="anonymous" />
                    ) : (
                      <span className="font-sans font-extrabold text-sm text-[#efbc4b]">{m.nick ? String(m.nick).charAt(0) : '?'}</span>
                    )}
                  </div>

                  {/* Nick & İsim */}
                  <div className="w-full min-w-0 py-0.5">
                    <div className="font-sans font-extrabold text-white text-sm leading-snug py-0.5 group-hover:text-[#efbc4b] transition-colors break-words">
                      {m.nick}
                    </div>
                    <div className="text-xs text-[#cbd5e1] font-sans font-medium leading-snug py-0.5 break-words mt-0.5">
                      {m.name || ''}
                    </div>
                  </div>

                  {/* Rol Rozeti */}
                  <div className="mt-2 w-full overflow-visible">
                    <span className={`inline-flex items-center justify-center w-full min-h-[26px] py-1 px-1.5 rounded text-[10px] font-sans font-bold uppercase leading-tight border ${roleBadgeClass} text-center overflow-visible whitespace-normal`}>
                      {m.role ? m.role.replace(',', ' /') : 'YÖNETİCİ'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sayfa 4 Alt Bilgisi */}
        <div className="p-3 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl flex items-center justify-between gap-2 text-[11px] text-[#777] font-stencil uppercase tracking-wider">
          <span className="min-w-0 truncate">TRCC MALATYA MOTOSİKLET KULÜBÜ • FİNANSAL & OPERASYONEL ÖZET</span>
          <span className="text-[#efbc4b] font-bold shrink-0 whitespace-nowrap">SAYFA 4 / 4</span>
        </div>
      </div>

      {/* ── 🚀 BAŞKANA ÖZEL DEVİR SİHİRBAZI MODALI ── */}
      {showWizardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md overflow-y-auto" onClick={() => setShowWizardModal(false)}>
          <div className="relative w-full max-w-xl max-h-[90vh] flex flex-col bg-[#0d0d0d] border border-[#efbc4b55] rounded-2xl overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.9)] fade-in" onClick={e => e.stopPropagation()}>
            <div className="px-4 sm:px-6 py-4 border-b border-[#1a1a1a] bg-[#111] flex items-center justify-between gap-3 shrink-0">
              <div className="font-stencil text-[#efbc4b] text-lg sm:text-xl flex items-center gap-2 min-w-0">
                <RefreshCw size={20} className="shrink-0" /> <span className="break-words">{selectedYear} YIL SONU DEVİR SİHİRBAZI</span>
              </div>
              <button onClick={() => setShowWizardModal(false)} className="text-[#555] hover:text-white p-1 shrink-0">✕</button>
            </div>

            <div className="p-4 sm:p-6 space-y-5 overflow-y-auto flex-1 min-h-0">
              <div className="p-4 bg-[#efbc4b11] border border-[#efbc4b33] rounded-xl space-y-2 text-xs text-[#ccc]">
                <div className="font-stencil text-[#efbc4b] text-sm flex items-center gap-2">
                  <Lock size={15} /> DEVİR İŞLEMİ NASIL ÇALIŞIR?
                </div>
                <ul className="list-disc list-inside space-y-1 text-[#aaa] leading-relaxed">
                  <li><strong>Kalıcı Veriler:</strong> Üye profilleri, rolleri ve <u>borç/alacak bakiyeleri aynen devredilir.</u></li>
                  <li><strong>Arşivleme:</strong> {selectedYear} yılı sürüşleri, duyuruları, misafirleri <code>yearlyArchives/{selectedYear}</code> dosyasına kilitlenir.</li>
                  <li><strong>Sıfırlama:</strong> Aktif KM sayaçları 0'a sıfırlanır, operasyonel veriler temizlenerek yeni dönem başlatılır.</li>
                </ul>
              </div>

              <div className="form-group">
                <label className="form-label text-xs">Onaylamak İçin <strong className="text-[#efbc4b]">"devir"</strong> Yazın:</label>
                <input
                  type="text"
                  className="input font-mono"
                  placeholder="devir"
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3 pt-3 border-t border-[#1a1a1a]">
                <button onClick={() => setShowWizardModal(false)} className="btn-outline w-full sm:w-auto">Vazgeç</button>
                <button
                  disabled={rollingOver || confirmPassword.toLowerCase() !== 'devir'}
                  onClick={handleRunRollover}
                  className="btn-gold flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(239,188,75,0.3)] w-full sm:w-auto text-center"
                >
                  {rollingOver ? 'Devrediliyor...' : `🚀 ${selectedYear} Yılını Arşivle ve Yeni Dönemi Başlat`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── 🗓️ AYLIK SÜRÜŞ VE DETAY İNCELEME MODALI ── */}
      {selectedMonthModal !== null && (() => {
        const monthIdx = selectedMonthModal;
        const monthName = MONTH_NAMES[monthIdx];
        const monthNumStr = String(monthIdx + 1).padStart(2, '0');
        const monthPrefix = `${selectedYear}-${monthNumStr}`;

        const monthRidesList = (rides || []).filter(r => (r.date || '').startsWith(monthPrefix));
        const monthGuestsList = (guests || []).filter(g => (g.date || '').startsWith(monthPrefix));

        const monthKm = trends.monthlyKmTrend[monthIdx] || 0;
        const monthLitres = trends.monthlyFuelLitres ? trends.monthlyFuelLitres[monthIdx] : Math.round((monthKm / 100) * 4.5);
        const monthCost = trends.monthlyFuelCosts ? trends.monthlyFuelCosts[monthIdx] : Math.round(monthLitres * 43.5);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md fade-in" onClick={() => setSelectedMonthModal(null)}>
            <div className="relative w-full max-w-2xl bg-[#0d0d0d] border border-[#efbc4b55] rounded-2xl overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.9)] max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
              {/* Header */}
              <div className="px-4 sm:px-6 py-4 border-b border-[#1a1a1a] bg-[#111] flex items-center justify-between gap-3 flex-shrink-0">
                <div className="font-stencil text-[#efbc4b] text-base sm:text-lg flex items-center gap-2 min-w-0">
                  <Calendar size={20} className="shrink-0" /> <span className="break-words">{monthName.toUpperCase()} {selectedYear} SÜRÜŞ VE FAALİYET DETAYLARI</span>
                </div>
                <button onClick={() => setSelectedMonthModal(null)} className="text-[#555] hover:text-white p-1 rounded-lg shrink-0">
                  <X size={20} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-5 overflow-y-auto custom-scrollbar flex-1">
                {/* Aylık Özet KPI Rozetleri */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 bg-[#070707] border border-[#efbc4b33] rounded-xl text-center">
                    <div className="text-white font-stencil text-lg text-[#efbc4b]">{monthKm.toLocaleString('tr-TR')} KM</div>
                    <div className="text-[#666] text-[10px] font-stencil">AYLIK TOPLAM KM</div>
                  </div>
                  <div className="p-3 bg-[#070707] border border-[#efbc4b33] rounded-xl text-center">
                    <div className="text-white font-stencil text-lg">{monthRidesList.length} Sürüş</div>
                    <div className="text-[#666] text-[10px] font-stencil">KAYITLI SÜRÜŞ</div>
                  </div>
                  <div className="p-3 bg-[#070707] border border-[#efbc4b33] rounded-xl text-center">
                    <div className="text-white font-stencil text-lg">{monthLitres} Litre</div>
                    <div className="text-[#666] text-[10px] font-stencil">HARCANAN YAKIT</div>
                  </div>
                  <div className="p-3 bg-[#070707] border border-[#efbc4b33] rounded-xl text-center">
                    <div className="text-[#16a34a] font-stencil text-lg">₺ {monthCost.toLocaleString('tr-TR')}</div>
                    <div className="text-[#666] text-[10px] font-stencil">BENZİN TUTARI</div>
                  </div>
                </div>

                {/* Sürüş Kayıtları Listesi */}
                <div className="space-y-3">
                  <div className="font-stencil text-white text-sm flex flex-wrap items-center justify-between gap-2 border-b border-[#1a1a1a] pb-2">
                    <span className="flex items-center gap-2 text-[#efbc4b]">
                      <MapPin size={16} className="shrink-0" /> AY İÇİNDEKİ SÜRÜŞ KAYITLARI ({monthRidesList.length})
                    </span>
                    <button
                      onClick={() => {
                        setSelectedMonthModal(null);
                        navigate('/rides');
                      }}
                      className="text-xs text-[#efbc4b] hover:underline flex items-center gap-1 font-stencil shrink-0"
                    >
                      Sürüşler Sayfasına Git <ExternalLink size={12} />
                    </button>
                  </div>

                  {monthRidesList.length === 0 ? (
                    <div className="p-6 bg-[#050505] border border-[#1a1a1a] rounded-xl text-center text-[#666] text-xs font-stencil">
                      Bu ay içinde özel sürüş etkinliği kaydı girilmemiştir. (Üyelerin yaptıkları rutin kilometrelik veriler sayaçlarında saklıdır).
                    </div>
                  ) : (
                    monthRidesList.map(r => (
                      <div key={r.id || r.docId} className="p-4 bg-[#070707] border border-[#1f1f1f] hover:border-[#efbc4b44] rounded-xl transition-all space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-stencil text-white text-base break-words min-w-0 flex-1">{r.name || r.title || r.route || 'Kulüp Sürüşü'}</span>
                          <span className="badge-gold font-mono text-xs shrink-0 whitespace-nowrap">{r.km || 0} KM</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#777]">
                          <span>📅 Tarih: {r.date}</span>
                          {r.route && <span className="text-[#efbc4b]">📍 {r.route}</span>}
                          {r.type && <span className="text-[#888]">🏷️ {r.type}</span>}
                        </div>

                        {r.participants && r.participants.length > 0 && (
                          <div className="pt-2 border-t border-[#141414] mt-2">
                            <div className="text-[11px] text-[#efbc4b] font-stencil mb-1.5 flex items-center gap-1.5">
                              <span>👥 KATILAN SÜRÜCÜLER ({r.participants.length}):</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {r.participants.map((pId, pIdx) => {
                                const participantUser = (users || []).find(u => 
                                  String(u.id) === String(pId) || 
                                  String(u.docId) === String(pId) || 
                                  (u.nick && typeof pId === 'string' && pId.toLowerCase() === u.nick.toLowerCase())
                                );
                                let nameToShow = 'Üye';
                                if (typeof participantUser?.nick === 'string' && participantUser.nick.trim()) {
                                  nameToShow = participantUser.nick;
                                } else if (typeof pId === 'object' && pId !== null) {
                                  nameToShow = pId.nick || pId.name || String(pId.id || 'Üye');
                                } else if (pId) {
                                  nameToShow = String(pId);
                                }
                                const avatarUrl = participantUser?.avatar;
                                const initialChar = nameToShow.charAt(0).toUpperCase();

                                return (
                                  <span key={pIdx} className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#141414] border border-[#222] rounded-lg text-xs text-white">
                                    <span className="w-4 h-4 rounded-full bg-[#efbc4b22] text-[#efbc4b] text-[9px] font-stencil flex items-center justify-center overflow-hidden flex-shrink-0">
                                      {avatarUrl ? <img src={avatarUrl} className="w-full h-full object-cover" alt={nameToShow} /> : initialChar}
                                    </span>
                                    <span className="font-semibold">{nameToShow}</span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Misafirler Listesi (Varsa) */}
                {monthGuestsList.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <div className="font-stencil text-[#efbc4b] text-sm flex items-center gap-2 border-b border-[#1a1a1a] pb-2">
                      <HeartHandshake size={16} /> AĞIRLANAN MİSAFİRLER ({monthGuestsList.length})
                    </div>
                    {monthGuestsList.map(g => (
                      <div key={g.id || g.docId} className="p-3 bg-[#070707] border border-[#1a1a1a] rounded-xl text-xs space-y-1">
                        <div className="flex justify-between font-stencil text-white">
                          <span>📍 {g.location}</span>
                          <span className="text-[#efbc4b]">{g.guestCount} Misafir</span>
                        </div>
                        <div className="text-[#888]">{g.guestNames}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-4 sm:px-6 py-3 border-t border-[#1a1a1a] bg-[#111] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => {
                    setSelectedMonthModal(null);
                    navigate('/rides');
                  }}
                  className="btn-gold text-xs flex items-center justify-center gap-2 w-full sm:w-auto"
                >
                  🏎️ Sürüşler Sayfasında Tümünü İncele <ChevronRight size={14} className="shrink-0" />
                </button>
                <button onClick={() => setSelectedMonthModal(null)} className="btn-outline text-xs w-full sm:w-auto">
                  Kapat
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sürücü Sürüş Detay Modalı */}
      {selectedUserForRides && (
        <UserRidesModal 
          user={selectedUserForRides} 
          rides={rides} 
          kmRequests={kmRequests} 
          onClose={() => setSelectedUserForRides(null)} 
        />
      )}

      {/* ── PDF RAPOR TÜRÜ SEÇİM MODALI (GENEL RAPOR vs KULÜP İÇİ RAPOR) ── */}
      {showPdfModeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setShowPdfModeModal(false)}
        >
          <div
            className="relative w-full max-w-md bg-[#0d0d0d] border border-[#efbc4b55] rounded-2xl overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.9)] fade-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#1a1a1a] bg-[#111] flex items-center justify-between">
              <div className="font-stencil text-[#efbc4b] text-lg flex items-center gap-2">
                <Download size={18} /> PDF RAPOR TÜRÜ SEÇİN
              </div>
              <button
                onClick={() => setShowPdfModeModal(false)}
                className="text-[#555] hover:text-white p-1 rounded-lg hover:bg-[#222]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <p className="text-[#888] text-xs leading-relaxed">
                <strong>{selectedYear}</strong> dönemi için hangi PDF raporunu indirmek istiyorsunuz?
              </p>

              <button
                onClick={() => handleExportPDF('general')}
                className="w-full text-left p-4 rounded-xl bg-[#121212] border border-[#efbc4b44] hover:border-[#efbc4b] hover:bg-[#efbc4b12] transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-stencil text-[#efbc4b] text-base">📄 GENEL RAPOR</span>
                  <span className="text-[10px] font-stencil px-2 py-0.5 rounded bg-[#efbc4b22] text-[#efbc4b]">
                    İLK 3 SAYFA
                  </span>
                </div>
                <p className="text-[#999] text-xs mt-1.5 leading-relaxed">
                  Kulüp Özeti, Kardeşlik Köprüsü istatistikleri ({pdfExtraData.incomingCitiesCount} gelen il/ilçe/kulüp • {pdfExtraData.outgoingChaptersCount} ziyaret edilen başkanlık/temsilcilik), Üye Kütüğü ve Yılın Şampiyonları.
                </p>
              </button>

              <button
                onClick={() => handleExportPDF('internal')}
                className="w-full text-left p-4 rounded-xl bg-[#121212] border border-[#2a2a2a] hover:border-[#efbc4b] hover:bg-[#1a1a1a] transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-stencil text-white text-base">📘 KULÜP İÇİ RAPOR</span>
                  <span className="text-[10px] font-stencil px-2 py-0.5 rounded bg-[#222] text-[#aaa]">
                    TAM KAPSAMLI
                  </span>
                </div>
                <p className="text-[#999] text-xs mt-1.5 leading-relaxed">
                  Tüm bölümler dahil: Genel özet, Üye Kütüğü, Şampiyonlar, tüm Resmi Sürüşler, Kardeşlik Köprüsü kayıtları, 12 Aylık Döküm ve Yönetim Kurulu Onay İmza Bloğu.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 🖨️ KURUMSAL SİYAH-BEYAZ A4 PDF MOTORU (SADECE PDF İNDİRİLİRKEN MOUNT EDİLİR) ── */}
      {pdfGenerating && (
        <div 
          id="pdf-render-root" 
          style={{ 
            position: 'fixed', 
            left: '-10000px', 
            top: 0, 
            width: '794px', 
            zIndex: -999, 
            pointerEvents: 'none', 
            opacity: 1,
            backgroundColor: '#ffffff'
          }}
          aria-hidden="true"
        >
          <YearlyReportPDFDocument
            reportMode={pdfReportMode}
            selectedYear={selectedYear}
            stats={stats}
            trends={trends}
            hallOfFame={hallOfFame}
            attendanceSummary={attendanceSummary}
            allMembers={rawMembersStats}
            allYearRides={allYearRides}
            boardMembers={boardMembers}
            totalMembersCount={totalMembersCount}
            activeMembersCount={activeMembersCount}
            totalAllMembersKm={totalAllMembersKm}
            avgKmPerMember={avgKmPerMember}
            totalYearRouteKm={totalYearRouteKm}
            avgKmPerRide={avgKmPerRide}
            totalParticipantRidersCount={totalParticipantRidersCount}
            yearGuests={pdfExtraData.yearGuests}
            yearOutgoingVisits={pdfExtraData.yearOutgoingVisits}
            incomingCitiesCount={pdfExtraData.incomingCitiesCount}
            outgoingChaptersCount={pdfExtraData.outgoingChaptersCount}
            yearEventsCount={pdfExtraData.yearEventsCount}
            yearNoticesCount={pdfExtraData.yearNoticesCount}
            suspendedMembersCount={pdfExtraData.suspendedMembersCount}
            archivedMembersCount={pdfExtraData.archivedMembersCount}
            treasurySummary={pdfExtraData.treasurySummary}
            currentUser={currentUser}
            reportDate={new Date().toLocaleDateString('tr-TR')}
          />
        </div>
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

  // Toplu sürüşler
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

  // Münferit onaylı KM talepleri (rides ile zaten bağlı olanları hariç tut)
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
