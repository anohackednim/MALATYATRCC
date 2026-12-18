import React, { useState } from 'react';
import { useApp, ROLES } from '../context/AppContext';
import { Check, X } from 'lucide-react';
import toast from 'react-hot-toast';

export default function EditUserModal({ user, onClose, customUpdateFn }) {
  const { updateUser, updateArchivedUser } = useApp();
  const [form, setForm] = useState({
    name: user.name || '',
    nick: user.nick || '',
    role: user.role || 'YTR',
    extraDuties: user.extraDuties || '',
    phone: user.phone || '',
    password: user.password || '',
    joinDate: user.joinDate || '',
    hangaroundDate: user.hangaroundDate || '',
    prospectDate: user.prospectDate || '',
    vestDate: user.vestDate || '',
    birthDate: user.birthDate || '',
    bloodGroup: user.bloodGroup || '',
    emergencyContact: user.emergencyContact || '',
    emergencyPhone: user.emergencyPhone || '',
    bike: user.bike || { brand: '', model: '', plate: '' },
  });
  
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setBike = (k, v) => setForm(p => ({ ...p, bike: { ...p.bike, [k]: v } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (customUpdateFn) {
      customUpdateFn(user, form);
    } else {
      if (user.archivedAt) {
        await updateArchivedUser(user, form);
      } else {
        await updateUser(user, form);
      }
    }
    toast.success(`${form.nick} güncellendi.`);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 600 }}>
        <div className="modal-header !px-4 sm:!px-6 !py-4 gap-3">
          <div className="min-w-0 flex-1">
            <div className="font-stencil text-white text-lg truncate">{user.nick} — DÜZENLE</div>
            <p className="page-sub">Üye bilgilerini güncelliyorsunuz</p>
          </div>
          <button type="button" onClick={onClose} className="btn-outline !p-2 shrink-0"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="modal-body !p-4 sm:!p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="form-group sm:col-span-2">
                <label className="form-label">AD SOYAD</label>
                <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">NİCKNAME</label>
                <input className="input" value={form.nick} onChange={e => set('nick', e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">TELEFON</label>
                <input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">DOĞUM TARİHİ</label>
                <input type="date" className="input" value={form.birthDate || ''} onChange={e => set('birthDate', e.target.value)} />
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
              <div className="form-group sm:col-span-2">
                <label className="form-label text-[#efbc4b]">ŞİFRE (YETKİLİ)</label>
                <input className="input" value={form.password} onChange={e => set('password', e.target.value)} placeholder="Şifre" />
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
            <div className="font-stencil text-[#444] text-xs mb-1">MOTOSİKLET</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="form-group">
                <label className="form-label">MARKA</label>
                <input className="input" value={form.bike?.brand || ''} onChange={e => setBike('brand', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">MODEL</label>
                <input className="input" value={form.bike?.model || ''} onChange={e => setBike('model', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">PLAKA</label>
                <input className="input" value={form.bike?.plate || ''} onChange={e => setBike('plate', e.target.value)} />
              </div>
            </div>
          </div>
          <div className="modal-footer !px-4 sm:!px-6">
            <button type="button" onClick={onClose} className="btn-outline">İptal</button>
            <button type="submit" className="btn-gold"><Check size={14} /> Kaydet</button>
          </div>
        </form>
      </div>
    </div>
  );
}
