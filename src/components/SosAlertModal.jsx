import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  X,
  Phone,
  Navigation,
  MessageCircle,
  Bike,
  Droplets,
  Volume2,
  VolumeX,
  Clock,
  MapPin,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

// Web Audio API ile gerçek S.O.S. (... --- ...) acil uyarı sireni
function playSosSiren(audioCtxRef, activeRef) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;

    // Morse S.O.S: 3 kısa, 3 uzun, 3 kısa (ms)
    const pattern = [
      150, 80, 150, 80, 150, 220,
      400, 100, 400, 100, 400, 220,
      150, 80, 150, 80, 150,
    ];

    let offset = ctx.currentTime + 0.05;
    for (let cycle = 0; cycle < 2; cycle += 1) {
      for (let i = 0; i < pattern.length; i += 2) {
        const dur = pattern[i] / 1000;
        const gap = (pattern[i + 1] || 350) / 1000;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(i >= 6 && i <= 10 ? 740 : 960, offset);

        gain.gain.setValueAtTime(0.001, offset);
        gain.gain.exponentialRampToValueAtTime(0.22, offset + 0.02);
        gain.gain.setValueAtTime(0.22, offset + dur - 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, offset + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(offset);
        osc.stop(offset + dur);

        offset += dur + gap;
      }
      offset += 0.45;
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(pattern);
    }
    activeRef.current = true;
  } catch {
    // Tarayıcı otomatik ses izni vermezse sessizce devam et
  }
}

export default function SosAlertModal({ notification, onClose }) {
  const { users } = useApp();
  const [muted, setMuted] = useState(false);
  const audioCtxRef = useRef(null);
  const sirenActiveRef = useRef(false);

  const stopSiren = () => {
    try {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(0);
      }
    } catch {
      // ignore
    }
    sirenActiveRef.current = false;
  };

  useEffect(() => {
    if (!notification) return undefined;
    playSosSiren(audioCtxRef, sirenActiveRef);
    return () => stopSiren();
  }, [notification]);

  if (!notification) return null;

  const sos = notification.sosData || {};
  const rawNick = (sos.nick || notification.title?.replace(/🚨\s*ACİL YOL YARDIMI:\s*/i, '') || 'ÜYE').trim().toUpperCase();

  // Eski veya yeni tüm SOS bildirimlerinde üyenin güncel telefon, kan grubu, acil kişi ve motor bilgilerini canlı üye listesinden eşleştir
  const matchedMember = (users || []).find(
    (u) =>
      (sos.userId && String(u.id) === String(sos.userId)) ||
      (notification.excludeUserId && String(u.id) === String(notification.excludeUserId)) ||
      (u.nick && u.nick.trim().toUpperCase() === rawNick)
  );

  const nick = (matchedMember?.nick || rawNick || 'ÜYE').toUpperCase();
  const fullName = sos.name || matchedMember?.name || '';
  const bloodGroup = sos.bloodGroup || matchedMember?.bloodGroup || '';
  const phoneDisplay = sos.phone || matchedMember?.phone || '';
  const emergencyPhone = sos.emergencyPhone || matchedMember?.emergencyPhone || '';
  const bikeText =
    sos.bike ||
    (matchedMember?.bike?.brand
      ? `${matchedMember.bike.brand} ${matchedMember.bike.model || ''}${matchedMember.bike.plate ? ` (${matchedMember.bike.plate})` : ''}`.trim()
      : '');

  const rawBodyClean = (notification.body || '').replace(/\s*\|\s*Konum:\s*https?:\/\/[^\s]+/i, '').trim();
  const reasonText = sos.reason || rawBodyClean.split('—')[0]?.trim() || 'Acil Destek Gerekli';
  const noteText =
    sos.note ||
    (rawBodyClean.includes('—') ? rawBodyClean.split('—').slice(1).join('—').trim() : '');

  const mapsUrl =
    sos.mapsLink ||
    (sos.lat && sos.lng ? `https://www.google.com/maps/dir/?api=1&destination=${sos.lat},${sos.lng}` : '') ||
    (notification.body?.match(/https?:\/\/[^\s]+/)?.[0] || '');

  const navUrl =
    sos.lat && sos.lng
      ? `https://www.google.com/maps/dir/?api=1&destination=${sos.lat},${sos.lng}`
      : mapsUrl;

  const cleanPhone = phoneDisplay.replace(/[^\d+]/g, '');
  const cleanEmergencyPhone = emergencyPhone.replace(/[^\d+]/g, '');
  const waPhone = cleanPhone.replace(/^\+/, '').replace(/^0/, '90');

  const timeText = notification.createdAt
    ? new Date(notification.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) +
      ' • ' +
      new Date(notification.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' })
    : '';

  const handleToggleMute = () => {
    if (muted) {
      setMuted(false);
      playSosSiren(audioCtxRef, sirenActiveRef);
    } else {
      setMuted(true);
      stopSiren();
    }
  };

  return (
    <div
      className="modal-overlay !p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-y-auto"
      onClick={() => {
        stopSiren();
        onClose();
      }}
      style={{ zIndex: 10000 }}
    >
      <div
        className="w-full max-w-[440px] mx-auto my-auto rounded-2xl bg-[#0c0c0c] border-2 border-[#e40615] shadow-[0_0_70px_rgba(228,6,21,0.5)] overflow-hidden fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Kırmızı Acil Üst Başlık */}
        <div className="bg-gradient-to-r from-[#e40615] via-[#b91c1c] to-[#e40615] px-4 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-black/30 border border-white/25 flex items-center justify-center text-white animate-pulse flex-shrink-0">
              <AlertTriangle size={22} />
            </div>
            <div className="min-w-0">
              <div className="font-stencil text-white text-base sm:text-lg leading-none tracking-wider">
                🚨 ACİL YOL YARDIMI (S.O.S)
              </div>
              {timeText && (
                <div className="text-[11px] text-white/85 font-mono mt-1 flex items-center gap-1">
                  <Clock size={11} /> {timeText}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              title={muted ? 'Siren sesini aç' : 'Siren sesini kapat'}
              className="w-8 h-8 rounded-lg bg-black/30 text-white hover:bg-black/50 flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
            <button
              type="button"
              onClick={() => {
                stopSiren();
                onClose();
              }}
              aria-label="Kapat"
              className="w-8 h-8 rounded-lg bg-black/40 text-white hover:bg-black/70 flex items-center justify-center cursor-pointer"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Bilgi Kartı Gövdesi */}
        <div className="p-4 sm:p-5 space-y-4">
          {/* Üye Kimlik & Kan Grubu */}
          <div className="p-3.5 rounded-xl bg-[#141414] border border-[#e4061544] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-stencil text-[#f87171] tracking-widest">YARDIM İSTEYEN ÜYE</div>
              <div className="font-stencil text-white text-2xl leading-tight truncate mt-0.5">{nick}</div>
              {fullName && <div className="text-xs text-[#bbb]">{fullName}</div>}
              {phoneDisplay && (
                <div className="text-xs text-[#efbc4b] font-mono mt-1 flex items-center gap-1.5">
                  <Phone size={12} /> {phoneDisplay}
                </div>
              )}
            </div>
            {bloodGroup && (
              <div className="px-3 py-1.5 rounded-xl bg-[#e4061522] border border-[#e40615] text-center flex-shrink-0">
                <div className="text-[9px] font-stencil text-[#f87171] flex items-center justify-center gap-1">
                  <Droplets size={10} /> KAN
                </div>
                <div className="font-stencil text-white text-base leading-none mt-0.5">{bloodGroup}</div>
              </div>
            )}
          </div>

          {/* Belirgin Durum / Olay Kutusu */}
          <div className="p-4 rounded-xl bg-[#e4061524] border-2 border-[#e40615] shadow-[0_0_24px_rgba(228,6,21,0.22)] space-y-2.5">
            <div className="text-[10px] font-stencil text-[#fca5a5] tracking-widest flex items-center gap-1.5">
              <AlertTriangle size={13} className="text-[#efbc4b]" /> BİLDİRİLEN DURUM / OLAY
            </div>
            <div className="font-stencil text-white text-xl sm:text-2xl leading-snug tracking-wide uppercase">
              ⚠️ {reasonText}
            </div>
            {noteText && (
              <div className="p-2.5 rounded-lg bg-black/45 border border-[#e4061544] text-sm text-white leading-relaxed whitespace-pre-wrap">
                {noteText}
              </div>
            )}
            <div className="pt-2 border-t border-[#e4061533] flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              {bikeText && (
                <span className="flex items-center gap-1.5 text-[#efbc4b] font-stencil">
                  <Bike size={14} /> {bikeText}
                </span>
              )}
              {sos.lat && sos.lng && (
                <span className="flex items-center gap-1 text-[11px] font-mono text-[#4ade80]">
                  <MapPin size={12} /> {sos.lat}, {sos.lng}
                </span>
              )}
            </div>
          </div>

          {/* Tek Tıkla İlgili Uygulamaya Git (Haritalar, Telefon, WhatsApp) */}
          <div className="space-y-2.5">
            {navUrl ? (
              <a
                href={navUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-[#efbc4b] hover:bg-[#facc60] text-black font-stencil text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(239,188,75,0.35)] transition-all"
              >
                <Navigation size={17} /> HARİTALARDA AÇ &amp; YOL TARİFİ AL
              </a>
            ) : (
              <div className="p-2.5 rounded-xl bg-[#181818] border border-[#262626] text-center text-xs text-[#888]">
                Üye GPS konumu paylaşmadı — telefon veya WhatsApp ile ulaşabilirsiniz.
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {cleanPhone ? (
                <a
                  href={`tel:${cleanPhone}`}
                  className="py-2.5 px-3 rounded-xl bg-[#e40615] hover:bg-[#ff1a2a] text-white font-stencil text-xs flex items-center justify-center gap-1.5 transition-all"
                >
                  <Phone size={15} /> HEMEN ARA
                </a>
              ) : (
                <div className="py-2.5 px-3 rounded-xl bg-[#181818] text-[#555] font-stencil text-xs flex items-center justify-center gap-1.5">
                  <Phone size={14} /> Tel Kayıtsız
                </div>
              )}

              {waPhone ? (
                <a
                  href={`https://api.whatsapp.com/send?phone=${waPhone}&text=${encodeURIComponent(`Gardaş ${nick}, SOS bildirimini gördüm, durumun nasıl? Yoldayım / destek için arıyorum.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white font-stencil text-xs flex items-center justify-center gap-1.5 transition-all"
                >
                  <MessageCircle size={15} /> WHATSAPP
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    stopSiren();
                    onClose();
                  }}
                  className="btn-outline text-xs"
                >
                  Kapat
                </button>
              )}
            </div>

            {cleanEmergencyPhone && (
              <a
                href={`tel:${cleanEmergencyPhone}`}
                className="w-full py-2 px-3 rounded-xl bg-[#f9731618] border border-[#f9731655] text-[#fb923c] hover:bg-[#f97316] hover:text-black font-stencil text-xs flex items-center justify-center gap-1.5 transition-all"
              >
                <Phone size={13} /> ACİL YAKINI ARA: {emergencyPhone}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
