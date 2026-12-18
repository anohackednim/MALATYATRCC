import React, { useState, useMemo } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { Search, UserPlus, Trash2, Edit3, X, Check, ShieldOff, ShieldCheck, Bike, Phone, Droplets, AlertCircle, MapPin, TrendingUp, ChevronDown, ChevronUp, Archive } from 'lucide-react';
import toast from 'react-hot-toast';
import EditUserModal from '../components/EditUserModal';
import DigitalIdCardModal from '../components/DigitalIdCardModal';

// ── Silme Seçenekleri Modalı (Kalıcı Sil / Arşivle) ──
function DeleteMemberModal({ user, onClose, onConfirm }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal flex flex-col p-0 overflow-hidden" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
        <div className="bg-[#111] p-6 text-center border-b border-[#222]">
          <div className="w-16 h-16 bg-[#e4061515] text-[#e40615] rounded-full flex items-center justify-center mx-auto mb-4 border border-[#e4061533]">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-xl font-stencil text-white mb-2 uppercase">{user.nick} SİLİNECEK!</h2>
          <p className="text-[#888] text-sm leading-relaxed">
            Bu üye ile ilgili nasıl bir işlem yapmak istiyorsunuz? Arşivlerseniz bilgileri saklanır, kalıcı silerseniz tamamen kaybolur.
          </p>
        </div>
        <div className="p-4 flex flex-col gap-3 bg-[#0a0a0a]">
          <button onClick={() => onConfirm('archive')} className="btn-outline flex items-center justify-center gap-2 py-3 w-full border-[#efbc4b55] text-[#efbc4b] hover:bg-[#efbc4b] hover:text-black hover:border-[#efbc4b]">
            <Archive size={18} /> Arşivle (Önerilen)
          </button>
          <button onClick={() => onConfirm('delete')} className="btn-red flex items-center justify-center gap-2 py-3 w-full">
            <Trash2 size={18} /> Kalıcı Olarak Sil
          </button>
          <button onClick={onClose} className="btn-ghost flex items-center justify-center py-3 w-full text-[#666] mt-1">
            İptal
          </button>
        </div>
      </div>
    </div>
  );
}

// ── KM Geçmişi Modal ──────────────────────────────────────────────────────────
function KmModal({ user, onClose }) {
  const { hasRole, deleteUserRideHistory } = useApp();
  const canManage = hasRole(['Koç', 'Yol Kaptanı', 'Başkan']);
  const totalPositive = user.rideHistory?.filter(r => r.km > 0).reduce((s, r) => s + r.km, 0) || 0;
  const totalNegative = user.rideHistory?.filter(r => r.km < 0).reduce((s, r) => s + r.km, 0) || 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="font-stencil text-[#efbc4b] text-xl">{user.nick} — SÜRÜŞ GEÇMİŞİ</div>
            <div className="flex gap-4 mt-1 text-xs font-stencil">
              <span className="text-[#efbc4b]">NET: {(user.totalKm || 0).toLocaleString('tr-TR')} KM</span>
              <span className="text-green-400">+{totalPositive.toLocaleString('tr-TR')}</span>
              {totalNegative < 0 && <span className="text-[#e40615]">{totalNegative.toLocaleString('tr-TR')}</span>}
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2"><X size={18} /></button>
        </div>
        <div className="modal-body space-y-2">
          {!user.rideHistory?.length ? (
            <div className="py-10 text-center text-[#444]">Henüz sürüş/toplantı kaydı yok.</div>
          ) : (
            [...user.rideHistory].reverse().map((r, i) => (
              <div key={r.id || i} className="flex items-center justify-between gap-3 px-4 py-3 bg-[#111] rounded-lg border border-[#1a1a1a]">
                <div className="min-w-0 flex-1">
                  <div className="text-white text-sm break-words">{r.title}</div>
                  {r.date && <div className="text-[#555] text-xs mt-0.5">{r.date}</div>}
                </div>
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <span className={`font-stencil text-sm whitespace-nowrap ${r.km >= 0 ? 'text-[#efbc4b]' : 'text-[#e40615]'}`}>
                    {r.km >= 0 ? '+' : ''}{r.km.toLocaleString('tr-TR')} KM
                  </span>
                  {canManage && r.id && (
                    <button onClick={() => {
                      if (window.confirm) {
                        if(window.confirm('Bu KM kaydını silmek istediğinize emin misiniz?')) {
                          deleteUserRideHistory(user.id, r.id);
                          toast.success('KM kaydı silindi.');
                          onClose();
                        }
                      } else {
                        // iOS PWA fallback
                        deleteUserRideHistory(user.id, r.id);
                        toast.success('KM kaydı silindi.');
                        onClose();
                      }
                    }} className="btn-ghost btn-xs text-[#555] hover:text-[#e40615] p-1.5">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ── Üye Ekleme Modal ──────────────────────────────────────────────────────────
function AddUserModal({ onClose }) {
  const { addUser } = useApp();
  const [form, setForm] = useState({
    name: '', nick: '', role: 'YTR', extraDuties: '', phone: '', birthDate: '', bloodGroup: '', emergencyContact: '', emergencyPhone: '',
    joinDate: new Date().toISOString().split('T')[0],
    hangaroundDate: '', prospectDate: '', vestDate: '',
    bike: { brand: '', model: '', plate: '' },
    status: 'Aktif',
  });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setBike = (k, v) => setForm(p => ({ ...p, bike: { ...p.bike, [k]: v } }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.nick.trim()) { toast.error('Ad Soyad ve Nickname zorunlu.'); return; }
    addUser(form);
    toast.success(`${form.nick} eklendi. Varsayılan şifre: 123456`);
    onClose();
  };

  return (
    <div className="space-y-4 animate-fade-in pb-10">
      <div className="page-header !flex-row !items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-stencil text-white text-lg">YENİ ÜYE EKLE</div>
          <p className="page-sub">Sisteme yeni bir üye kaydediyorsunuz</p>
        </div>
        <button type="button" onClick={onClose} className="btn-outline !p-2 shrink-0"><X size={18} /></button>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="modal-body !p-4 sm:!p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group sm:col-span-2">
                <label className="form-label">AD SOYAD *</label>
                <input className="input" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Ad Soyad" required />
              </div>
              <div className="form-group">
                <label className="form-label">NİCKNAME *</label>
                <input className="input" value={form.nick} onChange={e => set('nick', e.target.value)} placeholder="Nickname" required />
              </div>
              <div className="form-group">
                <label className="form-label">TELEFON</label>
                <input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="05xx..." />
              </div>
              <div className="form-group">
                <label className="form-label">DOĞUM TARİHİ</label>
                <input type="date" className="input" value={form.birthDate} onChange={e => set('birthDate', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label text-[#e40615]">KAN GRUBU</label>
                <input className="input" value={form.bloodGroup || ''} onChange={e => set('bloodGroup', e.target.value)} placeholder="A Rh+ vb." />
              </div>
              <div className="form-group">
                <label className="form-label text-[#e40615]">ACİL KİŞİ (İSİM)</label>
                <input className="input" value={form.emergencyContact || ''} onChange={e => set('emergencyContact', e.target.value)} placeholder="İsim (Örn: Eşi)" />
              </div>
              <div className="form-group">
                <label className="form-label text-[#e40615]">ACİL KİŞİ (TEL)</label>
                <input className="input" value={form.emergencyPhone || ''} onChange={e => set('emergencyPhone', e.target.value)} placeholder="05xx..." />
              </div>
              <div className="form-group sm:col-span-2">
                <label className="form-label mb-2">SİSTEM YETKİLERİ (Çoklu Seçilebilir)</label>
                <div className="flex flex-wrap gap-2 p-3 bg-[#0d0d0d] border border-[#1e1e1e] rounded-lg">
                  {Object.keys(ROLES).map(r => {
                    const sel = (form.role || '').includes(r);
                    return (
                      <button key={r} type="button" onClick={() => {
                        let cur = (form.role || '').split(',').map(x => x.trim()).filter(Boolean);
                        if (cur.includes(r)) cur = cur.filter(x => x !== r); else cur.push(r);
                        set('role', cur.join(', ') || 'YTR');
                      }}
                        className={`btn btn-xs ${sel ? 'bg-[#efbc4b] text-black' : 'bg-[#1a1a1a] text-[#555] border border-[#222]'}`}>
                        {sel && <Check size={10} />}
                        {r}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="form-group sm:col-span-2">
                <label className="form-label">EK GÖREVLER (İsteğe Bağlı)</label>
                <input className="input" value={form.extraDuties} onChange={e => set('extraDuties', e.target.value)} placeholder="Örn: Sosyal Medya, Kulüp Evi Sorumlusu..." />
              </div>
              <div className="form-group">
                <label className="form-label">HANGAROUND TARİHİ</label>
                <input className="input" type="date" value={form.hangaroundDate} onChange={e => set('hangaroundDate', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">PROSPECT TARİHİ</label>
                <input className="input" type="date" value={form.prospectDate} onChange={e => set('prospectDate', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label text-[#efbc4b]">YELEK (YTR) TARİHİ</label>
                <input className="input" type="date" value={form.vestDate} onChange={e => set('vestDate', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">SİSTEM KAYIT TARİHİ</label>
                <input className="input" type="date" value={form.joinDate} onChange={e => set('joinDate', e.target.value)} />
              </div>
            </div>
            <div className="gold-divider" />
            <div className="font-stencil text-[#444] text-xs mb-1">MOTOSİKLET BİLGİSİ</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="form-group">
                <label className="form-label">MARKA</label>
                <input className="input" value={form.bike.brand} onChange={e => setBike('brand', e.target.value)} placeholder="Harley..." />
              </div>
              <div className="form-group">
                <label className="form-label">MODEL</label>
                <input className="input" value={form.bike.model} onChange={e => setBike('model', e.target.value)} placeholder="Sportster" />
              </div>
              <div className="form-group">
                <label className="form-label">PLAKA</label>
                <input className="input" value={form.bike.plate} onChange={e => setBike('plate', e.target.value)} placeholder="44..." />
              </div>
            </div>
          </div>
          <div className="modal-footer !px-4 sm:!px-6">
            <button type="button" onClick={onClose} className="btn-outline">İptal</button>
            <button type="submit" className="btn-gold"><Check size={14} /> Üyeyi Ekle</button>
          </div>
        </form>
    </div>
  );
}


// ── Ana Bileşen ───────────────────────────────────────────────────────────────
export default function Members() {
  const { users, hasRole, currentUser, deleteUser, archiveUser, suspendUser, unsuspendUser } = useApp();
  const [search, setSearch] = useState('');
  const [kmModal, setKmModal] = useState(null);
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [deleteModal, setDeleteModal] = useState(null);
  const [storyCardUser, setStoryCardUser] = useState(null);

  const isCoach = hasRole(['Koç', 'Başkan']);
  const canSuspend = hasRole(['Başkan', 'Disiplin', 'Koç']);

  const handleDeleteConfirm = async (type) => {
    try {
      if (type === 'archive') {
        await archiveUser(deleteModal);
        toast.success('Üye başarıyla arşivlendi.');
      } else {
        await deleteUser(deleteModal);
        toast.success('Üye kalıcı olarak silindi.');
      }
    } catch (error) {
      toast.error('İşlem hatası: ' + (error.message || 'Bilinmeyen hata'));
      console.error('SİLME HATASI:', error);
    } finally {
      setDeleteModal(null);
    }
  };

  const getRoleRank = (roleStr) => {
    if (!roleStr) return 99;
    if (roleStr.includes('Başkan')) return 1;
    if (roleStr.includes('AR-GE')) return 2;
    if (roleStr.includes('Koç')) return 3;
    if (roleStr.includes('Yol Kaptanı')) return 4;
    if (roleStr.includes('Koordinatör')) return 5;
    if (roleStr.includes('Sayman')) return 6;
    if (roleStr.includes('Disiplin')) return 7;
    if (roleStr.includes('Onursal Üye')) return 8;
    if (roleStr.includes('YTR')) return 9;
    if (roleStr.includes('Genç Riders')) return 10;
    if (roleStr.includes('Prospect')) return 11;
    if (roleStr.includes('Hangaround')) return 12;
    return 20;
  };

  const filtered = useMemo(() => {
    const q = (search || '').toLowerCase();
    return users.filter(u =>
      (u.name || '').toLowerCase().includes(q) ||
      (u.nick || '').toLowerCase().includes(q) ||
      (u.role || '').toLowerCase().includes(q)
    ).sort((a, b) => {
      const rankA = getRoleRank(a.role);
      const rankB = getRoleRank(b.role);
      if (rankA !== rankB) return rankA - rankB;
      
      // Aynı rütbedekileri tarihe göre sırala (Yelek > Prospect > Hangaround > Kayıt)
      const getSortDate = (user) => {
        if (user.vestDate) return new Date(user.vestDate).getTime();
        if (user.prospectDate) return new Date(user.prospectDate).getTime();
        if (user.hangaroundDate) return new Date(user.hangaroundDate).getTime();
        if (user.joinDate) return new Date(user.joinDate).getTime();
        return Infinity;
      };
      
      const dateA = getSortDate(a);
      const dateB = getSortDate(b);
      if (dateA !== dateB) return dateA - dateB;
      
      return (a.nick || '').localeCompare(b.nick || '');
    });
  }, [users, search]);

  const handleSuspend = (user) => {
    if (user.status === 'Askıda') { unsuspendUser(user.id); toast.success(`${user.nick} askıdan çıkarıldı.`); }
    else { suspendUser(user.id); toast.success(`${user.nick} askıya alındı.`); }
  };

  if (addModal) return <AddUserModal onClose={() => setAddModal(false)} />;
  if (editModal) return <EditUserModal user={editModal} onClose={() => setEditModal(null)} />;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">ÜYE LİSTESİ</h1>
          <p className="page-sub">{users.length} kayıtlı üye — Yönetim: Koç yetkisi</p>
        </div>
        {isCoach && (
          <button onClick={() => setAddModal(true)} className="btn-gold shrink-0">
            <UserPlus size={15} />
            <span className="hidden sm:inline">Üye Ekle</span>
          </button>
        )}
      </div>

      {/* Arama + Filtre */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-lg">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#444]" />
          <input className="input pl-10" placeholder="İsim, nick veya görev ara..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="text-[#444] text-xs font-stencil self-center hidden md:block">
          {filtered.length} üye görüntüleniyor
        </div>
      </div>

      {/* Premium Üye Kartları */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-4 gap-4 mt-2">
        {filtered.map((user) => {
          const isMe = user.id === currentUser?.id;
          const roles = (user.role || '').split(',').map(r => r.trim()).filter(Boolean);
          const isOnline = user.isOnline;
          return (
            <MemberCard
              key={user.docId || user.id}
              user={user}
              isMe={isMe}
              roles={roles}
              isOnline={isOnline}
              isCoach={isCoach}
              canSuspend={canSuspend}
              onEdit={() => setEditModal(user)}
              onDelete={() => setDeleteModal(user)}
              onSuspend={() => handleSuspend(user)}
              onKm={() => setKmModal(user)}
              onStoryCard={() => setStoryCardUser(user)}
            />
          );
        })}
        {filtered.length === 0 && (
          <div className="text-center text-[#444] py-10 font-stencil">Üye bulunamadı.</div>
        )}
      </div>

      {kmModal && <KmModal user={kmModal} onClose={() => setKmModal(null)} />}
      {addModal && <AddUserModal onClose={() => setAddModal(false)} />}
      {editModal && <EditUserModal user={editModal} onClose={() => setEditModal(null)} />}
      {deleteModal && <DeleteMemberModal user={deleteModal} onClose={() => setDeleteModal(null)} onConfirm={handleDeleteConfirm} />}
      {storyCardUser && <DigitalIdCardModal user={storyCardUser} onClose={() => setStoryCardUser(null)} />}
    </div>
  );
}

// ── Premium Üye Kartı Bileşeni ─────────────────────────────────────────────
function MemberCard({ user, isMe, roles, isOnline, isCoach, canSuspend, onEdit, onDelete, onSuspend, onKm, onStoryCard }) {
  const [expanded, setExpanded] = useState(false);

  const roleColors = {
    'Başkan': 'bg-gradient-to-r from-[#f5ca68] to-[#efbc4b] text-black font-extrabold shadow-[0_0_12px_rgba(239,188,75,0.4)]',
    'AR-GE': 'bg-gradient-to-r from-[#f5ca68] to-[#efbc4b] text-black font-extrabold shadow-[0_0_12px_rgba(239,188,75,0.4)]',
    'Koç': 'bg-gradient-to-r from-[#f5ca68] to-[#efbc4b] text-black font-extrabold shadow-[0_0_12px_rgba(239,188,75,0.4)]',
    'Yol Kaptanı': 'bg-[#efbc4b22] text-[#efbc4b] border border-[#efbc4b55]',
    'Koordinatör': 'bg-[#efbc4b22] text-[#efbc4b] border border-[#efbc4b55]',
    'Sayman': 'bg-[#3b82f622] text-[#60a5fa] border border-[#3b82f655]',
    'Disiplin': 'bg-[#e4061522] text-[#f87171] border border-[#e4061555]',
    'Onursal Üye': 'bg-[#a855f722] text-[#c084fc] border border-[#a855f755]',
    'YTR': 'bg-white/10 text-white border border-white/30 font-medium',
    'Genç Riders': 'bg-[#06b6d422] text-[#22d3ee] border border-[#06b6d455]',
    'Prospect': 'bg-[#eab30818] text-[#facc15] border border-[#eab30833]',
    'Hangaround': 'bg-[#ffffff0d] text-[#888] border border-[#333]',
    'Teşkilat Başkanı': 'bg-[#efbc4b22] text-[#efbc4b] border border-[#efbc4b55]',
  };

  return (
    <div className={`rounded-2xl overflow-hidden border transition-all duration-200 ${
      isMe ? 'border-[#efbc4b55] shadow-[0_0_20px_rgba(239,188,75,0.07)]' : 'border-[#1a1a1a]'
    } ${user.status === 'Askıda' ? 'opacity-60' : ''}`}>
      
      {/* Üst Şerit - Renk duruma göre */}
      <div className={`h-1 w-full ${user.status === 'Aktif' ? 'bg-gradient-to-r from-[#efbc4b] to-[#e40615]' : 'bg-[#333]'}`} />
      
      {/* Ana Kart İçeriği */}
      <div className="bg-[#0d0d0d] p-4">
        <div className="flex items-start gap-3">
          
          {/* Avatar (Tıklayınca Instagram Story Kartı açılır) */}
          <div
            className="relative flex-shrink-0 cursor-pointer group"
            onClick={onStoryCard}
            title="Instagram Story Kartını Görüntüle"
          >
            <div className={`w-14 h-14 rounded-xl overflow-hidden flex items-center justify-center font-stencil text-xl border-2 transition-all group-hover:border-[#efbc4b] ${
              isMe ? 'border-[#efbc4b] bg-[#efbc4b15]' : 'border-[#222] bg-[#1a1a1a]'
            }`}>
              {user.avatar ? (
                <img src={user.avatar} alt={user.nick} className="w-full h-full object-cover" />
              ) : (
                <span className={isMe ? 'text-[#efbc4b]' : 'text-[#555]'}>{(user?.nick ? String(user.nick).charAt(0).toUpperCase() : '?')}</span>
              )}
            </div>
            {/* Online göstergesi */}
            <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-[#0d0d0d] ${
              isOnline ? 'bg-[#22c55e]' : 'bg-[#333]'
            }`} />
          </div>

          {/* İsim ve Bilgiler (Tıklayınca Instagram Story Kartı açılır) */}
          <div
            className="flex-1 min-w-0 cursor-pointer"
            onClick={onStoryCard}
            title="Instagram Story Kartını Görüntüle"
          >
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-1">
              <span className={`font-stencil text-base leading-tight truncate max-w-full ${
                isMe ? 'text-[#efbc4b]' : user.status === 'Askıda' ? 'text-[#e40615]' : 'text-white'
              }`}>
                {user.nick}
              </span>
              {isMe && <span className="text-[9px] bg-[#efbc4b22] text-[#efbc4b] border border-[#efbc4b44] px-1.5 py-0.5 rounded-full font-mono shrink-0">SEN</span>}
              {user.status === 'Askıda' && <span className="text-[9px] bg-[#e4061522] text-[#e40615] border border-[#e4061544] px-1.5 py-0.5 rounded-full font-mono shrink-0">ASKIDA</span>}
            </div>
            <div className="text-[#555] text-xs mb-2 truncate">{user.name}</div>
            
            {/* Roller */}
            <div className="flex flex-wrap gap-1.5">
              {roles.map((r, i) => (
                <span key={`${user.id}-r-${i}`} className={`text-[10px] px-2 py-0.5 rounded-full font-stencil ${
                  roleColors[r] || 'bg-[#1a1a1a] text-[#555] border border-[#222]'
                }`}>{r}</span>
              ))}
            </div>
          </div>

          {/* KM Butonu */}
          <div className="flex flex-col items-end gap-2 flex-shrink-0">
            <button onClick={onKm} className="flex flex-col items-end">
              <span className="text-[#efbc4b] font-stencil text-lg leading-none">
                {(user.totalKm || 0).toLocaleString('tr-TR')}
              </span>
              <span className="text-[#444] text-[10px] font-mono">km</span>
            </button>
            {/* Aksiyon Butonları */}
            {(isCoach || canSuspend) && (
              <div className="flex gap-1">
                {isCoach && (
                  <button onClick={onEdit} className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#1a1a1a] text-[#555] hover:text-[#efbc4b] hover:bg-[#efbc4b11] transition-colors">
                    <Edit3 size={13} />
                  </button>
                )}
                {canSuspend && !isMe && (
                  <button onClick={onSuspend} className={`w-7 h-7 flex items-center justify-center rounded-lg transition-colors ${
                    user.status === 'Askıda' ? 'bg-[#16a34a22] text-[#16a34a] hover:bg-[#16a34a44]' : 'bg-[#1a1a1a] text-[#555] hover:text-[#e40615] hover:bg-[#e4061511]'
                  }`}>
                    {user.status === 'Askıda' ? <ShieldCheck size={13} /> : <ShieldOff size={13} />}
                  </button>
                )}
                {isCoach && !isMe && (
                  <button onClick={onDelete} className="w-7 h-7 flex items-center justify-center rounded-lg bg-[#1a1a1a] text-[#555] hover:text-[#e40615] hover:bg-[#e4061511] transition-colors">
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Detay Satırı — Her Zaman Görünen */}
        <div className="mt-3 pt-3 border-t border-[#1a1a1a] grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="flex items-center gap-1.5 text-xs min-w-0">
            <Bike size={12} className="text-[#444] flex-shrink-0" />
            <span className="text-[#666] truncate">
              {user.bike?.brand ? `${user.bike.brand} ${user.bike.model || ''} [${user.bike.plate || 'Plakasız'}]` : '—'}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs min-w-0">
            <Phone size={12} className="text-[#444] flex-shrink-0" />
            <span className="text-[#666] truncate">{user.phone || '—'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs min-w-0">
            <Droplets size={12} className="text-[#e40615] flex-shrink-0" />
            <span className="text-[#e40615] font-stencil truncate">{user.bloodGroup || 'KAN GRUBU YOK'}</span>
          </div>
          {user.birthDate && (
             <div className="flex items-center gap-1.5 text-xs min-w-0">
               <span className="text-[#efbc4b] flex-shrink-0">🗓️</span>
               <span className="text-[#666] truncate">{new Date(user.birthDate).toLocaleDateString('tr-TR')}</span>
             </div>
          )}
        </div>

        {/* Genişlet Butonu */}
        {(user.emergencyContact || user.emergencyPhone || user.extraDuties || user.joinDate || user.hangaroundDate || user.prospectDate || user.vestDate) && (
          <button
            onClick={() => setExpanded(e => !e)}
            className="mt-2 w-full flex items-center justify-center gap-1 text-[#333] hover:text-[#555] text-[10px] font-mono transition-colors py-1"
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {expanded ? 'DAHA AZ' : 'DAHA FAZLA'}
          </button>
        )}

        {/* Genişletilmiş Detaylar */}
        {expanded && (
          <div className="mt-2 pt-2 border-t border-[#1a1a1a] grid grid-cols-2 gap-2 animate-fade-in">
            {user.emergencyContact && (
              <div className="flex items-center gap-1.5 text-xs col-span-2">
                <AlertCircle size={12} className="text-[#f97316] flex-shrink-0" />
                <span className="text-[#666]">Acil Durum: <span className="text-[#f97316] font-medium">{user.emergencyContact}</span></span>
              </div>
            )}
            {user.emergencyPhone && (
              <div className="flex items-center gap-1.5 text-xs col-span-2">
                <Phone size={12} className="text-[#f97316] flex-shrink-0" />
                <span className="text-[#666]">Acil Tel: <span className="text-[#f97316] font-medium">{user.emergencyPhone}</span></span>
              </div>
            )}
            {user.extraDuties && (
              <div className="col-span-2 flex items-center gap-1.5 text-xs">
                <TrendingUp size={12} className="text-[#efbc4b] flex-shrink-0" />
                <span className="text-[#efbc4b]">{user.extraDuties}</span>
              </div>
            )}
            {user.hangaroundDate && (
              <div className="col-span-1 text-[10px] text-[#444] font-mono">Hangaround: {user.hangaroundDate}</div>
            )}
            {user.prospectDate && (
              <div className="col-span-1 text-[10px] text-[#444] font-mono">Prospect: {user.prospectDate}</div>
            )}
            {user.vestDate && (
              <div className="col-span-1 text-[10px] text-[#efbc4b] font-mono">Yelek (YTR): {user.vestDate}</div>
            )}
            {user.joinDate && (
              <div className="col-span-1 text-[10px] text-[#444] font-mono">Kayıt: {user.joinDate}</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
