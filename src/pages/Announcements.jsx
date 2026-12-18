import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Megaphone, X, MapPin, Calendar, Edit3, CheckCircle2, XCircle, HelpCircle, Bell, Clock, MessageCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Announcements() {
  const { announcements, addAnnouncement, deleteAnnouncement, updateAnnouncement, hasRole, currentUser, users, memberOfMonth } = useApp();
  const canPost = hasRole(['Başkan', 'Yol Kaptanı', 'Koordinatör', 'Disiplin', 'Koç', 'Sayman']);

  const isMotmAnnouncement = (a) =>
    Boolean(a?.isMotm) ||
    (a?.title || '').toUpperCase().includes('AYIN ÜYESİ') ||
    (a?.title || '').toUpperCase().includes('AYIN UYESI');

  // formType: null | 'event' | 'announce'
  const [formType, setFormType] = useState(null);
  const [editId, setEditId] = useState(null);

  // Etkinlik formu
  const [eventForm, setEventForm] = useState({ title: '', desc: '', date: '', location: '' });
  // Duyuru formu
  const [annForm, setAnnForm] = useState({ title: '', desc: '', date: '' });

  const openEventForm = () => {
    setEventForm({ title: '', desc: '', date: '', location: '' });
    setEditId(null);
    setFormType('event');
  };

  const openAnnForm = () => {
    setAnnForm({ title: '', desc: '', date: '' });
    setEditId(null);
    setFormType('announce');
  };

  const closeForm = () => { setFormType(null); setEditId(null); };

  const handleSubmitEvent = (e, alsoShareWhatsApp = false) => {
    if (e) e.preventDefault();
    if (!eventForm.title.trim()) { toast.error('Başlık zorunlu.'); return; }
    const data = { ...eventForm, isEvent: true };
    if (editId) {
      updateAnnouncement(editId, data);
      toast.success('Etkinlik güncellendi!');
    } else {
      addAnnouncement(data, currentUser.nick);
      toast.success('Etkinlik yayınlandı! Tüm üyeler görecek.');
    }
    if (alsoShareWhatsApp) {
      handleShareWhatsApp(data);
    }
    closeForm();
  };

  const handleSubmitAnn = (e, alsoShareWhatsApp = false) => {
    if (e) e.preventDefault();
    if (!annForm.title.trim()) { toast.error('Başlık zorunlu.'); return; }
    const data = { ...annForm, isEvent: false };
    if (editId) {
      updateAnnouncement(editId, data);
      toast.success('Duyuru güncellendi!');
    } else {
      addAnnouncement(data, currentUser.nick);
      toast.success('Duyuru yayınlandı! Tüm üyeler görecek.');
    }
    if (alsoShareWhatsApp) {
      handleShareWhatsApp(data);
    }
    closeForm();
  };

  const handleEdit = (ann) => {
    if (ann.isEvent !== false && !isMotmAnnouncement(ann)) {
      setEventForm({ title: ann.title || '', desc: ann.desc || '', date: ann.date || '', location: ann.location || '' });
      setFormType('event');
    } else {
      setAnnForm({ title: ann.title || '', desc: ann.desc || '', date: ann.date || '' });
      setFormType('announce');
    }
    setEditId(ann.id);
  };

  const handleDelete = (id) => {
    if (typeof window !== 'undefined' && window.confirm) {
      if (window.confirm('Bu duyuruyu/etkinliği silmek istediğinize emin misiniz?')) {
        deleteAnnouncement(id);
        toast.success('Silindi.');
      }
    } else {
      deleteAnnouncement(id);
      toast.success('Silindi.');
    }
  };

  const handleAttendance = (annId, status) => {
    const ann = announcements.find(a => a.id === annId);
    if (!ann || !currentUser?.id) return;
    const uid = String(currentUser.id);
    let newAttendance = {};
    Object.entries(ann.attendance || {}).forEach(([k, v]) => { newAttendance[String(k)] = v; });
    if (newAttendance[uid] === status) { delete newAttendance[uid]; }
    else { newAttendance[uid] = status; }
    updateAnnouncement(annId, { attendance: newAttendance });
  };

  // Aktif duyurular: saatiyle birlikte geçtiyse gösterme → arşive düştü (Ayın Üyesi belirlenen bitiş gününe kadar aktif kalır)
  const visibleAnnouncements = useMemo(() => {
    const now = new Date();
    const currentMonthStr = now.toISOString().substring(0, 7);
    const todayDay = now.getDate();
    return (announcements || []).filter(a => {
      if (a.targetRole && !hasRole([a.targetRole])) return false;
      if (isMotmAnnouncement(a) && memberOfMonth && memberOfMonth.month === currentMonthStr && memberOfMonth.userId) {
        const revealDay = parseInt(memberOfMonth.revealDate || '15', 10);
        const hideDay   = parseInt(memberOfMonth.hideDate   || '25', 10);
        const motmUser  = (users || []).find(u => String(u.id) === String(memberOfMonth.userId));
        const matchesCurrentMotm = (a.motmMonth === currentMonthStr) || (motmUser && (a.title || '').toUpperCase().includes(motmUser.nick.toUpperCase()));
        if (matchesCurrentMotm) {
          return (todayDay >= revealDay || memberOfMonth.announced) && todayDay <= hideDay;
        }
      }
      if (a.date) {
        const annDate = a.date.length > 10 ? new Date(a.date) : new Date(a.date + 'T23:59:59');
        if (annDate < now) return false;
      }
      return true;
    }).sort((a, b) => {
      // Etkinlikler önce, sonra duyurular; ikisi de tarih sırasına göre
      const aIsEv = a.isEvent !== false && !isMotmAnnouncement(a);
      if (aIsEv && a.date && b.date) return new Date(a.date) - new Date(b.date);
      return b.id - a.id;
    });
  }, [announcements, hasRole, memberOfMonth, users]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    if (dateStr.includes('T')) {
      const d = new Date(dateStr);
      return d.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        + ' — '
        + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    }
    return new Date(dateStr).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  };

  const handleShareWhatsApp = (ann) => {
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
      // Duyurularda geçerlilik/bitiş tarihi (ann.date) kafa karıştırmaması için gizlenir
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

    const wpUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(wpUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="page-header">
        <div>
          <h1 className="page-title">ETKİNLİKLER & DUYURULAR</h1>
          <p className="page-sub">İl Yönetimi yayınlayabilir</p>
        </div>
        {canPost && !formType && (
          <div className="flex gap-2">
            <button
              onClick={openEventForm}
              className="btn-gold"
            >
              <Calendar size={15} />
              <span className="hidden sm:inline">Etkinlik Duyur</span>
              <span className="sm:hidden">Etkinlik</span>
            </button>
            <button
              onClick={openAnnForm}
              className="btn-outline border-[#333] hover:border-[#efbc4b] text-[#888] hover:text-[#efbc4b]"
            >
              <Bell size={15} />
              <span className="hidden sm:inline">Duyuru Ekle</span>
              <span className="sm:hidden">Duyuru</span>
            </button>
          </div>
        )}
      </div>

      {/* Etkinlik Formu */}
      {formType === 'event' && canPost && (
        <div className="card fade-in border-[#efbc4b55] shadow-[0_0_20px_rgba(239,188,75,0.05)]">
          <div className="card-header bg-[#efbc4b11]">
            <span className="font-stencil text-[#efbc4b] flex items-center gap-2">
              <Calendar size={16} />
              {editId ? 'ETKİNLİĞİ DÜZENLE' : 'YENİ ETKİNLİK DUYUR'}
            </span>
            <button onClick={closeForm} className="btn-ghost p-1"><X size={16} /></button>
          </div>
          <form onSubmit={handleSubmitEvent}>
            <div className="card-body space-y-4">
              <div className="form-group">
                <label className="form-label">ETKİNLİK ADI *</label>
                <input
                  className="input"
                  value={eventForm.title}
                  onChange={e => setEventForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="Örn: Tunceli Sürüşü, Toplantı..."
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label flex items-center gap-1.5">
                    <Clock size={12} className="text-[#efbc4b]" />
                    ETKİNLİK TARİHİ & SAATİ
                  </label>
                  <input
                    className="input"
                    type="datetime-local"
                    value={eventForm.date}
                    onChange={e => setEventForm(p => ({ ...p, date: e.target.value }))}
                    required
                  />
                  <div className="text-[#555] text-[10px] mt-1">Bu saat dolunca etkinlik otomatik arşive geçer</div>
                </div>
                <div className="form-group">
                  <label className="form-label flex items-center gap-1.5">
                    <MapPin size={12} className="text-[#efbc4b]" />
                    BULUŞMA YERİ
                  </label>
                  <input
                    className="input"
                    value={eventForm.location}
                    onChange={e => setEventForm(p => ({ ...p, location: e.target.value }))}
                    placeholder="Heykel Meydanı..."
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">AÇIKLAMA</label>
                <textarea
                  className="input resize-none"
                  rows={3}
                  value={eventForm.desc}
                  onChange={e => setEventForm(p => ({ ...p, desc: e.target.value }))}
                  placeholder="Rota, güzergah, önemli notlar..."
                />
              </div>
              <div className="flex flex-wrap gap-2 justify-end">
                <button type="button" onClick={closeForm} className="btn-outline">İptal</button>
                <button
                  type="button"
                  onClick={() => handleSubmitEvent(null, true)}
                  className="btn-outline border-[#16a34a66] bg-[#16a34a18] text-[#4ade80] hover:bg-[#16a34a] hover:text-white"
                >
                  <MessageCircle size={14} /> Yayınla &amp; WhatsApp'ta Paylaş
                </button>
                <button type="submit" className="btn-gold">
                  <Calendar size={14} /> {editId ? 'Güncelle' : 'Etkinlik Yayınla'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Duyuru Formu */}
      {formType === 'announce' && canPost && (
        <div className="card fade-in border-[#33333355]">
          <div className="card-header">
            <span className="font-stencil text-white flex items-center gap-2">
              <Bell size={16} />
              {editId ? 'DUYURUYU DÜZENLE' : 'YENİ DUYURU EKLE'}
            </span>
            <button onClick={closeForm} className="btn-ghost p-1"><X size={16} /></button>
          </div>
          <form onSubmit={handleSubmitAnn}>
            <div className="card-body space-y-4">
              <div className="form-group">
                <label className="form-label">BAŞLIK *</label>
                <input
                  className="input"
                  value={annForm.title}
                  onChange={e => setAnnForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="Duyuru başlığı..."
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label flex items-center gap-1.5">
                  <Clock size={12} className="text-[#555]" />
                  DUYURU GEÇERLİLİK TARİHİ (Opsiyonel)
                </label>
                <input
                  className="input"
                  type="datetime-local"
                  value={annForm.date}
                  onChange={e => setAnnForm(p => ({ ...p, date: e.target.value }))}
                />
                <div className="text-[#555] text-[10px] mt-1">Doldurulursa bu tarihten sonra otomatik arşive geçer</div>
              </div>
              <div className="form-group">
                <label className="form-label">DUYURU METNİ *</label>
                <textarea
                  className="input resize-none"
                  rows={4}
                  value={annForm.desc}
                  onChange={e => setAnnForm(p => ({ ...p, desc: e.target.value }))}
                  placeholder="Tüm üyeler görecek..."
                  required
                />
              </div>
              <div className="flex flex-wrap gap-2 justify-end">
                <button type="button" onClick={closeForm} className="btn-outline">İptal</button>
                <button
                  type="button"
                  onClick={() => handleSubmitAnn(null, true)}
                  className="btn-outline border-[#16a34a66] bg-[#16a34a18] text-[#4ade80] hover:bg-[#16a34a] hover:text-white"
                >
                  <MessageCircle size={14} /> Yayınla &amp; WhatsApp'ta Paylaş
                </button>
                <button type="submit" className="btn-gold">
                  <Bell size={14} /> {editId ? 'Güncelle' : 'Duyuru Yayınla'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Liste */}
      {visibleAnnouncements.length === 0 ? (
        <div className="card p-16 text-center">
          <Megaphone size={40} className="mx-auto text-[#222] mb-4" />
          <div className="text-[#444] font-stencil">Henüz aktif etkinlik/duyuru yok.</div>
          {canPost && (
            <div className="flex gap-3 justify-center mt-6">
              <button onClick={openEventForm} className="btn-gold btn-sm"><Calendar size={13} /> Etkinlik Duyur</button>
              <button onClick={openAnnForm} className="btn-outline btn-sm"><Bell size={13} /> Duyuru Ekle</button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {visibleAnnouncements.map(ann => {
            const myStatus = ann.attendance?.[String(currentUser.id)];
            const att = ann.attendance || {};
            const katilanlar = Object.entries(att).filter(([uid, st]) => st === 'Katılıyorum').map(([uid]) => users.find(u => String(u.id) === String(uid))?.nick || 'Bilinmeyen');
            const katilmayanlar = Object.entries(att).filter(([uid, st]) => st === 'Katılmıyorum').map(([uid]) => users.find(u => String(u.id) === String(uid))?.nick || 'Bilinmeyen');
            const belirsizler = Object.entries(att).filter(([uid, st]) => st === 'Belirsiz').map(([uid]) => users.find(u => String(u.id) === String(uid))?.nick || 'Bilinmeyen');

            const isMotm = isMotmAnnouncement(ann);
            const isEvent = ann.isEvent !== false && !isMotm;
            const motmTargetUser = isMotm
              ? (
                  (memberOfMonth?.userId && ann.motmMonth === memberOfMonth.month
                    ? (users || []).find(u => String(u.id) === String(memberOfMonth.userId))
                    : null) ||
                  (users || []).find(u => u.nick && (ann.title || '').toUpperCase().includes(u.nick.toUpperCase()))
                )
              : null;

            // Kalan süre hesabı (etkinlikler için)
            let countdown = null;
            if (isEvent && ann.date) {
              const diff = new Date(ann.date) - new Date();
              if (diff > 0) {
                const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                if (days > 0) countdown = `${days} gün ${hours} saat kaldı`;
                else if (hours > 0) countdown = `${hours} saat ${mins} dk kaldı`;
                else countdown = `${mins} dakika kaldı!`;
              }
            }

            return (
              <div
                key={ann.id}
                className={`card fade-in transition-all flex flex-col justify-between relative overflow-hidden ${
                  isMotm
                    ? 'border-[#efbc4b66] bg-gradient-to-b from-[#efbc4b14] via-[#0e0e0e] to-[#0a0a0a] shadow-[0_0_24px_rgba(239,188,75,0.12)]'
                    : isEvent
                      ? 'border-[#efbc4b33] bg-gradient-to-b from-[#efbc4b0c] via-[#0e0e0e] to-[#0a0a0a] hover:border-[#efbc4b66]'
                      : 'border-[#222] bg-gradient-to-b from-[#151515] to-[#0b0b0b] hover:border-[#efbc4b44]'
                }`}
              >
                <div className="card-body flex flex-col flex-1">
                  {/* Üst Araç Çubuğu (Sol: Tür Rozeti, Sağ: WhatsApp / Düzenle / Sil) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className={`text-[10px] font-stencil px-2.5 py-0.5 rounded-full tracking-wider whitespace-nowrap ${
                      isMotm
                        ? 'bg-[#efbc4b] text-black'
                        : isEvent
                          ? 'bg-[#efbc4b22] text-[#efbc4b] border border-[#efbc4b44]'
                          : 'bg-[#1a1a1a] text-[#bbb] border border-[#2a2a2a]'
                    }`}>
                      {isMotm ? '🏆 AYIN ÜYESİ' : isEvent ? '📅 ETKİNLİK' : '📢 DUYURU'}
                    </span>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleShareWhatsApp(ann)}
                        className="px-2.5 py-1 rounded-lg bg-[#16a34a1a] border border-[#16a34a55] text-[#4ade80] hover:bg-[#16a34a] hover:text-white transition-colors flex items-center gap-1 text-[11px] font-stencil cursor-pointer"
                        title="WhatsApp Grubunda Paylaş"
                      >
                        <MessageCircle size={13} />
                        <span>WhatsApp</span>
                      </button>
                      {canPost && (
                        <>
                          <button onClick={() => handleEdit(ann)} className="btn-ghost p-1.5 text-[#555] hover:text-[#efbc4b]" title="Düzenle">
                            <Edit3 size={14} />
                          </button>
                          <button onClick={() => handleDelete(ann.id)} className="btn-ghost p-1.5 text-[#555] hover:text-[#e40615]" title="Sil">
                            <X size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Ortalanmış Kulüp Logosu (Ayın Üyesinde Profil Fotoğrafı) + Başlık + Yayınlayan / Düzenleyen */}
                  <div className="flex flex-col items-center text-center pt-1 pb-3">
                    {isMotm ? (
                      <div className="w-16 h-16 rounded-full border-2 border-[#efbc4b] overflow-hidden bg-[#161616] flex items-center justify-center mb-2.5 shadow-[0_0_20px_rgba(239,188,75,0.35)]">
                        {motmTargetUser?.avatar ? (
                          <img
                            src={motmTargetUser.avatar}
                            alt={motmTargetUser.nick || 'Ayın Üyesi'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="font-stencil text-[#efbc4b] text-2xl">
                            {motmTargetUser?.nick?.charAt(0)?.toUpperCase() || '🏆'}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5 border ${
                        isEvent
                          ? 'bg-[#efbc4b15] border-[#efbc4b44] shadow-[0_0_16px_rgba(239,188,75,0.18)]'
                          : 'bg-[#141414] border-[#262626]'
                      }`}>
                        <img
                          src="/logo-malatya.png"
                          alt="TRCC Malatya"
                          className="w-8 h-8 object-contain drop-shadow-[0_0_8px_rgba(239,188,75,0.3)]"
                          onError={(e) => { e.target.style.display = 'none'; }}
                        />
                      </div>
                    )}

                    <h3 className={`font-stencil text-lg sm:text-xl leading-snug tracking-wide ${isEvent || isMotm ? 'text-[#efbc4b]' : 'text-white'}`}>
                      {ann.title}
                    </h3>

                    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 mt-1.5 text-[11px] font-stencil">
                      {ann.author && (
                        <span className="text-[#999]">
                          Yayınlayan: <strong className="text-[#efbc4b]">{ann.author}</strong>
                        </span>
                      )}
                      {ann.updatedBy && (
                        <span className="text-[#777]">
                          • Düzenleyen: <strong className="text-[#ccc]">{ann.updatedBy}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* İnce Altın Ayırıcı + Sol Hizalı Okunaklı Metin */}
                  {ann.desc && (
                    <div className="border-t border-[#1e1e1e] pt-3 flex-1">
                      <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap text-left">
                        {ann.desc}
                      </p>
                    </div>
                  )}

                  {/* Tarih / Konum bilgileri — Sadece Etkinliklerde göster (Duyurularda geçerlilik tarihi kafa karıştırmasın diye gizli) */}
                  {isEvent && (ann.date || ann.location || countdown) && (
                    <div className="flex flex-wrap items-center justify-center gap-2 mt-4 pt-3 border-t border-[#1e1e1e] text-xs">
                      {ann.date && (
                        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141414] border border-[#242424]">
                          <Clock size={12} className="text-[#efbc4b]" />
                          <span className="text-white font-mono text-[11px]">{formatDate(ann.date)}</span>
                        </span>
                      )}
                      {ann.location && (
                        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#141414] border border-[#242424]">
                          <MapPin size={12} className="text-[#efbc4b]" />
                          <span className="text-white text-[11px]">{ann.location}</span>
                        </span>
                      )}
                      {countdown && (
                        <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#16a34a18] border border-[#16a34a44] text-[#4ade80] font-stencil text-[11px] animate-pulse">
                          ⏱ {countdown}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Katılım Butonları — Sadece Etkinlikler */}
                  {isEvent && (
                    <div className="mt-4 pt-3 border-t border-[#111]">
                      <div className="text-[10px] text-[#555] font-stencil mb-2">KATILIM DURUMUNUZ:</div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleAttendance(ann.id, 'Katılıyorum')}
                          className={`btn btn-sm transition-all ${myStatus === 'Katılıyorum' ? 'bg-[#16a34a] text-white border-[#16a34a] shadow-[0_0_12px_rgba(22,163,74,0.3)]' : 'btn-outline border-[#222] text-[#666] hover:border-[#16a34a] hover:text-[#16a34a]'}`}
                        >
                          <CheckCircle2 size={13} /> KATILIYORUM
                        </button>
                        <button
                          onClick={() => handleAttendance(ann.id, 'Katılmıyorum')}
                          className={`btn btn-sm transition-all ${myStatus === 'Katılmıyorum' ? 'bg-[#e40615] text-white border-[#e40615] shadow-[0_0_12px_rgba(228,6,21,0.3)]' : 'btn-outline border-[#222] text-[#666] hover:border-[#e40615] hover:text-[#e40615]'}`}
                        >
                          <XCircle size={13} /> KATILMIYORUM
                        </button>
                        <button
                          onClick={() => handleAttendance(ann.id, 'Belirsiz')}
                          className={`btn btn-sm transition-all ${myStatus === 'Belirsiz' ? 'bg-[#efbc4b] text-black border-[#efbc4b]' : 'btn-outline border-[#222] text-[#666] hover:border-[#efbc4b] hover:text-[#efbc4b]'}`}
                        >
                          <HelpCircle size={13} /> BELİRSİZ
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Katılım Özeti */}
                  {isEvent && (katilanlar.length > 0 || katilmayanlar.length > 0 || belirsizler.length > 0) && (
                    <div className="mt-3 bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-3 text-xs flex flex-col gap-2">
                      {katilanlar.length > 0 && (
                        <div>
                          <span className="text-[#16a34a] font-stencil">GELENLER ({katilanlar.length}): </span>
                          <span className="text-[#888]">{katilanlar.join(', ')}</span>
                        </div>
                      )}
                      {katilmayanlar.length > 0 && (
                        <div>
                          <span className="text-[#e40615] font-stencil">GELMEYENLER ({katilmayanlar.length}): </span>
                          <span className="text-[#888]">{katilmayanlar.join(', ')}</span>
                        </div>
                      )}
                      {belirsizler.length > 0 && (
                        <div>
                          <span className="text-[#efbc4b] font-stencil">BELİRSİZ ({belirsizler.length}): </span>
                          <span className="text-[#888]">{belirsizler.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
