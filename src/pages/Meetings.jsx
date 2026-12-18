import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CalendarCheck, Save, CheckCircle, XCircle, Clock, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Meetings() {
  const { users, meetings, saveMeetingAttendance, hasRole, deleteMeeting } = useApp();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});
  const [expandedMeeting, setExpandedMeeting] = useState(null);

  const canManage = hasRole(['Koordinatör', 'Başkan', 'Koç']);
  const activeUsers = users.filter(u => u.status === 'Aktif');

  const setStatus = (userId, status) => {
    setAttendance(prev => ({ ...prev, [userId]: status }));
  };

  const getStatus = (userId) => attendance[userId] || null;

  const markAllAs = (status) => {
    const newAtt = { ...attendance };
    activeUsers.forEach(u => { newAtt[u.id] = status; });
    setAttendance(newAtt);
  };

  const resetAll = () => {
    setAttendance({});
  };

  const handleSave = () => {
    const already = meetings.find(m => m.date === date);
    if (already) { toast.error('Bu tarih için yoklama zaten alınmış!'); return; }
    const incomplete = activeUsers.filter(u => !attendance[u.id]);
    if (incomplete.length > 0) {
      toast.error(`${incomplete.length} üyenin durumu girilmedi.`);
      return;
    }
    saveMeetingAttendance(date, attendance);
    toast.success('Yoklama kaydedildi. KM güncellemeleri yapıldı!');
    setAttendance({});
  };

  const geldi = activeUsers.filter(u => getStatus(u.id) === 'Geldi').length;
  const yok = activeUsers.filter(u => getStatus(u.id) === 'Yok').length;
  const mazeret = activeUsers.filter(u => getStatus(u.id) === 'Mazeretli').length;
  const bekleyen = activeUsers.length - (geldi + yok + mazeret);

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">TOPLANTI & YOKLAMA</h1>
          <p className="page-sub">Geldi +50 KM | Gelmedi −100 KM | Mazeretli 0 KM</p>
        </div>
      </div>

      {canManage && (
        <div className="card">
          <div className="card-header !px-4 sm:!px-6 flex-col sm:flex-row !items-start sm:!items-center gap-3">
            <span className="font-stencil text-white shrink-0">YENİ YOKLAMA</span>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:justify-end">
              {/* Sayaçlar */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <span className="badge-green whitespace-nowrap">{geldi} GELDİ</span>
                <span className="badge-red whitespace-nowrap">{yok} YOK</span>
                <span className="badge-gold whitespace-nowrap">{mazeret} MAZ</span>
                {bekleyen > 0 && (
                  <span className="badge-gray whitespace-nowrap">{bekleyen} BEKLİYOR</span>
                )}
              </div>
              <input
                type="date"
                className="input input-sm w-full sm:w-auto min-w-[150px]"
                value={date}
                onChange={e => setDate(e.target.value)}
              />
            </div>
          </div>
          <div className="card-body !p-4 sm:!p-6">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 mb-4">
              <button onClick={() => markAllAs('Geldi')} className="btn btn-sm bg-green-600 text-white hover:bg-green-700 w-full">
                <CheckCircle size={14} className="shrink-0" /> HERKESİ GELDİ İŞARETLE
              </button>
              <button
                onClick={resetAll}
                disabled={Object.keys(attendance).length === 0}
                className="btn btn-sm btn-outline text-[#e40615] border-[#e4061533] hover:border-[#e40615] w-full sm:w-auto"
              >
                TÜMÜNÜ SIFIRLA
              </button>
            </div>
            <div className="space-y-2.5 sm:space-y-2">
              {activeUsers.map(user => {
                const s = getStatus(user.id);
                return (
                  <div key={user.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 py-3 px-3.5 sm:py-2.5 sm:px-4 rounded-xl bg-[#0d0d0d] border border-[#1a1a1a]">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 sm:w-8 sm:h-8 rounded-full border border-[#222] bg-[#1a1a1a] flex items-center justify-center font-stencil text-xs text-[#efbc4b] shrink-0 overflow-hidden">
                        {user.avatar ? (
                          <img src={user.avatar} alt={user.nick} className="w-full h-full object-cover" />
                        ) : (
                          (user?.nick ? String(user.nick).charAt(0) : '?')
                        )}
                      </div>
                      <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                        <span className="font-stencil text-sm text-white truncate">{user.nick}</span>
                        {user.name && (
                          <span className="text-[#777] text-xs truncate">{user.name}</span>
                        )}
                      </div>
                    </div>
                    <div className="grid grid-cols-3 sm:flex gap-1.5 sm:gap-2 w-full sm:w-auto shrink-0">
                      {['Geldi', 'Yok', 'Mazeretli'].map(opt => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setStatus(user.id, opt)}
                          className={`btn !px-2 sm:!px-3 !py-2 sm:!py-1.5 !text-[11px] sm:!text-xs !tracking-wider !gap-1 whitespace-nowrap justify-center transition-all ${
                            s === opt
                              ? opt === 'Geldi' ? 'bg-green-600 text-white border border-green-500'
                              : opt === 'Yok' ? 'bg-[#e40615] text-white border border-[#ff2a38]'
                              : 'bg-[#efbc4b] text-black border border-[#f5ca68]'
                              : 'bg-[#161616] text-[#888] border border-[#262626] hover:text-white hover:border-[#3a3a3a]'
                          }`}
                        >
                          {opt === 'Geldi' ? <><CheckCircle size={12} className="shrink-0" /> GELDİ</>
                            : opt === 'Yok' ? <><XCircle size={12} className="shrink-0" /> GELMEDİ</>
                            : <><Clock size={12} className="shrink-0" /> MAZERETLİ</>}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="px-4 sm:px-6 pb-5">
            <button onClick={handleSave} className="btn-gold btn-full">
              <Save size={16} className="shrink-0" />
              YOKLAMAYI KAYDET VE İŞLE
            </button>
          </div>
        </div>
      )}

      {/* Geçmiş */}
      <div className="card">
        <div className="card-header !px-4 sm:!px-6 gap-2">
          <span className="font-stencil text-[#efbc4b]">GEÇMİŞ TOPLANTILAR</span>
          <span className="badge-gray whitespace-nowrap shrink-0">{meetings.length} kayıt</span>
        </div>
        {meetings.length === 0 ? (
          <div className="p-10 text-center text-[#444]">Henüz toplantı kaydı yok.</div>
        ) : (
          <div>
            {meetings.map(m => {
              const isExp = expandedMeeting === m.id;
              const g = m.records?.filter(r => r.status === 'Geldi') || [];
              const y = m.records?.filter(r => r.status === 'Yok') || [];
              const maz = m.records?.filter(r => r.status === 'Mazeretli') || [];
              return (
                <div key={m.id} className="border-b border-[#111] last:border-0">
                  <button
                    type="button"
                    className="w-full flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5 sm:py-4 hover:bg-[#0d0d0d] transition-colors text-left"
                    onClick={() => setExpandedMeeting(isExp ? null : m.id)}
                  >
                    <div className="flex items-center gap-2.5 shrink-0">
                      <CalendarCheck size={16} className="text-[#efbc4b] shrink-0" />
                      <span className="font-stencil text-white text-sm whitespace-nowrap">{m.date}</span>
                    </div>
                    <div className="flex items-center flex-wrap gap-1.5 sm:gap-2.5 ml-auto">
                      <span className="badge-green whitespace-nowrap">{g.length} GELDİ</span>
                      <span className="badge-red whitespace-nowrap">{y.length} YOK</span>
                      <span className="badge-gold whitespace-nowrap">{maz.length} MAZ</span>
                      {isExp ? <ChevronUp size={15} className="text-[#777] shrink-0 ml-0.5" /> : <ChevronDown size={15} className="text-[#777] shrink-0 ml-0.5" />}
                    </div>
                  </button>
                  {isExp && (
                    <div className="px-4 sm:px-5 pb-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                        {m.records?.map(r => (
                          <div key={r.userId} className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0d0d0d] rounded-lg border border-[#1a1a1a] min-w-0">
                            <span className="text-xs text-white font-stencil truncate min-w-0">{r.nick}</span>
                            <span className={`text-xs font-stencil shrink-0 whitespace-nowrap ${
                              r.status === 'Geldi' ? 'text-green-400'
                              : r.status === 'Yok' ? 'text-[#e40615]'
                              : 'text-[#efbc4b]'
                            }`}>{r.status}</span>
                          </div>
                        ))}
                      </div>
                      {canManage && (
                        <div className="mt-4 flex justify-end">
                          <button onClick={() => {
                            const doDelete = typeof window !== 'undefined' && window.confirm
                              ? window.confirm('Bu toplantıyı iptal etmek istediğinize emin misiniz? Üyelerin KM kayıtları otomatik olarak geri alınacaktır.')
                              : true;
                            if (doDelete) {
                              deleteMeeting(m.id);
                              toast.success('Toplantı iptal edildi ve KM kayıtları güncellendi.');
                            }
                          }} className="btn-outline btn-xs text-[#e40615] border-[#e4061533] hover:border-[#e40615] hover:text-[#e40615]">
                            <Trash2 size={13} className="mr-1" /> Toplantıyı İptal Et
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
