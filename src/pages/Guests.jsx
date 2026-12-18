import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  HeartHandshake, Plus, Search, Calendar, MapPin, Users,
  Edit3, Trash2, X, AlertTriangle, ShieldCheck, ArrowDownLeft, ArrowUpRight, Compass
} from 'lucide-react';
import toast from 'react-hot-toast';
import TurkeyBridgeMap from '../components/TurkeyBridgeMap';

export default function Guests() {
  const { guests, addGuest, updateGuest, deleteGuest, hasRole } = useApp();

  // Başkan (AR-GE dahil) ve Koordinatör yönetebilir
  const canManage = hasRole(['Başkan', 'Koordinatör']);

  // İki ayrı bölüm: 'incoming' (Bize Gelenler / Misafirler) ve 'outgoing' (Bizim Gittiklerimiz / Ziyaretlerimiz)
  const [activeTab, setActiveTab] = useState('incoming');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('ALL');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteModalItem, setDeleteModalItem] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form State
  const todayStr = new Date().toISOString().split('T')[0];
  const [formDirection, setFormDirection] = useState('incoming');
  const [formDate, setFormDate] = useState(todayStr);
  const [formLocation, setFormLocation] = useState('');
  const [formGuestCount, setFormGuestCount] = useState('1');
  const [formGuestNames, setFormGuestNames] = useState('');
  const [formNote, setFormNote] = useState('');

  // Mevcut tüm eski kayıtlar (direction alanı olmayanlar) otomatik olarak 'incoming' sayılır
  const incomingList = useMemo(
    () => (guests || []).filter(g => g.direction !== 'outgoing'),
    [guests]
  );
  const outgoingList = useMemo(
    () => (guests || []).filter(g => g.direction === 'outgoing'),
    [guests]
  );

  const currentList = activeTab === 'outgoing' ? outgoingList : incomingList;
  const isOutgoingTab = activeTab === 'outgoing';

  // Benzersiz il / ilçe / kulüp sayısı
  const uniqueIncomingLocations = useMemo(() => {
    const set = new Set(incomingList.map(g => (g.location || '').trim().toLowerCase()).filter(Boolean));
    return set.size;
  }, [incomingList]);

  const uniqueOutgoingLocations = useMemo(() => {
    const set = new Set(outgoingList.map(g => (g.location || '').trim().toLowerCase()).filter(Boolean));
    return set.size;
  }, [outgoingList]);

  // Modalı aç (Yeni veya Düzenle)
  const handleOpenModal = (item = null, forcedDirection = activeTab) => {
    if (item) {
      setEditingItem(item);
      setFormDirection(item.direction === 'outgoing' ? 'outgoing' : 'incoming');
      setFormDate(item.date || todayStr);
      setFormLocation(item.location || '');
      setFormGuestCount(item.guestCount?.toString() || '1');
      setFormGuestNames(item.guestNames || '');
      setFormNote(item.note || '');
    } else {
      setEditingItem(null);
      setFormDirection(forcedDirection);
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
    setEditingItem(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const isOut = formDirection === 'outgoing';
    if (!formLocation.trim()) {
      toast.error(isOut ? 'Lütfen ziyaret edilen il/başkanlık/temsilciliği belirtin!' : 'Lütfen geldikleri yeri/konumu belirtin!');
      return;
    }
    if (!formGuestNames.trim()) {
      toast.error(isOut ? 'Lütfen ziyarete giden üyelerimizin isimlerini yazın!' : 'Lütfen misafir isimlerini yazın!');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        direction: formDirection,
        date: formDate,
        location: formLocation.trim(),
        guestCount: parseInt(formGuestCount, 10) || 1,
        guestNames: formGuestNames.trim(),
        note: formNote.trim(),
      };

      if (editingItem) {
        await updateGuest(editingItem.id, payload);
        toast.success(isOut ? 'Ziyaret kaydı güncellendi!' : 'Misafir kaydı güncellendi!');
      } else {
        await addGuest(payload);
        toast.success(isOut ? 'Yeni ziyaret kaydı eklendi!' : 'Yeni misafir kaydı eklendi!');
      }
      handleCloseModal();
    } catch (err) {
      toast.error('İşlem sırasında hata oluştu: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteModalItem) return;
    try {
      await deleteGuest(deleteModalItem.id);
      toast.success('Kayıt silindi.');
      setDeleteModalItem(null);
    } catch (err) {
      toast.error('Silinirken hata oluştu: ' + err.message);
    }
  };

  // Aktif sekme istatistikleri
  const totalVisits = currentList.length;
  const totalPeopleCount = useMemo(
    () => currentList.reduce((acc, g) => acc + (parseInt(g.guestCount, 10) || 1), 0),
    [currentList]
  );
  const latestDate = currentList.length > 0 ? currentList[0].date : null;

  // Yıllar
  const years = useMemo(
    () => Array.from(new Set(currentList.map(g => (g.date || '').substring(0, 4)).filter(Boolean))).sort().reverse(),
    [currentList]
  );

  // Filtreleme & Arama
  const filteredList = useMemo(() => {
    return currentList.filter(g => {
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
  }, [currentList, selectedYear, searchTerm]);

  return (
    <div className="space-y-6 fade-in w-full pb-12">
      {/* ── ÜST BAŞLIK & EYLEM ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1a1a1a] pb-5">
        <div>
          <h1 className="page-title flex items-center gap-3">
            <HeartHandshake className="text-[#efbc4b]" size={30} /> KARDEŞLİK KÖPRÜSÜ
          </h1>
          <p className="page-sub">
            Şehrimizde ağırladığımız misafirlerimiz ve ziyaret ettiğimiz başkanlık / temsilcilik kayıtları
          </p>
        </div>

        {canManage && (
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleOpenModal(null, 'incoming')}
              className={`btn ${!isOutgoingTab ? 'btn-gold' : 'btn-outline border-[#efbc4b44] text-[#efbc4b] hover:bg-[#efbc4b] hover:text-black'}`}
            >
              <Plus size={16} /> Bize Gelen Misafir Ekle
            </button>
            <button
              onClick={() => handleOpenModal(null, 'outgoing')}
              className={`btn ${isOutgoingTab ? 'btn-gold' : 'btn-outline border-[#efbc4b44] text-[#efbc4b] hover:bg-[#efbc4b] hover:text-black'}`}
            >
              <Compass size={16} /> Bizim Ziyaretimiz Ekle
            </button>
          </div>
        )}
      </div>

      {/* ── İNTERAKTİF TÜRKİYE HARİTASI ── */}
      <TurkeyBridgeMap
        guests={guests}
        selectedSearch={searchTerm}
        onSelectProvince={(city) => setSearchTerm(city)}
      />

      {/* ── BÖLÜM SEKMELERİ (TAM GENİŞLİK) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          onClick={() => { setActiveTab('incoming'); setSelectedYear('ALL'); setSearchTerm(''); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-4 ${
            !isOutgoingTab
              ? 'bg-gradient-to-r from-[#efbc4b1c] to-[#0d0d0d] border-[#efbc4b] shadow-[0_0_24px_rgba(239,188,75,0.12)]'
              : 'bg-[#0b0b0b] border-[#1f1f1f] hover:border-[#333]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
              !isOutgoingTab ? 'bg-[#efbc4b] text-black' : 'bg-[#161616] text-[#888]'
            }`}>
              <ArrowDownLeft size={22} />
            </div>
            <div>
              <div className={`font-stencil text-base ${!isOutgoingTab ? 'text-[#efbc4b]' : 'text-white'}`}>
                BİZE GELENLER (MİSAFİRLER)
              </div>
              <div className="text-xs text-[#777] mt-0.5">
                Malatya'mızda ağırladığımız dost kulüp ve misafirler
              </div>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className={`font-stencil text-xl ${!isOutgoingTab ? 'text-[#efbc4b]' : 'text-white'}`}>
              {incomingList.length}
            </div>
            <div className="text-[10px] text-[#666] font-stencil">KAYIT</div>
          </div>
        </button>

        <button
          onClick={() => { setActiveTab('outgoing'); setSelectedYear('ALL'); setSearchTerm(''); }}
          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-4 ${
            isOutgoingTab
              ? 'bg-gradient-to-r from-[#efbc4b1c] to-[#0d0d0d] border-[#efbc4b] shadow-[0_0_24px_rgba(239,188,75,0.12)]'
              : 'bg-[#0b0b0b] border-[#1f1f1f] hover:border-[#333]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
              isOutgoingTab ? 'bg-[#efbc4b] text-black' : 'bg-[#161616] text-[#888]'
            }`}>
              <ArrowUpRight size={22} />
            </div>
            <div>
              <div className={`font-stencil text-base ${isOutgoingTab ? 'text-[#efbc4b]' : 'text-white'}`}>
                BİZİM GİTTİKLERİMİZ (ZİYARETLERİMİZ)
              </div>
              <div className="text-xs text-[#777] mt-0.5">
                Ziyaret ettiğimiz başkanlık, temsilcilik ve dost kulüpler
              </div>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className={`font-stencil text-xl ${isOutgoingTab ? 'text-[#efbc4b]' : 'text-white'}`}>
              {outgoingList.length}
            </div>
            <div className="text-[10px] text-[#666] font-stencil">KAYIT</div>
          </div>
        </button>
      </div>

      {/* ── İSTATİSTİK KARTLARI ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card border-[#efbc4b22] bg-gradient-to-br from-[#efbc4b0a] via-transparent to-transparent p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#efbc4b15] border border-[#efbc4b44] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
            <Compass size={22} />
          </div>
          <div>
            <div className="text-white font-stencil text-2xl leading-none">
              {isOutgoingTab ? Math.max(uniqueOutgoingLocations, outgoingList.length) : Math.max(uniqueIncomingLocations, incomingList.length)}
            </div>
            <div className="text-[#888] text-[11px] font-stencil mt-1">
              {isOutgoingTab ? 'FARKLI BAŞKANLIK / İL' : 'FARKLI İL / İLÇE / KULÜP'}
            </div>
          </div>
        </div>

        <div className="card border-[#efbc4b22] bg-gradient-to-br from-[#efbc4b0a] via-transparent to-transparent p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#efbc4b15] border border-[#efbc4b44] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
            <Users size={22} />
          </div>
          <div>
            <div className="text-white font-stencil text-2xl leading-none">{totalPeopleCount}</div>
            <div className="text-[#888] text-[11px] font-stencil mt-1">
              {isOutgoingTab ? 'ZİYARETE KATILAN ÜYE' : 'AĞIRLANAN MİSAFİR'}
            </div>
          </div>
        </div>

        <div className="card border-[#efbc4b22] bg-gradient-to-br from-[#efbc4b0a] via-transparent to-transparent p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#efbc4b15] border border-[#efbc4b44] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
            <MapPin size={22} />
          </div>
          <div>
            <div className="text-white font-stencil text-2xl leading-none">{totalVisits}</div>
            <div className="text-[#888] text-[11px] font-stencil mt-1">TOPLAM ZİYARET KAYDI</div>
          </div>
        </div>

        <div className="card border-[#efbc4b22] bg-gradient-to-br from-[#efbc4b0a] via-transparent to-transparent p-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#efbc4b15] border border-[#efbc4b44] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
            <Calendar size={22} />
          </div>
          <div>
            <div className="text-white font-stencil text-base leading-none">
              {latestDate ? latestDate.split('-').reverse().join('.') : 'Henüz Yok'}
            </div>
            <div className="text-[#888] text-[11px] font-stencil mt-1">SON ZİYARET TARİHİ</div>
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
            placeholder={
              isOutgoingTab
                ? 'Ziyaret edilen başkanlık, il, giden üye veya not ara...'
                : 'Misafir adı, şehir, kulüp veya not ara...'
            }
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

      {/* ── KAYIT LİSTESİ (TAM GENİŞLİK GRID) ── */}
      {filteredList.length === 0 ? (
        <div className="card p-16 text-center">
          <HeartHandshake size={44} className="mx-auto text-[#333] mb-4" />
          <div className="font-stencil text-[#555] text-lg">
            {isOutgoingTab ? 'Kayıtlı ziyaretimiz bulunamadı.' : 'Kayıtlı misafir bulunamadı.'}
          </div>
          <p className="text-[#444] text-xs mt-1">
            {searchTerm
              ? 'Arama kriterlerinize uygun kayıt bulunamadı.'
              : isOutgoingTab
                ? 'Henüz bizim gittiğimiz bir başkanlık/temsilcilik ziyareti girilmemiş.'
                : 'Henüz misafir kaydı eklenmemiş.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredList.map(g => {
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
                      <span className="badge-gold flex items-center gap-1.5 font-mono text-xs px-3 py-1">
                        <Calendar size={13} /> {dateStr}
                      </span>
                      <span className="font-stencil text-white text-lg flex items-center gap-1.5 ml-1">
                        <MapPin size={16} className="text-[#efbc4b]" /> {g.location}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="badge-gray flex items-center gap-1 text-xs">
                        <Users size={12} className="text-[#efbc4b]" /> {g.guestCount || 1}{' '}
                        {isOutgoingTab ? 'Üye' : 'Misafir'}
                      </span>

                      {canManage && (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenModal(g)}
                            className="btn btn-sm btn-outline text-[#efbc4b] border-[#efbc4b33] hover:bg-[#efbc4b] hover:text-black p-1.5 rounded-lg"
                            title="Düzenle"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => setDeleteModalItem(g)}
                            className="btn btn-sm btn-outline text-[#e40615] border-[#e4061533] hover:bg-[#e40615] hover:text-white p-1.5 rounded-lg"
                            title="Sil"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* İsimler */}
                  {namesList.length > 0 && (
                    <div>
                      <div className="text-[#666] text-[11px] font-stencil mb-2 uppercase tracking-wider">
                        {isOutgoingTab ? 'ZİYARETE GİDEN ÜYELERİMİZ' : 'AĞIRLANAN MİSAFİRLER'}
                      </div>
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

                  {/* Notlar */}
                  {g.note && (
                    <div className="bg-[#050505] border border-[#1a1a1a] p-3.5 rounded-xl text-[#bbb] text-sm leading-relaxed whitespace-pre-wrap italic">
                      “{g.note}”
                    </div>
                  )}

                  {/* Alt Bilgi */}
                  <div className="flex items-center justify-between text-[11px] text-[#555] pt-1 border-t border-[#141414]">
                    <span className="flex items-center gap-1">
                      <ShieldCheck size={12} className="text-[#efbc4b]" /> Kaydı Açan:{' '}
                      <strong className="text-[#888] font-stencil">{g.addedBy || 'Yönetim'}</strong>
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

      {/* ── EKLE / DÜZENLE MODAL ── */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm overflow-y-auto"
          onClick={handleCloseModal}
        >
          <div
            className="relative w-full max-w-lg max-h-[90vh] flex flex-col bg-[#0d0d0d] border border-[#efbc4b44] rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.8)] fade-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-4 border-b border-[#1a1a1a] flex items-center justify-between gap-3 bg-[#111] shrink-0">
              <div className="font-stencil text-[#efbc4b] text-base sm:text-lg flex items-center gap-2 min-w-0 flex-1">
                <HeartHandshake size={20} className="shrink-0" />
                <span className="break-words">{editingItem
                  ? formDirection === 'outgoing'
                    ? 'ZİYARET KAYDINI DÜZENLE'
                    : 'MİSAFİR KAYDINI DÜZENLE'
                  : formDirection === 'outgoing'
                    ? 'YENİ ZİYARET KAYDI (BİZİM GİTTİKLERİMİZ)'
                    : 'YENİ MİSAFİR KAYDI (BİZE GELENLER)'}</span>
              </div>
              <button type="button" onClick={handleCloseModal} className="text-[#555] hover:text-white p-1.5 rounded-lg hover:bg-[#222] shrink-0">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
              {/* Tür Seçimi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormDirection('incoming')}
                  className={`btn btn-sm ${formDirection === 'incoming' ? 'btn-gold' : 'btn-outline'}`}
                >
                  <ArrowDownLeft size={14} /> Bize Gelenler
                </button>
                <button
                  type="button"
                  onClick={() => setFormDirection('outgoing')}
                  className={`btn btn-sm ${formDirection === 'outgoing' ? 'btn-gold' : 'btn-outline'}`}
                >
                  <ArrowUpRight size={14} /> Bizim Gittiklerimiz
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

                <div className="form-group">
                  <label className="form-label">
                    👥 {formDirection === 'outgoing' ? 'Giden Üye Sayısı' : 'Gelen Misafir Sayısı'}
                  </label>
                  <input
                    className="input"
                    type="number"
                    min="1"
                    max="200"
                    value={formGuestCount}
                    onChange={e => setFormGuestCount(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">
                  📍{' '}
                  {formDirection === 'outgoing'
                    ? 'Ziyaret Edilen Başkanlık / Temsilcilik / İl'
                    : 'Geldikleri İl / İlçe / Kulüp'}
                </label>
                <input
                  className="input"
                  type="text"
                  placeholder={
                    formDirection === 'outgoing'
                      ? 'Örn: Ankara Başkanlığı, Elazığ Temsilciliği, Kapadokya...'
                      : 'Örn: Kapadokya TRCC, İzmir Kulübü, İstanbul...'
                  }
                  value={formLocation}
                  onChange={e => setFormLocation(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  👤{' '}
                  {formDirection === 'outgoing'
                    ? 'Ziyarete Giden Üyelerimiz (Virgülle Ayırın)'
                    : 'Gelen Misafir İsimleri (Virgülle Ayırın)'}
                </label>
                <input
                  className="input"
                  type="text"
                  placeholder={
                    formDirection === 'outgoing'
                      ? 'Örn: REVOLVER, ALTAY, KAPGAN...'
                      : 'Örn: Mehmet Aslan, Kenan Tekin...'
                  }
                  value={formGuestNames}
                  onChange={e => setFormGuestNames(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">💬 Detaylı Notlar & Açıklama (İsteğe Bağlı)</label>
                <textarea
                  className="input min-h-[90px] py-2"
                  rows="3"
                  placeholder="Ziyaret hakkında notlar..."
                  value={formNote}
                  onChange={e => setFormNote(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#1a1a1a]">
                <button type="button" onClick={handleCloseModal} className="btn-outline">
                  İptal
                </button>
                <button type="submit" disabled={saving} className="btn-gold">
                  {saving ? 'Kaydediliyor...' : editingItem ? '✅ Güncelle' : '✅ Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── SİLME ONAY MODAL ── */}
      {deleteModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setDeleteModalItem(null)}
        >
          <div
            className="relative w-full max-w-md bg-[#0d0d0d] border border-[#e4061544] rounded-2xl p-6 text-center shadow-[0_0_50px_rgba(0,0,0,0.9)]"
            onClick={e => e.stopPropagation()}
          >
            <AlertTriangle size={48} className="mx-auto text-[#e40615] mb-3" />
            <h3 className="font-stencil text-white text-xl mb-2">KAYDI SİL</h3>
            <p className="text-[#888] text-sm mb-6">
              <strong className="text-white">{deleteModalItem.location}</strong> ({' '}
              <strong className="text-[#efbc4b]">{deleteModalItem.guestNames}</strong>) kaydını
              kalıcı olarak silmek üzeresiniz. Bu işlem geri alınamaz.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteModalItem(null)} className="btn-outline flex-1">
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
