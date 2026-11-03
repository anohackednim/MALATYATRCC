import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Map, Plus, X, Bike } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Coordinator() {
  const { users, addKmToUser, hasRole } = useApp();
  const [form, setForm] = useState({ userId: '', km: '', title: '' });

  const canManage = hasRole(['Başkan', 'Koç']);

  const handleAddKm = (e) => {
    e.preventDefault();
    const uid = parseInt(form.userId);
    const km = parseInt(form.km);
    if (!uid || !km || !form.title) { toast.error('Tüm alanları doldurun.'); return; }
    const user = users.find(u => u.id === uid);
    addKmToUser(uid, km, form.title);
    toast.success(`${user?.nick} için ${km} KM eklendi.`);
    setForm({ userId: '', km: '', title: '' });
  };

  const sorted = [...users].sort((a, b) => (b.totalKm || 0) - (a.totalKm || 0));

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">KOORDİNATÖR PANELİ</h1>
          <p className="page-sub">KM yönetimi ve sürüş koordinasyonu</p>
        </div>
      </div>

      {canManage && (
        <div className="card">
          <div className="card-header">
            <span className="font-stencil text-white">MANUEL KM EKLE</span>
            <span className="text-[#555] text-xs">Koç / Başkan yetkisi</span>
          </div>
          <form onSubmit={handleAddKm}>
            <div className="card-body">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-group">
                  <label className="form-label">ÜYE</label>
                  <select className="input" value={form.userId} onChange={e => setForm(p => ({ ...p, userId: e.target.value }))} required>
                    <option value="">Üye seçin...</option>
                    {users.filter(u => u.status === 'Aktif').map(u => (
                      <option key={u.id} value={u.id}>{u.nick} — {u.name}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">AÇIKLAMA / SÜRÜŞ ADI</label>
                  <input className="input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Sürüş adı..." required />
                </div>
                <div className="form-group">
                  <label className="form-label">KM (Negatif olabilir)</label>
                  <input className="input" type="number" value={form.km} onChange={e => setForm(p => ({ ...p, km: e.target.value }))} placeholder="500" required />
                </div>
              </div>
              <button type="submit" className="btn-gold mt-4">
                <Plus size={15} />
                KM Ekle
              </button>
            </div>
          </form>
        </div>
      )}

      {/* KM Tablosu — tüm üyeler */}
      <div className="card">
        <div className="card-header">
          <span className="font-stencil text-[#efbc4b]">TÜM ÜYELERİN KM DURUMU</span>
          <span className="badge-gold">{sorted.reduce((s, u) => s + (u.totalKm || 0), 0).toLocaleString('tr-TR')} Toplam KM</span>
        </div>
        <div>
          {sorted.map((user, i) => {
            const max = sorted[0]?.totalKm || 1;
            const pct = Math.round(((user.totalKm || 0) / max) * 100);
            return (
              <div key={user.id} className="flex items-center gap-4 px-5 py-4 border-b border-[#111] last:border-0">
                <div className={`w-6 text-center font-stencil text-sm flex-shrink-0 ${i === 0 ? 'text-[#efbc4b]' : 'text-[#333]'}`}>
                  {i + 1}
                </div>
                <div className="w-8 h-8 rounded-full bg-[#1a1a1a] border border-[#222] flex items-center justify-center font-stencil text-[#efbc4b] text-xs flex-shrink-0">
                  {user?.nick ? String(user.nick).charAt(0) : '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <div>
                      <span className="font-stencil text-sm text-white">{user.nick}</span>
                      <span className="text-[#444] text-xs ml-2">{user.role}</span>
                    </div>
                    <span className="font-stencil text-sm text-[#efbc4b]">{(user.totalKm || 0).toLocaleString('tr-TR')} km</span>
                  </div>
                  <div className="h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: i === 0 ? '#efbc4b' : i === 1 ? '#888' : '#2a2a2a',
                        transition: 'width 0.5s ease',
                      }}
                    />
                  </div>
                </div>
                <span className={`badge flex-shrink-0 ${user.status === 'Aktif' ? 'badge-green' : 'badge-red'}`}>
                  {user.status}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
