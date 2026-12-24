import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Wallet, ArrowUpRight, ArrowDownRight, Plus, UserCheck, X, Trash2, CalendarCheck, HandCoins, Bell } from 'lucide-react';
import toast from 'react-hot-toast';

function AssignDebtModal({ users, onClose, onAssign }) {
  const [userId, setUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!userId || !amount || !description) { toast.error('Tüm alanları doldurun.'); return; }
    const user = users.find(u => String(u.id) === String(userId));
    onAssign(userId, parseInt(amount), description);
    toast.success(`${user?.nick || 'Üye'} için ${amount} ₺ borç yazıldı.`);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <div className="font-stencil text-white text-lg">BORÇ / AİDAT YÜKLE</div>
          <button onClick={onClose} className="btn-ghost p-2"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="modal-body space-y-4">
            <div className="form-group">
              <label className="form-label">ÜYE</label>
              <select className="input" value={userId} onChange={e => setUserId(e.target.value)} required>
                <option value="">Üye seçin...</option>
                {users.filter(u => u.status === 'Aktif').map(u => (
                  <option key={u.id} value={u.id}>{u.nick} — {u.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">TUTAR (₺)</label>
              <input className="input" type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="500" required />
            </div>
            <div className="form-group">
              <label className="form-label">AÇIKLAMA</label>
              <input className="input" value={description} onChange={e => setDescription(e.target.value)} placeholder="Örn: Temmuz 2026 Aidatı" required />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">İptal</button>
            <button type="submit" className="btn-red">Borç Yükle</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AssignReceivableModal({ users, onClose, onAssign }) {
  const [userId, setUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!userId || !amount || !description) { toast.error('Tüm alanları doldurun.'); return; }
    const user = users.find(u => String(u.id) === String(userId));
    onAssign(userId, parseInt(amount), description);
    toast.success(`${user?.nick || 'Üye'} için ${amount} ₺ alacak eklendi.`);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <div className="font-stencil text-green-400 text-lg">KULÜPTEN ALACAK EKLE</div>
          <button onClick={onClose} className="btn-ghost p-2"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="modal-body space-y-4">
            <div className="form-group">
              <label className="form-label">ÜYE</label>
              <select className="input" value={userId} onChange={e => setUserId(e.target.value)} required>
                <option value="">Üye seçin...</option>
                {users.filter(u => u.status === 'Aktif').map(u => (
                  <option key={u.id} value={u.id}>{u.nick} — {u.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">TUTAR (₺)</label>
              <input className="input" type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Örn: 200" required />
            </div>
            <div className="form-group">
              <label className="form-label">AÇIKLAMA</label>
              <input className="input" value={description} onChange={e => setDescription(e.target.value)} placeholder="Örn: Yol yardımı avansı..." required />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">İptal</button>
            <button type="submit" className="btn-green">Alacak Ekle</button>
          </div>
        </form>
      </div>
    </div>
  );
}

function SetMonthlyDuesModal({ onClose, onSave }) {
  const [amount, setAmount] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!amount || parseInt(amount) <= 0) { toast.error('Geçerli bir tutar girin.'); return; }
    onSave(parseInt(amount));
    toast.success(`Tüm aktif üyelere ${amount} ₺ aidat borcu eklendi.`);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 420 }}>
        <div className="modal-header">
          <div className="font-stencil text-[#efbc4b] text-lg">AYLIK AİDAT BELİRLE</div>
          <button onClick={onClose} className="btn-ghost p-2"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="modal-body space-y-4">
            <div className="bg-[#efbc4b11] text-[#efbc4b] border border-[#efbc4b33] p-3 rounded-lg text-sm mb-2">
              Buraya gireceğiniz tutar, sistemdeki durumu "Aktif" olan <strong>tüm üyelerin</strong> güncel borç bakiyelerine eklenecektir.
            </div>
            <div className="form-group">
              <label className="form-label">AYLIK AİDAT TUTARI (₺)</label>
              <input className="input text-lg font-stencil" type="number" min="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Örn: 500" required />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-outline">İptal</button>
            <button type="submit" className="btn-gold">Tüm Üyelere Uygula</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Treasury() {
  const { 
    users, currentUser, treasury, hasRole, 
    addTransaction, deleteTransaction, 
    assignDebt, collectDebt, cancelDebt, sendDebtReminder,
    assignReceivable, collectReceivable, cancelReceivable, addMonthlyDues, removeMonthlyDues 
  } = useApp();
  
  const [form, setForm] = useState({ type: 'Gelir', amount: '', description: '' });
  const [debtModal, setDebtModal] = useState(false);
  const [recModal, setRecModal] = useState(false);
  const [duesModal, setDuesModal] = useState(false);
  const [remindingKey, setRemindingKey] = useState(null);

  const canManage = hasRole(['Başkan', 'Sayman']);

  const debtors = useMemo(() => users.filter(u => (u.debt || 0) > 0), [users]);
  const receivers = useMemo(() => users.filter(u => (u.receivable || 0) > 0), [users]);
  const totalDebt = useMemo(() => debtors.reduce((s, u) => s + (u.debt || 0), 0), [debtors]);
  const totalReceivable = useMemo(() => receivers.reduce((s, u) => s + (u.receivable || 0), 0), [receivers]);
  const income = useMemo(() => 
    (treasury.transactions || []).filter(t => t.type === 'Gelir').reduce((s, t) => s + Number(t.amount || 0), 0),
    [treasury.transactions]
  );
  const expense = useMemo(() => 
    (treasury.transactions || []).filter(t => t.type === 'Gider').reduce((s, t) => s + Number(t.amount || 0), 0),
    [treasury.transactions]
  );

  if (!canManage) {
    return (
      <div className="space-y-6 fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">MALİ DURUMUNUZ</h1>
            <p className="page-sub">Kişisel borç ve alacak bilgilerinizi görebilirsiniz.</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10">
          <div className="card p-10 text-center border-[#e4061522]">
            <Wallet size={40} className="mx-auto text-[#e40615] mb-4" />
            <div className="text-[#555] text-xs font-stencil mb-1">GÜNCEL BORCUNUZ / AİDAT</div>
            <div className="text-4xl font-stencil text-white mb-2">
              {(currentUser?.debt || 0).toLocaleString('tr-TR')} ₺
            </div>
            {(currentUser?.debt || 0) > 0 ? (
              <div className="mt-4 p-3 bg-[#e4061515] border border-[#e4061533] rounded text-[#e40615] text-sm">
                Lütfen en kısa sürede sayman ile iletişime geçerek ödemenizi gerçekleştiriniz.
              </div>
            ) : (
              <div className="mt-4 p-3 bg-[#16a34a15] border border-[#16a34a33] rounded text-green-400 text-sm">
                Güncel borcunuz bulunmamaktadır. Teşekkürler! 🎉
              </div>
            )}
          </div>
          
          <div className="card p-10 text-center border-[#16a34a22]">
            <HandCoins size={40} className="mx-auto text-[#16a34a] mb-4" />
            <div className="text-[#555] text-xs font-stencil mb-1">KULÜPTEN ALACAĞINIZ</div>
            <div className="text-4xl font-stencil text-white mb-2">
              {(currentUser?.receivable || 0).toLocaleString('tr-TR')} ₺
            </div>
            {(currentUser?.receivable || 0) > 0 ? (
              <div className="mt-4 p-3 bg-[#16a34a15] border border-[#16a34a33] rounded text-[#16a34a] text-sm">
                Kulüpten tarafınıza ödenecek alacağınız bulunmaktadır.
              </div>
            ) : (
              <div className="mt-4 p-3 text-[#555] text-sm">
                Herhangi bir alacağınız bulunmamaktadır.
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.amount || !form.description) { toast.error('Tutar ve açıklama zorunlu.'); return; }
    try {
      await addTransaction(form.type, form.amount, form.description);
      toast.success(`${form.type} işlemi eklendi.`);
      setForm(p => ({ ...p, amount: '', description: '' }));
    } catch (err) {
      toast.error('İşlem eklenemedi: ' + (err.message || 'Bağlantı hatası'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">KULÜP KASASI</h1>
          <p className="page-sub">Başkan & Sayman erişimi — Her ayın 15'inde aidat girişi yapılır</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setDuesModal(true)} className="btn-gold">
            <CalendarCheck size={15} /> Toplu Aidat
          </button>
          <button onClick={() => setDebtModal(true)} className="btn-red">
            <UserCheck size={15} /> Borç Yaz
          </button>
          <button onClick={() => setRecModal(true)} className="btn-green">
            <HandCoins size={15} /> Alacak Ekle
          </button>
        </div>
      </div>

      {/* Özet Kartlar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="stat-card border-[#efbc4b22]">
          <div className="stat-icon bg-[#efbc4b11]"><Wallet size={22} className="text-[#efbc4b]" /></div>
          <div>
            <div className="text-[#555] text-xs font-stencil">KASA BAKİYESİ</div>
            <div className="text-[#efbc4b] text-2xl font-stencil mt-0.5">{treasury.balance.toLocaleString('tr-TR')} ₺</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon bg-[#16a34a22]"><ArrowUpRight size={22} className="text-green-400" /></div>
          <div>
            <div className="text-[#555] text-xs font-stencil">TOPLAM GELİR</div>
            <div className="text-green-400 text-2xl font-stencil mt-0.5">{income.toLocaleString('tr-TR')} ₺</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon bg-[#e4061522]"><ArrowDownRight size={22} className="text-[#e40615]" /></div>
          <div>
            <div className="text-[#555] text-xs font-stencil">TOPLAM GİDER</div>
            <div className="text-[#e40615] text-2xl font-stencil mt-0.5">{expense.toLocaleString('tr-TR')} ₺</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Yeni İşlem */}
        <div className="card">
          <div className="card-header">
            <span className="font-stencil text-white">YENİ İŞLEM EKLE</span>
          </div>
          <form onSubmit={handleAdd}>
            <div className="card-body space-y-4">
              <div className="flex gap-2">
                {['Gelir', 'Gider'].map(t => (
                  <button key={t} type="button" onClick={() => setForm(p => ({ ...p, type: t }))}
                    className={`flex-1 btn btn-sm ${form.type === t ? (t === 'Gelir' ? 'bg-green-600 text-white' : 'btn-red') : 'btn-outline'}`}>
                    {t === 'Gelir' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                    {t}
                  </button>
                ))}
              </div>
              <div className="form-group">
                <label className="form-label">TUTAR (₺)</label>
                <input className="input" type="number" min="1" placeholder="0" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">AÇIKLAMA</label>
                <input className="input" placeholder="Aidat, malzeme, etkinlik..." value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} required />
              </div>
              <button type="submit" className="btn-gold btn-full"><Plus size={15} /> İşlemi Kaydet</button>
            </div>
          </form>
        </div>

        <div className="space-y-6">
          {/* Borçlu Üyeler */}
          <div className="card">
            <div className="card-header">
              <span className="font-stencil text-[#e40615]">BORÇLU ÜYELER</span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge-red">{totalDebt.toLocaleString('tr-TR')} ₺ bekliyor</span>
                {debtors.length > 0 && (
                  <button
                    type="button"
                    disabled={remindingKey === 'all'}
                    onClick={async () => {
                      const ok = typeof window !== 'undefined' && window.confirm
                        ? window.confirm(`${debtors.length} borçlu üyeye ödeme hatırlatma bildirimi gönderilsin mi?`)
                        : true;
                      if (!ok) return;
                      setRemindingKey('all');
                      try {
                        const count = await sendDebtReminder();
                        toast.success(`${count} borçlu üyeye hatırlatma bildirimi gönderildi!`);
                      } finally {
                        setRemindingKey(null);
                      }
                    }}
                    className="btn-outline btn-xs !border-[#efbc4b55] !text-[#efbc4b] hover:!bg-[#efbc4b] hover:!text-black whitespace-nowrap disabled:opacity-50"
                  >
                    <Bell size={12} /> {remindingKey === 'all' ? 'Gönderiliyor...' : 'Tümüne Hatırlat'}
                  </button>
                )}
              </div>
            </div>
            {debtors.length === 0 ? (
              <div className="p-10 text-center text-[#444]">Borçlu üye yok 🎉</div>
            ) : (
              <div>
                {debtors.map(u => (
                  <div key={u.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-5 py-3.5 border-b border-[#111] last:border-0">
                    <div className="min-w-0 flex-1">
                      <div className="font-stencil text-sm text-white truncate">{u.nick}</div>
                      <div className="text-[#777] text-xs truncate">{u.name}</div>
                      {u.debtDesc && <div className="text-[#e40615] text-[10px] mt-1 break-words">{u.debtDesc}</div>}
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 shrink-0">
                      <span className="font-stencil text-[#e40615] whitespace-nowrap">{(u.debt || 0).toLocaleString('tr-TR')} ₺</span>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={remindingKey === u.id}
                          onClick={async () => {
                            setRemindingKey(u.id);
                            try {
                              await sendDebtReminder(u.id);
                              toast.success(`${u.nick} üyesine borç hatırlatması gönderildi!`);
                            } finally {
                              setRemindingKey(null);
                            }
                          }}
                          className="btn-outline btn-xs !border-[#efbc4b44] !text-[#efbc4b] hover:!bg-[#efbc4b] hover:!text-black whitespace-nowrap disabled:opacity-50"
                          title="Borç hatırlatma bildirimi gönder"
                        >
                          <Bell size={11} /> Hatırlat
                        </button>
                        <button onClick={() => { collectDebt(u.id); toast.success(`${u.nick} borcunu ödedi, kasaya işlendi!`); }}
                          className="btn-green btn-xs whitespace-nowrap">Tahsil Et</button>
                        <button onClick={() => {
                          const doCancel = typeof window !== 'undefined' && window.confirm
                            ? window.confirm('Bu borcu tamamen silmek (iptal etmek) istediğinize emin misiniz?')
                            : true;
                          if (doCancel) {
                            cancelDebt(u.id);
                            toast.success('Borç kaydı silindi.');
                          }
                        }} className="btn-ghost btn-xs text-[#555] hover:text-[#e40615] p-1.5 shrink-0">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Alacaklı Üyeler */}
          {receivers.length > 0 && (
            <div className="card border-[#16a34a22]">
              <div className="card-header border-[#16a34a22]">
                <span className="font-stencil text-[#16a34a]">KULÜPTEN ALACAKLI ÜYELER</span>
                <span className="badge-green">{totalReceivable.toLocaleString('tr-TR')} ₺ ödenecek</span>
              </div>
              <div>
                {receivers.map(u => (
                  <div key={`rec-${u.id}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-5 py-3.5 border-b border-[#111] last:border-0">
                    <div className="min-w-0 flex-1">
                      <div className="font-stencil text-sm text-white truncate">{u.nick}</div>
                      <div className="text-[#777] text-xs truncate">{u.name}</div>
                      {u.receivableDesc && <div className="text-[#16a34a] text-[10px] mt-1 break-words">{u.receivableDesc}</div>}
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 shrink-0">
                      <span className="font-stencil text-[#16a34a] whitespace-nowrap">{(u.receivable || 0).toLocaleString('tr-TR')} ₺</span>
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => { collectReceivable(u.id); toast.success(`${u.nick}'e ödeme yapıldı, kasadan düşüldü!`); }}
                          className="btn-outline btn-xs !text-[#16a34a] !border-[#16a34a] hover:!bg-[#16a34a] hover:!text-white whitespace-nowrap">Ödeme Yap</button>
                        <button onClick={() => {
                          const doCancel = typeof window !== 'undefined' && window.confirm
                            ? window.confirm('Bu alacağı tamamen iptal etmek istediğinize emin misiniz?')
                            : true;
                          if (doCancel) {
                            cancelReceivable(u.id);
                            toast.success('Alacak kaydı iptal edildi.');
                          }
                        }} className="btn-ghost btn-xs text-[#555] hover:text-[#e40615] p-1.5 shrink-0">
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* İşlem Geçmişi */}
      <div className="card">
        <div className="card-header">
          <span className="font-stencil text-[#efbc4b]">İŞLEM GEÇMİŞİ</span>
          <span className="badge-gray">{treasury.transactions.length} kayıt</span>
        </div>
        {treasury.transactions.length === 0 ? (
          <div className="p-8 text-center text-[#444]">Henüz işlem yok.</div>
        ) : (
          <div>
            {treasury.transactions.map(tx => (
              <div key={tx.id} className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[#111] last:border-0">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {tx.type === 'Gelir'
                    ? <ArrowUpRight size={16} className="text-green-400 flex-shrink-0" />
                    : <ArrowDownRight size={16} className="text-[#e40615] flex-shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <div className="text-white text-sm break-words">{tx.description}</div>
                    <div className="text-[#555] text-xs">{new Date(tx.date).toLocaleString('tr-TR')}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-4 shrink-0">
                  <span className={`font-stencil text-sm whitespace-nowrap ${tx.type === 'Gelir' ? 'text-green-400' : 'text-[#e40615]'}`}>
                    {tx.type === 'Gelir' ? '+' : '−'}{tx.amount.toLocaleString('tr-TR')} ₺
                  </span>
                  {canManage && (
                    <button onClick={() => {
                      const doDel = typeof window !== 'undefined' && window.confirm
                        ? window.confirm('Bu işlemi silmek istediğinize emin misiniz? Bakiye otomatik güncellenecektir.')
                        : true;
                      if (doDel) {
                        deleteTransaction(tx.id);
                        toast.success('İşlem silindi ve bakiye geri alındı.');
                      }
                    }} className="btn-ghost btn-xs text-[#555] hover:text-[#e40615] p-1.5">
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {debtModal && <AssignDebtModal users={users} onClose={() => setDebtModal(false)} onAssign={assignDebt} />}
      {recModal && <AssignReceivableModal users={users} onClose={() => setRecModal(false)} onAssign={assignReceivable} />}
      {duesModal && <SetMonthlyDuesModal onClose={() => setDuesModal(false)} onSave={addMonthlyDues} />}
    </div>
  );
}
