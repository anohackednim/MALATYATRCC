import React from 'react';

const MONTH_NAMES = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];

/**
 * Tarih formatlayıcı (YYYY-MM-DD -> GG.AA.YYYY)
 */
const formatTrDate = (dateStr) => {
  if (!dateStr) return '';
  const clean = String(dateStr).substring(0, 10);
  const parts = clean.split('-');
  if (parts.length === 3) return `${parts[2]}.${parts[1]}.${parts[0]}`;
  return clean;
};

/**
 * Üyenin katılış & kıdem özetini gözü yormayan kısa metne çevirir
 */
const formatMemberMilestones = (m) => {
  const parts = [];
  if (m.vestDate) parts.push(`Yelek: ${formatTrDate(m.vestDate)}`);
  else if (m.prospectDate) parts.push(`Prospect: ${formatTrDate(m.prospectDate)}`);
  else if (m.hangaroundDate) parts.push(`Hangaround: ${formatTrDate(m.hangaroundDate)}`);
  if (m.joinDate && !parts.some((p) => p.includes(formatTrDate(m.joinDate)))) {
    parts.push(`Katılış: ${formatTrDate(m.joinDate)}`);
  }
  return parts.join(' • ');
};

/**
 * Dizi parçalayıcı (Chunking helper)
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
 * Sürüşleri katılımcı listesinin uzunluğuna göre A4 sayfa bütçesine dinamik böl
 */
const paginateRidesSmart = (rides, resolveName, firstPageBudgetPx = 770, otherPageBudgetPx = 840) => {
  if (!rides || rides.length === 0) return [[]];
  const pages = [];
  let currentPage = [];
  let currentHeight = 0;

  rides.forEach((ride) => {
    const names = Array.isArray(ride.participants)
      ? ride.participants.map(resolveName).filter(Boolean).join(', ')
      : '';
    const titleRouteLen = (ride.title || '').length + (ride.route || '').length;
    const titleLines = Math.max(1, Math.ceil(titleRouteLen / 24));
    const partLines = Math.max(1, Math.ceil((names.length || 1) / 62));
    const rowLines = Math.max(titleLines, partLines);
    const estimatedRowHeight = rowLines * 12 + 12;

    const budget = pages.length === 0 ? firstPageBudgetPx : otherPageBudgetPx;
    if (currentPage.length > 0 && currentHeight + estimatedRowHeight > budget) {
      pages.push(currentPage);
      currentPage = [ride];
      currentHeight = estimatedRowHeight;
    } else {
      currentPage.push(ride);
      currentHeight += estimatedRowHeight;
    }
  });

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }
  return pages;
};

/**
 * Misafir kayıtlarını dinamik böl
 */
const paginateGuestsSmart = (guests, budgetPx = 820) => {
  if (!guests || guests.length === 0) return [];
  const pages = [];
  let currentPage = [];
  let currentHeight = 0;

  guests.forEach((g) => {
    const namesAndNote = `${g.guestNames || ''} ${g.note || ''}`;
    const locLines = Math.max(1, Math.ceil(((g.location || '').length || 1) / 24));
    const detailLines = Math.max(1, Math.ceil((namesAndNote.length || 1) / 56));
    const estimatedRowHeight = Math.max(locLines, detailLines) * 12 + 14;

    if (currentPage.length > 0 && currentHeight + estimatedRowHeight > budgetPx) {
      pages.push(currentPage);
      currentPage = [g];
      currentHeight = estimatedRowHeight;
    } else {
      currentPage.push(g);
      currentHeight += estimatedRowHeight;
    }
  });

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }
  return pages;
};

const PAGE_STYLE = {
  width: '794px',
  height: '1122px',
  minHeight: '1122px',
  maxHeight: '1122px',
  boxSizing: 'border-box',
  padding: '32px 36px 26px 36px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  overflow: 'hidden',
  backgroundColor: '#ffffff',
  color: '#111111',
  fontFamily: "'Barlow', Arial, Helvetica, sans-serif",
  lineHeight: 1.38,
};

const SECTION_TITLE_STYLE = {
  fontFamily: "'Barlow Condensed', Arial, Helvetica, sans-serif",
  fontSize: '14px',
  fontWeight: 800,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: '#111111',
  backgroundColor: '#f3f3f3',
  borderLeft: '4px solid #111111',
  borderBottom: '1px solid #cccccc',
  padding: '6px 10px',
  marginBottom: '11px',
};

const SUB_TITLE_STYLE = {
  fontFamily: "'Barlow Condensed', Arial, Helvetica, sans-serif",
  fontSize: '11.5px',
  fontWeight: 800,
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
  color: '#222222',
  borderBottom: '1.5px solid #222222',
  paddingBottom: '4px',
  marginBottom: '8px',
};

const TH_STYLE = {
  backgroundColor: '#efefef',
  color: '#111111',
  fontWeight: 700,
  fontSize: '9.5px',
  textTransform: 'uppercase',
  padding: '6.5px 6px',
  borderTop: '1.5px solid #111111',
  borderBottom: '1.5px solid #111111',
  borderLeft: '1px solid #d4d4d4',
  borderRight: '1px solid #d4d4d4',
  verticalAlign: 'middle',
  textAlign: 'left',
};

const TD_STYLE = {
  color: '#111111',
  fontSize: '10px',
  padding: '5.5px 6px',
  borderBottom: '1px solid #dcdcdc',
  borderLeft: '1px solid #e8e8e8',
  borderRight: '1px solid #e8e8e8',
  verticalAlign: 'middle',
  wordBreak: 'break-word',
};

/**
 * Kurumsal Siyah-Beyaz A4 Antet
 */
function PDFPageHeader({ selectedYear, reportDate, docNumber, isGeneral }) {
  return (
    <table
      style={{
        width: '100%',
        borderCollapse: 'collapse',
        borderBottom: '2.5px solid #111111',
        marginBottom: '14px',
      }}
    >
      <tbody>
        <tr>
          <td style={{ width: '56px', paddingBottom: '10px', verticalAlign: 'middle' }}>
            <img
              src="/logo-malatya.png"
              alt="TRCC Malatya Logo"
              crossOrigin="anonymous"
              style={{
                width: '48px',
                height: '48px',
                objectFit: 'contain',
                display: 'block',
                filter: 'grayscale(100%) contrast(1.15)',
              }}
            />
          </td>
          <td style={{ paddingBottom: '10px', paddingLeft: '10px', verticalAlign: 'middle' }}>
            <div
              style={{
                fontFamily: "'Barlow Condensed', Arial, Helvetica, sans-serif",
                fontSize: '18px',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: '#000000',
                lineHeight: 1.1,
              }}
            >
              TRCC MALATYA MOTOSİKLET KULÜBÜ
            </div>
            <div
              style={{
                fontSize: '10px',
                fontWeight: 600,
                color: '#444444',
                letterSpacing: '0.04em',
                marginTop: '2px',
              }}
            >
              {isGeneral
                ? 'RESMİ YILLIK GENEL FAALİYET VE PERFORMANS RAPORU'
                : 'RESMİ YILLIK KULÜP İÇİ FAALİYET, ÜYE KÜTÜĞÜ VE PERFORMANS RAPORU'}
            </div>
          </td>
          <td
            style={{
              width: '175px',
              paddingBottom: '10px',
              verticalAlign: 'middle',
              textAlign: 'right',
              fontSize: '9.5px',
              color: '#333333',
              lineHeight: 1.45,
            }}
          >
            <div>
              <strong>DÖNEM:</strong> {selectedYear} SEZONU
            </div>
            <div>
              <strong>BELGE NO:</strong> {docNumber}
            </div>
            <div>
              <strong>TARİH:</strong> {reportDate}
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/**
 * Kurumsal Siyah-Beyaz A4 Alt Bilgi
 */
function PDFPageFooter({ pageIndex, totalPages, selectedYear, isGeneral }) {
  return (
    <table
      style={{
        width: '100%',
        borderCollapse: 'collapse',
        borderTop: '1.5px solid #111111',
        marginTop: '10px',
      }}
    >
      <tbody>
        <tr>
          <td style={{ paddingTop: '7px', fontSize: '9px', color: '#444444', textAlign: 'left', width: '35%' }}>
            TRCC MALATYA • {selectedYear} YILI RESMİ KULÜP KÜTÜĞÜ
          </td>
          <td style={{ paddingTop: '7px', fontSize: '9px', color: '#555555', textAlign: 'center', width: '40%' }}>
            {isGeneral ? 'RESMİ GENEL FAALİYET RAPORU' : 'KULÜP İÇİ RESMİ EVRAK — BASKIYA UYGUN FORMAT'}
          </td>
          <td
            style={{
              paddingTop: '7px',
              fontSize: '9.5px',
              fontWeight: 700,
              color: '#000000',
              textAlign: 'right',
              width: '25%',
            }}
          >
            SAYFA {pageIndex} / {totalPages}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/**
 * Ana Kurumsal Siyah-Beyaz A4 PDF Doküman Bileşeni
 * Önem Sırası:
 *   Bölüm 1: Kulüp Genel Özeti, Mali Durum & Yönetim Kurulu
 *   Bölüm 2: Detaylı Üye Kütüğü (Katılış/Yelek Tarihi, Motosiklet, KM, Toplantı)
 *   Bölüm 3: Yılın Şampiyonları, KM Liderleri, Disiplin & Ayın Üyesi
 *   Bölüm 4: Resmi Sürüşler ve Katılım Kayıtları (Kompakt Dinamik Tablo)
 *   Bölüm 5: Ağırlanan Misafirler, 12 Aylık Döküm & Yönetim Kurulu İmza Bloğu
 */
export default function YearlyReportPDFDocument({
  reportMode = 'internal',
  selectedYear,
  stats = {},
  trends = {
    monthlyKmTrend: Array(12).fill(0),
    monthlyRidesTrend: Array(12).fill(0),
    monthlyGuestsTrend: Array(12).fill(0),
  },
  hallOfFame = {},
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
  yearGuests = [],
  yearOutgoingVisits = [],
  incomingCitiesCount = 42,
  outgoingChaptersCount = 34,
  yearEventsCount = 0,
  yearNoticesCount = 0,
  suspendedMembersCount = 0,
  archivedMembersCount = 0,
  currentUser = null,
  reportDate = new Date().toLocaleDateString('tr-TR'),
}) {
  const isGeneral = reportMode === 'general';
  // Katılımcı ID -> Nick çözümleyici
  const resolveParticipantName = (pId) => {
    if (!pId) return '';
    if (typeof pId === 'object') {
      return pId.nick || pId.name || String(pId.id || 'Üye');
    }
    const pStr = String(pId).toLowerCase();
    const found = allMembers.find(
      (u) =>
        (u.id && String(u.id) === String(pId)) ||
        (u.docId && String(u.docId) === String(pId)) ||
        (u.nick && u.nick.toLowerCase() === pStr) ||
        (u.name && u.name.toLowerCase() === pStr)
    );
    return found ? found.nick : String(pId);
  };

  // Üye sayısı 24 veya daha azsa tamamını tek A4 sayfasına ferah ve okunaklı sığdır;
  // daha fazlaysa sayfa başına 22 üye olarak böl.
  const isCompactMembers = allMembers.length > 14;
  const membersPerPage = allMembers.length <= 24 ? Math.max(allMembers.length, 1) : 22;
  const memberChunks = chunkArray(allMembers, membersPerPage);
  const rideChunks = paginateRidesSmart(allYearRides, resolveParticipantName);

  // Misafirler + Ziyaretlerimiz birleşik listesi (Kulüp içi raporda)
  const allBridgeRecords = [
    ...(yearGuests || []).map(g => ({ ...g, _dirLabel: 'Bize Gelen' })),
    ...(yearOutgoingVisits || []).map(g => ({ ...g, _dirLabel: 'Ziyaretimiz' })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const hasSeparateGuestPages = !isGeneral && allBridgeRecords.length >= 5;
  const guestPages = hasSeparateGuestPages ? paginateGuestsSmart(allBridgeRecords, 820) : [];

  const totalPages = isGeneral
    ? 1 + memberChunks.length + 1
    : 1 + memberChunks.length + 1 + rideChunks.length + guestPages.length + 1;
  const docNumber = isGeneral ? `TRCC-MLT-${selectedYear}-GNL` : `TRCC-MLT-${selectedYear}-KLP`;

  const totalLitres =
    stats.totalLitres ||
    stats.estimatedLitres ||
    Math.round(((stats.totalRideKm || 0) / 100) * 4.5);
  const totalFuelCost =
    stats.totalFuelCost ||
    stats.estimatedFuelCost ||
    Math.round(totalLitres * 43.5);
  const avgFuelPerRide =
    stats.totalRidesCount > 0 ? Math.round(totalLitres / stats.totalRidesCount) : 0;
  const avgCostPerRide =
    stats.totalRidesCount > 0 ? Math.round(totalFuelCost / stats.totalRidesCount) : 0;

  const motmList = (hallOfFame.motmChronology || []).slice(0, 12);

  let runningPageIndex = 1;
  let runningRideIndex = 1;
  let runningGuestIndex = 1;

  return (
    <div
      id="pdf-export-container"
      style={{
        width: '794px',
        backgroundColor: '#ffffff',
        color: '#111111',
      }}
    >
      {/* ═════════════════════════════════════════════════════════════════════
          SAYFA 1 — BÖLÜM 1: KULÜP GENEL ÖZETİ & YÖNETİM KURULU
      ═════════════════════════════════════════════════════════════════════ */}
      <div className="pdf-page-sheet" style={PAGE_STYLE}>
        <div>
          <PDFPageHeader
            selectedYear={selectedYear}
            reportDate={reportDate}
            docNumber={docNumber}
            isGeneral={isGeneral}
          />

          <div style={SECTION_TITLE_STYLE}>
            BÖLÜM 1: {selectedYear} YILI KULÜP GENEL ÖZETİ VE YÖNETİM KURULU
          </div>

          {/* Rapor Künye Bandı */}
          <div
            style={{
              border: '1px solid #cccccc',
              backgroundColor: '#fafafa',
              padding: '8px 12px',
              marginBottom: '14px',
              fontSize: '10px',
              color: '#222222',
              textAlign: 'center',
            }}
          >
            <strong>Rapor Kapsamı:</strong> 01.01.{selectedYear} – 31.12.{selectedYear}
            &nbsp;&nbsp;|&nbsp;&nbsp;
            <strong>Düzenleyen:</strong> {currentUser?.nick || 'Yönetim Kurulu'}
            &nbsp;&nbsp;|&nbsp;&nbsp;
            <strong>Toplam Sezon Sürüşü:</strong>{' '}
            {(stats.totalRideKm || 0).toLocaleString('tr-TR')} KM
          </div>

          {/* 1.1 Genel Faaliyet ve Kadro Göstergeleri */}
          <div style={SUB_TITLE_STYLE}>1.1 KULÜP GENEL KARNESİ</div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '16px',
              tableLayout: 'fixed',
            }}
          >
            <tbody>
              <tr>
                {[
                  {
                    label: 'TOPLAM SÜRÜŞ MESAFESİ',
                    value: `${(stats.totalRideKm || 0).toLocaleString('tr-TR')} KM`,
                    sub: `${stats.totalRidesCount || 0} Resmi Sürüş`,
                  },
                  {
                    label: 'KULÜP KADRO DURUMU',
                    value: `${stats.activeMembersCount || activeMembersCount || 0} Aktif`,
                    sub: `${suspendedMembersCount} Askıda • ${archivedMembersCount} Arşiv`,
                  },
                  {
                    label: 'TAHMİNİ SEZON YAKITI',
                    value: `${totalLitres.toLocaleString('tr-TR')} L`,
                    sub: `${totalFuelCost.toLocaleString('tr-TR')} TL`,
                  },
                  {
                    label: 'MİSAFİR & ETKİNLİK',
                    value: `${selectedYear === '2026' ? Math.max(incomingCitiesCount, stats.totalGuestsCount || 0) : (stats.totalGuestsCount || 0)} Misafir`,
                    sub: `${incomingCitiesCount} Gelen • ${outgoingChaptersCount} Ziyaret • ${yearEventsCount} Etkinlik`,
                  },
                ].map((box, idx) => (
                  <td
                    key={idx}
                    style={{
                      width: '25%',
                      border: '1.5px solid #222222',
                      padding: '12px 6px',
                      textAlign: 'center',
                      verticalAlign: 'middle',
                      backgroundColor: idx === 0 ? '#f4f4f4' : '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '8.5px',
                        fontWeight: 700,
                        color: '#555555',
                        letterSpacing: '0.03em',
                      }}
                    >
                      {box.label}
                    </div>
                    <div
                      style={{
                        fontSize: '17px',
                        fontWeight: 800,
                        color: '#000000',
                        marginTop: '4px',
                        marginBottom: '3px',
                      }}
                    >
                      {box.value}
                    </div>
                    <div style={{ fontSize: '9px', color: '#444444' }}>{box.sub}</div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>

          {/* 1.2 Sezon Yakıt ve Sürüş Ortalamaları */}
          <div style={{ ...SUB_TITLE_STYLE, marginTop: '22px' }}>
            1.2 SEZON SÜRÜŞ VE YAKIT ORTALAMALARI
          </div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '16px',
              tableLayout: 'fixed',
            }}
          >
            <thead>
              <tr>
                <th style={{ ...TH_STYLE, textAlign: 'center' }}>Üye Başı Ort. Mesafe</th>
                <th style={{ ...TH_STYLE, textAlign: 'center' }}>Sürüş Başı Ort. Mesafe</th>
                <th style={{ ...TH_STYLE, textAlign: 'center' }}>Sürüş Başı Ort. Yakıt</th>
                <th style={{ ...TH_STYLE, textAlign: 'center' }}>Sürüş Başı Ort. Maliyet</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 800 }}>
                  {avgKmPerMember.toLocaleString('tr-TR')} KM
                </td>
                <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 800 }}>
                  {avgKmPerRide.toLocaleString('tr-TR')} KM
                </td>
                <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700 }}>
                  {avgFuelPerRide.toLocaleString('tr-TR')} Litre
                </td>
                <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700 }}>
                  {avgCostPerRide.toLocaleString('tr-TR')} TL
                </td>
              </tr>
            </tbody>
          </table>

          {/* 1.3 Yönetim Kurulu Kadrosu */}
          <div style={{ ...SUB_TITLE_STYLE, marginTop: '22px' }}>
            1.3 TRCC MALATYA YÖNETİM KURULU KADROSU
          </div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
            }}
          >
            <thead>
              <tr>
                <th style={{ ...TH_STYLE, width: '32px', textAlign: 'center' }}>#</th>
                <th style={{ ...TH_STYLE, width: '145px' }}>Görev / Unvan</th>
                <th style={{ ...TH_STYLE, width: '130px' }}>Nick</th>
                <th style={{ ...TH_STYLE, width: '185px' }}>Ad Soyad</th>
                <th style={{ ...TH_STYLE, width: '135px' }}>Motosiklet</th>
                <th style={{ ...TH_STYLE, width: '95px', textAlign: 'right' }}>Yıllık KM</th>
              </tr>
            </thead>
            <tbody>
              {(boardMembers || []).length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ ...TD_STYLE, textAlign: 'center', color: '#666666' }}>
                    Yönetim kurulu kaydı bulunmamaktadır.
                  </td>
                </tr>
              ) : (
                (boardMembers || []).slice(0, 7).map((bm, idx) => {
                  const bikeText = bm.bike?.brand
                    ? `${bm.bike.brand} ${bm.bike.model || ''}`.trim()
                    : '—';
                  const matchedStats = allMembers.find(
                    (m) =>
                      (bm.id && String(m.id) === String(bm.id)) ||
                      (bm.nick && m.nick && m.nick.toLowerCase() === bm.nick.toLowerCase())
                  );
                  const bmKm = matchedStats?.totalKm ?? bm.totalKm ?? 0;
                  return (
                    <tr
                      key={bm.id || bm.nick || idx}
                      style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}
                    >
                      <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700 }}>
                        {idx + 1}
                      </td>
                      <td style={{ ...TD_STYLE, fontWeight: 700 }}>{bm.role || 'Yönetim'}</td>
                      <td style={{ ...TD_STYLE, fontWeight: 800 }}>{bm.nick || '—'}</td>
                      <td style={TD_STYLE}>{bm.name || '—'}</td>
                      <td style={{ ...TD_STYLE, fontSize: '9.2px', color: '#333333' }}>
                        {bikeText}
                      </td>
                      <td style={{ ...TD_STYLE, textAlign: 'right', fontWeight: 800, whiteSpace: 'nowrap' }}>
                        {Number(bmKm).toLocaleString('tr-TR')} KM
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <PDFPageFooter
          pageIndex={runningPageIndex++}
          totalPages={totalPages}
          selectedYear={selectedYear}
          isGeneral={isGeneral}
        />
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          BÖLÜM 2 — DETAYLI ÜYE KÜTÜĞÜ & PERFORMANS TABLOSU (EN ÖNCELİKLİ)
      ═════════════════════════════════════════════════════════════════════ */}
      {memberChunks.map((chunk, chunkIdx) => {
        const isFirstMemberPage = chunkIdx === 0;
        const pageNumber = runningPageIndex++;

        return (
          <div key={`member-page-${chunkIdx}`} className="pdf-page-sheet" style={PAGE_STYLE}>
            <div>
              <PDFPageHeader
                selectedYear={selectedYear}
                reportDate={reportDate}
                docNumber={docNumber}
              />

              <div style={SECTION_TITLE_STYLE}>
                BÖLÜM 2: KULÜP ÜYE KÜTÜĞÜ, KATILIŞ BİLGİLERİ VE YILLIK PERFORMANS
                {memberChunks.length > 1
                  ? ` (SAYFA ${chunkIdx + 1} / ${memberChunks.length})`
                  : ''}
              </div>

              {isFirstMemberPage && (
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    marginBottom: '10px',
                    tableLayout: 'fixed',
                  }}
                >
                  <tbody>
                    <tr>
                      <td style={{ ...TD_STYLE, backgroundColor: '#fafafa', textAlign: 'center' }}>
                        <div style={{ fontSize: '8.5px', color: '#555555', fontWeight: 700 }}>
                          TOPLAM KADRO
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 800 }}>
                          {totalMembersCount} Üye
                        </div>
                      </td>
                      <td style={{ ...TD_STYLE, backgroundColor: '#fafafa', textAlign: 'center' }}>
                        <div style={{ fontSize: '8.5px', color: '#555555', fontWeight: 700 }}>
                          AKTİF / ASKIDA
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 800 }}>
                          {activeMembersCount} / {suspendedMembersCount}
                        </div>
                      </td>
                      <td style={{ ...TD_STYLE, backgroundColor: '#fafafa', textAlign: 'center' }}>
                        <div style={{ fontSize: '8.5px', color: '#555555', fontWeight: 700 }}>
                          KADRO TOPLAM KM
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 800 }}>
                          {totalAllMembersKm.toLocaleString('tr-TR')} KM
                        </div>
                      </td>
                      <td style={{ ...TD_STYLE, backgroundColor: '#fafafa', textAlign: 'center' }}>
                        <div style={{ fontSize: '8.5px', color: '#555555', fontWeight: 700 }}>
                          ÜYE BAŞI ORTALAMA
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 800 }}>
                          {avgKmPerMember.toLocaleString('tr-TR')} KM
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}

              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ ...TH_STYLE, width: '26px', textAlign: 'center', padding: '6px 4px' }}>#</th>
                    <th style={{ ...TH_STYLE, width: '154px' }}>Üye Bilgisi</th>
                    <th style={{ ...TH_STYLE, width: '164px' }}>Görev & Katılış Bilgisi</th>
                    <th style={{ ...TH_STYLE, width: '134px' }}>Motosiklet</th>
                    <th style={{ ...TH_STYLE, width: '78px', textAlign: 'right' }}>Yıllık KM</th>
                    <th style={{ ...TH_STYLE, width: '54px', textAlign: 'center' }}>Sürüş</th>
                    <th style={{ ...TH_STYLE, width: '64px', textAlign: 'right' }}>Yakıt</th>
                    <th style={{ ...TH_STYLE, width: '48px', textAlign: 'center' }}>Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {chunk.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ ...TD_STYLE, textAlign: 'center', color: '#666666' }}>
                        Kayıtlı üye bulunmamaktadır.
                      </td>
                    </tr>
                  ) : (
                    chunk.map((m, mIdx) => {
                      const absoluteIndex = chunkIdx * membersPerPage + mIdx + 1;
                      const milestones = formatMemberMilestones(m);
                      const bikeMain = m.bike?.brand
                        ? `${m.bike.brand} ${m.bike.model || ''}`.trim()
                        : '—';
                      const bikePlate = m.bike?.plate ? m.bike.plate.toUpperCase() : '';
                      const cellPad = isCompactMembers ? '3px 5px' : '5px 6px';

                      return (
                        <tr
                          key={m.id || m.docId || mIdx}
                          style={{
                            backgroundColor: mIdx % 2 === 0 ? '#ffffff' : '#f9f9f9',
                            height: isCompactMembers ? '33px' : '48px',
                          }}
                        >
                          <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700, fontSize: isCompactMembers ? '8.5px' : '9.5px', padding: isCompactMembers ? '3px 3px' : '5px 4px' }}>
                            {absoluteIndex}
                          </td>
                          <td style={{ ...TD_STYLE, padding: cellPad }}>
                            <div style={{ fontWeight: 800, color: '#000000', fontSize: isCompactMembers ? '9.2px' : '10.2px', lineHeight: 1.15 }}>
                              {m.nick || 'İsimsiz'}
                            </div>
                            {m.name && (
                              <div style={{ fontSize: isCompactMembers ? '7.8px' : '8.6px', color: '#444444', marginTop: '1px', lineHeight: 1.15 }}>
                                {m.name}
                              </div>
                            )}
                          </td>
                          <td style={{ ...TD_STYLE, padding: cellPad, lineHeight: 1.18 }}>
                            <div style={{ fontWeight: 700, fontSize: isCompactMembers ? '8.4px' : '9px', color: '#111111' }}>
                              {m.role || 'Üye'}
                              {m.extraDuties ? (
                                <span style={{ fontWeight: 400, color: '#444444' }}> • {m.extraDuties}</span>
                              ) : null}
                            </div>
                            {milestones && (
                              <div style={{ fontSize: isCompactMembers ? '7.4px' : '8px', color: '#555555', marginTop: '1px' }}>
                                {milestones}
                              </div>
                            )}
                          </td>
                          <td style={{ ...TD_STYLE, padding: cellPad, lineHeight: 1.18 }}>
                            <div style={{ fontSize: isCompactMembers ? '8.2px' : '8.8px', fontWeight: 600, color: '#111111' }}>
                              {bikeMain}
                            </div>
                            {bikePlate && (
                              <div style={{ fontSize: isCompactMembers ? '7.4px' : '8px', color: '#555555', marginTop: '1px' }}>
                                {bikePlate}
                              </div>
                            )}
                          </td>
                          <td style={{ ...TD_STYLE, textAlign: 'right', fontWeight: 800, fontSize: isCompactMembers ? '9px' : '9.8px', padding: cellPad, whiteSpace: 'nowrap' }}>
                            {(m.totalKm || 0).toLocaleString('tr-TR')} KM
                          </td>
                          <td style={{ ...TD_STYLE, textAlign: 'center', fontSize: isCompactMembers ? '8.5px' : '9px', fontWeight: 700, padding: cellPad }}>
                            {m.ridesCount || 0}
                          </td>
                          <td style={{ ...TD_STYLE, textAlign: 'right', fontSize: isCompactMembers ? '8px' : '8.6px', lineHeight: 1.2, padding: cellPad, whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: 600 }}>
                              {(m.estimatedLitres || 0).toLocaleString('tr-TR')} L
                            </div>
                            <div style={{ fontSize: isCompactMembers ? '7.3px' : '7.8px', color: '#555555' }}>
                              {(m.estimatedFuelCost || 0).toLocaleString('tr-TR')} TL
                            </div>
                          </td>
                          <td
                            style={{
                              ...TD_STYLE,
                              textAlign: 'center',
                              fontSize: isCompactMembers ? '8px' : '8.6px',
                              fontWeight: 700,
                              padding: isCompactMembers ? '3px 3px' : '5px 4px',
                            }}
                          >
                            {m.status || 'Aktif'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PDFPageFooter
              pageIndex={pageNumber}
              totalPages={totalPages}
              selectedYear={selectedYear}
              isGeneral={isGeneral}
            />
          </div>
        );
      })}

      {/* ═════════════════════════════════════════════════════════════════════
          BÖLÜM 3 — YILIN ŞAMPİYONLARI, KM LİDERLERİ & ONUR KÜRSÜSÜ
      ═════════════════════════════════════════════════════════════════════ */}
      <div className="pdf-page-sheet" style={PAGE_STYLE}>
        <div>
          <PDFPageHeader
            selectedYear={selectedYear}
            reportDate={reportDate}
            docNumber={docNumber}
            isGeneral={isGeneral}
          />

          <div style={SECTION_TITLE_STYLE}>
            BÖLÜM 3: {selectedYear} YILI SÜRÜŞ ŞAMPİYONLARI VE ONUR KÜRSÜSÜ
          </div>

          {/* 3.1 Yılın KM Şampiyonları (Top 5) */}
          <div style={SUB_TITLE_STYLE}>3.1 YILIN KM ŞAMPİYONLARI (İLK 5 SÜVARİ)</div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '10px',
              tableLayout: 'fixed',
            }}
          >
            <thead>
              <tr>
                <th style={{ ...TH_STYLE, width: '50px', textAlign: 'center' }}>Derece</th>
                <th style={{ ...TH_STYLE, width: '165px' }}>Nick</th>
                <th style={{ ...TH_STYLE, width: '215px' }}>Ad Soyad</th>
                <th style={{ ...TH_STYLE, width: '170px' }}>Görev / Rol</th>
                <th style={{ ...TH_STYLE, width: '122px', textAlign: 'right' }}>Yıllık KM</th>
              </tr>
            </thead>
            <tbody>
              {(hallOfFame.topKmUsers || []).length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ ...TD_STYLE, textAlign: 'center', color: '#666666' }}>
                    Bu döneme ait KM liderlik kaydı bulunmamaktadır.
                  </td>
                </tr>
              ) : (
                (hallOfFame.topKmUsers || []).slice(0, 5).map((u, pos) => (
                  <tr
                    key={u.id || pos}
                    style={{ backgroundColor: pos % 2 === 0 ? '#ffffff' : '#fafafa' }}
                  >
                    <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 800 }}>
                      {pos + 1}.
                    </td>
                    <td style={{ ...TD_STYLE, fontWeight: 800 }}>{u.nick || '—'}</td>
                    <td style={TD_STYLE}>{u.name || '—'}</td>
                    <td style={TD_STYLE}>{u.role || '—'}</td>
                    <td style={{ ...TD_STYLE, textAlign: 'right', fontWeight: 800 }}>
                      {(u.km || u.totalKm || 0).toLocaleString('tr-TR')} KM
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Özel Unvanlar */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '16px',
              tableLayout: 'fixed',
            }}
          >
            <tbody>
              <tr>
                <td
                  style={{
                    width: '50%',
                    border: '1px solid #bbbbbb',
                    backgroundColor: '#fafafa',
                    padding: '9px 10px',
                    textAlign: 'center',
                    verticalAlign: 'middle',
                  }}
                >
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#555555' }}>
                    {hallOfFame.nightRider?.isGeneralRides
                      ? 'EN AKTİF SÜRÜŞ KATILIMCISI'
                      : 'GECE KARTALI (GECE SÜRÜŞÜ LİDERİ)'}
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#000000', marginTop: '2px' }}>
                    {hallOfFame.nightRider?.nick || 'Kayıt Bulunmuyor'}
                  </div>
                  <div style={{ fontSize: '9.5px', color: '#444444', marginTop: '1px' }}>
                    {hallOfFame.nightRider?.count || 0}{' '}
                    {hallOfFame.nightRider?.isGeneralRides ? 'Sürüş Katılımı' : 'Gece Sürüşü'}
                  </div>
                </td>
                <td
                  style={{
                    width: '50%',
                    border: '1px solid #bbbbbb',
                    backgroundColor: '#fafafa',
                    padding: '9px 10px',
                    textAlign: 'center',
                    verticalAlign: 'middle',
                  }}
                >
                  <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#555555' }}>
                    YOL KURDU (TEK SEFERDE EN UZUN SÜRÜŞ)
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#000000', marginTop: '2px' }}>
                    {hallOfFame.ironButt?.nick || 'Kayıt Bulunmuyor'}
                  </div>
                  <div style={{ fontSize: '9.5px', color: '#444444', marginTop: '1px' }}>
                    {(hallOfFame.ironButt?.km || 0).toLocaleString('tr-TR')} KM Tek Sefer
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          {/* 3.2 Ayın Üyesi Kronolojisi (Sadece Kulüp İçi Raporda) */}
          {!isGeneral && (
            <>
              <div style={{ ...SUB_TITLE_STYLE, marginTop: '24px' }}>
                3.2 {selectedYear} YILI AYIN ÜYESİ SEÇİM KRONOLOJİSİ ({motmList.length} Kayıt)
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ ...TH_STYLE, width: '32px', textAlign: 'center' }}>#</th>
                    <th style={{ ...TH_STYLE, width: '78px', textAlign: 'center' }}>Tarih</th>
                    <th style={{ ...TH_STYLE, width: '200px' }}>Seçilen Üye / Başlık</th>
                    <th style={{ ...TH_STYLE, width: '412px' }}>Seçim Gerekçesi</th>
                  </tr>
                </thead>
                <tbody>
                  {motmList.length === 0 ? (
                    <tr>
                      <td colSpan={4} style={{ ...TD_STYLE, textAlign: 'center', color: '#666666' }}>
                        {selectedYear} dönemine ait Ayın Üyesi kaydı bulunmamaktadır.
                      </td>
                    </tr>
                  ) : (
                    motmList.map((item, idx) => {
                      const cleanTitle = (item.title || '').replace(/🏆/g, '').trim();
                      const cleanDesc = (item.desc || '').replace(/\n+/g, ' ').trim();
                      const shortDesc =
                        cleanDesc.length > 135 ? `${cleanDesc.substring(0, 132)}...` : cleanDesc;
                      return (
                        <tr
                          key={idx}
                          style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f9f9f9' }}
                        >
                          <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700, fontSize: '9px' }}>
                            {idx + 1}
                          </td>
                          <td style={{ ...TD_STYLE, textAlign: 'center', fontSize: '9px', whiteSpace: 'nowrap' }}>
                            {formatTrDate(item.date) || '—'}
                          </td>
                          <td style={{ ...TD_STYLE, fontWeight: 700, fontSize: '9.5px' }}>
                            {cleanTitle || 'Ayın Üyesi'}
                          </td>
                          <td style={{ ...TD_STYLE, fontSize: '8.8px', color: '#333333', lineHeight: 1.28 }}>
                            {shortDesc || '—'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* Genel Rapor En Sonda: Kardeşlik Köprüsü Özeti + Yönetim Kurulu Onay & İmza */}
          {isGeneral && (
            <>
              <div style={{ marginTop: '24px' }}>
                <div style={SUB_TITLE_STYLE}>
                  3.2 KARDEŞLİK KÖPRÜSÜ (ZİYARET VE MİSAFİR İSTATİSTİKLERİ)
                </div>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                  }}
                >
                  <tbody>
                    <tr>
                      <td
                        style={{
                          width: '50%',
                          border: '1.5px solid #222222',
                          backgroundColor: '#fafafa',
                          padding: '12px 12px',
                          textAlign: 'center',
                          verticalAlign: 'middle',
                        }}
                      >
                        <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#555555', letterSpacing: '0.03em' }}>
                          ZİYARETİMİZE GELEN İL / İLÇE / KULÜP SAYISI
                        </div>
                        <div style={{ fontSize: '19px', fontWeight: 800, color: '#000000', marginTop: '4px' }}>
                          {incomingCitiesCount} İl / İlçe / Kulüp
                        </div>
                        <div style={{ fontSize: '9px', color: '#444444', marginTop: '2px' }}>
                          Malatya'mızda ağırlanan dost kulüp ve misafir teşkilatlar
                        </div>
                      </td>
                      <td
                        style={{
                          width: '50%',
                          border: '1.5px solid #222222',
                          backgroundColor: '#ffffff',
                          padding: '12px 12px',
                          textAlign: 'center',
                          verticalAlign: 'middle',
                        }}
                      >
                        <div style={{ fontSize: '8.5px', fontWeight: 700, color: '#555555', letterSpacing: '0.03em' }}>
                          BİZİM ZİYARET ETTİKLERİMİZ (BAŞKANLIK & TEMSİLCİLİK)
                        </div>
                        <div style={{ fontSize: '19px', fontWeight: 800, color: '#000000', marginTop: '4px' }}>
                          {outgoingChaptersCount} Başkanlık ve Temsilcilik
                        </div>
                        <div style={{ fontSize: '9px', color: '#444444', marginTop: '2px' }}>
                          En az 1 kez resmi ziyaret gerçekleştirildi
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Yönetim Kurulu Onay & İmza Bloğu (Genel Rapor Sonu) */}
              <div style={{ marginTop: '26px' }}>
                <div style={SUB_TITLE_STYLE}>TRCC MALATYA YÖNETİM KURULU ONAY VE İMZA</div>
                <p style={{ fontSize: '9.2px', color: '#333333', marginBottom: '10px', textAlign: 'center' }}>
                  İşbu {selectedYear} Yılı Resmi Genel Faaliyet, Üye Kütüğü ve Performans Raporu, TRCC
                  Malatya Motosiklet Kulübü sistem kayıtlarına dayanılarak hazırlanmış olup Yönetim
                  Kurulu tarafından incelenerek onaylanmıştır.
                </p>

                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                  }}
                >
                  <tbody>
                    <tr>
                      {(boardMembers || []).slice(0, 5).map((bm, idx) => (
                        <td
                          key={bm.id || bm.nick || idx}
                          style={{
                            border: '1px solid #bbbbbb',
                            padding: '8px 6px',
                            textAlign: 'center',
                            verticalAlign: 'top',
                            backgroundColor: '#ffffff',
                          }}
                        >
                          <div
                            style={{
                              fontSize: '8.5px',
                              fontWeight: 700,
                              color: '#444444',
                              textTransform: 'uppercase',
                            }}
                          >
                            {bm.role || 'Yönetim'}
                          </div>
                          <div
                            style={{
                              fontSize: '10px',
                              fontWeight: 800,
                              color: '#000000',
                              marginTop: '3px',
                            }}
                          >
                            {bm.nick}
                          </div>
                          <div style={{ fontSize: '8.5px', color: '#444444', marginTop: '1px' }}>
                            {bm.name || ''}
                          </div>
                          <div
                            style={{
                              marginTop: '26px',
                              borderTop: '1px dotted #666666',
                              paddingTop: '3px',
                              fontSize: '8px',
                              color: '#666666',
                            }}
                          >
                            İmza / Onay
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        <PDFPageFooter
          pageIndex={runningPageIndex++}
          totalPages={totalPages}
          selectedYear={selectedYear}
          isGeneral={isGeneral}
        />
      </div>

      {/* ═════════════════════════════════════════════════════════════════════
          BÖLÜM 4 — RESMİ SÜRÜŞLER (SADECE KULÜP İÇİ RAPORDA)
      ═════════════════════════════════════════════════════════════════════ */}
      {!isGeneral && rideChunks.map((chunk, chunkIdx) => {
        const isFirstRidePage = chunkIdx === 0;
        const pageNumber = runningPageIndex++;

        return (
          <div key={`ride-page-${chunkIdx}`} className="pdf-page-sheet" style={PAGE_STYLE}>
            <div>
              <PDFPageHeader
                selectedYear={selectedYear}
                reportDate={reportDate}
                docNumber={docNumber}
              />

              <div style={SECTION_TITLE_STYLE}>
                BÖLÜM 4: {selectedYear} YILI RESMİ SÜRÜŞLERİ VE KATILIM KAYITLARI
                {rideChunks.length > 1
                  ? ` (SAYFA ${chunkIdx + 1} / ${rideChunks.length})`
                  : ''}
              </div>

              {isFirstRidePage && (
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    marginBottom: '10px',
                    tableLayout: 'fixed',
                  }}
                >
                  <tbody>
                    <tr>
                      <td style={{ ...TD_STYLE, backgroundColor: '#fafafa', textAlign: 'center' }}>
                        <div style={{ fontSize: '8.5px', color: '#555555', fontWeight: 700 }}>
                          RESMİ SÜRÜŞ SAYISI
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 800 }}>
                          {allYearRides.length} Sürüş
                        </div>
                      </td>
                      <td style={{ ...TD_STYLE, backgroundColor: '#fafafa', textAlign: 'center' }}>
                        <div style={{ fontSize: '8.5px', color: '#555555', fontWeight: 700 }}>
                          TOPLAM ROTA MESAFESİ
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 800 }}>
                          {totalYearRouteKm.toLocaleString('tr-TR')} KM
                        </div>
                      </td>
                      <td style={{ ...TD_STYLE, backgroundColor: '#fafafa', textAlign: 'center' }}>
                        <div style={{ fontSize: '8.5px', color: '#555555', fontWeight: 700 }}>
                          ORT. SÜRÜŞ / TOPLAM KATILIMCI
                        </div>
                        <div style={{ fontSize: '13px', fontWeight: 800 }}>
                          {avgKmPerRide.toLocaleString('tr-TR')} KM • {totalParticipantRidersCount}{' '}
                          Kişi
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}

              {chunk.length === 0 ? (
                <div
                  style={{
                    border: '1px solid #cccccc',
                    padding: '24px',
                    textAlign: 'center',
                    color: '#555555',
                    fontSize: '11px',
                  }}
                >
                  {selectedYear} dönemine ait resmi sürüş kaydı bulunmamaktadır.
                </div>
              ) : (
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    tableLayout: 'fixed',
                  }}
                >
                  <thead>
                    <tr>
                      <th style={{ ...TH_STYLE, width: '26px', textAlign: 'center', padding: '5px 4px' }}>#</th>
                      <th style={{ ...TH_STYLE, width: '68px', textAlign: 'center', padding: '5px 5px' }}>Tarih</th>
                      <th style={{ ...TH_STYLE, width: '154px', padding: '5px 5px' }}>Sürüş / Rota</th>
                      <th style={{ ...TH_STYLE, width: '68px', textAlign: 'right', padding: '5px 5px' }}>Mesafe</th>
                      <th style={{ ...TH_STYLE, width: '34px', textAlign: 'center', padding: '5px 4px' }}>Kişi</th>
                      <th style={{ ...TH_STYLE, width: '372px', padding: '5px 6px' }}>Katılımcılar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chunk.map((ride, rIdx) => {
                      const absoluteIdx = runningRideIndex++;
                      const participantNames = Array.isArray(ride.participants)
                        ? ride.participants.map(resolveParticipantName).filter(Boolean)
                        : [];

                      return (
                        <tr
                          key={ride.id || ride.docId || rIdx}
                          style={{
                            backgroundColor: rIdx % 2 === 0 ? '#ffffff' : '#f9f9f9',
                          }}
                        >
                          <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700, fontSize: '9px', padding: '4.5px 4px' }}>
                            {absoluteIdx}
                          </td>
                          <td style={{ ...TD_STYLE, textAlign: 'center', fontSize: '8.8px', padding: '4.5px 5px', whiteSpace: 'nowrap' }}>
                            {formatTrDate(ride.date) || '—'}
                          </td>
                          <td style={{ ...TD_STYLE, padding: '4.5px 5px', fontSize: '9.5px', lineHeight: 1.25 }}>
                            <div style={{ fontWeight: 700, color: '#000000' }}>
                              {ride.title || 'Kulüp Sürüşü'}
                            </div>
                            {ride.route && (
                              <div style={{ fontSize: '8.4px', color: '#555555', marginTop: '1px' }}>
                                {ride.route}
                              </div>
                            )}
                          </td>
                          <td style={{ ...TD_STYLE, textAlign: 'right', fontWeight: 800, fontSize: '9px', padding: '4.5px 5px', whiteSpace: 'nowrap' }}>
                            {parseInt(ride.km, 10)
                              ? `${parseInt(ride.km, 10).toLocaleString('tr-TR')} KM`
                              : '0 KM'}
                          </td>
                          <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700, fontSize: '9px', padding: '4.5px 4px' }}>
                            {participantNames.length}
                          </td>
                          <td style={{ ...TD_STYLE, fontSize: '8.5px', color: '#222222', lineHeight: 1.28, padding: '4.5px 6px' }}>
                            {participantNames.length > 0 ? participantNames.join(', ') : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <PDFPageFooter
              pageIndex={pageNumber}
              totalPages={totalPages}
              selectedYear={selectedYear}
              isGeneral={isGeneral}
            />
          </div>
        );
      })}

      {/* ═════════════════════════════════════════════════════════════════════
          OPSİYONEL AYRI KARDEŞLİK KÖPRÜSÜ SAYFALARI (SADECE KULÜP İÇİ RAPORDA)
      ═════════════════════════════════════════════════════════════════════ */}
      {!isGeneral && guestPages.map((gChunk, gIdx) => {
        const pageNumber = runningPageIndex++;
        return (
          <div key={`guest-page-${gIdx}`} className="pdf-page-sheet" style={PAGE_STYLE}>
            <div>
              <PDFPageHeader
                selectedYear={selectedYear}
                reportDate={reportDate}
                docNumber={docNumber}
              />

              <div style={SECTION_TITLE_STYLE}>
                BÖLÜM 5: KARDEŞLİK KÖPRÜSÜ (MİSAFİRLER & ZİYARETLERİMİZ)
                {guestPages.length > 1 ? ` (SAYFA ${gIdx + 1} / ${guestPages.length})` : ''}
              </div>

              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ ...TH_STYLE, width: '28px', textAlign: 'center' }}>#</th>
                    <th style={{ ...TH_STYLE, width: '74px', textAlign: 'center' }}>Tarih</th>
                    <th style={{ ...TH_STYLE, width: '165px' }}>Geldikleri Yer / Kulüp</th>
                    <th style={{ ...TH_STYLE, width: '44px', textAlign: 'center' }}>Kişi</th>
                    <th style={{ ...TH_STYLE, width: '411px' }}>Misafir İsimleri & Not</th>
                  </tr>
                </thead>
                <tbody>
                  {gChunk.map((g, idx) => {
                    const absoluteIdx = runningGuestIndex++;
                    return (
                      <tr
                        key={g.id || g.docId || idx}
                        style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f9f9f9' }}
                      >
                        <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700, fontSize: '9px' }}>
                          {absoluteIdx}
                        </td>
                        <td style={{ ...TD_STYLE, textAlign: 'center', fontSize: '8.8px', whiteSpace: 'nowrap' }}>
                          {formatTrDate(g.date) || '—'}
                        </td>
                        <td style={{ ...TD_STYLE, fontWeight: 700, fontSize: '9.5px' }}>
                          {g.location || '—'}
                        </td>
                        <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 800, fontSize: '9.5px' }}>
                          {g.guestCount || 1}
                        </td>
                        <td style={{ ...TD_STYLE, fontSize: '8.8px', color: '#222222', lineHeight: 1.28 }}>
                          <div>{g.guestNames || '—'}</div>
                          {g.note && (
                            <div style={{ fontSize: '8.2px', color: '#555555', marginTop: '2px', fontStyle: 'italic' }}>
                              Not: {g.note}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <PDFPageFooter
              pageIndex={pageNumber}
              totalPages={totalPages}
              selectedYear={selectedYear}
              isGeneral={isGeneral}
            />
          </div>
        );
      })}

      {/* ═════════════════════════════════════════════════════════════════════
          SON SAYFA — 12 AYLIK FAALİYET DÖKÜMÜ & ONAY İMZA (SADECE KULÜP İÇİ RAPORDA)
      ═════════════════════════════════════════════════════════════════════ */}
      {!isGeneral && (
      <div className="pdf-page-sheet" style={PAGE_STYLE}>
        <div>
          <PDFPageHeader
            selectedYear={selectedYear}
            reportDate={reportDate}
            docNumber={docNumber}
            isGeneral={isGeneral}
          />

          <div style={SECTION_TITLE_STYLE}>
            BÖLÜM {hasSeparateGuestPages ? '6' : '5'}: AYLIK FAALİYET DÖKÜMÜ VE YÖNETİM KURULU ONAYI
          </div>

          {/* Aylık Faaliyet Tablosu */}
          <div style={SUB_TITLE_STYLE}>12 AYLIK FAALİYET VE YAKIT DÖKÜMÜ</div>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              marginBottom: '14px',
              tableLayout: 'fixed',
            }}
          >
            <thead>
              <tr>
                <th style={{ ...TH_STYLE, width: '110px' }}>Ay</th>
                <th style={{ ...TH_STYLE, width: '95px', textAlign: 'center' }}>Sürüş Sayısı</th>
                <th style={{ ...TH_STYLE, width: '130px', textAlign: 'right' }}>Toplam KM</th>
                <th style={{ ...TH_STYLE, width: '105px', textAlign: 'center' }}>Misafir</th>
                <th style={{ ...TH_STYLE, width: '135px', textAlign: 'right' }}>Tahmini Yakıt</th>
                <th style={{ ...TH_STYLE, width: '147px', textAlign: 'right' }}>
                  Tahmini Maliyet
                </th>
              </tr>
            </thead>
            <tbody>
              {MONTH_NAMES.map((mName, idx) => {
                const mKm = trends.monthlyKmTrend?.[idx] || 0;
                const mRides = trends.monthlyRidesTrend?.[idx] || 0;
                const mGuests = trends.monthlyGuestsTrend?.[idx] || 0;
                const mLitres =
                  trends.monthlyFuelLitres?.[idx] ?? Math.round((mKm / 100) * 4.5);
                const mCost = trends.monthlyFuelCosts?.[idx] ?? Math.round(mLitres * 43.5);

                return (
                  <tr key={mName} style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#fafafa' }}>
                    <td style={{ ...TD_STYLE, fontWeight: 700, padding: '4.5px 6px' }}>{mName}</td>
                    <td style={{ ...TD_STYLE, textAlign: 'center', padding: '4.5px 6px' }}>
                      {mRides}
                    </td>
                    <td
                      style={{
                        ...TD_STYLE,
                        textAlign: 'right',
                        fontWeight: mKm > 0 ? 700 : 400,
                        padding: '4.5px 6px',
                      }}
                    >
                      {mKm.toLocaleString('tr-TR')} KM
                    </td>
                    <td style={{ ...TD_STYLE, textAlign: 'center', padding: '4.5px 6px' }}>
                      {mGuests}
                    </td>
                    <td style={{ ...TD_STYLE, textAlign: 'right', padding: '4.5px 6px' }}>
                      {mLitres.toLocaleString('tr-TR')} L
                    </td>
                    <td style={{ ...TD_STYLE, textAlign: 'right', padding: '4.5px 6px' }}>
                      {mCost.toLocaleString('tr-TR')} TL
                    </td>
                  </tr>
                );
              })}
              <tr style={{ backgroundColor: '#eeeeee', borderTop: '2px solid #111111' }}>
                <td style={{ ...TD_STYLE, fontWeight: 800, padding: '6px' }}>YILLIK TOPLAM</td>
                <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 800, padding: '6px' }}>
                  {stats.totalRidesCount || 0}
                </td>
                <td style={{ ...TD_STYLE, textAlign: 'right', fontWeight: 800, padding: '6px' }}>
                  {(stats.totalRideKm || 0).toLocaleString('tr-TR')} KM
                </td>
                <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 800, padding: '6px' }}>
                  {stats.totalGuestsCount || 0}
                </td>
                <td style={{ ...TD_STYLE, textAlign: 'right', fontWeight: 800, padding: '6px' }}>
                  {totalLitres.toLocaleString('tr-TR')} L
                </td>
                <td style={{ ...TD_STYLE, textAlign: 'right', fontWeight: 800, padding: '6px' }}>
                  {totalFuelCost.toLocaleString('tr-TR')} TL
                </td>
              </tr>
            </tbody>
          </table>

          {/* Kardeşlik Köprüsü Özeti (Kulüp İçi Rapor Sonunda) */}
          <div style={{ marginTop: '18px', marginBottom: '18px' }}>
            <div style={SUB_TITLE_STYLE}>
              KARDEŞLİK KÖPRÜSÜ ÖZETİ ({incomingCitiesCount} GELEN İL/İLÇE/KULÜP • {outgoingChaptersCount} ZİYARET EDİLEN BAŞKANLIK & TEMSİLCİLİK)
            </div>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                tableLayout: 'fixed',
              }}
            >
              <tbody>
                <tr>
                  <td style={{ width: '50%', border: '1px solid #888888', backgroundColor: '#fafafa', padding: '7px 10px', textAlign: 'center' }}>
                    <div style={{ fontSize: '8.2px', fontWeight: 700, color: '#555555' }}>ZİYARETİMİZE GELEN İL / İLÇE / KULÜP</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#000000', marginTop: '2px' }}>{incomingCitiesCount} İl / İlçe / Kulüp</div>
                  </td>
                  <td style={{ width: '50%', border: '1px solid #888888', backgroundColor: '#ffffff', padding: '7px 10px', textAlign: 'center' }}>
                    <div style={{ fontSize: '8.2px', fontWeight: 700, color: '#555555' }}>BİZİM ZİYARET ETTİKLERİMİZ</div>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#000000', marginTop: '2px' }}>{outgoingChaptersCount} Başkanlık ve Temsilcilik (En az 1 kez)</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Kardeşlik Köprüsü kaydı 1-4 adetse aynı sayfada yer tasarrufu ile göster */}
          {!hasSeparateGuestPages && allBridgeRecords.length > 0 && (
            <div style={{ marginTop: '22px', marginBottom: '22px' }}>
              <div style={SUB_TITLE_STYLE}>
                KARDEŞLİK KÖPRÜSÜ KAYITLARI ({allBridgeRecords.length} Kayıt)
              </div>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  tableLayout: 'fixed',
                }}
              >
                <thead>
                  <tr>
                    <th style={{ ...TH_STYLE, width: '74px', textAlign: 'center' }}>Tarih</th>
                    <th style={{ ...TH_STYLE, width: '80px', textAlign: 'center' }}>Tür</th>
                    <th style={{ ...TH_STYLE, width: '165px' }}>İl / Başkanlık / Kulüp</th>
                    <th style={{ ...TH_STYLE, width: '44px', textAlign: 'center' }}>Kişi</th>
                    <th style={{ ...TH_STYLE, width: '359px' }}>İsimler</th>
                  </tr>
                </thead>
                <tbody>
                  {allBridgeRecords.map((g, idx) => (
                    <tr
                      key={g.id || g.docId || idx}
                      style={{ backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f9f9f9' }}
                    >
                      <td style={{ ...TD_STYLE, textAlign: 'center', fontSize: '8.8px', padding: '4.5px 5px' }}>
                        {formatTrDate(g.date) || '—'}
                      </td>
                      <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 700, fontSize: '8.5px', padding: '4.5px 4px' }}>
                        {g._dirLabel}
                      </td>
                      <td style={{ ...TD_STYLE, fontWeight: 700, fontSize: '9.2px', padding: '4.5px 5px' }}>
                        {g.location || '—'}
                      </td>
                      <td style={{ ...TD_STYLE, textAlign: 'center', fontWeight: 800, fontSize: '9.2px', padding: '4.5px 4px' }}>
                        {g.guestCount || 1}
                      </td>
                      <td style={{ ...TD_STYLE, fontSize: '8.8px', padding: '4.5px 6px' }}>
                        {g.guestNames || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Yönetim Kurulu Onay & İmza Bloğu */}
          <div style={{ ...SUB_TITLE_STYLE, marginTop: '22px' }}>
            TRCC MALATYA YÖNETİM KURULU ONAY VE İMZA
          </div>
          <p style={{ fontSize: '9.2px', color: '#333333', marginBottom: '10px', textAlign: 'center' }}>
            İşbu {selectedYear} Yılı Resmi Faaliyet, Üye Kütüğü ve Performans Raporu, TRCC Malatya
            Motosiklet Kulübü sistem kayıtlarına dayanılarak hazırlanmış olup Yönetim Kurulu
            tarafından incelenerek onaylanmıştır.
          </p>

          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              tableLayout: 'fixed',
            }}
          >
            <tbody>
              <tr>
                {(boardMembers || []).slice(0, 5).map((bm, idx) => (
                  <td
                    key={bm.id || bm.nick || idx}
                    style={{
                      border: '1px solid #bbbbbb',
                      padding: '8px 6px',
                      textAlign: 'center',
                      verticalAlign: 'top',
                      backgroundColor: '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '8.5px',
                        fontWeight: 700,
                        color: '#444444',
                        textTransform: 'uppercase',
                      }}
                    >
                      {bm.role || 'Yönetim'}
                    </div>
                    <div
                      style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        color: '#000000',
                        marginTop: '3px',
                      }}
                    >
                      {bm.nick}
                    </div>
                    <div style={{ fontSize: '8.5px', color: '#444444', marginTop: '1px' }}>
                      {bm.name || ''}
                    </div>
                    <div
                      style={{
                        marginTop: '26px',
                        borderTop: '1px dotted #666666',
                        paddingTop: '3px',
                        fontSize: '8px',
                        color: '#666666',
                      }}
                    >
                      İmza / Onay
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <PDFPageFooter
          pageIndex={runningPageIndex++}
          totalPages={totalPages}
          selectedYear={selectedYear}
          isGeneral={isGeneral}
        />
      </div>
      )}
    </div>
  );
}
