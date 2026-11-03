import React from 'react';
import {
  Trophy, Award, MapPin, Users, HeartHandshake, Wallet,
  Calendar, TrendingUp, Fuel, Flame, FlameKindling, Crown, CheckCircle2, ShieldCheck, Star
} from 'lucide-react';

const MONTH_NAMES = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];

const MONTH_SHORT = [
  'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz',
  'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'
];

/**
 * Dizi parçalayıcı (Chunking helper)
 * Tabloların A4 sayfasını taşmaması ve profesyonel akması için
 */
export const chunkArray = (array, chunkSize) => {
  if (!array || array.length === 0) return [[]];
  const results = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    results.push(array.slice(i, i + chunkSize));
  }
  return results;
};

/**
 * Ortak A4 PDF Başlığı (Her sayfada yer alır)
 */
function PDFPageHeader({ selectedYear, reportDate, docNumber = 'TRCC-MLT-2026-OFFICIAL' }) {
  return (
    <div className="border-b-2 border-[#efbc4b55] pb-2.5 mb-3 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <img
          src="/logo-malatya.png"
          alt="TRCC Malatya Logo"
          className="w-11 h-11 object-contain flex-shrink-0"
          crossOrigin="anonymous"
        />
        <div>
          <div className="text-[14px] font-stencil text-[#efbc4b] tracking-wider uppercase leading-tight">
            TRCC MALATYA MOTOSİKLET KULÜBÜ
          </div>
          <div className="text-[10px] text-[#cbd5e1] font-sans font-medium uppercase tracking-wide leading-tight">
            RESMİ YILLIK FAALİYET, YÖNETİM VE PERFORMANS KÜTÜĞÜ
          </div>
        </div>
      </div>

      <div className="text-right text-[10px] font-mono leading-tight">
        <div className="text-[#efbc4b] font-bold">DÖNEM: {selectedYear}</div>
        <div className="text-[#888]">BELGE NO: {docNumber}</div>
        <div className="text-[#aaa]">TARİH: {reportDate}</div>
      </div>
    </div>
  );
}

/**
 * Ortak A4 PDF Alt Bilgisi (Her sayfada yer alır)
 */
function PDFPageFooter({ pageIndex, totalPages, selectedYear }) {
  return (
    <div className="border-t border-[#1f1f1f] pt-2 mt-3 flex items-center justify-between text-[9px] font-stencil uppercase tracking-wider text-[#777]">
      <div className="flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#efbc4b]" />
        <span>TRCC MALATYA • {selectedYear} RESMİ KULÜP KÜTÜĞÜ</span>
      </div>
      <div>
        <span>GİZLİLİK DERECESİ: KULÜP İÇİ RESMİ EVRAK</span>
      </div>
      <div className="text-[#efbc4b] font-bold text-[10px]">
        SAYFA {pageIndex} / {totalPages}
      </div>
    </div>
  );
}

/**
 * Ana A4 PDF Doküman Bileşeni
 */
export default function YearlyReportPDFDocument({
  selectedYear,
  stats = {},
  trends = { monthlyKmTrend: Array(12).fill(0), monthlyRidesTrend: Array(12).fill(0), monthlyGuestsTrend: Array(12).fill(0) },
  hallOfFame = {},
  attendanceSummary = {},
  allMembers = [],
  allYearRides = [],
  boardMembers = [],
  totalMembersCount = 0,
  activeMembersCount = 0,
  totalAllMembersKm = 0,
  avgKmPerMember = 0,
  totalYearRouteKm = 0,
  avgKmPerRide = 0,
  totalParticipantRidersCount = 0,
  currentUser = null,
  reportDate = new Date().toLocaleDateString('tr-TR')
}) {
  // Sayfalama için üyeleri ve sürüşleri güvenli bloklara böl
  // Üyeler: Sayfa başına 13 üye (Geniş satır, rahat font, taşma sıfır)
  // Sürüşler: Sayfa başına 7 sürüş (Her sürüşte tüm katılımcı isimleri etiketli tam liste)
  const memberChunks = chunkArray(allMembers, 13);
  const rideChunks = chunkArray(allYearRides, 7);

  const memberPagesCount = memberChunks.length;
  const ridePagesCount = rideChunks.length;
  const totalPages = 1 + memberPagesCount + ridePagesCount + 1;

  const docNumber = `TRCC-MLT-${selectedYear}-REP`;

  // Yakıt hesaplamaları
  const totalLitres = stats.totalLitres || Math.round((stats.totalRideKm || 0) / 100 * 4.5);
  const totalFuelCost = stats.totalFuelCost || Math.round(totalLitres * 43.5);
  const avgFuelPerRide = stats.totalRidesCount > 0 ? Math.round(totalLitres / stats.totalRidesCount) : 0;
  const avgCostPerRide = stats.totalRidesCount > 0 ? Math.round(totalFuelCost / stats.totalRidesCount) : 0;

  // En yüksek aylık KM
  const maxMonthlyKm = Math.max(...(trends.monthlyKmTrend || [1]), 100);

  let runningPageIndex = 1;

  return (
    <div id="pdf-export-container" style={{ width: '794px', backgroundColor: '#070707', color: '#ffffff' }}>
      
      {/* ═════════════════════════════════════════════════════════════════════
          SAYFA 1: YÖNETİM ÖZETİ, KPI'LAR, YAKIT & ŞAMPİYONLAR KÜRSÜSÜ
      ═════════════════════════════════════════════════════════════════════ */}
      <div
        className="pdf-page-sheet"
        style={{
          width: '794px',
          height: '1122px',
          minHeight: '1122px',
          maxHeight: '1122px',
          boxSizing: 'border-box',
          padding: '24px 28px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          backgroundColor: '#070707'
        }}
      >
        <div>
          <PDFPageHeader selectedYear={selectedYear} reportDate={reportDate} docNumber={docNumber} />

          {/* Rapor Başlığı & Üst Banner */}
          <div className="bg-gradient-to-r from-[#efbc4b22] via-[#0d0d0d] to-[#0d0d0d] border border-[#efbc4b44] rounded-xl p-3.5 mb-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#efbc4b22] border border-[#efbc4b] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
                <Trophy size={26} />
              </div>
              <div>
                <div className="text-[11px] text-[#efbc4b] font-stencil tracking-wider uppercase">
                  TRCC MALATYA MOTOSİKLET KULÜBÜ
                </div>
                <div className="text-base font-stencil text-white tracking-wide">
                  {selectedYear} YIL SONU RESMİ YÖNETİM & İSTATİSTİK RAPORU
                </div>
                <div className="text-[9px] text-[#888] font-sans mt-0.5">
                  Rapor Kapsamı: 1 Ocak {selectedYear} - 31 Aralık {selectedYear} | Yetkili: {currentUser?.nick || 'Yönetim Kurulu'}
                </div>
              </div>
            </div>

            <div className="text-right border-l border-[#efbc4b33] pl-4 flex-shrink-0">
              <div className="font-mono text-xl text-[#efbc4b] font-bold">
                {(stats.totalRideKm || 0).toLocaleString('tr-TR')} KM
              </div>
              <div className="text-[9px] text-[#888] font-stencil uppercase tracking-wider">
                YILLIK TOPLAM SÜRÜŞ
              </div>
            </div>
          </div>

          {/* Temel KPI Göstergeleri (4 Kutu) */}
          <div className="grid grid-cols-4 gap-2 mb-3">
            <div className="bg-[#0c0c0c] border border-[#222] p-2.5 rounded-lg text-center">
              <div className="text-[9px] text-[#888] font-stencil uppercase">RESMİ SÜRÜŞ</div>
              <div className="text-lg font-mono text-white font-bold">{stats.totalRidesCount || 0}</div>
              <div className="text-[9px] text-[#efbc4b] font-sans">Sezon Faaliyeti</div>
            </div>

            <div className="bg-[#0c0c0c] border border-[#222] p-2.5 rounded-lg text-center">
              <div className="text-[9px] text-[#888] font-stencil uppercase">AKTİF ÜYE</div>
              <div className="text-lg font-mono text-white font-bold">{stats.activeMembersCount || 0}</div>
              <div className="text-[9px] text-[#22c55e] font-sans">Kayıtlı Sürücü</div>
            </div>

            <div className="bg-[#0c0c0c] border border-[#222] p-2.5 rounded-lg text-center">
              <div className="text-[9px] text-[#888] font-stencil uppercase">AĞIRLANAN MİSAFİR</div>
              <div className="text-lg font-mono text-white font-bold">{stats.totalGuestsCount || 0}</div>
              <div className="text-[9px] text-[#38bdf8] font-sans">Dost & Kardeş</div>
            </div>

            <div className="bg-[#0c0c0c] border border-[#222] p-2.5 rounded-lg text-center">
              <div className="text-[9px] text-[#888] font-stencil uppercase">TOPLANTI KATILIMI</div>
              <div className="text-lg font-mono text-[#22c55e] font-bold">%{attendanceSummary.attendanceRate || 100}</div>
              <div className="text-[9px] text-[#888] font-sans">{attendanceSummary.totalMeetingsCount || 0} Toplantı</div>
            </div>
          </div>

          {/* Yakıt & Tüketim KPI Şeridi */}
          <div className="bg-[#0a0a0a] border border-[#efbc4b33] rounded-lg p-2.5 mb-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-[#efbc4b18] text-[#efbc4b] flex items-center justify-center">
                <Fuel size={16} />
              </div>
              <div>
                <span className="font-stencil text-xs text-[#efbc4b] tracking-wide">YILLIK KULÜP YAKIT TÜKETİMİ: </span>
                <span className="font-mono text-white font-bold text-xs">{totalLitres.toLocaleString('tr-TR')} Litre</span>
                <span className="text-[#22c55e] font-mono text-xs font-bold ml-1.5">({totalFuelCost.toLocaleString('tr-TR')} ₺)</span>
              </div>
            </div>
            <div className="text-[10px] text-[#888] font-mono">
              Sürüş Başına Ort: <strong className="text-white">{avgFuelPerRide} L</strong> / <strong className="text-[#22c55e]">{avgCostPerRide} ₺</strong>
            </div>
          </div>

          {/* Şampiyonlar Kürsüsü (Hall of Fame) */}
          <div className="bg-[#0c0c0c] border border-[#222] rounded-xl p-3 mb-3">
            <div className="font-stencil text-[#efbc4b] text-xs flex items-center gap-1.5 pb-2 border-b border-[#1f1f1f] mb-2.5 uppercase tracking-wide">
              <Trophy size={14} /> BÖLÜM I: YILIN ŞAMPİYONLAR KÜRSÜSÜ (HALL OF FAME)
            </div>

            <div className="grid grid-cols-3 gap-2 mb-2.5">
              {/* 1. Süvari */}
              <div className="bg-[#070707] border-2 border-[#efbc4b] rounded-lg p-2.5 text-center relative">
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-[#efbc4b] text-black text-[9px] font-stencil px-2 py-0.2 rounded-full font-bold">
                  🥇 1. SÜVARİ
                </span>
                <div className="w-11 h-11 rounded-full border-2 border-[#efbc4b] overflow-hidden mx-auto mt-1 mb-1.5 bg-[#141414] flex items-center justify-center">
                  {hallOfFame.topKmUsers?.[0]?.avatar ? (
                    <img src={hallOfFame.topKmUsers[0].avatar} className="w-full h-full object-cover" alt="" crossOrigin="anonymous" />
                  ) : (
                    <span className="font-stencil text-[#efbc4b] text-sm">{hallOfFame.topKmUsers?.[0]?.nick?.charAt(0) || '1'}</span>
                  )}
                </div>
                <div className="font-sans font-bold text-white text-xs leading-tight">{hallOfFame.topKmUsers?.[0]?.nick || '-'}</div>
                <div className="text-[10px] text-[#cbd5e1] font-sans leading-tight mt-0.5">{hallOfFame.topKmUsers?.[0]?.name || ''}</div>
                <div className="font-mono text-xs text-[#efbc4b] font-bold mt-1">
                  {(hallOfFame.topKmUsers?.[0]?.km || 0).toLocaleString('tr-TR')} KM
                </div>
              </div>

              {/* 2. Süvari */}
              <div className="bg-[#070707] border border-[#94a3b8] rounded-lg p-2.5 text-center relative">
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-[#94a3b8] text-black text-[9px] font-stencil px-2 py-0.2 rounded-full font-bold">
                  🥈 2. SÜVARİ
                </span>
                <div className="w-11 h-11 rounded-full border-2 border-[#94a3b8] overflow-hidden mx-auto mt-1 mb-1.5 bg-[#141414] flex items-center justify-center">
                  {hallOfFame.topKmUsers?.[1]?.avatar ? (
                    <img src={hallOfFame.topKmUsers[1].avatar} className="w-full h-full object-cover" alt="" crossOrigin="anonymous" />
                  ) : (
                    <span className="font-stencil text-[#94a3b8] text-sm">{hallOfFame.topKmUsers?.[1]?.nick?.charAt(0) || '2'}</span>
                  )}
                </div>
                <div className="font-sans font-bold text-white text-xs leading-tight">{hallOfFame.topKmUsers?.[1]?.nick || '-'}</div>
                <div className="text-[10px] text-[#cbd5e1] font-sans leading-tight mt-0.5">{hallOfFame.topKmUsers?.[1]?.name || ''}</div>
                <div className="font-mono text-xs text-[#94a3b8] font-bold mt-1">
                  {(hallOfFame.topKmUsers?.[1]?.km || 0).toLocaleString('tr-TR')} KM
                </div>
              </div>

              {/* 3. Süvari */}
              <div className="bg-[#070707] border border-[#d97706] rounded-lg p-2.5 text-center relative">
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-[#d97706] text-black text-[9px] font-stencil px-2 py-0.2 rounded-full font-bold">
                  🥉 3. SÜVARİ
                </span>
                <div className="w-11 h-11 rounded-full border-2 border-[#d97706] overflow-hidden mx-auto mt-1 mb-1.5 bg-[#141414] flex items-center justify-center">
                  {hallOfFame.topKmUsers?.[2]?.avatar ? (
                    <img src={hallOfFame.topKmUsers[2].avatar} className="w-full h-full object-cover" alt="" crossOrigin="anonymous" />
                  ) : (
                    <span className="font-stencil text-[#d97706] text-sm">{hallOfFame.topKmUsers?.[2]?.nick?.charAt(0) || '3'}</span>
                  )}
                </div>
                <div className="font-sans font-bold text-white text-xs leading-tight">{hallOfFame.topKmUsers?.[2]?.nick || '-'}</div>
                <div className="text-[10px] text-[#cbd5e1] font-sans leading-tight mt-0.5">{hallOfFame.topKmUsers?.[2]?.name || ''}</div>
                <div className="font-mono text-xs text-[#d97706] font-bold mt-1">
                  {(hallOfFame.topKmUsers?.[2]?.km || 0).toLocaleString('tr-TR')} KM
                </div>
              </div>
            </div>

            {/* Gece Kartalı & Yol Kurdu */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#070707] border border-[#1f1f1f] rounded-lg p-2 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#38bdf818] border border-[#38bdf844] flex items-center justify-center text-[#38bdf8] flex-shrink-0">
                  <Star size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] text-[#38bdf8] font-stencil uppercase">GECE KARTALI</div>
                  <div className="font-sans font-bold text-white text-xs truncate">{hallOfFame.nightRider?.nick || 'Kayıt Yok'}</div>
                  <div className="text-[9px] text-[#888] font-mono">{hallOfFame.nightRider?.count || 0} Gece Sürüşü</div>
                </div>
              </div>

              <div className="bg-[#070707] border border-[#1f1f1f] rounded-lg p-2 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#ef444418] border border-[#ef444444] flex items-center justify-center text-[#ef4444] flex-shrink-0">
                  <Flame size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-[9px] text-[#ef4444] font-stencil uppercase">YOL KURDU (TEK SEFER MAX)</div>
                  <div className="font-sans font-bold text-white text-xs truncate">{hallOfFame.ironButt?.nick || 'Kayıt Yok'}</div>
                  <div className="text-[9px] text-[#888] font-mono">{(hallOfFame.ironButt?.km || 0).toLocaleString('tr-TR')} KM Tek Sefer</div>
                </div>
              </div>
            </div>
          </div>

          {/* Yoklama ve Disiplin Şampiyonları */}
          <div className="bg-[#0c0c0c] border border-[#222] rounded-xl p-3">
            <div className="font-stencil text-[#efbc4b] text-xs flex items-center gap-1.5 pb-2 border-b border-[#1f1f1f] mb-2.5 uppercase tracking-wide">
              <Calendar size={14} /> YILIN EN DİSİPLİNLİ ÜYELERİ (YOKLAMA & DEVAMLILIK ŞAMPİYONLARI)
            </div>

            <div className="grid grid-cols-5 gap-2">
              {(hallOfFame.topDisciplinedUsers || []).slice(0, 5).map((u, idx) => (
                <div key={idx} className="bg-[#070707] border border-[#1f1f1f] rounded-lg p-2 text-center">
                  <div className="w-10 h-10 rounded-full border border-[#efbc4b44] overflow-hidden mx-auto mb-1 bg-[#141414] flex items-center justify-center">
                    {u.avatar ? (
                      <img src={u.avatar} className="w-full h-full object-cover" alt="" crossOrigin="anonymous" />
                    ) : (
                      <span className="font-stencil text-[#efbc4b] text-xs">{u.nick?.charAt(0) || '?'}</span>
                    )}
                  </div>
                  <div className="font-sans font-bold text-white text-xs truncate">{u.nick}</div>
                  <div className="text-[9px] text-[#cbd5e1] font-sans truncate">{u.role}</div>
                  <div className="mt-1 inline-block bg-[#efbc4b18] text-[#efbc4b] border border-[#efbc4b44] text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-full">
                    {u.count} Katılım
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <PDFPageFooter pageIndex={runningPageIndex++} totalPages={totalPages} selectedYear={selectedYear} />
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          SAYFA 2..N: TÜM KULÜP ÜYELERİ YILLIK PERFORMANS VE KATILIM KÜTÜĞÜ
      ═════════════════════════════════════════════════════════════════════ */}
      {memberChunks.map((chunk, chunkIdx) => {
        const isFirstMemberPage = chunkIdx === 0;
        const pageNumber = runningPageIndex++;

        return (
          <div
            key={`member-page-${chunkIdx}`}
            className="pdf-page-sheet"
            style={{
              width: '794px',
              height: '1122px',
              minHeight: '1122px',
              maxHeight: '1122px',
              boxSizing: 'border-box',
              padding: '24px 28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              overflow: 'hidden',
              backgroundColor: '#070707'
            }}
          >
            <div>
              <PDFPageHeader selectedYear={selectedYear} reportDate={reportDate} docNumber={docNumber} />

              <div className="bg-[#0c0c0c] border border-[#efbc4b44] rounded-xl p-3 mb-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={18} className="text-[#efbc4b]" />
                    <span className="font-stencil text-white text-xs uppercase tracking-wide">
                      BÖLÜM II: TÜM KULÜP ÜYELERİ YILLIK PERFORMANS VE KATILIM KÜTÜĞÜ
                      {memberChunks.length > 1 && ` (KISIM ${chunkIdx + 1} / ${memberChunks.length})`}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-[#efbc4b] font-bold">
                    {chunkIdx * 13 + 1} - {Math.min((chunkIdx + 1) * 13, allMembers.length)} / {allMembers.length} Üye
                  </span>
                </div>

                {isFirstMemberPage && (
                  <div className="grid grid-cols-4 gap-2 pt-2 mt-2 border-t border-[#1f1f1f] text-center">
                    <div className="bg-[#070707] border border-[#1a1a1a] p-1.5 rounded">
                      <div className="text-[8px] text-[#777] font-stencil uppercase">TOPLAM KADRO</div>
                      <div className="font-mono text-white text-xs font-bold">{totalMembersCount} Üye</div>
                    </div>
                    <div className="bg-[#070707] border border-[#16a34a33] p-1.5 rounded">
                      <div className="text-[8px] text-[#777] font-stencil uppercase">AKTİF SÜRÜCÜ</div>
                      <div className="font-mono text-[#22c55e] text-xs font-bold">{activeMembersCount} Üye</div>
                    </div>
                    <div className="bg-[#070707] border border-[#efbc4b33] p-1.5 rounded">
                      <div className="text-[8px] text-[#777] font-stencil uppercase">KADRO TOPLAM KM</div>
                      <div className="font-mono text-[#efbc4b] text-xs font-bold">{totalAllMembersKm.toLocaleString('tr-TR')} KM</div>
                    </div>
                    <div className="bg-[#070707] border border-[#1a1a1a] p-1.5 rounded">
                      <div className="text-[8px] text-[#777] font-stencil uppercase">ORTALAMA / ÜYE</div>
                      <div className="font-mono text-white text-xs font-bold">{avgKmPerMember.toLocaleString('tr-TR')} KM</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="border border-[#1f1f1f] rounded-xl overflow-hidden bg-[#0a0a0a]">
                <table className="w-full text-left border-collapse" style={{ tableLayout: 'fixed' }}>
                  <thead>
                    <tr className="bg-[#121212] border-b border-[#262626] text-[9px] font-stencil text-[#efbc4b] uppercase tracking-wider">
                      <th className="py-2 px-2 text-center" style={{ width: '32px' }}>#</th>
                      <th className="py-2 px-2" style={{ width: '190px' }}>Üye Bilgisi</th>
                      <th className="py-2 px-2" style={{ width: '95px' }}>Rol / Görev</th>
                      <th className="py-2 px-2 text-right" style={{ width: '85px' }}>Yıllık KM</th>
                      <th className="py-2 px-2 text-center" style={{ width: '105px' }}>Toplantı Devam</th>
                      <th className="py-2 px-2 text-center" style={{ width: '60px' }}>Sürüş</th>
                      <th className="py-2 px-2 text-right" style={{ width: '100px' }}>Tahmini Yakıt</th>
                      <th className="py-2 px-2 text-center" style={{ width: '60px' }}>Durum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chunk.map((m, mIdx) => {
                      const absoluteIndex = chunkIdx * 13 + mIdx + 1;
                      const isEven = mIdx % 2 === 0;

                      return (
                        <tr
                          key={m.id || m.docId || mIdx}
                          className={`border-b border-[#181818] ${isEven ? 'bg-[#080808]' : 'bg-[#0c0c0c]'}`}
                          style={{ height: '44px' }}
                        >
                          <td className="py-1 px-2 text-center font-mono text-[10px] text-[#888]">
                            {absoluteIndex}
                          </td>

                          <td className="py-1 px-2">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full border border-[#efbc4b33] overflow-hidden bg-[#181818] flex-shrink-0 flex items-center justify-center">
                                {m.avatar ? (
                                  <img src={m.avatar} className="w-full h-full object-cover" alt="" crossOrigin="anonymous" />
                                ) : (
                                  <span className="font-stencil text-[10px] text-[#efbc4b]">{m.nick ? m.nick.charAt(0) : '?'}</span>
                                )}
                              </div>
                              <div className="min-w-0 leading-tight">
                                <div className="font-sans font-bold text-white text-xs truncate">{m.nick}</div>
                                <div className="text-[9px] text-[#cbd5e1] font-sans truncate">{m.name || m.role}</div>
                              </div>
                            </div>
                          </td>

                          <td className="py-1 px-2">
                            <span className="inline-block px-1.5 py-0.5 rounded text-[8px] font-sans font-bold uppercase bg-[#181818] border border-[#2a2a2a] text-[#cbd5e1] truncate max-w-full">
                              {m.role || 'Üye'}
                            </span>
                          </td>

                          <td className="py-1 px-2 text-right font-mono text-xs font-bold text-[#efbc4b] whitespace-nowrap">
                            {(m.totalKm || 0).toLocaleString('tr-TR')} KM
                          </td>

                          <td className="py-1 px-2 text-center">
                            <div className="leading-tight">
                              <span className={`font-mono text-[10px] font-bold ${
                                m.attendanceRate >= 80 ? 'text-[#22c55e]' : m.attendanceRate >= 50 ? 'text-[#efbc4b]' : 'text-[#ef4444]'
                              }`}>
                                %{m.attendanceRate || 0}
                              </span>
                              <div className="text-[8px] text-[#888] font-mono">
                                {m.meetingsAttended || 0}/{m.totalMeetingsCount || 0} Toplantı
                              </div>
                            </div>
                          </td>

                          <td className="py-1 px-2 text-center font-mono text-xs text-white font-bold">
                            {m.ridesCount || 0}
                          </td>

                          <td className="py-1 px-2 text-right whitespace-nowrap leading-tight">
                            <div className="font-mono text-[10px] text-white font-bold">
                              {(m.estimatedLitres || 0).toLocaleString('tr-TR')} L
                            </div>
                            <div className="font-mono text-[9px] text-[#22c55e]">
                              {(m.estimatedFuelCost || 0).toLocaleString('tr-TR')} ₺
                            </div>
                          </td>

                          <td className="py-1 px-2 text-center">
                            <span className={`inline-block px-1.5 py-0.2 rounded-full text-[8px] font-sans font-semibold ${
                              m.status === 'Aktif'
                                ? 'bg-[#16a34a18] text-[#22c55e] border border-[#16a34a44]'
                                : 'bg-[#ef444418] text-[#ef4444] border border-[#ef444444]'
                            }`}>
                              {m.status || 'Aktif'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <PDFPageFooter pageIndex={pageNumber} totalPages={totalPages} selectedYear={selectedYear} />
          </div>
        );
      })}

      {/* ═════════════════════════════════════════════════════════════════════
          SAYFA 3..M: YILLIK RESMİ SÜRÜŞ VE FAALİYET KÜTÜĞÜ
      ═════════════════════════════════════════════════════════════════════ */}
      {rideChunks.map((chunk, chunkIdx) => {
        const isFirstRidePage = chunkIdx === 0;
        const pageNumber = runningPageIndex++;

        return (
          <div
            key={`ride-page-${chunkIdx}`}
            className="pdf-page-sheet"
            style={{
              width: '794px',
              height: '1122px',
              minHeight: '1122px',
              maxHeight: '1122px',
              boxSizing: 'border-box',
              padding: '24px 28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              overflow: 'hidden',
              backgroundColor: '#070707'
            }}
          >
            <div>
              <PDFPageHeader selectedYear={selectedYear} reportDate={reportDate} docNumber={docNumber} />

              <div className="bg-[#0c0c0c] border border-[#efbc4b44] rounded-xl p-3 mb-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-[#efbc4b]" />
                    <span className="font-stencil text-white text-xs uppercase tracking-wide">
                      BÖLÜM III: YILLIK RESMİ SÜRÜŞ VE FAALİYET KÜTÜĞÜ
                      {rideChunks.length > 1 && ` (KISIM ${chunkIdx + 1} / ${rideChunks.length})`}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-[#efbc4b] font-bold">
                    {chunkIdx * 7 + 1} - {Math.min((chunkIdx + 1) * 7, allYearRides.length)} / {allYearRides.length} Sürüş
                  </span>
                </div>

                {isFirstRidePage && (
                  <div className="grid grid-cols-4 gap-2 pt-2 mt-2 border-t border-[#1f1f1f] text-center">
                    <div className="bg-[#070707] border border-[#1a1a1a] p-1.5 rounded">
                      <div className="text-[8px] text-[#777] font-stencil uppercase">RESMİ SÜRÜŞ</div>
                      <div className="font-mono text-white text-xs font-bold">{allYearRides.length} Sürüş</div>
                    </div>
                    <div className="bg-[#070707] border border-[#efbc4b33] p-1.5 rounded">
                      <div className="text-[8px] text-[#777] font-stencil uppercase">TOPLAM GÜZERGAH</div>
                      <div className="font-mono text-[#efbc4b] text-xs font-bold">{totalYearRouteKm.toLocaleString('tr-TR')} KM</div>
                    </div>
                    <div className="bg-[#070707] border border-[#1a1a1a] p-1.5 rounded">
                      <div className="text-[8px] text-[#777] font-stencil uppercase">ORTALAMA / SÜRÜŞ</div>
                      <div className="font-mono text-white text-xs font-bold">{avgKmPerRide.toLocaleString('tr-TR')} KM</div>
                    </div>
                    <div className="bg-[#070707] border border-[#22c55e33] p-1.5 rounded">
                      <div className="text-[8px] text-[#777] font-stencil uppercase">TOPLAM SÜRÜCÜ</div>
                      <div className="font-mono text-[#22c55e] text-xs font-bold">{totalParticipantRidersCount} Katılım</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="border border-[#1f1f1f] rounded-xl overflow-hidden bg-[#0a0a0a]">
                <table className="w-full text-left border-collapse" style={{ tableLayout: 'fixed' }}>
                  <thead>
                    <tr className="bg-[#121212] border-b border-[#262626] text-[9px] font-stencil text-[#efbc4b] uppercase tracking-wider">
                      <th className="py-2 px-2 text-center" style={{ width: '75px' }}>Tarih / No</th>
                      <th className="py-2 px-2" style={{ width: '185px' }}>Sürüş & Rota Güzergahı</th>
                      <th className="py-2 px-2 text-right" style={{ width: '65px' }}>KM</th>
                      <th className="py-2 px-2 text-center" style={{ width: '55px' }}>Kadro</th>
                      <th className="py-2 px-2" style={{ width: '220px' }}>Katılan Kulüp Üyeleri (Tümü)</th>
                      <th className="py-2 px-2 text-right" style={{ width: '85px' }}>Yakıt (L/₺)</th>
                      <th className="py-2 px-2 text-center" style={{ width: '50px' }}>Durum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chunk.map((r, rIdx) => {
                      const absoluteIndex = chunkIdx * 7 + rIdx + 1;
                      const isEven = rIdx % 2 === 0;
                      const rKm = parseInt(r.km, 10) || 0;
                      const rLitres = Math.round((rKm / 100) * 4.5);
                      const rCost = Math.round(rLitres * 43.5);

                      const participantNicks = (r.participants || []).map(p => {
                        const pStr = String(p).toLowerCase();
                        const found = (allMembers || []).find(u =>
                          (u.id && String(u.id).toLowerCase() === pStr) ||
                          (u.docId && String(u.docId).toLowerCase() === pStr) ||
                          (u.nick && u.nick.toLowerCase() === pStr)
                        );
                        return found ? found.nick : (typeof p === 'string' ? p : `#${p}`);
                      });

                      return (
                        <tr
                          key={r.id || r.docId || rIdx}
                          className={`border-b border-[#181818] ${isEven ? 'bg-[#080808]' : 'bg-[#0c0c0c]'}`}
                          style={{ minHeight: '52px' }}
                        >
                          <td className="py-2 px-2 text-center leading-tight">
                            <span className="font-mono text-[9px] text-[#efbc4b] font-bold block">
                              #{absoluteIndex}
                            </span>
                            <span className="font-mono text-[9px] text-[#cbd5e1]">
                              {r.date || '-'}
                            </span>
                          </td>

                          <td className="py-2 px-2">
                            <div className="font-sans font-bold text-white text-xs leading-snug">
                              {r.title || 'Resmi Kulüp Sürüşü'}
                            </div>
                            <div className="text-[10px] text-[#888] font-sans break-words mt-0.5 leading-snug">
                              {r.route || '-'}
                            </div>
                          </td>

                          <td className="py-2 px-2 text-right font-mono text-xs font-bold text-[#efbc4b] whitespace-nowrap">
                            {rKm.toLocaleString('tr-TR')} KM
                          </td>

                          <td className="py-2 px-2 text-center">
                            <span className="inline-block px-1.5 py-0.5 rounded bg-[#161616] border border-[#2a2a2a] text-white font-mono text-[9px] font-bold">
                              {participantNicks.length}
                            </span>
                          </td>

                          <td className="py-2 px-2">
                            <div className="flex flex-wrap gap-1">
                              {participantNicks.length === 0 ? (
                                <span className="text-[9px] text-[#666] italic">Kayıt yok</span>
                              ) : (
                                participantNicks.map((nick, nIdx) => (
                                  <span
                                    key={nIdx}
                                    className="text-[9px] px-1.5 py-0.2 rounded bg-[#181818] border border-[#2a2a2a] text-[#cbd5e1] font-sans font-medium whitespace-nowrap"
                                  >
                                    {nick}
                                  </span>
                                ))
                              )}
                            </div>
                          </td>

                          <td className="py-2 px-2 text-right whitespace-nowrap leading-tight">
                            <div className="font-mono text-[10px] text-white font-bold">{rLitres} L</div>
                            <div className="font-mono text-[9px] text-[#22c55e]">{rCost.toLocaleString('tr-TR')} ₺</div>
                          </td>

                          <td className="py-2 px-2 text-center">
                            <span className="inline-block px-1.5 py-0.2 rounded-full text-[8px] font-sans font-semibold bg-[#16a34a18] text-[#22c55e] border border-[#16a34a44]">
                              {r.status || 'Onaylı'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <PDFPageFooter pageIndex={pageNumber} totalPages={totalPages} selectedYear={selectedYear} />
          </div>
        );
      })}

      {/* ═════════════════════════════════════════════════════════════════════
          SAYFA SON: 12 AYLIK TRENDLER, KASA/FİNANS & YÖNETİM KURULU TEBRİK
      ═════════════════════════════════════════════════════════════════════ */}
      <div
        className="pdf-page-sheet"
        style={{
          width: '794px',
          height: '1122px',
          minHeight: '1122px',
          maxHeight: '1122px',
          boxSizing: 'border-box',
          padding: '24px 28px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
          backgroundColor: '#070707'
        }}
      >
        <div>
          <PDFPageHeader selectedYear={selectedYear} reportDate={reportDate} docNumber={docNumber} />

          <div className="bg-[#0c0c0c] border border-[#222] rounded-xl p-3 mb-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-[#1f1f1f] mb-2">
              <div className="flex items-center gap-2">
                <TrendingUp size={16} className="text-[#efbc4b]" />
                <span className="font-stencil text-white text-xs uppercase tracking-wide">
                  BÖLÜM IV: 12 AYLIK PERFORMANS VE KM KAT EDİLİŞ DAĞILIMI ({selectedYear})
                </span>
              </div>
              <span className="text-[10px] text-[#888] font-mono">
                Zirve Ay: <strong className="text-[#efbc4b]">{maxMonthlyKm.toLocaleString('tr-TR')} KM</strong>
              </span>
            </div>

            <div className="h-28 flex items-end justify-between gap-1 pt-4 pb-1 border-b border-[#222] px-1">
              {(trends.monthlyKmTrend || Array(12).fill(0)).map((km, idx) => {
                const heightPercent = maxMonthlyKm > 0 ? Math.max((km / maxMonthlyKm) * 100, 6) : 6;
                const isMax = km === maxMonthlyKm && km > 0;

                return (
                  <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <span className="text-[8px] font-mono text-[#cbd5e1] font-semibold">
                      {km > 0 ? `${km}` : '-'}
                    </span>
                    <div
                      style={{ height: `${heightPercent}%` }}
                      className={`w-full rounded-t transition-all ${
                        isMax
                          ? 'bg-gradient-to-t from-[#efbc4b] to-[#fde047] shadow-[0_0_10px_rgba(239,188,75,0.4)]'
                          : 'bg-gradient-to-t from-[#1f1f1f] via-[#efbc4b66] to-[#efbc4b]'
                      }`}
                    />
                    <span className="text-[9px] font-stencil text-[#888] mt-0.5">
                      {MONTH_SHORT[idx]}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-4 gap-2 pt-2 mt-2 text-center text-[10px]">
              <div className="bg-[#070707] border border-[#1a1a1a] p-1.5 rounded">
                <span className="text-[#888] block text-[8px] font-stencil uppercase">YILLIK TOPLAM</span>
                <span className="font-mono text-[#efbc4b] font-bold">{(stats.totalRideKm || 0).toLocaleString('tr-TR')} KM</span>
              </div>
              <div className="bg-[#070707] border border-[#1a1a1a] p-1.5 rounded">
                <span className="text-[#888] block text-[8px] font-stencil uppercase">AYLIK ORTALAMA</span>
                <span className="font-mono text-white font-bold">{Math.round((stats.totalRideKm || 0) / 12).toLocaleString('tr-TR')} KM</span>
              </div>
              <div className="bg-[#070707] border border-[#1a1a1a] p-1.5 rounded">
                <span className="text-[#888] block text-[8px] font-stencil uppercase">TOPLAM SÜRÜŞ</span>
                <span className="font-mono text-white font-bold">{stats.totalRidesCount || 0} Sürüş</span>
              </div>
              <div className="bg-[#070707] border border-[#1a1a1a] p-1.5 rounded">
                <span className="text-[#888] block text-[8px] font-stencil uppercase">AĞIRLANAN MİSAFİR</span>
                <span className="font-mono text-[#38bdf8] font-bold">{stats.totalGuestsCount || 0} Misafir</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mb-2.5">
            <div className="bg-[#0c0c0c] border border-[#222] rounded-xl p-3">
              <div className="font-stencil text-white text-xs flex items-center gap-1.5 pb-2 border-b border-[#1f1f1f] mb-2 uppercase">
                <Wallet size={14} className="text-[#efbc4b]" /> YILLIK FİNANSAL KASA DÖKÜMÜ
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-[#16a34a11] border border-[#16a34a33] p-2 rounded-lg">
                  <div className="text-[#16a34a] font-mono text-sm font-bold">
                    ₺ {(stats.totalIncome || 0).toLocaleString('tr-TR')}
                  </div>
                  <div className="text-[#888] text-[8px] font-stencil uppercase mt-0.5">YILLIK GELİR & TAHSİLAT</div>
                </div>
                <div className="bg-[#ef444411] border border-[#ef444433] p-2 rounded-lg">
                  <div className="text-[#ef4444] font-mono text-sm font-bold">
                    ₺ {(stats.totalExpense || 0).toLocaleString('tr-TR')}
                  </div>
                  <div className="text-[#888] text-[8px] font-stencil uppercase mt-0.5">YILLIK GİDER DÖKÜMÜ</div>
                </div>
              </div>
              <div className="text-[8px] text-[#777] italic text-center mt-2">
                * Kulüp aidat ve operasyonel harcamaları Sayman ve Başkan onayı ile kütükte kapatılmıştır.
              </div>
            </div>

            <div className="bg-[#0c0c0c] border border-[#222] rounded-xl p-3">
              <div className="font-stencil text-white text-xs flex items-center gap-1.5 pb-2 border-b border-[#1f1f1f] mb-2 uppercase">
                <Calendar size={14} className="text-[#efbc4b]" /> TOPLANTI VE YOKLAMA ÖZETİ
              </div>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-[#070707] border border-[#1f1f1f] p-2 rounded-lg">
                  <div className="text-white font-mono text-sm font-bold">
                    {attendanceSummary.totalMeetingsCount || 0}
                  </div>
                  <div className="text-[#888] text-[8px] font-stencil uppercase mt-0.5">İCRA EDİLEN TOPLANTI</div>
                </div>
                <div className="bg-[#16a34a11] border border-[#16a34a33] p-2 rounded-lg">
                  <div className="text-[#22c55e] font-mono text-sm font-bold">
                    %{attendanceSummary.attendanceRate || 100}
                  </div>
                  <div className="text-[#888] text-[8px] font-stencil uppercase mt-0.5">GENEL KATILIM ORANI</div>
                </div>
              </div>
              <div className="text-[8px] text-[#777] italic text-center mt-2">
                * Tüm toplantı tutanakları ve devam çizelgeleri disiplin kütüğüne işlenmiştir.
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-r from-[#efbc4b15] via-[#090909] to-[#0c0c0c] border border-[#efbc4b44] rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between border-b border-[#efbc4b22] pb-2">
              <div className="flex items-center gap-2">
                <Trophy size={16} className="text-[#efbc4b]" />
                <span className="text-xs text-[#efbc4b] font-stencil uppercase tracking-wide">
                  TRCC MALATYA MOTOSİKLET KULÜBÜ YÖNETİM KURULU
                </span>
              </div>
              <span className="text-[9px] font-mono text-[#efbc4b] font-bold border border-[#efbc4b44] bg-[#efbc4b11] px-2 py-0.5 rounded-full">
                GÖREV DÖNEMİ: {selectedYear}
              </span>
            </div>

            <p className="text-[10px] text-[#cbd5e1] font-sans leading-relaxed">
              İşbu <strong>{selectedYear} dönemi</strong> faaliyet ve istatistik raporu; <strong>TRCC Malatya Motosiklet Kulübü Yönetim Kurulu</strong>'nun özverili liderliği, sarsılmaz yol disiplini ve teşkilat verilerinin bir sonucudur. Kulübümüzü her daim birlik ve kararlılıkla ileriye taşıyan Yönetim Kurulumuzu üstün emeklerinden ötürü tebrik eder, başarılarının devamını dileriz.
            </p>

            <div className="grid grid-cols-5 gap-2 pt-1">
              {(boardMembers || []).map((m, idx) => {
                const roleBadgeClass =
                  m.role === 'Başkan' ? 'border-[#efbc4b] text-[#efbc4b] bg-[#efbc4b18]' :
                  m.role === 'Koç' || m.role === 'Koordinatör' ? 'border-[#efbc4b66] text-[#efbc4b] bg-[#efbc4b10]' :
                  m.role === 'Yol Kaptanı' ? 'border-[#38bdf8] text-[#38bdf8] bg-[#38bdf818]' :
                  m.role === 'Sayman' ? 'border-[#22c55e] text-[#22c55e] bg-[#22c55e18]' :
                  'border-[#ef4444] text-[#ef4444] bg-[#ef444418]';

                return (
                  <div
                    key={m.id || m.docId || idx}
                    className="bg-[#070707] border border-[#222] p-2 rounded-lg flex flex-col items-center text-center shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-full border-2 border-[#efbc4b44] overflow-hidden bg-[#181818] flex items-center justify-center mb-1 flex-shrink-0">
                      {m.avatar ? (
                        <img src={m.avatar} className="w-full h-full object-cover" alt="" crossOrigin="anonymous" />
                      ) : (
                        <span className="font-stencil text-xs text-[#efbc4b]">{m.nick ? m.nick.charAt(0) : '?'}</span>
                      )}
                    </div>
                    <div className="font-sans font-bold text-white text-xs leading-tight truncate w-full">{m.nick}</div>
                    <div className="text-[9px] text-[#cbd5e1] font-sans leading-tight truncate w-full mt-0.5">{m.name || ''}</div>
                    <div className="mt-1.5 w-full">
                      <span className={`inline-block w-full py-0.5 px-1 rounded text-[8px] font-sans font-bold uppercase border ${roleBadgeClass} truncate`}>
                        {m.role || 'YÖNETİCİ'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-[#efbc4b22] flex items-center justify-between text-[8px] text-[#888] font-mono">
              <div className="flex items-center gap-1.5 text-[#22c55e]">
                <ShieldCheck size={12} />
                <span>KULÜP KÜTÜK ONAYI TAMAMLANMIŞTIR</span>
              </div>
              <div>DÖNEM ARŞİV KODU: MLT-ARCH-{selectedYear}</div>
            </div>
          </div>
        </div>

        <PDFPageFooter pageIndex={runningPageIndex++} totalPages={totalPages} selectedYear={selectedYear} />
      </div>

    </div>
  );
}
