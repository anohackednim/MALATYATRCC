import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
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

  const getStatus = (userId) => attendance[userId] || 'Yok';

  const markAllAs = (status) => {
    const newAtt = { ...attendance };
    activeUsers.forEach(u => { newAtt[u.id] = status; });
    setAttendance(newAtt);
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
          <div className="card-header">
            <span className="font-stencil text-white">YENİ YOKLAMA</span>
            <div className="flex items-center gap-3">
              {/* Sayaçlar */}
              <span className="badge-green">{geldi} GELDİ</span>
              <span className="badge-red">{yok} YOK</span>
              <span className="badge-gold">{mazeret} MAZ</span>
              <input
                type="date"
                className="input input-sm w-auto"
                value={date}
                onChange={e => setDate(e.target.value)}
              />
            </div>
          </div>
          <div className="card-body">
            <div className="flex gap-2 mb-4">
              <button onClick={() => markAllAs('Geldi')} className="flex-1 btn btn-sm bg-green-600 text-white hover:bg-green-700">
                <CheckCircle size={14} /> HERKESİ GELDİ İŞARETLE
              </button>
              <button onClick={() => markAllAs('Yok')} className="btn btn-sm btn-outline text-[#e40615] border-[#e4061533] hover:border-[#e40615]">
                TÜMÜNÜ SIFIRLA
              </button>
            </div>
            <div className="space-y-2">
              {activeUsers.map(user => {
                const s = getStatus(user.id);
              return (
                <div key={user.id} className="flex items-center justify-between py-2.5 px-4 rounded-lg bg-[#0d0d0d] border border-[#1a1a1a]">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full border border-[#222] bg-[#1a1a1a] flex items-center justify-center font-stencil text-xs text-[#efbc4b] shrink-0 overflow-hidden">
                      {user.avatar ? (
                        <img src={user.avatar} alt={user.nick} className="w-full h-full object-cover" />
                      ) : (
                        (user?.nick ? String(user.nick).charAt(0) : '?')
                      )}
                    </div>
                    <div>
                      <span className="font-stencil text-sm text-white">{user.nick}</span>
                      <span className="text-[#444] text-xs ml-2">{user.name}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {['Geldi', 'Yok', 'Mazeretli'].map(opt => (
                      <button
                        key={opt}
                        onClick={() => setStatus(user.id, opt)}
                        className={`btn btn-xs transition-all ${
                          s === opt
                            ? opt === 'Geldi' ? 'bg-green-600 text-white'
                            : opt === 'Yok' ? 'bg-[#e40615] text-white'
                            : 'bg-[#efbc4b] text-black'
                            : 'bg-[#1a1a1a] text-[#555] border border-[#222]'
                        }`}
                      >
                        {opt === 'Geldi' ? <><CheckCircle size={11} /> GELDİ</>
                          : opt === 'Yok' ? <><XCircle size={11} /> GELMEDİ</>
                          : <><Clock size={11} /> MAZERETLİ</>}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            </div>
          </div>
          <div className="px-6 pb-5">
            <button onClick={handleSave} className="btn-gold btn-full">
              <Save size={16} />
              YOKLAMAYI KAYDET VE İŞLE
            </button>
          </div>
        </div>
      )}

      {/* Geçmiş */}
      <div className="card">
        <div className="card-header">
          <span className="font-stencil text-[#efbc4b]">GEÇMİŞ TOPLANTILAR</span>
          <span className="badge-gray">{meetings.length} kayıt</span>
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
                    className="w-full flex items-center justify-between px-5 py-4 hover:bg-[#0d0d0d] transition-colors"
                    onClick={() => setExpandedMeeting(isExp ? null : m.id)}
                  >
                    <div className="flex items-center gap-4">
                      <CalendarCheck size={16} className="text-[#efbc4b]" />
                      <span className="font-stencil text-white text-sm">{m.date}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="badge-green">{g.length} GELDİ</span>
                      <span className="badge-red">{y.length} YOK</span>
                      <span className="badge-gold">{maz.length} MAZ</span>
                      {isExp ? <ChevronUp size={14} className="text-[#555]" /> : <ChevronDown size={14} className="text-[#555]" />}
                    </div>
                  </button>
                  {isExp && (
                    <div className="px-5 pb-4">
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {m.records?.map(r => (
                          <div key={r.userId} className="flex items-center justify-between px-3 py-2 bg-[#0d0d0d] rounded border border-[#1a1a1a]">
                            <span className="text-xs text-white font-stencil">{r.nick}</span>
                            <span className={`text-xs font-stencil ${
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
