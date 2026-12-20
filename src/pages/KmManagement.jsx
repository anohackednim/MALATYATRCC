import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Plus, Check, X, Users, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function KmManagement() {
  const { users, rides, hasRole, currentUser, applyKmToUsers, deleteRide, updateRide } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ participants: [], km: '', title: '', route: '' });
  const [editModal, setEditModal] = useState(null);
  const [selectedUserForKm, setSelectedUserForKm] = useState(null); // Üye bazlı yönetim modalı
  const [quickForm, setQuickForm] = useState({ title: '', route: '', km: '' });

  const liveSelectedUser = selectedUserForKm
    ? (users.find(u => String(u.id) === String(selectedUserForKm.id)) || selectedUserForKm)
    : null;

  const activeUsers = users.filter(u => u.status === 'Aktif');
  
  const toggle = (id) => setForm(p => ({
    ...p,
    participants: p.participants.map(String).includes(String(id)) ? p.participants.filter(x => String(x) !== String(id)) : [...p.participants, id],
  }));
  const selectAll = () => setForm(p => ({ ...p, participants: activeUsers.map(u => u.id) }));
  const clearAll = () => setForm(p => ({ ...p, participants: [] }));

  const isCaptain = hasRole(['Koç', 'Yol Kaptanı', 'Başkan']);

  if (!isCaptain) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <ShieldAlert size={48} className="text-[#e40615]" />
        <div className="font-stencil text-white text-xl">YETKİSİZ ERİŞİM</div>
        <div className="text-[#666] text-sm">KM Yönetimi sayfasına yalnızca Başkan, Koç ve Yol Kaptanı erişebilir.</div>
      </div>
    );
  }

  const handleAddKm = async (e) => {
    e.preventDefault();
    const km = parseInt(form.km);
    if (!form.participants.length) { toast.error('Lütfen en az bir üye seçin.'); return; }
    if (!km || !form.title) { toast.error('Sürüş adı ve KM alanlarını doldurun.'); return; }
    
    const rideId = await applyKmToUsers(form.participants, km, form.title, form.route, currentUser.nick);
    toast.success('KM işlemi onaylandı! Instagram kartı oluşturuluyor...', { duration: 4000 });
    setForm({ participants: [], km: '', title: '', route: '' });
    
    setTimeout(() => {
      navigate('/rides', { state: { showStoryForRideId: rideId } });
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">BİREYSEL KM YÖNETİMİ</h1>
          <p className="page-sub">
            Giriş: Koç, Yol Kaptanı & Başkan
          </p>
        </div>
      </div>



      {isCaptain && (
        <div className="card">
          <div className="card-header">
            <span className="font-stencil text-white">MANUEL KM GİR / DÜZELT</span>
            <span className="text-[#555] text-xs">Sadece Koç, Yol Kaptanı ve Başkan girebilir</span>
          </div>
          <form onSubmit={handleAddKm}>
            <div className="card-body">
              <div className="form-group mb-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <label className="form-label">ÜYELER ({form.participants.length} seçili)</label>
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-group">
                  <label className="form-label">SÜRÜŞ ADI *</label>
                  <input className="input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Sivas Sürüşü..." required />
                </div>
                <div className="form-group">
                  <label className="form-label">ROTA</label>
                  <input className="input" value={form.route} onChange={e => setForm(p => ({ ...p, route: e.target.value }))} placeholder="Malatya - Sivas" />
                </div>
                <div className="form-group">
                  <label className="form-label">KM (Eksi için -500) *</label>
                  <input className="input" type="number" value={form.km} onChange={e => setForm(p => ({ ...p, km: e.target.value }))} placeholder="500" required />
                </div>
              </div>
              <button type="submit" className="btn-green btn-full mt-4">
                <Check size={15} />
                İşlemi Onayla ve Üyelere Yansıt
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <span className="font-stencil text-[#efbc4b]">BİREYSEL KM YÖNETİMİ</span>
          <span className="badge-gray">Hızlı İşlem İçin Üye Seçin</span>
        </div>
        <div className="p-4 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {activeUsers.sort((a, b) => (b.totalKm || 0) - (a.totalKm || 0)).map(user => (
            <div 
              key={user.id} 
              onClick={() => setSelectedUserForKm(user)}
              className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-xl p-3 flex flex-col items-center cursor-pointer hover:border-[#efbc4b] hover:bg-[#111] transition-all"
            >
              <div className="w-12 h-12 rounded-full bg-[#1a1a1a] flex items-center justify-center font-stencil text-[#efbc4b] mb-2 text-lg overflow-hidden border border-[#222]">
                {user.avatar ? <img src={user.avatar} className="w-full h-full object-cover" /> : (user?.nick ? String(user.nick).charAt(0) : '?')}
              </div>
              <div className="font-stencil text-xs text-white text-center w-full truncate">{user.nick}</div>
              <div className="text-[#888] text-[10px]">{user.totalKm || 0} KM</div>
            </div>
          ))}
        </div>
      </div>

      {/* ÜYE ÖZEL YÖNETİM MODALI */}
      {liveSelectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-90 z-40 flex items-center justify-center md:p-4">
          <div className="bg-[#0a0a0a] border border-[#222] w-full h-full md:max-w-4xl md:max-h-[90vh] md:rounded-2xl flex flex-col relative overflow-hidden">
            <div className="p-4 pt-[max(1rem,env(safe-area-inset-top))] md:pt-4 border-b border-[#1a1a1a] flex justify-between items-center gap-3 bg-[#0d0d0d] sticky top-0 z-10">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-full bg-[#1a1a1a] flex items-center justify-center font-stencil text-[#efbc4b] overflow-hidden border border-[#222] shrink-0">
                  {liveSelectedUser.avatar ? <img src={liveSelectedUser.avatar} className="w-full h-full object-cover" /> : (liveSelectedUser?.nick ? String(liveSelectedUser.nick).charAt(0) : '?')}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-stencil text-lg text-white leading-none truncate">{liveSelectedUser.nick}</h3>
                  <div className="text-[#efbc4b] text-xs mt-1 font-stencil">{(liveSelectedUser.totalKm || 0).toLocaleString('tr-TR')} KM</div>
                </div>
              </div>
              <button onClick={() => setSelectedUserForKm(null)} className="text-[#555] hover:text-white p-2 shrink-0">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* HIZLI EKLEME FORMU */}
              <div className="bg-[#0d0d0d] border border-[#1a1a1a] p-4 rounded-xl">
                <div className="font-stencil text-[#efbc4b] text-sm mb-3 flex items-center gap-2">
                  <Plus size={14} /> HIZLI KM EKLE
                </div>
                <form 
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if(!quickForm.title || !quickForm.km) { toast.error("Ad ve KM zorunludur."); return; }
                    const rideId = await applyKmToUsers([liveSelectedUser.id], Number(quickForm.km), quickForm.title, quickForm.route, currentUser.nick);
                    toast.success("Kayıt eklendi! Story oluşturuluyor...");
                    setQuickForm({ title: '', route: '', km: '' });
                    setTimeout(() => {
                      navigate('/rides', { state: { showStoryForRideId: rideId } });
                    }, 1000);
                  }}
                  className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
                >
                  <div className="form-group">
                    <label className="text-[10px] text-[#888] mb-1 block">SÜRÜŞ/ETKİNLİK ADI</label>
                    <input className="input text-xs py-2" value={quickForm.title} onChange={e => setQuickForm(p => ({...p, title: e.target.value}))} required />
                  </div>
                  <div className="form-group">
                    <label className="text-[10px] text-[#888] mb-1 block">ROTA</label>
                    <input className="input text-xs py-2" value={quickForm.route} onChange={e => setQuickForm(p => ({...p, route: e.target.value}))} />
                  </div>
                  <div className="form-group">
                    <label className="text-[10px] text-[#888] mb-1 block">KM (+ veya -)</label>
                    <input className="input text-xs py-2" type="number" value={quickForm.km} onChange={e => setQuickForm(p => ({...p, km: e.target.value}))} required />
                  </div>
                  <button type="submit" className="btn-gold btn-sm py-2">EKLE</button>
                </form>
              </div>

              {/* KULLANICI KAYITLARI TABLOSU */}
              <div>
                <div className="font-stencil text-white text-sm mb-3">TÜM KAYITLARI</div>
                <div className="border border-[#1a1a1a] rounded-xl overflow-x-auto">
                  <table className="w-full min-w-[320px] text-left text-xs md:text-sm">
                    <thead className="bg-[#0d0d0d] border-b border-[#1a1a1a]">
                      <tr>
                        <th className="p-3 text-[#555] font-normal">AÇIKLAMA</th>
                        <th className="p-3 text-[#555] font-normal hidden md:table-cell">TARİH</th>
                        <th className="p-3 text-right text-[#555] font-normal">KM</th>
                        <th className="p-3 text-center text-[#555] font-normal">İŞLEM</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rides.filter(r => r.participants?.map(String).includes(String(liveSelectedUser.id))).sort((a,b) => b.id - a.id).length === 0 ? (
                        <tr><td colSpan={4} className="p-6 text-center text-[#444]">Kayıt yok.</td></tr>
                      ) : rides.filter(r => r.participants?.map(String).includes(String(liveSelectedUser.id))).sort((a,b) => b.id - a.id).map(req => (
                        <tr key={req.id} className="border-b border-[#1a1a1a] hover:bg-[#0d0d0d] transition-colors">
                          <td className="p-3">
                            <div className="text-white">{req.title || req.description}</div>
                            <div className="text-[#555] text-[10px] md:hidden mt-1">{new Date(req.date || req.createdAt).toLocaleDateString('tr-TR')}</div>
                            {req.participants?.length > 1 && (
                              <div className="text-[#efbc4b] text-[10px] mt-1">Grup Sürüşü ({req.participants.length} Kişi)</div>
                            )}
                          </td>
                          <td className="p-3 text-[#888] hidden md:table-cell">{new Date(req.createdAt || req.date).toLocaleString('tr-TR')}</td>
                          <td className={`p-3 text-right font-stencil whitespace-nowrap ${req.km >= 0 ? 'text-[#efbc4b]' : 'text-[#e40615]'}`}>
                            {req.km >= 0 ? '+' : ''}{req.km}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center justify-center gap-1 md:gap-2">
                              <button onClick={() => setEditModal(req)} className="p-1.5 md:px-3 text-[#4ade80] bg-[#16a34a11] hover:bg-[#4ade80] hover:text-black rounded transition-colors text-[10px] md:text-xs font-bold">
                                DÜZENLE
                              </button>
                              <button onClick={() => {
                                const doDel = typeof window !== 'undefined' && window.confirm
                                  ? window.confirm("Bu kaydı silmek istediğinize emin misiniz? (Uyarı: Grup sürüşüyse herkesten silinir!)")
                                  : true;
                                if (doDel) { 
                                  deleteRide(req.id); 
                                }
                              }} className="p-1.5 md:px-3 text-[#e40615] bg-[#e4061511] hover:bg-[#e40615] hover:text-white rounded transition-colors text-[10px] md:text-xs font-bold">
                                SİL
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* DÜZENLEME MODALI */}
      {editModal && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-50 flex items-center justify-center p-4">
          <div className="card w-full max-w-md max-h-[90vh] overflow-y-auto p-5 sm:p-6 relative">
            <button onClick={() => setEditModal(null)} className="absolute top-4 right-4 text-[#555] hover:text-white">
              <X size={20} />
            </button>
            <h3 className="font-stencil text-xl text-[#efbc4b] mb-4">KAYDI DÜZENLE</h3>
            
            <form onSubmit={(e) => {
              e.preventDefault();
              const newKm = e.target.km.value;
              const newDesc = e.target.desc.value;
              const newRoute = e.target.route.value;
              if(!newKm || !newDesc) {
                toast.error("Alanları doldurun."); return;
              }
              updateRide(editModal.id, newKm, newDesc, newRoute);
              setEditModal(null);
            }}>
              <div className="space-y-4">
                <div className="form-group">
                  <label className="form-label text-xs">SÜRÜŞ/ETKİNLİK ADI</label>
                  <input name="desc" defaultValue={editModal.title || editModal.description} className="input" required />
                </div>
                <div className="form-group">
                  <label className="form-label text-xs">ROTA (İsteğe bağlı)</label>
                  <input name="route" defaultValue={editModal.route || ''} className="input" />
                </div>
                <div className="form-group">
                  <label className="form-label text-xs">KM (Eksi değer için başına - koyun)</label>
                  <input name="km" type="number" defaultValue={editModal.km} className="input" required />
                </div>
                <div className="pt-2">
                  <button type="submit" className="btn-gold btn-full">
                    GÜNCELLE VE YANSIT
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
