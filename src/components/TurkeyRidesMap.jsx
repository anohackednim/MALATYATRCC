import React, { useMemo, useRef, useState } from 'react';
import { MapPin, Navigation, X, Compass, Plus, Minus, RotateCcw } from 'lucide-react';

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

// Popüler ilçeler ve motosiklet rota noktaları: [id, ad, lat, lon, arananAnahtarlar]
const SPECIAL_POINTS = [
  ['darende', 'Darende', 38.55, 37.51, ['darende', 'tohma', 'somuncu baba']],
  ['arapgir', 'Arapgir', 39.04, 38.49, ['arapgir']],
  ['hekimhan', 'Hekimhan', 38.82, 37.93, ['hekimhan']],
  ['dogansehir', 'Doğanşehir', 38.09, 37.88, ['dogansehir', 'surgu']],
  ['puturge', 'Pütürge', 38.20, 38.87, ['puturge']],
  ['akcadag', 'Akçadağ', 38.34, 37.97, ['akcadag', 'levent vadisi']],
  ['arguvan', 'Arguvan', 38.78, 38.27, ['arguvan']],
  ['kuluncak', 'Kuluncak', 38.88, 37.66, ['kuluncak']],
  ['nemrut', 'Nemrut Dağı', 37.98, 38.74, ['nemrut', 'kahta']],
  ['kemaliye', 'Kemaliye', 39.26, 38.50, ['kemaliye', 'karanlik kanyon']],
  ['divrigi', 'Divriği', 39.37, 38.11, ['divrigi']],
  ['gurun', 'Gürün', 38.72, 37.27, ['gurun', 'gokpinar']],
  ['elbistan', 'Elbistan', 38.20, 37.19, ['elbistan']],
  ['goksun', 'Göksun', 38.02, 36.50, ['goksun', 'afsin']],
  ['keban', 'Keban', 38.80, 38.75, ['keban', 'baskil']],
  ['hazar', 'Hazar Gölü', 38.48, 39.40, ['hazar', 'sivrice']],
  ['ovacik', 'Ovacık', 39.36, 39.21, ['ovacik', 'munzur']],
  ['pertek', 'Pertek', 38.87, 39.32, ['pertek']],
  ['halfeti', 'Halfeti', 37.24, 37.87, ['halfeti', 'birecik']],
  ['midyat', 'Midyat', 37.42, 41.34, ['midyat', 'hasankeyf']],
  ['tatvan', 'Tatvan', 38.50, 42.28, ['tatvan', 'ahlat']],
  ['kapadokya', 'Kapadokya', 38.63, 34.83, ['kapadokya', 'urgup', 'goreme', 'avanos']],
  ['alanya', 'Alanya', 36.54, 32.00, ['alanya', 'manavgat', 'side', 'gazipasa', 'belek']],
  ['kemer', 'Kemer', 36.60, 30.56, ['kemer', 'kumluca', 'finike', 'olympos', 'olimpos', 'cirali']],
  ['kas', 'Kaş', 36.20, 29.64, ['kas', 'kalkan', 'kekova']],
  ['bodrum', 'Bodrum', 37.03, 27.43, ['bodrum', 'milas', 'didim']],
  ['fethiye', 'Fethiye', 36.62, 29.11, ['fethiye', 'oludeniz', 'dalyan', 'dalaman', 'koycegiz']],
  ['marmaris', 'Marmaris', 36.85, 28.27, ['marmaris', 'datca', 'akyaka']],
  ['kusadasi', 'Kuşadası', 37.86, 27.26, ['kusadasi', 'selcuk', 'sirince', 'soke']],
  ['cesme', 'Çeşme', 38.32, 26.31, ['cesme', 'alacati', 'urla', 'seferihisar', 'foca']],
  ['iskenderun', 'İskenderun', 36.59, 36.17, ['iskenderun', 'antakya', 'arsuz', 'samandag', 'dortyol', 'payas']],
  ['tarsus', 'Tarsus', 36.92, 34.89, ['tarsus', 'silifke', 'kizkalesi', 'anamur', 'erdemli']],
  ['uzungol', 'Uzungöl', 40.62, 40.29, ['uzungol', 'sumela', 'akcaabat']],
  ['ayder', 'Ayder', 40.95, 41.10, ['ayder', 'hopa', 'savsat', 'borcka']],
  ['safranbolu', 'Safranbolu', 41.25, 32.69, ['safranbolu', 'amasra']],
  ['abant', 'Abant', 40.61, 31.28, ['abant', 'sapanca', 'sile', 'agva', 'akcakoca']],
  ['ayvalik', 'Ayvalık', 39.32, 26.69, ['ayvalik', 'bandirma', 'assos', 'cunda', 'edremit', 'akcay', 'bozcaada']],
  ['pamukkale', 'Pamukkale', 37.92, 29.12, ['pamukkale', 'salda', 'egirdir']],
  ['besni', 'Besni', 37.69, 37.86, ['besni', 'golbasi', 'celikhan']],
  ['pazarcik', 'Pazarcık', 37.49, 37.30, ['pazarcik', 'turkoglu']],
  ['pulumer', 'Pülümür', 39.49, 39.89, ['pulumur', 'cemisgezek', 'hozat', 'mazgirt']],
  ['kemah', 'Kemah', 39.60, 39.03, ['kemah', 'ilic', 'refahiye']],
  ['kangal', 'Kangal', 39.23, 37.39, ['kangal', 'zara', 'susehri']],
  ['siverek', 'Siverek', 37.75, 39.32, ['siverek', 'gobeklitepe']],
  ['dogubayazit', 'Doğubayazıt', 39.55, 44.08, ['dogubayazit', 'ercis', 'gevas']],
];

const PROVINCE_ALIASES = {
  maras: 'Kahramanmaraş',
  urfa: 'Şanlıurfa',
  antep: 'Gaziantep',
  afyon: 'Afyonkarahisar',
  icel: 'Mersin',
  izmit: 'Kocaeli',
  gebze: 'Kocaeli',
  adapazari: 'Sakarya',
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

// Kısa isimlerde yanlış eşleşmeyi önle ("arguvan" -> "van", "olmuş" -> "muş", "karşı" -> "kars" vb.)
const matchesPlace = (normText, key) => {
  if (!normText || !key) return false;
  if (key.length <= 4) {
    const re = new RegExp(`(?:^|[^a-z0-9])${key}(?:a|e|i|u|da|de|ta|te|dan|den|tan|ten|ya|ye)?(?:[^a-z0-9]|$)`);
    return re.test(normText);
  }
  const re = new RegExp(`(?:^|[^a-z0-9])${key}`);
  return re.test(normText);
};

// Gerçek Türkiye en-boy oranıyla (cos 39° ≈ 0.777) SVG (1000 x 450) projeksiyonu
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

const buildCurvedArrowPath = (from, to, bendOffset = -28, trimEnd = 10) => {
  const distStraight = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const scaledBend = distStraight < 90 ? bendOffset * (distStraight / 90) : bendOffset;
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 + scaledBend;
  const dx = to.x - midX;
  const dy = to.y - midY;
  const dist = Math.hypot(dx, dy) || 1;
  const safeTrim = Math.min(trimEnd, distStraight * 0.35);
  const endX = to.x - (dx / dist) * safeTrim;
  const endY = to.y - (dy / dist) * safeTrim;
  return `M ${from.x},${from.y} Q ${midX.toFixed(1)},${midY.toFixed(1)} ${endX.toFixed(1)},${endY.toFixed(1)}`;
};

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

function extractDestinationsFromText(rawText) {
  const text = normTr(rawText || '');
  if (!text.trim()) return [];

  const matched = new Map();

  // 1. Özel ilçe / rota noktaları (Darende, Nemrut, Kemaliye, Kapadokya vb.)
  SPECIAL_POINTS.forEach(([id, name, lat, lon, keys]) => {
    if (keys.some((k) => matchesPlace(text, k))) {
      matched.set(id, { id, name, lat, lon, isDistrict: true });
    }
  });

  // 2. 81 İl (Malatya hariç — Malatya başlangıç üssü)
  PROVINCES.forEach(([code, name, lat, lon]) => {
    if (name === 'Malatya') return;
    if (matchesPlace(text, normTr(name))) {
      matched.set(`prov-${code}`, { id: `prov-${code}`, name, lat, lon, isDistrict: false });
    }
  });

  // 3. İl kısaltmaları (Maraş, Urfa, Antep, Afyon vb.)
  Object.entries(PROVINCE_ALIASES).forEach(([alias, provName]) => {
    if (matchesPlace(text, alias)) {
      const prov = PROVINCES.find(([, n]) => n === provName);
      if (prov) {
        matched.set(`prov-${prov[0]}`, {
          id: `prov-${prov[0]}`,
          name: prov[1],
          lat: prov[2],
          lon: prov[3],
          isDistrict: false,
        });
      }
    }
  });

  return Array.from(matched.values());
}

export function extractRideDestinations(ride) {
  return extractDestinationsFromText(
    `${ride?.title || ''} ${ride?.route || ''} ${ride?.description || ''} ${ride?.desc || ''}`
  );
}

const isMotmAnnouncement = (a) =>
  Boolean(a?.isMotm) ||
  (a?.title || '').toUpperCase().includes('AYIN ÜYESİ') ||
  (a?.title || '').toUpperCase().includes('AYIN UYESI');

export default function TurkeyRidesMap({
  rides = [],
  kmRequests = [],
  events = [],
  scopeLabel = 'KULÜP SÜRÜŞ ROTASI',
  selectedDestination = '',
  onSelectDestination,
}) {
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

  // Hem resmi sürüşler (rides) hem onaylanan bireysel/ekstra KM sürüşleri (kmRequests) eksiksiz birleştirilir
  const approvedRides = useMemo(() => {
    const seen = new Set();
    const list = [];
    (rides || []).forEach((r) => {
      if (r.status !== 'Onaylandı') return;
      const key = `r_${r.id}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push(r);
    });
    (kmRequests || []).forEach((k) => {
      if (k.status !== 'Onaylandı') return;
      const key = `k_${k.id}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push({
        id: k.id,
        title: k.description || k.desc || k.title || '',
        route: k.route || '',
        km: k.km || 0,
        date: k.date || '',
        status: 'Onaylandı',
      });
    });
    return list;
  }, [rides, kmRequests]);

  const locatedEvents = useMemo(
    () =>
      (events || []).filter(
        (e) => e.isEvent !== false && !isMotmAnnouncement(e) && (e.location || e.title || e.desc)
      ),
    [events]
  );

  const { destinations, totalMatchedRides, totalMatchedEvents } = useMemo(() => {
    const destMap = new Map();
    let matchedRides = 0;
    let matchedEvents = 0;

    const ensureEntry = (pt) => {
      if (!destMap.has(pt.id)) {
        destMap.set(pt.id, {
          ...pt,
          ...project(pt.lat, pt.lon),
          rideCount: 0,
          eventCount: 0,
          totalKm: 0,
          eventTitles: [],
          lastDate: '',
        });
      }
      return destMap.get(pt.id);
    };

    approvedRides.forEach((ride) => {
      const found = extractRideDestinations(ride);
      if (found.length > 0) matchedRides += 1;
      found.forEach((pt) => {
        const entry = ensureEntry(pt);
        entry.rideCount += 1;
        entry.totalKm += Number(ride.km || 0);
        if (ride.date && (!entry.lastDate || ride.date > entry.lastDate)) {
          entry.lastDate = ride.date;
        }
      });
    });

    locatedEvents.forEach((ev) => {
      const found = extractDestinationsFromText(`${ev.location || ''} ${ev.title || ''} ${ev.desc || ''}`);
      if (found.length > 0) matchedEvents += 1;
      found.forEach((pt) => {
        const entry = ensureEntry(pt);
        entry.eventCount += 1;
        if (ev.title && entry.eventTitles.length < 3 && !entry.eventTitles.includes(ev.title)) {
          entry.eventTitles.push(ev.title);
        }
      });
    });

    const list = Array.from(destMap.values()).sort(
      (a, b) => (b.rideCount + b.eventCount) - (a.rideCount + a.eventCount) || a.name.localeCompare(b.name, 'tr')
    );
    return { destinations: list, totalMatchedRides: matchedRides, totalMatchedEvents: matchedEvents };
  }, [approvedRides, locatedEvents]);

  const activeInfo = useMemo(() => {
    if (hovered) return hovered;
    if (selectedDestination) {
      return destinations.find((d) => normTr(d.name) === normTr(selectedDestination)) || null;
    }
    return null;
  }, [hovered, selectedDestination, destinations]);

  const handleToggleDestination = (name) => {
    if (!onSelectDestination) return;
    if (selectedDestination && normTr(selectedDestination) === normTr(name)) {
      onSelectDestination('');
    } else {
      onSelectDestination(name);
    }
  };

  return (
    <div className="card border-[#22c55e33] overflow-hidden w-full">
      {/* Üst Başlık — Mobil ve Masaüstü Uyumlu */}
      <div className="card-header py-3 px-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Navigation size={15} className="text-[#22c55e] flex-shrink-0" />
          <span className="font-stencil text-[#efbc4b] text-xs sm:text-sm truncate">
            {scopeLabel} • TÜRKİYE HARİTASI
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-stencil flex-wrap">
          <span className="px-2 py-0.5 rounded bg-[#141414] border border-[#22c55e33] text-[#999]">
            SÜRÜŞ: <strong className="text-[#22c55e]">{totalMatchedRides}</strong>
          </span>
          <span className="px-2 py-0.5 rounded bg-[#141414] border border-[#38bdf833] text-[#999]">
            ETKİNLİK: <strong className="text-[#38bdf8]">{totalMatchedEvents}</strong>
          </span>
          {selectedDestination && (
            <button
              onClick={() => onSelectDestination && onSelectDestination('')}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#22c55e22] text-[#4ade80] border border-[#22c55e55] hover:bg-[#22c55e] hover:text-black cursor-pointer"
            >
              <X size={11} /> {selectedDestination}
            </button>
          )}
        </div>
      </div>

      {/* Mobil & Masaüstü Tam Orantılı Harita Alanı */}
      <div className="relative bg-[#070707] px-1.5 sm:px-4 pt-2.5 pb-2 w-full">
        {/* Yakınlaştır / Uzaklaştır / Sıfırla Kontrolleri (Mobil & Masaüstü) */}
        <div className="absolute top-3.5 right-3 sm:right-5 z-20 flex items-center gap-1 bg-[#111111]/90 backdrop-blur-md border border-[#2c2c2c] rounded-xl p-1 shadow-lg">
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= 4}
            aria-label="Haritayı yakınlaştır"
            title="Yakınlaştır"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#1a1a1a] hover:bg-[#22c55e] hover:text-black disabled:opacity-35 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= 1}
            aria-label="Haritayı uzaklaştır"
            title="Uzaklaştır"
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#1a1a1a] hover:bg-[#22c55e] hover:text-black disabled:opacity-35 text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <Minus size={14} />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={handleZoomReset}
              aria-label="Haritayı sıfırla"
              title="Sıfırla (1x)"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#22c55e22] border border-[#22c55e44] text-[#4ade80] hover:bg-[#22c55e] hover:text-black flex items-center justify-center cursor-pointer transition-colors"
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
            aria-label="TRCC Malatya Onaylı Sürüşler ve Etkinlikler Türkiye Haritası"
          >
            <defs>
              {/* Yeşil Ok: Onaylı Sürüşler */}
              <marker
                id="ride-arrow-green"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#22c55e" />
              </marker>
              {/* Mavi Ok: Konumu Belli Etkinlikler */}
              <marker
                id="event-arrow-blue"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38bdf8" />
              </marker>
            </defs>

            {/* Gerçek Coğrafi Türkiye Silüeti */}
            <path d={TURKEY_ANATOLIA} fill="#141414" stroke="#333333" strokeWidth="1.6" strokeLinejoin="round" />
            <path d={TURKEY_THRACE} fill="#141414" stroke="#333333" strokeWidth="1.6" strokeLinejoin="round" />
            <path d={LAKE_VAN_PATH} fill="#090d14" stroke="#1f2937" strokeWidth="1" />
            <path d={LAKE_TUZ_PATH} fill="#090d14" stroke="#1f2937" strokeWidth="1" />

            {/* 81 İl Arka Plan Noktaları */}
            {PROVINCES.map(([code, name, lat, lon]) => {
              if (name === 'Malatya') return null;
              const pt = project(lat, lon);
              return (
                <circle
                  key={`bg-${code}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="1.9"
                  fill="#262626"
                />
              );
            })}

            {/* Malatya'dan Gidilen Her Noktaya Oklar (Yeşil = Sürüş, Mavi = Etkinlik) */}
            {destinations.map((dest, idx) => {
              const isSelected = selectedDestination && normTr(selectedDestination) === normTr(dest.name);
              const isDimmed = selectedDestination && !isSelected;
              const hasBoth = dest.rideCount > 0 && dest.eventCount > 0;
              return (
                <g key={`arrows-${dest.id}`}>
                  {dest.rideCount > 0 && (
                    <path
                      d={buildCurvedArrowPath(
                        malatyaPt,
                        dest,
                        hasBoth ? -36 : idx % 2 === 0 ? -28 : 22,
                        9
                      )}
                      fill="none"
                      stroke="#22c55e"
                      strokeWidth={isSelected ? '3.1' : '2.1'}
                      strokeOpacity={isDimmed ? '0.2' : '0.92'}
                      markerEnd="url(#ride-arrow-green)"
                    />
                  )}
                  {dest.eventCount > 0 && (
                    <path
                      d={buildCurvedArrowPath(
                        malatyaPt,
                        dest,
                        hasBoth ? 32 : idx % 2 === 0 ? 26 : -26,
                        9
                      )}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={isSelected ? '3.0' : '2.0'}
                      strokeDasharray={hasBoth ? '6 3' : undefined}
                      strokeOpacity={isDimmed ? '0.2' : '0.92'}
                      markerEnd="url(#event-arrow-blue)"
                    />
                  )}
                </g>
              );
            })}

            {/* Gidilen Hedef Noktalar (İl & İlçe Pinleri) */}
            {destinations.map((dest) => {
              const isSelected = selectedDestination && normTr(selectedDestination) === normTr(dest.name);
              const isHovered = hovered?.id === dest.id;
              const hasRide = dest.rideCount > 0;
              const hasEvent = dest.eventCount > 0;
              const hasBoth = hasRide && hasEvent;
              const pinColor = hasRide ? '#22c55e' : '#38bdf8';

              return (
                <g
                  key={dest.id}
                  onMouseEnter={() => setHovered(dest)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => handleToggleDestination(dest.name)}
                  className="cursor-pointer"
                >
                  <circle cx={dest.x} cy={dest.y} r="13" fill="transparent" />
                  {(isSelected || isHovered) && (
                    <circle
                      cx={dest.x}
                      cy={dest.y}
                      r="10.5"
                      fill={pinColor}
                      fillOpacity="0.24"
                    />
                  )}
                  {/* Hem sürüş hem etkinlik olan noktada çift halka */}
                  {hasBoth && (
                    <circle
                      cx={dest.x}
                      cy={dest.y}
                      r={isSelected || isHovered ? '8.2' : '7.0'}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.8"
                    />
                  )}
                  <circle
                    cx={dest.x}
                    cy={dest.y}
                    r={isSelected || isHovered ? '6.0' : dest.isDistrict ? '4.4' : '5.2'}
                    fill={pinColor}
                    stroke="#070707"
                    strokeWidth="1.5"
                  />
                  <text
                    x={dest.x}
                    y={dest.y - 10}
                    textAnchor="middle"
                    fill={isSelected || isHovered ? '#ffffff' : hasRide ? '#bbf7d0' : '#bae6fd'}
                    fontSize={isSelected || isHovered ? '11.5' : '8.8'}
                    fontWeight="700"
                    style={{ paintOrder: 'stroke', stroke: '#070707', strokeWidth: '3px' }}
                  >
                    {dest.name}
                  </text>
                </g>
              );
            })}

            {/* Malatya Merkez Üssü (Altın Vurgu) */}
            <g>
              <circle cx={malatyaPt.x} cy={malatyaPt.y} r="14" fill="#efbc4b" fillOpacity="0.16" />
              <circle cx={malatyaPt.x} cy={malatyaPt.y} r="7.5" fill="#efbc4b" stroke="#070707" strokeWidth="2" />
              <text
                x={malatyaPt.x}
                y={malatyaPt.y + 19}
                textAnchor="middle"
                fill="#efbc4b"
                fontSize="11.5"
                fontWeight="800"
                style={{ paintOrder: 'stroke', stroke: '#070707', strokeWidth: '3.5px' }}
              >
                MALATYA (ÜS)
              </text>
            </g>
          </svg>
        </div>

        {/* Seçili / Üzerine Gelinen Nokta Bilgi Şeridi (Mobil & Masaüstü) */}
        {activeInfo ? (
          <div className="mt-2 px-3 py-2 rounded-lg bg-[#111] border border-[#22c55e44] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: activeInfo.rideCount > 0 ? '#22c55e' : '#38bdf8' }}
              />
              <span className="font-stencil text-white tracking-wide">{activeInfo.name.toUpperCase()}</span>
              {activeInfo.isDistrict && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1a1a1a] text-[#888] font-stencil">
                  İLÇE / ROTA
                </span>
              )}
              {activeInfo.eventTitles.length > 0 && (
                <span className="text-[10px] text-[#7dd3fc] truncate max-w-[220px] sm:max-w-[340px]">
                  • {activeInfo.eventTitles.join(', ')}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px] font-stencil">
              {activeInfo.rideCount > 0 && (
                <span className="text-[#4ade80]">{activeInfo.rideCount} SÜRÜŞ</span>
              )}
              {activeInfo.eventCount > 0 && (
                <span className="text-[#38bdf8]">{activeInfo.eventCount} ETKİNLİK</span>
              )}
              {activeInfo.totalKm > 0 && (
                <span className="text-[#efbc4b]">{activeInfo.totalKm.toLocaleString('tr-TR')} KM</span>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-2 px-3 py-1.5 rounded-lg bg-[#0d0d0d] border border-[#1a1a1a] text-[11px] text-[#666] flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <Compass size={12} className="text-[#22c55e] flex-shrink-0" />
              Onaylanan sürüşler ve konumu belli etkinlikler otomatik haritaya işlenir.
            </span>
            <span className="hidden sm:inline font-mono text-[10px] text-[#444]">
              {destinations.length} aktif nokta
            </span>
          </div>
        )}
      </div>

      {/* Alt Gösterge (Legend) + Hızlı Nokta Filtre Çipleri (Telefonlar İçin Kaydırılabilir) */}
      <div className="px-3.5 sm:px-5 py-3 bg-[#0a0a0a] border-t border-[#1a1a1a] space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
          <div className="flex items-center gap-2 bg-[#111] border border-[#22c55e33] rounded-lg px-2.5 py-1.5">
            <span className="w-5 h-0.5 bg-[#22c55e] relative flex-shrink-0">
              <span className="absolute right-0 -top-[3px] border-l-[5px] border-l-[#22c55e] border-y-[3.5px] border-y-transparent" />
            </span>
            <span className="text-[#ccc] leading-tight">
              <strong className="text-[#4ade80] font-stencil">YEŞİL OK:</strong> Onaylı Sürüşler
            </span>
          </div>
          <div className="flex items-center gap-2 bg-[#111] border border-[#38bdf833] rounded-lg px-2.5 py-1.5">
            <span className="w-5 h-0.5 bg-[#38bdf8] relative flex-shrink-0">
              <span className="absolute right-0 -top-[3px] border-l-[5px] border-l-[#38bdf8] border-y-[3.5px] border-y-transparent" />
            </span>
            <span className="text-[#ccc] leading-tight">
              <strong className="text-[#38bdf8] font-stencil">MAVİ OK:</strong> Etkinlik Noktaları
            </span>
          </div>
          <div className="flex items-center gap-2 bg-[#111] border border-[#efbc4b33] rounded-lg px-2.5 py-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#efbc4b] flex-shrink-0" />
            <span className="text-[#ccc] leading-tight">
              <strong className="text-[#efbc4b] font-stencil">ALTIN ÜS:</strong> TRCC Malatya
            </span>
          </div>
        </div>

        {destinations.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
            {destinations.map((d) => {
              const isSel = selectedDestination && normTr(selectedDestination) === normTr(d.name);
              const isEventOnly = d.rideCount === 0 && d.eventCount > 0;
              return (
                <button
                  key={`chip-${d.id}`}
                  onClick={() => handleToggleDestination(d.name)}
                  className={`flex-shrink-0 px-2.5 py-1 rounded-full text-[11px] font-stencil border transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isSel
                      ? isEventOnly
                        ? 'bg-[#38bdf8] text-black border-[#38bdf8]'
                        : 'bg-[#22c55e] text-black border-[#22c55e]'
                      : isEventOnly
                        ? 'bg-[#121212] text-[#7dd3fc] border-[#38bdf844] hover:border-[#38bdf8] hover:text-white'
                        : 'bg-[#121212] text-[#bbb] border-[#242424] hover:border-[#22c55e66] hover:text-white'
                  }`}
                >
                  <MapPin
                    size={10}
                    className={
                      isSel ? 'text-black' : isEventOnly ? 'text-[#38bdf8]' : 'text-[#22c55e]'
                    }
                  />
                  <span>{d.name}</span>
                  <span className={`text-[10px] ${isSel ? 'text-black/80' : 'text-[#666]'}`}>
                    ({d.rideCount + d.eventCount})
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
