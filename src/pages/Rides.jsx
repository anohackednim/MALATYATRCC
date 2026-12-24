import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { MapPin, Check, Users, X, Camera, Share2, Edit2, Trash2, MessageCircle } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import TurkeyRidesMap, { extractRideDestinations } from '../components/TurkeyRidesMap';

function StoryPreviewModal({ imageUrl, onClose }) {
  const handleShare = async () => {
    try {
      const res = await fetch(imageUrl);
      const blob = await res.blob();
      const file = new File([blob], 'TRCC_Story.jpg', { type: 'image/jpeg' });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'TRCC Sürüşü',
        });
      } else {
        const link = document.createElement('a');
        link.download = 'TRCC_Story.jpg';
        link.href = imageUrl;
        link.click();
      }
    } catch (e) {
      console.log('Paylaşım desteklenmiyor veya iptal edildi.');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 99999 }}>
      <div className="modal flex flex-col items-center bg-[#111]" onClick={e => e.stopPropagation()} style={{ maxWidth: 400, padding: 0, overflow: 'hidden' }}>
        <div className="w-full flex justify-between p-4 border-b border-[#222]">
          <div className="font-stencil text-[#efbc4b]">STORY ÖNİZLEME</div>
          <button onClick={onClose} className="text-[#888]"><X size={20}/></button>
        </div>
        <div className="p-4 flex flex-col items-center w-full">
          <img src={imageUrl} alt="Story" className="w-full max-w-[300px] rounded-xl border border-[#333]" />
          <p className="text-[#888] text-xs text-center mt-4 mb-2">
            Görsele basılı tutarak telefonunuzun galerisine kaydedebilirsiniz.
          </p>
          <button onClick={handleShare} className="btn-gold w-full flex justify-center gap-2 mt-2 py-3 text-lg">
            <Share2 size={20}/> Paylaş / İndir
          </button>
        </div>
      </div>
    </div>
  );
}

// Gizli Story Şablonu
function HiddenStoryCard({ ride, users }) {
  if (!ride) return null;
  const participants = ride.participants
    .map(id => users.find(u => String(u.id) === String(id)))
    .filter(Boolean);

  return (
    <div id="story-card" className="fixed top-0 left-0 bg-[#0d0d0d] flex flex-col p-10 pointer-events-none opacity-0" style={{ width: '1080px', height: '1920px', zIndex: -9999 }}>
      <div className="flex flex-col items-center justify-center flex-1 w-full h-full relative p-8 border-4 border-[#efbc4b] rounded-[60px]">
         <div className="absolute top-0 left-0 w-full h-full opacity-10" style={{ backgroundImage: 'radial-gradient(circle at center, #efbc4b 0%, transparent 70%)' }}></div>
         
         <img src="/logo-malatya.png" alt="TRCC" className="w-64 h-64 mb-16 z-10" onError={(e) => e.target.style.display='none'} />
         
         <div className="text-center z-10 mb-16">
           <h1 className="font-stencil text-7xl text-white mb-6 uppercase tracking-wider">{ride.title}</h1>
           <div className="text-4xl text-[#efbc4b] font-stencil mb-4 tracking-widest">{ride.date}</div>
           {ride.route && <div className="text-5xl text-white font-light tracking-wide mt-6">📍 {ride.route}</div>}
         </div>

         <div className="w-3/4 h-[2px] bg-gradient-to-r from-transparent via-[#efbc4b] to-transparent my-12 opacity-50 z-10"></div>

         <div className="text-center z-10 mb-12">
           <div className="font-stencil text-[12rem] leading-none text-[#efbc4b] drop-shadow-[0_0_30px_rgba(239,188,75,0.4)]">
             +{ride.km}
           </div>
           <div className="text-6xl text-white font-stencil mt-4">KİLOMETRE</div>
         </div>

         <div className="w-3/4 h-[2px] bg-gradient-to-r from-transparent via-[#efbc4b] to-transparent my-12 opacity-50 z-10"></div>

         <div className="z-10 w-full px-12">
           <div className="font-stencil text-4xl text-[#efbc4b] mb-10 text-center">KATILIMCILAR ({participants.length})</div>
           <div className="flex flex-wrap justify-center gap-6">
             {participants.map(p => (
               <div key={p.id} className="bg-[#1a1a1a] border-2 border-[#333] px-6 py-4 rounded-full text-white text-3xl font-stencil flex items-center gap-4">
                 <div className="w-12 h-12 rounded-full bg-[#333] flex items-center justify-center text-[#efbc4b] overflow-hidden">
                   {p.avatar ? <img src={p.avatar} className="w-full h-full object-cover" /> : (p?.nick ? String(p.nick).charAt(0) : '?')}
                 </div>
                 {p.nick}
               </div>
             ))}
           </div>
         </div>
         
         <div className="absolute bottom-12 font-stencil text-3xl text-[#555] tracking-widest">
           TURK RIDERS CHOPPER CLUB • MALATYA
         </div>
      </div>
    </div>
  );
}

// Modal — Sürüş detayı: katılımcılar ve rotası
function RideDetailModal({ ride, users, currentUser, onClose, isApprover, onApprove, onDelete, onEdit }) {
  const participants = ride.participants
    .map(id => users.find(u => String(u.id) === String(id)))
    .filter(Boolean);

  const handleDelete = () => {
    if (typeof window !== 'undefined' && window.confirm) {
      if (window.confirm('Bu sürüşü kalıcı olarak silmek istediğinize emin misiniz?')) {
        onDelete(ride.id);
        onClose();
      }
    } else {
      onDelete(ride.id);
      onClose();
    }
  };

  const handleShareWhatsApp = () => {
    const names = participants.map((u) => u.nick).join(', ');
    const lines = [
      `🏍️ *TRCC MALATYA SÜRÜŞ KAYDI*`,
      `📌 *${(ride.title || '').toUpperCase()}*`,
      ride.route ? `🛣️ *Rota:* ${ride.route}` : null,
      ride.date ? `📅 *Tarih:* ${ride.date}` : null,
      `⚡ *Mesafe:* +${ride.km} KM`,
      names ? `👥 *Katılımcılar (${participants.length}):* ${names}` : null,
      `\n— TRCC MALATYA • BİRİMİZ HEPİMİZ 🏁`,
    ].filter(Boolean);
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal flex flex-col" onClick={e => e.stopPropagation()} style={{ maxWidth: 520, maxHeight: '90vh' }}>
        <div className="modal-header shrink-0 gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-stencil text-[#efbc4b] text-xl break-words">{ride.title}</div>
            <div className="text-[#555] text-sm mt-0.5 break-words">
              {ride.route && <span>📍 {ride.route} &nbsp;|&nbsp;</span>}
              <span className="text-[#efbc4b] font-stencil whitespace-nowrap">{ride.km} KM</span>
              {ride.date && <span className="ml-2 text-[#444] whitespace-nowrap">· {ride.date}</span>}
            </div>
          </div>
          <button onClick={onClose} className="btn-ghost p-2 shrink-0"><X size={18} /></button>
        </div>
        <div className="modal-body flex-1 overflow-y-auto">
          <div className="font-stencil text-[#555] text-xs mb-3">KATILIMCILAR — {participants.length} KİŞİ</div>
          <div className="space-y-2">
            {participants.map(u => (
              <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-3 bg-[#111] rounded-lg border border-[#1a1a1a]">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-7 h-7 rounded-full bg-[#1a1a1a] border border-[#222] flex items-center justify-center font-stencil text-[#efbc4b] text-xs overflow-hidden shrink-0">
                    {u.avatar ? (
                      <img src={u.avatar} alt={u.nick} className="w-full h-full object-cover" />
                    ) : (
                      (u?.nick ? String(u.nick).charAt(0) : '?')
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-stencil text-white text-sm truncate">{u.nick}</div>
                    <div className="text-[#444] text-xs truncate">{u.name}</div>
                  </div>
                </div>
                <span className="font-stencil text-[#efbc4b] text-sm shrink-0 whitespace-nowrap">+{ride.km} KM</span>
              </div>
            ))}
          </div>
        </div>
        
        {/* İşlem Butonları (WhatsApp, Düzenle, Sil, Yayınla) */}
        <div className="modal-footer !px-4 sm:!px-6 flex-wrap gap-2">
           <button onClick={handleShareWhatsApp} className="btn-outline border-[#16a34a55] text-[#4ade80] hover:bg-[#16a34a] hover:text-white flex items-center gap-1 mr-auto">
              <MessageCircle size={15} /> WhatsApp
           </button>
           {ride.status === 'Bekliyor' && isApprover && (
              <button onClick={() => { onApprove(ride.id); onClose(); }} className="btn-green flex items-center gap-1">
                <Check size={16} /> Yayınla
              </button>
           )}
           {(isApprover || (ride.status === 'Bekliyor' && ride.author === currentUser?.nick)) && (
              <>
                <button onClick={() => { onEdit(ride); onClose(); }} className="btn-outline flex items-center gap-1">
                  <Edit2 size={16} /> Düzenle
                </button>
                <button onClick={handleDelete} className="btn-red flex items-center gap-1">
                  <Trash2 size={16} /> Sil
                </button>
              </>
           )}
        </div>
      </div>
    </div>
  );
}

// Modal — Sürüş Düzenle
function EditRideModal({ ride, onClose, onSave }) {
  const [form, setForm] = useState({ 
    title: ride.title || '', 
    route: ride.route || '', 
    km: ride.km || ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.km || parseInt(form.km) <= 0) { toast.error('Geçerli bir KM değeri girin.'); return; }
    onSave(ride.id, form.km, form.title, form.route);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 500 }}>
        <div className="modal-header">
          <div className="font-stencil text-white text-lg">SÜRÜŞ DÜZENLE</div>
          <button onClick={onClose} className="btn-ghost p-2"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body space-y-4">
            <div className="form-group">
              <label className="form-label">SÜRÜŞ ADI *</label>
              <input className="input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
            </div>
            <div className="form-group">
              <label className="form-label">ROTA</label>
              <input className="input" value={form.route} onChange={e => setForm(p => ({ ...p, route: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">TOPLAM KM *</label>
              <input className="input" type="number" min="1" value={form.km} onChange={e => setForm(p => ({ ...p, km: e.target.value }))} required />
            </div>
          </div>
          <div className="modal-footer mt-4">
            <button type="button" onClick={onClose} className="btn-outline">İptal</button>
            <button type="submit" className="btn-gold">Güncelle</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Modal — Yeni Sürüş Girişi
function AddRideModal({ users, currentUser, isCaptain, onClose, onSave }) {
  const [form, setForm] = useState({ 
    title: '', route: '', km: '', 
    date: new Date().toISOString().split('T')[0], 
    participants: isCaptain ? [] : [currentUser.id] 
  });
  const activeUsers = users.filter(u => u.status === 'Aktif');

  const toggle = (id) => setForm(p => ({
    ...p,
    participants: p.participants.map(String).includes(String(id)) ? p.participants.filter(x => String(x) !== String(id)) : [...p.participants, id],
  }));
  const selectAll = () => setForm(p => ({ ...p, participants: activeUsers.map(u => u.id) }));
  const clearAll = () => setForm(p => ({ ...p, participants: [] }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.participants.length) { toast.error('En az bir katılımcı seçin.'); return; }
    if (!form.km || parseInt(form.km) <= 0) { toast.error('Geçerli bir KM değeri girin.'); return; }
    onSave({ ...form, km: parseInt(form.km) });
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <div className="font-stencil text-white text-lg">YENİ SÜRÜŞ GİRİŞİ</div>
          <button onClick={onClose} className="btn-ghost p-2"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="modal-body !p-4 sm:!p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group sm:col-span-2">
                <label className="form-label">SÜRÜŞ ADI *</label>
                <input className="input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Malatya–Sivas Sürüşü" required />
              </div>
              <div className="form-group">
                <label className="form-label">ROTA</label>
                <input className="input" value={form.route} onChange={e => setForm(p => ({ ...p, route: e.target.value }))} placeholder="Malatya → Sivas" />
              </div>
              <div className="form-group">
                <label className="form-label">TOPLAM KM *</label>
                <input className="input" type="number" min="1" value={form.km} onChange={e => setForm(p => ({ ...p, km: e.target.value }))} placeholder="300" required />
              </div>
              <div className="form-group sm:col-span-2">
                <label className="form-label">TARİH</label>
                <input className="input" type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
              </div>
            </div>

            {isCaptain ? (
              <div className="form-group">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="form-label">KATILIMCILAR * ({form.participants.length} seçili)</label>
                  <div className="flex gap-2">
                    <button type="button" onClick={selectAll} className="btn-ghost btn-xs"><Users size={11} /> Tümü</button>
                    <button type="button" onClick={clearAll} className="btn-ghost btn-xs"><X size={11} /> Temizle</button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 p-3 bg-[#0d0d0d] border border-[#1e1e1e] rounded-lg max-h-40 overflow-y-auto">
                  {activeUsers.map(u => {
                    const sel = form.participants.map(String).includes(String(u.id));
                    return (
                      <button key={u.id} type="button" onClick={() => toggle(u.id)}
                        className={`btn btn-xs ${sel ? 'bg-[#efbc4b] text-black' : 'bg-[#1a1a1a] text-[#555] border border-[#222]'}`}>
                        {sel && <Check size={10} />}
                        {u.nick}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">KATILIMCI</label>
                <div className="p-3 bg-[#111] border border-[#222] rounded-lg flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#1a1a1a] border border-[#333] flex items-center justify-center font-stencil text-[#efbc4b] text-xs">
                    {currentUser?.nick ? String(currentUser.nick).charAt(0) : '?'}
                  </div>
                  <div>
                    <div className="font-stencil text-white text-sm">{currentUser.nick}</div>
                    <div className="text-[#555] text-xs">Bireysel sürüş bildirimi yapıyorsunuz</div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">İptal</button>
            <button type="submit" className="btn-gold">Onaya Gönder</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Rides() {
  const { users, rides, kmRequests, announcements, hasRole, currentUser, addRide, approveRide, deleteRide, updateRide } = useApp();
  const location = useLocation();
  const [detailRide, setDetailRide] = useState(null);
  const [addModal, setAddModal] = useState(false);
  const [editRide, setEditRide] = useState(null);
  const [activeTab, setActiveTab] = useState('Kendi Geçmişim'); 
  const [filter, setFilter] = useState('Tümü'); 
  const [selectedDestination, setSelectedDestination] = useState('');
  const [previewImage, setPreviewImage] = useState(null);
  const [generatingForRide, setGeneratingForRide] = useState(null);

  useEffect(() => {
    if (location.state?.showStoryForRideId) {
      const ride = rides.find(r => r.id === location.state.showStoryForRideId);
      if (ride) setDetailRide(ride);
    }
  }, [location.state, rides]);

  const isCaptain = hasRole(['Yol Kaptanı', 'Başkan', 'Koç']);
  const isApprover = hasRole(['Başkan', 'Koç', 'Yol Kaptanı']);

  const handleSave = (rideData) => {
    addRide({ ...rideData, author: currentUser.nick });
    toast.success('Sürüş onaya gönderildi!');
  };

  const handleApprove = (rideId) => {
    approveRide(rideId);
    toast.success('Sürüş onaylandı! KM\'ler katılımcılara işlendi.');
  };

  const handleGenerateStory = async (rideToGenerate) => {
    setGeneratingForRide(rideToGenerate);
    toast.loading('Story kartı hazırlanıyor...', { id: 'story-toast' });
    
    // DOM'un güncellenmesi ve resimlerin yüklenmesi için biraz bekle
    await new Promise(res => setTimeout(res, 500));
    
    const el = document.getElementById('story-card');
    if (!el) {
       toast.error('Kart bulunamadı.', { id: 'story-toast' });
       setGeneratingForRide(null);
       return;
    }
    
    try {
      el.style.opacity = '1';
      el.style.zIndex = '9999';
      el.getBoundingClientRect();
      await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
      await new Promise(res => setTimeout(res, 500)); 
      
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(el, { 
        scale: 2, 
        useCORS: true, 
        backgroundColor: '#000000',
        logging: false
      });
      
      el.style.opacity = '0';
      el.style.zIndex = '-9999';

      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      setPreviewImage(dataUrl);
      setGeneratingForRide(null);
      toast.success('Story hazır!', { id: 'story-toast' });
    } catch (err) {
      toast.error('Görsel oluşturulurken hata oluştu.', { id: 'story-toast' });
      setGeneratingForRide(null);
      if(el) {
        el.style.opacity = '0';
        el.style.zIndex = '-9999';
      }
    }
  };

  const tabRides = useMemo(() => {
    if (activeTab === 'Kulüp Sürüşleri') return rides;
    const currentUid = currentUser?.id ? String(currentUser.id) : '';
    return rides.filter(r => r.participants?.map(String).includes(currentUid));
  }, [rides, activeTab, currentUser?.id]);

  const tabKmRequests = useMemo(() => {
    if (activeTab === 'Kulüp Sürüşleri') return kmRequests || [];
    const currentUid = currentUser?.id ? String(currentUser.id) : '';
    return (kmRequests || []).filter(k => String(k.userId) === currentUid);
  }, [kmRequests, activeTab, currentUser?.id]);

  const displayedRides = useMemo(() => {
    return tabRides.filter(r => {
      if (filter !== 'Tümü' && r.status !== filter) return false;
      if (selectedDestination) {
        const dests = extractRideDestinations(r);
        return dests.some(d => d.name.toLowerCase() === selectedDestination.toLowerCase());
      }
      return true;
    });
  }, [tabRides, filter, selectedDestination]);

  const pending = useMemo(() => rides.filter(r => r.status === 'Bekliyor').length, [rides]);
  
  const clubTotalKm = useMemo(() => 
    users.filter(u => u.status === 'Aktif').reduce((sum, u) => sum + Number(u.totalKm || 0), 0),
    [users]
  );
  
  const personalTotalKm = useMemo(() => 
    displayedRides.filter(r => r.status === 'Onaylandı').reduce((sum, r) => sum + Number(r.km || 0), 0),
    [displayedRides]
  );

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">SÜRÜŞLER</h1>
          <p className="page-sub">
            Giriş: Tüm Üyeler &nbsp;|&nbsp; Onay: Koç, Yol Kaptanı & Başkan
            {pending > 0 && <span className="ml-2 badge-red">{pending} onay bekliyor</span>}
          </p>
        </div>
        <button onClick={() => setAddModal(true)} className="btn-gold">
          <MapPin size={15} />
          Yeni Sürüş Gir
        </button>
      </div>

      <div className="flex border-b border-[#222] gap-6">
        <button 
          onClick={() => { setActiveTab('Kendi Geçmişim'); setSelectedDestination(''); }} 
          className={`pb-3 font-stencil text-sm transition-colors cursor-pointer ${activeTab === 'Kendi Geçmişim' ? 'border-b-2 border-[#efbc4b] text-[#efbc4b]' : 'text-[#555] hover:text-[#888]'}`}
        >
          KENDİ GEÇMİŞİM
        </button>
        <button 
          onClick={() => { setActiveTab('Kulüp Sürüşleri'); setSelectedDestination(''); }} 
          className={`pb-3 font-stencil text-sm transition-colors cursor-pointer ${activeTab === 'Kulüp Sürüşleri' ? 'border-b-2 border-[#efbc4b] text-[#efbc4b]' : 'text-[#555] hover:text-[#888]'}`}
        >
          KULÜP SÜRÜŞLERİ
        </button>
      </div>

      {/* İnteraktif Onaylı Sürüşler ve Etkinlikler Türkiye Haritası */}
      <TurkeyRidesMap
        rides={tabRides}
        kmRequests={tabKmRequests}
        events={announcements}
        scopeLabel={activeTab === 'Kulüp Sürüşleri' ? 'KULÜP SÜRÜŞ & ETKİNLİK ROTALARI' : 'KİŞİSEL SÜRÜŞ & ETKİNLİK HARİTASI'}
        selectedDestination={selectedDestination}
        onSelectDestination={setSelectedDestination}
      />

      <div className="flex gap-2">
        {['Tümü', 'Bekliyor', 'Onaylandı'].map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={filter === f ? 'btn-gold btn-sm' : 'btn-outline btn-sm'}>
            {f}
          </button>
        ))}
      </div>

      <div className="hidden md:block card overflow-x-auto">
        <table className="w-full text-left min-w-[680px]">
          <thead>
            <tr>
              <th className="table-head">SÜRÜŞ</th>
              <th className="table-head">ROTA</th>
              <th className="table-head">TARİH</th>
              <th className="table-head text-center">KM</th>
              <th className="table-head">KATILIMCI</th>
              <th className="table-head">DURUM</th>
              <th className="table-head text-right">İŞLEM</th>
            </tr>
          </thead>
          <tbody>
            {displayedRides.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-[#444]">Kayıt yok.</td></tr>
            ) : displayedRides.map(r => (
              <tr key={r.id} className="table-row cursor-pointer" onClick={() => setDetailRide(r)}>
                <td className="table-cell">
                  <div className="font-stencil text-[#efbc4b]">{r.title}</div>
                  <div className="text-[10px] text-[#555]">{r.author} ekledi</div>
                </td>
                <td className="table-cell">{r.route || '-'}</td>
                <td className="table-cell">{r.date}</td>
                <td className="table-cell text-center">
                  <span className="font-stencil text-white">{r.km}</span>
                </td>
                <td className="table-cell">
                  <div className="flex items-center gap-1.5 text-xs text-[#888]">
                    <Users size={12} /> {r.participants?.length || 0} Kişi
                  </div>
                </td>
                <td className="table-cell">
                  <span className={`badge ${r.status === 'Onaylandı' ? 'badge-green' : 'badge-yellow'}`}>
                    {r.status}
                  </span>
                </td>
                <td className="table-cell text-right">
                  <div className="flex items-center justify-end gap-2">
                    {r.status === 'Onaylandı' && r.participants?.map(String).includes(String(currentUser?.id)) && (
                      <button onClick={(e) => { e.stopPropagation(); handleGenerateStory(r); }} className="btn-gold btn-xs !py-1 !px-2" title="Story Oluştur">
                        <Camera size={14} /> Story
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Sürüş Kartları (App Feel) */}
      <div className="md:hidden flex flex-col gap-3 pb-8">
        {displayedRides.length === 0 ? (
          <div className="card py-12 text-center text-[#444]">Kayıt yok.</div>
        ) : displayedRides.map(ride => {
          const partCount = ride.participants?.length || 0;
          return (
            <div key={ride.id} className="card p-4 flex flex-col gap-3">
              <div className="flex justify-between items-start gap-3">
                <div className="min-w-0 flex-1">
                  <button onClick={() => setDetailRide(ride)} className="font-stencil text-base text-white text-left break-words">
                    {ride.title}
                  </button>
                  <div className="text-[#555] text-xs mt-1 break-words">{ride.route || 'Rota belirtilmedi'}</div>
                </div>
                <div className="font-stencil text-[#efbc4b] text-base shrink-0 whitespace-nowrap">+{ride.km} KM</div>
              </div>
              
              <div className="flex items-center justify-between border-t border-[#1a1a1a] pt-3 mt-1">
                <div className="flex items-center gap-2">
                  <span className={ride.status === 'Onaylandı' ? 'badge-green' : 'badge-gold'}>
                    {ride.status}
                  </span>
                  <button onClick={() => setDetailRide(ride)} className="text-[#888] text-xs underline">
                    {partCount} Kişi
                  </button>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="text-[#555] text-xs">{ride.date}</div>
                  
                  <div className="flex gap-2 ml-2">
                    {ride.status === 'Onaylandı' && ride.participants?.map(String).includes(String(currentUser?.id)) && (
                      <button onClick={(e) => { e.stopPropagation(); handleGenerateStory(ride); }} className="w-8 h-8 rounded-full bg-[#efbc4b22] text-[#efbc4b] flex items-center justify-center">
                        <Camera size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Total KM Özeti */}
      <div className="mt-6 p-4 sm:p-5 rounded-xl bg-gradient-to-r from-[#1a1a1a] to-[#111] border border-[#222] flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 shadow-lg">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-full bg-[#efbc4b11] text-[#efbc4b] flex items-center justify-center shrink-0">
            <MapPin size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-stencil text-white text-sm md:text-base">
              {activeTab === 'Kulüp Sürüşleri' ? "KULÜBÜN TOPLAM KM'Sİ" : "SENİN TOPLAM KM'N"}
            </div>
            <div className="text-[#555] text-xs">
              {activeTab === 'Kulüp Sürüşleri'
                ? "Tüm aktif üyelerin onaylı toplam KM'si"
                : (filter === 'Tümü' && !selectedDestination
                    ? "Tüm onaylı sürüşlerinin toplamı"
                    : "Seçili filtredeki onaylı sürüşlerinin toplamı")}
            </div>
          </div>
        </div>
        <div className="text-[#efbc4b] font-stencil text-2xl md:text-3xl shrink-0 whitespace-nowrap self-end sm:self-auto">
          {(activeTab === 'Kulüp Sürüşleri' ? clubTotalKm : personalTotalKm).toLocaleString('tr-TR')} <span className="text-sm text-[#555]">KM</span>
        </div>
      </div>

      {detailRide && (
        <RideDetailModal 
          ride={detailRide} 
          users={users} 
          currentUser={currentUser} 
          onClose={() => setDetailRide(null)} 
          isApprover={isApprover}
          onApprove={handleApprove}
          onDelete={deleteRide}
          onEdit={setEditRide}
        />
      )}
      {addModal && <AddRideModal users={users} currentUser={currentUser} isCaptain={isCaptain} onClose={() => setAddModal(false)} onSave={handleSave} />}
      {editRide && <EditRideModal ride={editRide} onClose={() => setEditRide(null)} onSave={updateRide} />}
      
      <HiddenStoryCard ride={generatingForRide} users={users} />
      {previewImage && <StoryPreviewModal imageUrl={previewImage} onClose={() => setPreviewImage(null)} />}
    </div>
  );
}
