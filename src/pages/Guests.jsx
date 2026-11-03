import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { HeartHandshake, Plus, Search, Calendar, MapPin, Users, Edit3, Trash2, X, AlertTriangle, ShieldCheck, Check } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Guests() {
  const { guests, addGuest, updateGuest, deleteGuest, hasRole, currentUser } = useApp();
  
  // Yetki: Herkes görür ama Sadece Başkan ve Koordinatör yönetebilir (ekler/düzenler/siler)
  const canManageGuests = hasRole(['Başkan', 'Koordinatör']);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('ALL');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingGuest, setEditingGuest] = useState(null);
  const [deleteModalGuest, setDeleteModalGuest] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const todayStr = new Date().toISOString().split('T')[0];
  const [formDate, setFormDate] = useState(todayStr);
  const [formLocation, setFormLocation] = useState('');
  const [formGuestCount, setFormGuestCount] = useState('1');
  const [formGuestNames, setFormGuestNames] = useState('');
  const [formNote, setFormNote] = useState('');

  // Modalı aç (Yeni veya Düzenle)
  const handleOpenModal = (guest = null) => {
    if (guest) {
      setEditingGuest(guest);
      setFormDate(guest.date || todayStr);
      setFormLocation(guest.location || '');
      setFormGuestCount(guest.guestCount?.toString() || '1');
      setFormGuestNames(guest.guestNames || '');
      setFormNote(guest.note || '');
    } else {
      setEditingGuest(null);
      setFormDate(todayStr);
      setFormLocation('');
      setFormGuestCount('1');
      setFormGuestNames('');
      setFormNote('');
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingGuest(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formLocation.trim()) { toast.error('Lütfen geldikleri yeri/konumu belirtin!'); return; }
    if (!formGuestNames.trim()) { toast.error('Lütfen misafir isimlerini yazın!'); return; }

    setSaving(true);
    try {
      const payload = {
        date: formDate,
        location: formLocation.trim(),
        guestCount: parseInt(formGuestCount, 10) || 1,
        guestNames: formGuestNames.trim(),
        note: formNote.trim(),
      };

      if (editingGuest) {
        await updateGuest(editingGuest.id, payload);
        toast.success('Misafir kaydı başarıyla güncellendi!');
      } else {
        await addGuest(payload);
        toast.success('Yeni misafir kaydı eklendi!');
      }
      handleCloseModal();
    } catch (err) {
      toast.error('İşlem sırasında hata oluştu: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModalGuest) return;
    try {
      await deleteGuest(deleteModalGuest.id);
      toast.success('Misafir kaydı silindi.');
      setDeleteModalGuest(null);
    } catch (err) {
      toast.error('Silinirken hata oluştu: ' + err.message);
    }
  };

  // İstatistik hesaplamaları
  const totalVisits = (guests || []).length;
  const totalGuestCount = useMemo(() => 
    (guests || []).reduce((acc, g) => acc + (parseInt(g.guestCount, 10) || 1), 0),
    [guests]
  );
  const latestVisitDate = guests && guests.length > 0 ? guests[0].date : null;

  // Yıllar
  const years = useMemo(() => 
    Array.from(new Set((guests || []).map(g => (g.date || '').substring(0, 4)).filter(Boolean))).sort().reverse(),
    [guests]
  );

  // Filtreleme & Arama
  const filteredGuests = useMemo(() => {
    return (guests || []).filter(g => {
      if (selectedYear !== 'ALL' && (g.date || '').substring(0, 4) !== selectedYear) return false;
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      return (
        (g.location || '').toLowerCase().includes(term) ||
        (g.guestNames || '').toLowerCase().includes(term) ||
        (g.note || '').toLowerCase().includes(term) ||
        (g.addedBy || '').toLowerCase().includes(term) ||
        (g.date || '').toLowerCase().includes(term)
      );
    });
  }, [guests, selectedYear, searchTerm]);

  return (
    <div className="space-y-6 fade-in max-w-6xl mx-auto pb-12">
      {/* ── ÜST BAŞLIK & EYLEM ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="page-title flex items-center gap-3">
            <HeartHandshake className="text-[#efbc4b]" size={30} /> MİSAFİRLER
          </h1>
          <p className="page-sub">
            Malatya'mıza ve kulübümüze gelen değerli misafirlerimizin ziyaret kayıtları
          </p>
        </div>

        {canManageGuests && (
          <button onClick={() => handleOpenModal()} className="btn-gold flex items-center gap-2 self-start md:self-auto">
            <Plus size={18} /> Yeni Misafir Kaydı Ekle
          </button>
        )}
      </div>

      {/* ── İSTATİSTİK KARTLARI ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card border-[#efbc4b22] bg-gradient-to-br from-[#efbc4b0a] via-transparent to-transparent p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#efbc4b15] border border-[#efbc4b44] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
            <Users size={24} />
          </div>
          <div>
            <div className="text-white font-stencil text-2xl leading-none">{totalGuestCount}</div>
            <div className="text-[#888] text-xs font-stencil mt-1">AĞIRLANAN MİSAFİR</div>
          </div>
        </div>

        <div className="card border-[#efbc4b22] bg-gradient-to-br from-[#efbc4b0a] via-transparent to-transparent p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#efbc4b15] border border-[#efbc4b44] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
            <MapPin size={24} />
          </div>
          <div>
            <div className="text-white font-stencil text-2xl leading-none">{totalVisits}</div>
            <div className="text-[#888] text-xs font-stencil mt-1">ZİYARET KAYDI</div>
          </div>
        </div>

        <div className="card border-[#efbc4b22] bg-gradient-to-br from-[#efbc4b0a] via-transparent to-transparent p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#efbc4b15] border border-[#efbc4b44] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
            <Calendar size={24} />
          </div>
          <div>
            <div className="text-white font-stencil text-base leading-none">
              {latestVisitDate ? latestVisitDate.split('-').reverse().join('.') : 'Henüz Yok'}
            </div>
            <div className="text-[#888] text-xs font-stencil mt-1">SON ZİYARET TARİHİ</div>
          </div>
        </div>
      </div>

      {/* ── FİLTRE & ARAMA ── */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#555]" />
          <input
            className="input pl-10"
            type="text"
            placeholder="Misafir adı, şehir, konum veya not ara..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        {years.length > 0 && (
          <select className="input w-full sm:w-44" value={selectedYear} onChange={e => setSelectedYear(e.target.value)}>
            <option value="ALL">Tüm Yıllar</option>
            {years.map(y => (
              <option key={y} value={y}>{y} Yılı</option>
            ))}
          </select>
        )}
      </div>

      {/* ── MİSAFİR LİSTESİ KARTLARI ── */}
      {filteredGuests.length === 0 ? (
        <div className="card p-16 text-center">
          <HeartHandshake size={44} className="mx-auto text-[#333] mb-4" />
          <div className="font-stencil text-[#555] text-lg">Kayıtlı misafir bulunamadı.</div>
          <p className="text-[#444] text-xs mt-1">
            {searchTerm ? 'Arama kriterlerinize uygun kayıt bulunamadı.' : 'Henüz hiç misafir kaydı eklenmemiş.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredGuests.map(g => {
            const dateStr = g.date ? g.date.split('-').reverse().join('.') : '';
            const namesList = (g.guestNames || '').split(',').map(n => n.trim()).filter(Boolean);

            return (
              <div
                key={g.id || g.docId}
                className="card border-[#efbc4b22] hover:border-[#efbc4b55] transition-all bg-gradient-to-r from-[#0a0a0a] via-[#0d0d0d] to-[#0a0a0a] relative overflow-hidden"
              >
                <div className="p-5 space-y-4">
                  {/* Başlık & Bilgiler */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1a1a1a] pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Tarih */}
                      <span className="badge-gold flex items-center gap-1.5 font-mono text-xs px-3 py-1">
                        <Calendar size={13} /> {dateStr}
                      </span>
                      {/* Konum / Şehir */}
                      <span className="font-stencil text-white text-lg flex items-center gap-1.5 ml-1">
                        <MapPin size={16} className="text-[#efbc4b]" /> {g.location}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Misafir Sayısı Badge */}
                      <span className="badge-gray flex items-center gap-1 text-xs">
                        <Users size={12} className="text-[#efbc4b]" /> {g.guestCount || 1} Misafir
                      </span>

                      {/* Yönetim Yetkisi Butonları */}
                      {canManageGuests && (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenModal(g)}
                            className="btn btn-sm btn-outline text-[#efbc4b] border-[#efbc4b33] hover:bg-[#efbc4b] hover:text-black p-1.5 rounded-lg"
                            title="Düzenle"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => setDeleteModalGuest(g)}
                            className="btn btn-sm btn-outline text-[#e40615] border-[#e4061533] hover:bg-[#e40615] hover:text-white p-1.5 rounded-lg"
                            title="Sil"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Misafir İsimleri (Etiket/Chip Görünümü) */}
                  {namesList.length > 0 && (
                    <div>
                      <div className="text-[#666] text-[11px] font-stencil mb-2 uppercase tracking-wider">AĞIRLANAN MİSAFİRLER</div>
                      <div className="flex flex-wrap gap-2">
                        {namesList.map((name, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1 bg-[#161616] border border-[#efbc4b33] rounded-full text-white text-xs font-semibold flex items-center gap-1.5"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#efbc4b]" />
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Detaylı Bilgi & Notlar */}
                  {g.note && (
                    <div className="bg-[#050505] border border-[#1a1a1a] p-3.5 rounded-xl text-[#bbb] text-sm leading-relaxed whitespace-pre-wrap italic">
                      “{g.note}”
                    </div>
                  )}

                  {/* Alt Bilgi */}
                  <div className="flex items-center justify-between text-[11px] text-[#555] pt-1 border-t border-[#141414]">
                    <span className="flex items-center gap-1">
                      <ShieldCheck size={12} className="text-[#efbc4b]" /> Kaydı Açan: <strong className="text-[#888] font-stencil">{g.addedBy || 'Yönetim'}</strong>
                    </span>
                    {g.createdAt && (
                      <span className="font-mono text-[#444] hidden sm:inline">
                        Kayıt: {g.createdAt.substring(0, 10)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── MİSAFİR EKLE / DÜZENLE MODAL ── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" onClick={handleCloseModal}>
          <div className="relative w-full max-w-lg bg-[#0d0d0d] border border-[#efbc4b44] rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)] fade-in" onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center justify-between bg-[#111]">
              <div className="font-stencil text-[#efbc4b] text-lg flex items-center gap-2">
                <HeartHandshake size={20} /> {editingGuest ? 'MİSAFİR KAYDINI DÜZENLE' : 'YENİ MİSAFİR KAYDI EKLE'}
              </div>
              <button onClick={handleCloseModal} className="text-[#555] hover:text-white p-1 rounded-lg hover:bg-[#222]">
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Tarih */}
                <div className="form-group">
                  <label className="form-label">📅 Ziyaret Tarihi</label>
                  <input
                    className="input"
                    type="date"
                    value={formDate}
                    onChange={e => setFormDate(e.target.value)}
                    required
                  />
                </div>

                {/* Misafir Sayısı */}
                <div className="form-group">
                  <label className="form-label">👥 Misafir Sayısı</label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="100"
                    value={formGuestCount}
                    onChange={e => setFormGuestCount(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Konum / Gelinen Yer */}
              <div className="form-group">
                <label className="form-label">📍 Geldikleri Yer / Kulüp / Konum</label>
                <input
                  className="input"
                  type="text"
                  placeholder="Örn: Kapadokya TRCC, İzmir Kulübü, İstanbul..."
                  value={formLocation}
                  onChange={e => setFormLocation(e.target.value)}
                  required
                />
              </div>

              {/* Misafir İsimleri */}
              <div className="form-group">
                <label className="form-label">👤 Gelen Misafir İsimleri (Virgülle Ayırın)</label>
                <input
                  className="input"
                  type="text"
                  placeholder="Örn: Mehmet Aslan, Kenan Tekin, Murat Örtücü"
                  value={formGuestNames}
                  onChange={e => setFormGuestNames(e.target.value)}
                  required
                />
                <p className="text-[#555] text-[11px] mt-1">İsimleri virgülle ayırırsanız listede rozet şeklinde görünecektir.</p>
              </div>

              {/* Detaylı Bilgi / Notlar */}
              <div className="form-group">
                <label className="form-label">💬 Detaylı Notlar & Açıklama (İsteğe Bağlı)</label>
                <textarea
                  className="input min-h-[100px] py-2"
                  rows="3"
                  placeholder="Örn: Sürüş molasında kulüp binamızda ağırladık, çay ikram edildi..."
                  value={formNote}
                  onChange={e => setFormNote(e.target.value)}
                />
              </div>

              {/* Butonlar */}
              <div className="flex justify-end gap-3 pt-4 border-t border-[#1a1a1a]">
                <button type="button" onClick={handleCloseModal} className="btn-outline">
                  İptal
                </button>
                <button type="submit" disabled={saving} className="btn-gold">
                  {saving ? 'Kaydediliyor...' : (editingGuest ? '✅ Güncelle' : '✅ Kaydet')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── SILME ONAY MODAL ── */}
      {deleteModalGuest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm" onClick={() => setDeleteModalGuest(null)}>
          <div className="relative w-full max-w-md bg-[#0d0d0d] border border-[#e4061544] rounded-2xl p-6 text-center shadow-[0_0_50px_rgba(0,0,0,0.9)]" onClick={e => e.stopPropagation()}>
            <AlertTriangle size={48} className="mx-auto text-[#e40615] mb-3" />
            <h3 className="font-stencil text-white text-xl mb-2">MİSAFİR KAYDINI SİL</h3>
            <p className="text-[#888] text-sm mb-6">
              <strong className="text-white">{deleteModalGuest.location}</strong> konumundan gelen (<strong className="text-[#efbc4b]">{deleteModalGuest.guestNames}</strong>) misafir kaydını silmek üzeresiniz. Bu işlem geri alınamaz.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteModalGuest(null)} className="btn-outline flex-1">
                Vazgeç
              </button>
              <button onClick={handleDeleteConfirm} className="btn-red flex-1">
                Kalıcı Olarak Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
