import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Lock, User, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Login() {
  const { login, requestPasswordReset } = useApp();
  const navigate = useNavigate();
  const [nick, setNick] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const hasLoggedBefore = localStorage.getItem('hasLoggedBefore') === 'true';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(nick.trim(), password);
      if (!result.success) {
        setError(result.message);
      } else {
        localStorage.setItem('hasLoggedBefore', 'true');
        navigate('/');
      }
    } catch (err) {
      setError('Bağlantı hatası. İnternet bağlantınızı kontrol edin.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if(!nick.trim()) {
      setError('Lütfen önce şifresini unuttuğunuz NİCKNAME bilgisini üstteki kutuya giriniz.');
      return;
    }
    setError('');
    setResetLoading(true);
    const ok = await requestPasswordReset(nick.trim());
    setResetLoading(false);
    if(ok) {
      toast.success('Şifre sıfırlama talebiniz başarıyla Koç ve Kaptanlara iletildi. Uygulama içi bildirim olarak göreceklerdir.', { duration: 5000 });
    } else {
      toast.error('Bağlantı hatası oluştu, lütfen daha sonra tekrar deneyin.');
    }
  };

  return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center p-4">
      {/* Arka plan efekti */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full opacity-5"
             style={{ background: 'radial-gradient(circle, #efbc4b 0%, transparent 70%)' }} />
      </div>

      <div className="w-full max-w-sm relative fade-in">
        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div className="w-36 h-36 mb-4">
            <img
              src="/logo-malatya.png"
              alt="TRCC Malatya"
              className="w-full h-full object-contain drop-shadow-[0_0_30px_rgba(239,188,75,0.3)]"
              onError={e => { e.target.style.display = 'none'; }}
            />
          </div>
          <h1 className="font-stencil text-[#efbc4b] text-3xl">TRCC MALATYA</h1>
          <p className="text-[#333] text-sm font-stencil mt-1 tracking-widest">TURK RIDERS CHOPPER CLUB</p>
          <div className="gold-divider w-32 mt-4" />
        </div>

        {/* Form */}
        <div className="card">
          <form onSubmit={handleSubmit} className="card-body space-y-4">
            <div className="form-group">
              <label className="form-label">NİCKNAME</label>
              <div className="relative">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#444]" />
                <input
                  className="input pl-10"
                  type="text"
                  placeholder="Nick'inizi girin..."
                  value={nick}
                  onChange={e => setNick(e.target.value)}
                  autoFocus
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">ŞİFRE</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#444]" />
                <input
                  className="input pl-10"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-4 py-3 bg-[#e4061511] border border-[#e4061533] rounded-lg text-[#e40615] text-sm">
                <AlertCircle size={15} className="flex-shrink-0" />
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || resetLoading || !nick || !password}
              className="btn-gold btn-full mt-2"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  GİRİŞ YAPILIYOR...
                </span>
              ) : 'SİSTEME GİR'}
            </button>

            <button
              onClick={handleForgotPassword}
              disabled={loading || resetLoading}
              type="button"
              className="w-full text-[#555] hover:text-[#efbc4b] text-xs font-stencil transition-colors mt-2"
            >
              {resetLoading ? 'Talebiniz iletiliyor...' : 'ŞİFREMİ UNUTTUM'}
            </button>
          </form>
        </div>

        {!hasLoggedBefore && (
          <p className="text-center text-[#efbc4b] text-xs mt-6 font-stencil animate-pulse">
            İLK GİRİŞ ŞİFRENİZ NİCKNAME'İNİZDİR.
          </p>
        )}
        <p className="text-center text-[#333] text-[10px] mt-4 font-stencil">
          TÜM HAKLARI YAHYA VEYSEL AYDOĞAN'A AİTTİR.
        </p>
      </div>
    </div>
  );
}
