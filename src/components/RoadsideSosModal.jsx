import React, { useState } from 'react';
import { X, AlertTriangle, MapPin, Send, MessageCircle, Navigation, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import toast from 'react-hot-toast';
import { playSosMorseSiren } from '../utils/sosAudio';

const QUICK_REASONS = [
  'Lastik patladı',
  'Motosiklet arızası',
  'Yakıt bitti',
  'Kaza / Acil destek gerekli',
];

export default function RoadsideSosModal({ onClose }) {
  const { currentUser, broadcastNotification } = useApp();
  const [reason, setReason] = useState('Motosiklet arızası');
  const [customNote, setCustomNote] = useState('');
  const [coords, setCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [sending, setSending] = useState(false);

  const mapsLink = coords
    ? `https://www.google.com/maps?q=${coords.lat},${coords.lng}`
    : '';

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Cihazınız GPS konum paylaşımını desteklemiyor.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        });
        setLocating(false);
        toast.success('GPS konumunuz alındı!');
      },
      (err) => {
        setLocating(false);
        toast.error('Konum alınamadı. Lütfen konum iznini açın. (' + err.message + ')');
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const buildMessage = () => {
    const nick = (currentUser?.nick || 'Üye').toUpperCase();
    const bike = currentUser?.bike?.brand
      ? `${currentUser.bike.brand} ${currentUser.bike.model || ''} (${currentUser.bike.plate || 'Plakasız'})`
      : '';
    const lines = [
      `🚨 *TRCC MALATYA ACİL YOL YARDIMI*`,
      `👤 *Üye:* ${nick}${currentUser?.name ? ` (${currentUser.name})` : ''}`,
      currentUser?.phone ? `📞 *Tel:* ${currentUser.phone}` : null,
      bike ? `🏍️ *Motor:* ${bike}` : null,
      currentUser?.bloodGroup ? `🩸 *Kan Grubu:* ${currentUser.bloodGroup}` : null,
      `⚠️ *Durum:* ${reason}`,
      customNote.trim() ? `💬 *Not:* ${customNote.trim()}` : null,
      mapsLink ? `📍 *Konum:* ${mapsLink}` : '📍 *Konum:* (Henüz GPS alınmadı)',
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handleWhatsAppShare = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildMessage())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handlePanelBroadcast = async () => {
    setSending(true);
    // Yardım isteyen kişinin kendi telefonunda da anında Mors S.O.S. (... --- ...) sireni + titreşimi çalsın
    playSosMorseSiren(1);
    try {
      const nick = (currentUser?.nick || 'Üye').toUpperCase();
      const bikeStr = currentUser?.bike?.brand
        ? `${currentUser.bike.brand} ${currentUser.bike.model || ''}${currentUser.bike.plate ? ` (${currentUser.bike.plate})` : ''}`.trim()
        : '';
      const sosId = Date.now();
      await broadcastNotification({
        id: sosId,
        type: 'sos',
        title: `🚨 ACİL YOL YARDIMI: ${nick}`,
        body: `${reason}${customNote.trim() ? ' — ' + customNote.trim() : ''}${coords ? ' • 📍 GPS Konumu Eklendi (Harita için dokun)' : ''}`,
        url: `/?sos=${sosId}`,
        sosData: {
          userId: currentUser?.id ? String(currentUser.id) : '',
          nick,
          name: currentUser?.name || '',
          phone: currentUser?.phone || '',
          emergencyPhone: currentUser?.emergencyPhone || '',
          bloodGroup: currentUser?.bloodGroup || '',
          bike: bikeStr,
          reason,
          note: customNote.trim(),
          lat: coords?.lat || '',
          lng: coords?.lng || '',
          mapsLink: mapsLink || '',
        },
        excludeUserId: currentUser?.id,
      });
      toast.success('🚨 Acil S.O.S bildirimi tüm kulüp üyelerine gönderildi!');
      onClose();
    } catch (err) {
      toast.error('Bildirim gönderilemedi: ' + (err.message || 'Hata'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="modal border-2 border-[#e40615] shadow-[0_0_60px_rgba(228,6,21,0.3)]"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 460 }}
      >
        <div className="modal-header bg-[#e4061518] border-b border-[#e4061533]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#e40615] text-white flex items-center justify-center animate-pulse">
              <AlertTriangle size={20} />
            </div>
            <div>
              <div className="font-stencil text-white text-lg leading-tight">ACİL YOL YARDIMI (SOS)</div>
              <div className="text-[11px] text-[#f87171]">GPS konumunu al ve kulübe anında bildir</div>
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-1.5 text-[#888] hover:text-white">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body space-y-4">
          {/* 1. Konum Al */}
          <div className="p-3.5 rounded-xl bg-[#0e0e0e] border border-[#222] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-stencil text-[#efbc4b] flex items-center gap-1.5">
                <MapPin size={14} /> 1. GPS KONUMUNU AL
              </span>
              {coords && (
                <span className="text-[10px] font-mono text-[#4ade80]">
                  ✓ {coords.lat}, {coords.lng}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleGetLocation}
              disabled={locating}
              className="btn-outline w-full border-[#efbc4b44] text-[#efbc4b] hover:bg-[#efbc4b] hover:text-black"
            >
              {locating ? <Loader2 size={15} className="animate-spin" /> : <Navigation size={15} />}
              {locating ? 'GPS Konumu Alınıyor...' : coords ? 'Konumu Yenile' : 'Şu Anki Konumumu Al'}
            </button>
          </div>

          {/* 2. Durum Seç */}
          <div className="form-group">
            <label className="form-label">2. DURUMUNUZ</label>
            <div className="grid grid-cols-2 gap-2">
              {QUICK_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setReason(r)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border text-left transition-all cursor-pointer ${
                    reason === r
                      ? 'bg-[#e4061522] border-[#e40615] text-white'
                      : 'bg-[#111] border-[#222] text-[#888] hover:border-[#444]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Ek Not */}
          <div className="form-group">
            <label className="form-label">3. EK AÇIKLAMA (İSTEĞE BAĞLI)</label>
            <input
              className="input"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Örn: Darende çıkışı benzinlik karşısı..."
            />
          </div>
        </div>

        <div className="modal-footer flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="btn-green flex-1"
          >
            <MessageCircle size={15} /> WhatsApp'ta Paylaş
          </button>
          <button
            type="button"
            onClick={handlePanelBroadcast}
            disabled={sending}
            className="btn-red flex-1"
          >
            <Send size={15} /> {sending ? 'Gönderiliyor...' : 'Panele Acil Bildir'}
          </button>
        </div>
      </div>
    </div>
  );
}
