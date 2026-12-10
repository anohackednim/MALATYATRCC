import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Save, Lock, Camera, CreditCard } from 'lucide-react';
import toast from 'react-hot-toast';
import DigitalIdCardModal from '../components/DigitalIdCardModal';

export default function Profile() {
  const { currentUser, updateUser, setCurrentUser } = useApp();
  const [showIdCard, setShowIdCard] = useState(false);
  const [form, setForm] = useState({
    phone: currentUser.phone || '',
    birthDate: currentUser.birthDate || '',
    bloodGroup: currentUser.bloodGroup || '',
    emergencyContact: currentUser.emergencyContact || '',
    emergencyPhone: currentUser.emergencyPhone || '',
    bike: {
      brand: currentUser.bike?.brand || '',
      model: currentUser.bike?.model || '',
      plate: currentUser.bike?.plate || ''
    },
    password: currentUser.password || '',
    avatar: currentUser.avatar || null
  });

  const handleSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const updatedUser = { 
      ...currentUser, 
      phone: form.phone,
      birthDate: form.birthDate,
      bloodGroup: form.bloodGroup,
      emergencyContact: form.emergencyContact,
      emergencyPhone: form.emergencyPhone,
      bike: form.bike,
      password: form.password,
      avatar: form.avatar
    };
    
    updateUser(currentUser, updatedUser);
    setCurrentUser(updatedUser);
    toast.success('Profil bilgileriniz güncellendi!');
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Fotoğraf 5MB\'dan küçük olmalıdır.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 250;
        const MAX_HEIGHT = 250;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Compress as JPEG
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        setForm(prev => ({ ...prev, avatar: dataUrl }));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const setBike = (field, value) => {
    setForm(prev => ({ ...prev, bike: { ...prev.bike, [field]: value } }));
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-10">
      <div className="page-header">
        <div>
          <h1 className="page-title">PROFİLİM</h1>
          <p className="page-sub">Kişisel bilgilerinizi, acil durum detaylarınızı ve motor bilgilerinizi güncelleyin.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowIdCard(true)}
            className="btn-outline border-[#efbc4b55] text-[#efbc4b] hover:bg-[#efbc4b] hover:text-black"
          >
            <CreditCard size={15} />
            <span>Instagram Story Kartım</span>
          </button>
          <button type="button" onClick={handleSubmit} className="btn-gold hidden md:flex">
            <Save size={15} />
            <span>Kaydet</span>
          </button>
        </div>
      </div>

      <div className="card p-6">
        <form id="profile-form" onSubmit={handleSubmit} className="space-y-8">
          
          {/* Avatar Yükleme */}
          <div className="flex flex-col items-center justify-center mb-6">
            <div className="relative group cursor-pointer">
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleImageChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div className="w-24 h-24 rounded-full border-2 border-[#efbc4b55] overflow-hidden bg-[#111] flex items-center justify-center group-hover:border-[#efbc4b] transition-colors relative">
                {form.avatar ? (
                  <img src={form.avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <Camera size={32} className="text-[#444] group-hover:text-[#efbc4b] transition-colors" />
                )}
                {/* Overlay on hover */}
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera size={24} className="text-white" />
                </div>
              </div>
            </div>
            <div className="text-xs text-[#555] mt-3 font-stencil tracking-wide">FOTOĞRAF DEĞİŞTİR</div>
          </div>

          {/* Kilitli Alanlar */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Lock size={15} className="text-[#efbc4b]" />
              <span className="font-stencil text-[#efbc4b] text-sm">DEĞİŞTİRİLEMEZ BİLGİLER</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">İSİM SOYİSİM</label>
                <input className="input opacity-50 cursor-not-allowed" value={currentUser.name} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">NİCKNAME</label>
                <input className="input opacity-50 cursor-not-allowed" value={currentUser.nick} disabled />
              </div>
              <div className="form-group md:col-span-2">
                <label className="form-label">KULÜP GÖREVİ & YETKİLERİ</label>
                <input className="input opacity-50 cursor-not-allowed" value={currentUser.role} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">SİSTEM KAYIT TARİHİ</label>
                <input className="input opacity-50 cursor-not-allowed" value={currentUser.joinDate ? new Date(currentUser.joinDate).toLocaleDateString('tr-TR') : '-'} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">HANGAROUND TARİHİ</label>
                <input className="input opacity-50 cursor-not-allowed" value={currentUser.hangaroundDate ? new Date(currentUser.hangaroundDate).toLocaleDateString('tr-TR') : '-'} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">PROSPECT TARİHİ</label>
                <input className="input opacity-50 cursor-not-allowed" value={currentUser.prospectDate ? new Date(currentUser.prospectDate).toLocaleDateString('tr-TR') : '-'} disabled />
              </div>
              <div className="form-group">
                <label className="form-label text-[#efbc4b]">YELEK (YTR) TARİHİ</label>
                <input className="input opacity-50 cursor-not-allowed text-[#efbc4b]" value={currentUser.vestDate ? new Date(currentUser.vestDate).toLocaleDateString('tr-TR') : '-'} disabled />
              </div>
            </div>
          </div>

          <div className="gold-divider" />

          {/* Düzenlenebilir Alanlar */}
          <div>
            <div className="font-stencil text-white text-lg mb-5">KİŞİSEL BİLGİLER</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="form-group">
                <label className="form-label">TELEFON NUMARASI</label>
                <input className="input" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="05xx..." />
              </div>
              <div className="form-group">
                <label className="form-label">DOĞUM TARİHİ</label>
                <input type="date" className="input" value={form.birthDate} onChange={e => setForm({...form, birthDate: e.target.value})} />
              </div>
              <div className="form-group md:col-span-2">
                <label className="form-label">SİSTEM ŞİFRESİ</label>
                <input type="text" className="input" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="Şifrenizi değiştirin..." required />
              </div>
            </div>
          </div>

          <div className="gold-divider" />
          
          {/* Acil Durum Bilgileri */}
          <div>
            <div className="font-stencil text-[#e40615] text-lg mb-5 flex items-center gap-2">
              🩸 ACİL DURUM BİLGİLERİ (HAYATİ)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="form-group">
                <label className="form-label text-[#e40615]">KAN GRUBU</label>
                <select className="input text-white" value={form.bloodGroup} onChange={e => setForm({...form, bloodGroup: e.target.value})}>
                  <option value="">Seçiniz...</option>
                  <option value="A Rh+">A Rh+</option>
                  <option value="A Rh-">A Rh-</option>
                  <option value="B Rh+">B Rh+</option>
                  <option value="B Rh-">B Rh-</option>
                  <option value="AB Rh+">AB Rh+</option>
                  <option value="AB Rh-">AB Rh-</option>
                  <option value="0 Rh+">0 Rh+</option>
                  <option value="0 Rh-">0 Rh-</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label text-[#e40615]">ACİL KİŞİ (İSİM / YAKINLIK)</label>
                <input className="input" value={form.emergencyContact || ''} onChange={e => setForm({...form, emergencyContact: e.target.value})} placeholder="Örn: Ayşe Yılmaz (Eşi)" />
              </div>
              <div className="form-group">
                <label className="form-label text-[#e40615]">ACİL DURUM TELEFONU</label>
                <input className="input" value={form.emergencyPhone || ''} onChange={e => setForm({...form, emergencyPhone: e.target.value})} placeholder="Örn: 05xx..." />
              </div>
            </div>
          </div>

          <div className="gold-divider" />
          
          <div>
            <div className="font-stencil text-white text-lg mb-5">
              MOTOSİKLET BİLGİLERİ
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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

          {/* Mobile Submit Button */}
          <button type="button" onClick={handleSubmit} className="btn-gold md:hidden w-full mt-6">
            <Save size={15} />
            <span>Kaydet</span>
          </button>
          
        </form>
      </div>
      {showIdCard && (
        <DigitalIdCardModal user={{ ...currentUser, ...form }} onClose={() => setShowIdCard(false)} />
      )}
    </div>
  );
}
