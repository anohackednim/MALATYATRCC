import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Crown, Trophy, Send, RotateCcw, Sparkles, Eye, EyeOff, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';

export default function MemberOfMonth() {
  const { users, currentUser, hasRole, memberOfMonth, setMemberOfMonth, updateMemberOfMonth, addAnnouncement, updateAnnouncement, announcements } = useApp();
  const isPresident = hasRole(['Başkan']);

  const getMotmEndDateStr = (monthStr, hideDateVal) => {
    const [y, m] = (monthStr || new Date().toISOString().substring(0, 7)).split('-').map(Number);
    const lastDayOfMonth = new Date(y, m, 0).getDate();
    const clampedDay = Math.min(Math.max(parseInt(hideDateVal || '25', 10) || 25, 1), lastDayOfMonth);
    return `${y}-${String(m).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  };

  const currentMonthStr = new Date().toISOString().substring(0, 7);
  const todayDay = new Date().getDate();

  const [motmUserId, setMotmUserId]       = useState('');
  const [motmReason, setMotmReason]       = useState('');
  const [motmRevealDay, setMotmRevealDay] = useState('15');
  const [motmHideDay, setMotmHideDay]     = useState('25');
  const [motmSaving, setMotmSaving]       = useState(false);

  const hasCurrentMonth = memberOfMonth?.month === currentMonthStr && memberOfMonth?.userId;
  const selectedUser = hasCurrentMonth ? users.find(u => String(u.id) === String(memberOfMonth.userId)) : null;

  useEffect(() => {
    if (memberOfMonth?.month === currentMonthStr && memberOfMonth?.userId) {
      setMotmUserId(String(memberOfMonth.userId));
      setMotmReason(memberOfMonth.reason || '');
      setMotmRevealDay(memberOfMonth.revealDate || '15');
      setMotmHideDay(memberOfMonth.hideDate || '25');
    }
  }, [memberOfMonth, currentMonthStr]);

  if (!isPresident) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Crown size={48} className="text-[#2a2a2a]" />
        <div className="font-stencil text-[#444] text-xl">BAŞKANA ÖZEL BÖLÜM</div>
        <div className="text-[#333] text-sm">Bu sayfaya yalnızca Başkan erişebilir.</div>
      </div>
    );
  }

  const revealDay = parseInt(memberOfMonth?.revealDate || '15', 10);
  const hideDay   = parseInt(memberOfMonth?.hideDate   || '25', 10);
  const isVisible = todayDay <= hideDay && (Boolean(memberOfMonth?.announced) || todayDay >= revealDay);

  const handleSave = async () => {
    if (!motmUserId)        { toast.error('Lütfen bir üye seçin!'); return; }
    if (!motmReason.trim()) { toast.error('Lütfen gerekçe açıklamasını yazın!'); return; }
    if (parseInt(motmHideDay) <= parseInt(motmRevealDay)) {
      toast.error('Görüntüleme bitiş günü, duyuru gününden sonra olmalıdır!'); return;
    }
    setMotmSaving(true);
    try {
      await setMemberOfMonth(motmUserId, currentMonthStr, motmReason.trim(), motmRevealDay, motmHideDay);
      // Eğer bu ayın üyesi daha önce duyurulduysa mevcut duyurunun bitiş tarihini ve tipini (Duyuru) de senkronize et
      const targetUser = users.find(u => String(u.id) === String(motmUserId));
      if (targetUser) {
        const expectedTitle = '🏆 AYIN ÜYESİ: ' + targetUser.nick.toUpperCase();
        const existingAnn = (announcements || []).find(a =>
          (a.isMotm && a.motmMonth === currentMonthStr) ||
          (a.title === expectedTitle && (a.date || '').startsWith(currentMonthStr))
        );
        if (existingAnn) {
          await updateAnnouncement(existingAnn.id, {
            title: expectedTitle,
            isEvent: false,
            isMotm: true,
            motmMonth: currentMonthStr,
            date: getMotmEndDateStr(currentMonthStr, motmHideDay),
            desc: 'Başkanımızın takdiriyle bu ayın üyesi ' + targetUser.nick.toUpperCase() + ' seçilmiştir!\n\nGerekçe: ' + motmReason.trim(),
          });
        }
      }
      toast.success(hasCurrentMonth ? '✅ Seçim ve tarihler başarıyla güncellendi!' : `✅ Seçim kaydedildi! Ayın ${motmRevealDay}. gününde duyurulacak.`);
    } catch(e) {
      toast.error('Kaydedilemedi: ' + e.message);
    } finally {
      setMotmSaving(false);
    }
  };

  const handleAnnounceNow = async () => {
    if (!selectedUser && !motmUserId) return;
    const targetUser = selectedUser || users.find(u => String(u.id) === String(motmUserId));
    if (!targetUser) return;
    if (typeof window !== 'undefined' && window.confirm) {
      if (!window.confirm('Duyuruyu şimdi tüm üyelere yayınlamak istiyor musunuz?')) return;
    }
    const title = '🏆 AYIN ÜYESİ: ' + targetUser.nick.toUpperCase();
    const endDateStr = getMotmEndDateStr(currentMonthStr, memberOfMonth?.hideDate || motmHideDay);
    const existingAnn = (announcements || []).find(a =>
      (a.isMotm && a.motmMonth === currentMonthStr) ||
      (a.title === title && (a.date || '').startsWith(currentMonthStr))
    );
    const annPayload = {
      title,
      isEvent: false,
      isMotm: true,
      motmMonth: currentMonthStr,
      date: endDateStr,
      desc: 'Başkanımızın takdiriyle bu ayın üyesi ' + targetUser.nick.toUpperCase() + ' seçilmiştir!\n\nGerekçe: ' + (memberOfMonth?.reason || motmReason)
    };
    if (existingAnn) {
      await updateAnnouncement(existingAnn.id, annPayload);
    } else {
      await addAnnouncement(annPayload, 'YÖNETİM');
    }
    await updateMemberOfMonth({ announced: true });
    localStorage.removeItem(`seenMotm_${currentMonthStr}_${targetUser.id}_ann`);
    localStorage.removeItem(`seenMotm_${currentMonthStr}_${targetUser.id}_rev`);
    toast.success('📣 Duyuru yayınlandı! Herkes ayın üyesini görecek.');
  };

  const handleReset = async () => {
    if (typeof window !== 'undefined' && window.confirm) {
      if (!window.confirm('Mevcut Ayın Üyesi seçimini sıfırlamak istediğinize emin misiniz?')) return;
    }
    await updateMemberOfMonth({ month: '', userId: '', reason: '', announced: false, revealDate: null, hideDate: null });
    setMotmUserId('');
    setMotmReason('');
    toast.success('Seçim sıfırlandı.');
  };

  const handlePreviewConfetti = () => {
    const uid = memberOfMonth?.userId || motmUserId;
    if (uid) {
      localStorage.removeItem(`seenMotm_${currentMonthStr}_${uid}_ann`);
      localStorage.removeItem(`seenMotm_${currentMonthStr}_${uid}_rev`);
    }
    confetti({ particleCount: 200, spread: 100, origin: { y: 0.2 }, colors: ['#efbc4b','#fff','#e40615','#ffd700'] });
    setTimeout(() => confetti({ particleCount: 120, spread: 70, origin: { y: 0.3, x: 0.2 }, colors: ['#efbc4b','#fff','#e40615'] }), 800);
    setTimeout(() => confetti({ particleCount: 120, spread: 70, origin: { y: 0.3, x: 0.8 }, colors: ['#efbc4b','#fff','#e40615'] }), 1500);
    toast.success('🎉 Konfeti patlatıldı!');
  };



  return (
    <div className="space-y-6 fade-in">
      <div className="page-header">
        <div>
          <h1 className="page-title flex items-center gap-3">
            <Crown className="text-[#efbc4b]" size={28} /> AYIN ÜYESİ
          </h1>
          <p className="page-sub">Başkana özel yönetim paneli — {currentMonthStr} dönemi</p>
        </div>
      </div>

      {hasCurrentMonth && (
        <div className="card border-[#efbc4b44] bg-gradient-to-r from-[#efbc4b0c] to-transparent shadow-[0_0_20px_rgba(239,188,75,0.1)]">
          <div className="card-header border-b border-[#efbc4b22]">
            <span className="font-stencil text-[#efbc4b] flex items-center gap-2">
              <Trophy size={18}/> BU AYIN SEÇİLEN KİŞİSİ
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {memberOfMonth.announced ? <span className="badge-green whitespace-nowrap">✅ Duyuruldu</span> : <span className="badge-gray whitespace-nowrap">⏳ Duyuru Bekleniyor</span>}
              {isVisible ? <span className="badge-gold flex items-center gap-1 whitespace-nowrap"><Eye size={10}/> Görünüyor</span> : <span className="badge-gray flex items-center gap-1 whitespace-nowrap"><EyeOff size={10}/> Gizli</span>}
            </div>
          </div>
          <div className="card-body space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="w-20 h-20 rounded-full border-2 border-[#efbc4b] overflow-hidden bg-[#1a1a1a] flex-shrink-0 flex items-center justify-center shadow-[0_0_20px_rgba(239,188,75,0.3)]">
                {selectedUser?.avatar
                  ? <img src={selectedUser.avatar} className="w-full h-full object-cover" alt="avatar"/>
                  : <span className="text-3xl text-[#efbc4b] font-stencil">{selectedUser?.nick?.charAt(0) || '?'}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-stencil text-white text-2xl break-words">{selectedUser?.nick}</div>
                <div className="text-[#555] text-sm break-words">{selectedUser?.name} — {selectedUser?.role}</div>
                <div className="text-[#888] text-sm italic mt-2 break-words">"{memberOfMonth.reason}"</div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
              <div className="bg-[#0a0a0a] border border-[#efbc4b22] rounded-lg p-3 text-center">
                <div className="text-[#555] text-[10px] font-stencil mb-1">DUYURU BAŞLANGICI</div>
                <div className="text-[#efbc4b] font-stencil text-xl">{memberOfMonth.revealDate || '15'}</div>
                <div className="text-[#444] text-[10px]">Ayın {memberOfMonth.revealDate || '15'}. günü</div>
              </div>
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-3 text-center">
                <div className="text-[#555] text-[10px] font-stencil mb-1">DURDURMA / BİTİŞ</div>
                <div className="text-white font-stencil text-xl">{memberOfMonth.hideDate || '25'}</div>
                <div className="text-[#444] text-[10px]">Ayın {memberOfMonth.hideDate || '25'}. günü</div>
              </div>
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-3 text-center">
                <div className="text-[#555] text-[10px] font-stencil mb-1">BUGÜNÜN TARİHİ</div>
                <div className="text-white font-stencil text-xl">{todayDay}</div>
                <div className={`text-[10px] ${isVisible ? 'text-[#16a34a]' : 'text-[#e40615]'}`}>
                  {isVisible ? '👁 Görünüyor' : '🙈 Gizli'}
                </div>
              </div>
              <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-lg p-3 text-center">
                <div className="text-[#555] text-[10px] font-stencil mb-1">SEÇEN BAŞKAN</div>
                <div className="text-[#efbc4b] font-stencil text-sm">{memberOfMonth.createdBy || 'Başkan'}</div>
                <div className="text-[#444] text-[10px]">Yönetici</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              {!memberOfMonth.announced && (
                <button onClick={handleAnnounceNow} className="btn-gold">
                  <Send size={15}/> Şimdi Duyur
                </button>
              )}
              <button onClick={handlePreviewConfetti} className="btn-outline">
                <Sparkles size={15}/> 🎉 Konfeti Test Et
              </button>
              <button onClick={handleReset} className="btn-outline text-[#e40615] border-[#e4061533] hover:border-[#e40615]">
                <RotateCcw size={15}/> Seçimi Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="card border-[#efbc4b33]">
        <div className="card-header border-b border-[#1a1a1a]">
          <span className="font-stencil text-[#efbc4b] flex items-center gap-2">
            <Crown size={16}/> {hasCurrentMonth ? 'SEÇİMİ VE DÖNEM TARİHLERİNİ GÜNCELLE' : 'YENİ AYIN ÜYESİNİ VE DÖNEM TARİHLERİNİ BELİRLE'}
          </span>
          <span className="badge-gold text-xs">{currentMonthStr}</span>
        </div>
        <div className="card-body space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">🏆 Ayın Üyesi Olacak Kişiyi Seçin</label>
              <select className="input" value={motmUserId} onChange={e => setMotmUserId(e.target.value)}>
                <option value="">Üye Seçiniz...</option>
                {users.filter(u => u.status === 'Aktif' && String(u.id) !== String(currentUser?.id)).map(u => (
                  <option key={u.id} value={u.id}>{u.nick} — {u.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">💬 Seçim Gerekçesi (Duyuruda & Arşivde gözükecek)</label>
              <input
                className="input"
                value={motmReason}
                onChange={e => setMotmReason(e.target.value)}
                placeholder="Örn: Kulüp sürüşlerindeki disiplini, örnek duruşu ve desteği ile..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label flex items-center gap-2">
                <Send size={13} className="text-[#efbc4b]"/> Hangi Gün Duyurulmaya Başlansın?
              </label>
              <select className="input" value={motmRevealDay} onChange={e => setMotmRevealDay(e.target.value)}>
                {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,22,25,28].map(d => (
                  <option key={d} value={d.toString()}>
                    Ayın {d}. günü{d === 15 ? ' (Varsayılan)' : ''}
                  </option>
                ))}
              </select>
              <p className="text-[#555] text-[11px] mt-1">
                Seçilen gün geldiğinde sistem konfeti patlatır ve üyenin karşısına tebrik ekranı çıkar.
              </p>
            </div>
            <div className="form-group">
              <label className="form-label flex items-center gap-2">
                <Clock size={13} className="text-[#efbc4b]"/> Hangi Güne Kadar Ekran Görünsün?
              </label>
              <select className="input" value={motmHideDay} onChange={e => setMotmHideDay(e.target.value)}>
                {[10,12,15,18,20,22,25,28,30,31].map(d => (
                  <option key={d} value={d.toString()}>
                    Ayın {d}. gününe kadar{d === 25 ? ' (Varsayılan)' : ''}
                  </option>
                ))}
              </select>
              <p className="text-[#555] text-[11px] mt-1">
                Bu tarihten sonra sistem pop-up tebrik ekranını otomatik kapatır.
              </p>
            </div>
          </div>

          {motmUserId && (() => {
            const prev = users.find(u => String(u.id) === motmUserId);
            return prev ? (
              <div className="flex items-center gap-4 p-4 bg-[#0a0a0a] border border-[#efbc4b33] rounded-xl">
                <div className="w-12 h-12 rounded-full border-2 border-[#efbc4b] overflow-hidden flex-shrink-0 flex items-center justify-center bg-[#222]">
                  {prev.avatar ? <img src={prev.avatar} className="w-full h-full object-cover" alt="av"/> : <span className="text-lg text-[#efbc4b] font-stencil">{prev?.nick ? String(prev.nick).charAt(0) : '?'}</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white font-stencil text-base truncate">{prev.nick}</div>
                  <div className="text-[#555] text-xs break-words">{prev.name} — {prev.role}</div>
                  {motmReason && <div className="text-[#888] text-xs italic mt-1 break-words">"{motmReason}"</div>}
                </div>
                <div className="text-right hidden sm:block">
                  <div className="text-[#efbc4b] text-xs font-stencil">Ayın {motmRevealDay}. günü başlayacak</div>
                  <div className="text-[#555] text-xs">Ayın {motmHideDay}. günü bitecek</div>
                </div>
              </div>
            ) : null;
          })()}

          <button disabled={motmSaving} onClick={handleSave} className="btn-gold">
            <Trophy size={16}/> {motmSaving ? 'Kaydediliyor...' : (hasCurrentMonth ? '✅ Seçimi ve Tarihleri Güncelle' : '✅ Kaydet ve Tarihleri Belirle')}
          </button>
        </div>
      </div>


    </div>
  );
}
