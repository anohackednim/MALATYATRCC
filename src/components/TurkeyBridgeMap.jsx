import React, { useMemo, useRef, useState } from 'react';
import { MapPin, X, Plus, Minus, RotateCcw } from 'lucide-react';

// 81 İl: [plaka, ad, lat, lon]
const PROVINCES = [
  ['01','Adana',37.00,35.32],['02','Adıyaman',37.76,38.28],['03','Afyonkarahisar',38.76,30.54],
  ['04','Ağrı',39.72,43.05],['05','Amasya',40.65,35.83],['06','Ankara',39.93,32.86],
  ['07','Antalya',36.89,30.71],['08','Artvin',41.18,41.82],['09','Aydın',37.85,27.84],
  ['10','Balıkesir',39.65,27.89],['11','Bilecik',40.14,29.98],['12','Bingöl',38.88,40.50],
  ['13','Bitlis',38.40,42.11],['14','Bolu',40.73,31.61],['15','Burdur',37.72,30.29],
  ['16','Bursa',40.19,29.06],['17','Çanakkale',40.15,26.41],['18','Çankırı',40.60,33.62],
  ['19','Çorum',40.55,34.95],['20','Denizli',37.77,29.09],['21','Diyarbakır',37.91,40.24],
  ['22','Edirne',41.68,26.56],['23','Elazığ',38.67,39.22],['24','Erzincan',39.75,39.49],
  ['25','Erzurum',39.90,41.27],['26','Eskişehir',39.77,30.52],['27','Gaziantep',37.06,37.38],
  ['28','Giresun',40.91,38.39],['29','Gümüşhane',40.46,39.48],['30','Hakkari',37.57,43.74],
  ['31','Hatay',36.20,36.16],['32','Isparta',37.76,30.55],['33','Mersin',36.80,34.64],
  ['34','İstanbul',41.01,28.97],['35','İzmir',38.42,27.14],['36','Kars',40.60,43.10],
  ['37','Kastamonu',41.39,33.78],['38','Kayseri',38.73,35.49],['39','Kırklareli',41.73,27.22],
  ['40','Kırşehir',39.15,34.16],['41','Kocaeli',40.77,29.92],['42','Konya',37.87,32.48],
  ['43','Kütahya',39.42,29.98],['44','Malatya',38.35,38.31],['45','Manisa',38.61,27.43],
  ['46','Kahramanmaraş',37.58,36.94],['47','Mardin',37.31,40.73],['48','Muğla',37.21,28.36],
  ['49','Muş',38.74,41.49],['50','Nevşehir',38.62,34.71],['51','Niğde',37.97,34.68],
  ['52','Ordu',40.98,37.88],['53','Rize',41.02,40.52],['54','Sakarya',40.76,30.40],
  ['55','Samsun',41.29,36.33],['56','Siirt',37.93,41.94],['57','Sinop',42.03,35.15],
  ['58','Sivas',39.75,37.02],['59','Tekirdağ',40.98,27.51],['60','Tokat',40.31,36.55],
  ['61','Trabzon',41.00,39.72],['62','Tunceli',39.11,39.55],['63','Şanlıurfa',37.16,38.79],
  ['64','Uşak',38.68,29.41],['65','Van',38.50,43.38],['66','Yozgat',39.82,34.81],
  ['67','Zonguldak',41.45,31.79],['68','Aksaray',38.37,34.03],['69','Bayburt',40.26,40.22],
  ['70','Karaman',37.18,33.22],['71','Kırıkkale',39.85,33.51],['72','Batman',37.89,41.13],
  ['73','Şırnak',37.52,42.46],['74','Bartın',41.64,32.34],['75','Ardahan',41.11,42.70],
  ['76','Iğdır',39.92,44.04],['77','Yalova',40.65,29.27],['78','Karabük',41.20,32.62],
  ['79','Kilis',36.72,37.12],['80','Osmaniye',37.07,36.25],['81','Düzce',40.84,31.16],
];

const REGION_ALIASES = {
  kapadokya: 'Nevşehir',
  alanya: 'Antalya',
  bodrum: 'Muğla',
  fethiye: 'Muğla',
  marmaris: 'Muğla',
  iskenderun: 'Hatay',
  antakya: 'Hatay',
  tarsus: 'Mersin',
  icel: 'Mersin',
  kusadasi: 'Aydın',
  cesme: 'İzmir',
  izmit: 'Kocaeli',
  gebze: 'Kocaeli',
  adapazari: 'Sakarya',
  maras: 'Kahramanmaraş',
  urfa: 'Şanlıurfa',
  antep: 'Gaziantep',
  afyon: 'Afyonkarahisar',
  bandirma: 'Balıkesir',
};

const normTr = (str) =>
  (str || '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase();

// Coğrafi koordinatı gerçek Türkiye en-boy oranıyla (cos 39° ≈ 0.777) SVG (1000 x 450) düzlemine oturt
const project = (lat, lon) => {
  const minLon = 25.4;
  const maxLon = 45.2;
  const maxLat = 42.35;
  const scaleX = 940 / (maxLon - minLon);
  const scaleY = scaleX / 0.7771;
  const x = (lon - minLon) * scaleX + 30;
  const y = (maxLat - lat) * scaleY + 22;
  return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
};

const coordsToPath = (coords) =>
  coords
    .map(([lat, lon], i) => {
      const { x, y } = project(lat, lon);
      return `${i === 0 ? 'M' : 'L'} ${x},${y}`;
    })
    .join(' ') + ' Z';

// İki nokta arasında hedef noktadan biraz önce biten (ok ucunun daire altında kalmaması için) kavisli yay
const buildCurvedArrowPath = (from, to, bendOffset = -32, trimEnd = 10) => {
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 + bendOffset;
  // Bitiş teğet yönü (control -> to) üzerinden ok ucunu geri çek
  const dx = to.x - midX;
  const dy = to.y - midY;
  const dist = Math.hypot(dx, dy) || 1;
  const endX = to.x - (dx / dist) * trimEnd;
  const endY = to.y - (dy / dist) * trimEnd;
  return `M ${from.x},${from.y} Q ${midX.toFixed(1)},${midY.toFixed(1)} ${endX.toFixed(1)},${endY.toFixed(1)}`;
};

// Gerçek coğrafi enlem/boylam sınır noktaları — Anadolu
const ANATOLIA_COORDS = [
  [41.18, 29.10], [41.18, 29.61], [41.15, 30.28], [41.10, 30.70], [41.09, 31.12],
  [41.28, 31.42], [41.45, 31.79], [41.68, 32.35], [41.97, 33.00], [41.98, 33.76],
  [42.09, 34.95], [42.02, 35.15], [41.72, 35.42], [41.74, 35.95], [41.29, 36.33],
  [41.36, 36.68], [41.13, 37.28], [41.04, 37.50], [41.12, 37.78], [40.98, 37.89],
  [40.91, 38.39], [41.03, 38.84], [41.08, 39.42], [41.00, 39.72], [40.95, 40.26],
  [41.03, 40.52], [41.18, 40.89], [41.40, 41.42], [41.52, 41.55], [41.40, 42.05],
  [41.55, 42.73], [41.12, 43.48], [40.52, 43.65], [40.10, 43.78], [39.96, 44.50],
  [39.65, 44.81], [39.38, 44.40], [38.95, 44.28], [38.48, 44.36], [37.98, 44.48],
  [37.36, 44.78], [37.14, 44.32], [37.24, 43.45], [37.34, 42.72], [37.14, 42.36],
  [37.31, 42.18], [37.06, 41.22], [37.12, 40.58], [36.85, 40.04], [36.71, 38.95],
  [36.83, 38.01], [36.66, 37.12], [36.78, 36.62], [36.25, 36.56], [35.81, 36.15],
  [36.08, 35.95], [36.59, 36.17], [36.88, 36.12], [36.56, 35.36], [36.80, 34.64],
  [36.32, 33.95], [36.02, 32.84], [36.54, 32.00], [36.77, 31.39], [36.88, 30.70],
  [36.22, 30.40], [36.20, 29.63], [36.62, 29.11], [36.80, 28.27], [36.69, 27.38],
  [37.03, 27.43], [37.38, 27.26], [37.86, 27.26], [38.28, 26.27], [38.42, 27.14],
  [38.67, 26.75], [39.32, 26.69], [39.56, 26.92], [39.48, 26.07], [40.15, 26.41],
  [40.42, 27.20], [40.48, 27.80], [40.36, 27.97], [40.38, 28.88], [40.66, 28.95],
  [40.65, 29.27], [40.76, 29.92], [40.78, 29.38], [40.99, 29.02],
];

// Gerçek coğrafi enlem/boylam sınır noktaları — Trakya
const THRACE_COORDS = [
  [41.23, 29.11], [41.28, 28.60], [41.63, 28.10], [41.88, 27.99], [41.98, 28.03],
  [42.02, 27.25], [41.96, 26.56], [41.67, 26.55], [41.12, 26.32], [40.72, 26.08],
  [40.60, 26.80], [40.05, 26.18], [40.41, 26.67], [40.61, 27.11], [40.98, 27.51],
  [41.07, 28.25], [41.01, 28.98],
];

const VAN_LAKE_COORDS = [
  [38.72, 42.34], [38.95, 42.88], [38.84, 43.34], [38.46, 43.30], [38.33, 42.86], [38.48, 42.32],
];
const TUZ_LAKE_COORDS = [
  [39.06, 33.30], [38.94, 33.58], [38.52, 33.66], [38.56, 33.34], [38.80, 33.24],
];

const TURKEY_ANATOLIA = coordsToPath(ANATOLIA_COORDS);
const TURKEY_THRACE = coordsToPath(THRACE_COORDS);
const LAKE_VAN_PATH = coordsToPath(VAN_LAKE_COORDS);
const LAKE_TUZ_PATH = coordsToPath(TUZ_LAKE_COORDS);

export default function TurkeyBridgeMap({ guests = [], onSelectProvince, selectedSearch = '' }) {
  const [hovered, setHovered] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const svgRef = useRef(null);

  const malatyaPt = project(38.35, 38.31);

  const clampPan = (nx, ny, z) => {
    const maxX = (1000 - 1000 / z) / 2;
    const maxY = (450 - 450 / z) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  };

  const handleZoomIn = () => {
    setZoom((prev) => {
      const next = Math.min(4, Number((prev + 0.5).toFixed(1)));
      setPan((p) => (prev === 1 ? clampPan(malatyaPt.x - 500, malatyaPt.y - 225, next) : clampPan(p.x, p.y, next)));
      return next;
    });
  };

  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = Math.max(1, Number((prev - 0.5).toFixed(1)));
      if (next === 1) setPan({ x: 0, y: 0 });
      else setPan((p) => clampPan(p.x, p.y, next));
      return next;
    });
  };

  const handleZoomReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e) => {
    if (zoom <= 1) return;
    dragRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current || zoom <= 1 || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = (1000 / zoom) / (rect.width || 1);
    const scaleY = (450 / zoom) / (rect.height || 1);
    const dx = (e.clientX - dragRef.current.x) * scaleX;
    const dy = (e.clientY - dragRef.current.y) * scaleY;
    setPan(clampPan(dragRef.current.panX - dx, dragRef.current.panY - dy, zoom));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const vw = 1000 / zoom;
  const vh = 450 / zoom;
  const vx = 500 - vw / 2 + pan.x;
  const vy = 225 - vh / 2 + pan.y;

  const provinceStats = useMemo(() => {
    const map = {};
    PROVINCES.forEach(([code, name, lat, lon]) => {
      map[name] = {
        code,
        name,
        ...project(lat, lon),
        incoming: 0,
        outgoing: 0,
      };
    });

    (guests || []).forEach((g) => {
      const text = normTr(g.location || '');
      if (!text) return;
      const isOut = g.direction === 'outgoing';

      let matchedName = null;
      for (const [, name] of PROVINCES) {
        if (text.includes(normTr(name))) {
          matchedName = name;
          break;
        }
      }
      if (!matchedName) {
        for (const [alias, target] of Object.entries(REGION_ALIASES)) {
          if (text.includes(alias)) {
            matchedName = target;
            break;
          }
        }
      }

      if (matchedName && map[matchedName]) {
        if (isOut) map[matchedName].outgoing += 1;
        else map[matchedName].incoming += 1;
      }
    });

    return Object.values(map);
  }, [guests]);

  const activeProvinces = useMemo(
    () => provinceStats.filter((p) => p.incoming > 0 || p.outgoing > 0),
    [provinceStats]
  );

  const incomingProvinceCount = useMemo(
    () => provinceStats.filter((p) => p.incoming > 0).length,
    [provinceStats]
  );
  const outgoingProvinceCount = useMemo(
    () => provinceStats.filter((p) => p.outgoing > 0).length,
    [provinceStats]
  );

  return (
    <div className="card border-[#efbc4b33] overflow-hidden w-full">
      {/* Üst Başlık */}
      <div className="card-header py-3 px-4 sm:px-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin size={16} className="text-[#efbc4b] flex-shrink-0" />
          <span className="font-stencil text-[#efbc4b] text-xs sm:text-sm">
            KARDEŞLİK KÖPRÜSÜ • TÜRKİYE HARİTASI
          </span>
        </div>

        <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-stencil">
          <span className="px-2 py-0.5 rounded bg-[#141414] border border-[#242424] text-[#999]">
            EŞLEŞEN İL: <strong className="text-[#efbc4b]">{activeProvinces.length}</strong> / 81
          </span>
          {selectedSearch && (
            <button
              onClick={() => onSelectProvince && onSelectProvince('')}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#efbc4b22] text-[#efbc4b] border border-[#efbc4b44] hover:bg-[#efbc4b] hover:text-black cursor-pointer"
            >
              <X size={11} /> Temizle
            </button>
          )}
        </div>
      </div>

      {/* Mobil & Masaüstü Tam Orantılı Harita Alanı */}
      <div className="relative bg-[#070707] px-2 sm:px-4 pt-3 pb-2 w-full">
        {/* Yakınlaştır / Uzaklaştır / Sıfırla Kontrolleri (Mobil & Masaüstü) */}
        <div className="absolute top-3.5 right-3.5 sm:right-5 z-20 flex items-center gap-1 bg-[#111111]/90 backdrop-blur-md border border-[#2c2c2c] rounded-xl p-1 shadow-lg">
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 4}
            aria-label="Haritayı yakınlaştır"
            title="Yakınlaştır"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#1a1a1a] hover:bg-[#efbc4b] hover:text-black disabled:opacity-35 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            aria-label="Haritayı uzaklaştır"
            title="Uzaklaştır"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#1a1a1a] hover:bg-[#efbc4b] hover:text-black disabled:opacity-35 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <Minus size={14} />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={handleZoomReset}
              aria-label="Haritayı sıfırla"
              title="Sıfırla (1x)"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#efbc4b22] border border-[#efbc4b44] text-[#efbc4b] hover:bg-[#efbc4b] hover:text-black flex items-center justify-center cursor-pointer transition-colors"
            >
              <RotateCcw size={13} />
            </button>
          )}
        </div>

        <div
          className="w-full overflow-hidden rounded-lg"
          style={{ aspectRatio: '1000 / 450', touchAction: zoom > 1 ? 'none' : 'pan-y' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <svg
            ref={svgRef}
            viewBox={`${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`}
            preserveAspectRatio="xMidYMid meet"
            className={`w-full h-full block select-none ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
            role="img"
            aria-label="TRCC Malatya Kardeşlik Köprüsü Türkiye Haritası"
          >
            <defs>
              {/* Kırmızı Ok: Bize Gelenler (İlden -> Malatya'ya) */}
              <marker
                id="arrow-incoming"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#e40615" />
              </marker>
              {/* Yeşil Ok: Bizim Gittiklerimiz (Malatya'dan -> İllere) */}
              <marker
                id="arrow-outgoing"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#22c55e" />
              </marker>
            </defs>

            {/* Gerçek Coğrafi Türkiye Silüeti */}
            <path d={TURKEY_ANATOLIA} fill="#141414" stroke="#333333" strokeWidth="1.6" strokeLinejoin="round" />
            <path d={TURKEY_THRACE} fill="#141414" stroke="#333333" strokeWidth="1.6" strokeLinejoin="round" />
            <path d={LAKE_VAN_PATH} fill="#090d14" stroke="#1f2937" strokeWidth="1" />
            <path d={LAKE_TUZ_PATH} fill="#090d14" stroke="#1f2937" strokeWidth="1" />

            {/* Yönlü Oklar: Kırmızı = Malatya'ya Gelen, Yeşil = Malatya'dan Giden */}
            {activeProvinces
              .filter((p) => p.name !== 'Malatya')
              .map((p) => {
                const hasBoth = p.incoming > 0 && p.outgoing > 0;
                return (
                  <g key={`arrows-${p.code}`}>
                    {p.incoming > 0 && (
                      <path
                        d={buildCurvedArrowPath(
                          p,
                          malatyaPt,
                          hasBoth ? -44 : -30,
                          13
                        )}
                        fill="none"
                        stroke="#e40615"
                        strokeWidth="2.1"
                        strokeOpacity="0.88"
                        markerEnd="url(#arrow-incoming)"
                      />
                    )}
                    {p.outgoing > 0 && (
                      <path
                        d={buildCurvedArrowPath(
                          malatyaPt,
                          p,
                          hasBoth ? 32 : -26,
                          10
                        )}
                        fill="none"
                        stroke="#22c55e"
                        strokeWidth="2.1"
                        strokeOpacity="0.9"
                        markerEnd="url(#arrow-outgoing)"
                      />
                    )}
                  </g>
                );
              })}

            {/* 81 İl Noktaları */}
            {provinceStats.map((p) => {
              const isMalatya = p.name === 'Malatya';
              const hasIn = p.incoming > 0;
              const hasOut = p.outgoing > 0;
              const isActive = hasIn || hasOut;
              const isHov = hovered?.code === p.code;

              let fill = '#2e2e2e';
              let radius = 3.2;
              if (isMalatya) {
                fill = '#efbc4b';
                radius = 7.5;
              } else if (hasIn && hasOut) {
                fill = '#22c55e';
                radius = 6;
              } else if (hasOut) {
                fill = '#22c55e';
                radius = 5.5;
              } else if (hasIn) {
                fill = '#e40615';
                radius = 5.5;
              }

              return (
                <g
                  key={p.code}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(p)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => {
                    setHovered(p);
                    if (onSelectProvince) onSelectProvince(p.name);
                  }}
                >
                  {isMalatya && (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="14"
                      fill="none"
                      stroke="#efbc4b"
                      strokeWidth="1.6"
                      strokeOpacity="0.55"
                    />
                  )}
                  {hasIn && hasOut && !isMalatya && (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="9.5"
                      fill="none"
                      stroke="#e40615"
                      strokeWidth="2"
                    />
                  )}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHov ? radius + 2 : radius}
                    fill={fill}
                    stroke={isActive || isMalatya ? '#000000' : '#111111'}
                    strokeWidth="1.3"
                  />
                  {(isMalatya || isActive) && (
                    <text
                      x={p.x}
                      y={p.y - (isMalatya ? 13 : 9)}
                      textAnchor="middle"
                      fill={isMalatya ? '#efbc4b' : '#ffffff'}
                      fontSize={isMalatya ? '11' : '9'}
                      fontWeight="700"
                      style={{ pointerEvents: 'none', textShadow: '0 1px 3px #000' }}
                    >
                      {isMalatya ? 'MALATYA (44)' : p.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Harita Altı: Ok İşaretleri Açıklaması (Legend) + Seçili İl Bilgisi */}
        <div className="mt-2 pt-3 pb-1 border-t border-[#181818] space-y-2.5 px-1 sm:px-2">
          {/* Ok İşaretlerinin Özellikleri */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
            <div className="flex items-center gap-2.5 bg-[#0f0f0f] border border-[#e4061533] rounded-xl px-3 py-2">
              <span className="inline-flex items-center font-mono font-bold text-[#e40615] text-sm flex-shrink-0">
                ──▶
              </span>
              <div className="min-w-0">
                <div className="font-stencil text-[#f87171] text-[10px] leading-tight">
                  KIRMIZI OK (MALATYA'YA)
                </div>
                <div className="text-[#888] text-[10px] leading-tight mt-0.5">
                  Bize gelen misafir illeri ({incomingProvinceCount} il)
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-[#0f0f0f] border border-[#22c55e33] rounded-xl px-3 py-2">
              <span className="inline-flex items-center font-mono font-bold text-[#22c55e] text-sm flex-shrink-0">
                ──▶
              </span>
              <div className="min-w-0">
                <div className="font-stencil text-[#4ade80] text-[10px] leading-tight">
                  YEŞİL OK (İLLERE DOĞRU)
                </div>
                <div className="text-[#888] text-[10px] leading-tight mt-0.5">
                  Bizim ziyaret ettiğimiz iller ({outgoingProvinceCount} il)
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 bg-[#0f0f0f] border border-[#efbc4b33] rounded-xl px-3 py-2">
              <span className="w-3.5 h-3.5 rounded-full bg-[#efbc4b] ring-2 ring-[#efbc4b44] flex-shrink-0" />
              <div className="min-w-0">
                <div className="font-stencil text-[#efbc4b] text-[10px] leading-tight">
                  TRCC MALATYA (44) MERKEZ
                </div>
                <div className="text-[#888] text-[10px] leading-tight mt-0.5">
                  İle tıklayınca kayıtları filtreler
                </div>
              </div>
            </div>
          </div>

          {/* Aktif / Üzerine Gelinen İl Önizlemesi */}
          {hovered && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#111] border border-[#222] rounded-lg px-3 py-1.5 text-xs">
              <span className="font-stencil text-[#efbc4b]">
                {hovered.code} • {hovered.name.toUpperCase()}
              </span>
              <span className="text-[#aaa] text-[11px]">
                Bize Gelen: <strong className="text-[#f87171]">{hovered.incoming}</strong>
                &nbsp;•&nbsp; Bizim Gittiğimiz:{' '}
                <strong className="text-[#4ade80]">{hovered.outgoing}</strong>
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
