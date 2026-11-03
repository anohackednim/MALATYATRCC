import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ForcePasswordChange() {
  const { currentUser, changePassword, logout } = useApp();
  const navigate = useNavigate();
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  useEffect(() => {
    if (!currentUser) { navigate('/login', { replace: true }); return; }
    if (currentUser.password !== '123456') { navigate('/', { replace: true }); }
  }, [currentUser, navigate]);

  if (!currentUser || currentUser.password !== '123456') return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (newPw.length < 6) { toast.error('Şifre en az 6 karakter olmalı.'); return; }
    if (newPw === '123456') { toast.error('Varsayılan şifreyi kullanamazsınız.'); return; }
    if (newPw !== confirmPw) { toast.error('Şifreler eşleşmiyor.'); return; }
    changePassword(currentUser.id, newPw);
    toast.success('Şifreniz güncellendi. Lütfen tekrar giriş yapın.');
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center p-4">
      <div className="w-full max-w-sm fade-in">
        <div className="card">
          <div className="card-header border-[#e4061533]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#e4061522] flex items-center justify-center">
                <ShieldAlert size={20} className="text-[#e40615]" />
              </div>
              <div>
                <div className="font-stencil text-white text-lg">GÜVENLİK UYARISI</div>
                <div className="text-[#555] text-xs">İlk giriş — şifre değişikliği zorunlu</div>
              </div>
            </div>
          </div>
          <div className="card-body">
            <p className="text-[#666] text-sm mb-5 leading-relaxed">
              Tüzük gereği varsayılan şifrenizi değiştirmeden panele erişim sağlayamazsınız.
              Yeni şifreniz en az <strong className="text-white">6 karakter</strong> olmalıdır.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-group">
                <label className="form-label">YENİ ŞİFRE</label>
                <input className="input" type="password" placeholder="Yeni şifreniz..." value={newPw} onChange={e => setNewPw(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">YENİ ŞİFRE (TEKRAR)</label>
                <input className="input" type="password" placeholder="Tekrar girin..." value={confirmPw} onChange={e => setConfirmPw(e.target.value)} required />
              </div>
              <button type="submit" className="btn-gold btn-full mt-2">ŞİFREYİ GÜNCELLE</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
