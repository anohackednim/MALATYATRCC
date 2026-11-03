import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Archive as ArchiveIcon, MapPin, Calendar, Edit3, X, Trash2, Users, AlertCircle, Plus, Crown, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import EditUserModal from '../components/EditUserModal';
import YearlyReport from './YearlyReport';
import Guests from './Guests';

// --- Arşivden Silme Onayı Modalı ---
function DeleteArchivedUserModal({ user, onClose, onConfirm }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 400 }}>
        <div className="text-center p-4">
          <AlertCircle size={40} className="mx-auto text-[#e40615] mb-4" />
          <h2 className="text-lg font-stencil text-white mb-2">ARŞİVDEN SİLME İŞLEMİ</h2>
          <p className="text-[#888] text-sm mb-6">
            <strong className="text-white">{user.nick}</strong> adlı üyeyi arşivden <strong>kalıcı olarak</strong> silmek üzeresiniz. Bu işlem geri alınamaz. Emin misiniz?
          </p>
          <div className="flex gap-3">
            <button onClick={onClose} className="btn-outline flex-1">İptal</button>
            <button onClick={() => {
              console.log("SENDING DELETE FOR DOCID:", user.docId, "ID:", user.id);
              onConfirm(user);
            }} className="btn-red flex-1">Kalıcı Olarak Sil</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Archive() {
  const { announcements, meetings, archivedUsers, hasRole, users, updateAnnouncement, deleteAnnouncement, addAnnouncement, currentUser } = useApp();
  
  const [activeTab, setActiveTab] = useState('Etkinlikler');
  const [form, setForm] = useState({ title: '', desc: '', date: '', location: '', isEvent: true });
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [hasNewYearlyReportTab, setHasNewYearlyReportTab] = useState(() => !localStorage.getItem('seen_feature_yearly_report_v2'));
  const [hasNewGuestsTab, setHasNewGuestsTab] = useState(() => !localStorage.getItem('seen_feature_guests_tab'));

  const [editArchivedUser, setEditArchivedUser] = useState(null);
  const [deleteArchivedUserModal, setDeleteArchivedUserModal] = useState(null);

  const { updateArchivedUser, deleteArchivedUser } = useApp();
  const canEditArchive = hasRole(['Başkan', 'Yol Kaptanı', 'Koordinatör']);
  const canManageArchivedUsers = hasRole(['Başkan', 'Koç']);

  const handleEdit = (ann) => {
    setForm({ title: ann.title || '', desc: ann.desc || '', date: ann.date || '', location: ann.location || '', isEvent: ann.isEvent !== false });
    setEditId(ann.id);
    setShowForm(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('Başlık zorunlu.'); return; }
    if (editId) {
      updateAnnouncement(editId, form);
      toast.success('Arşiv kaydı güncellendi!');
    } else {
      addAnnouncement(form, currentUser?.nick || 'Yönetim');
      toast.success('Yeni kayıt eklendi!');
    }
    setShowForm(false);
    setEditId(null);
  };
  
  // Arşivlenmiş Duyurular/Etkinlikler
  const archivedAnnouncements = announcements.filter(a => {
    if (a.targetRole && !hasRole([a.targetRole])) return false;
    if (!a.date) return false;
    const annDate = a.date.length > 10 ? new Date(a.date) : new Date(a.date + 'T23:59:59');
    return annDate < new Date();
  }).sort((a, b) => new Date(b.date) - new Date(a.date));

  const events = archivedAnnouncements.filter(a => a.isEvent !== false);
  const notices = archivedAnnouncements.filter(a => a.isEvent === false);

  const renderAnnouncement = (ann) => {
    const att = ann.attendance || {};
    const katilanlar = Object.entries(att).filter(([uid, st]) => st === 'Katılıyorum').map(([uid]) => users.find(u => String(u.id) === String(uid))?.nick || 'Bilinmeyen');
    const katilmayanlar = Object.entries(att).filter(([uid, st]) => st === 'Katılmıyorum').map(([uid]) => users.find(u => String(u.id) === String(uid))?.nick || 'Bilinmeyen');
    
    return (
      <div key={ann.id} className="card border-[#efbc4b15] opacity-80 hover:opacity-100 transition-opacity fade-in">
        <div className="card-body">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#222] flex items-center justify-center flex-shrink-0 mt-1">
              <ArchiveIcon size={20} className="text-[#555]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-stencil text-[#888] text-xl leading-tight">{ann.title}</h3>
                {canEditArchive && (
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(ann)} className="btn btn-sm btn-outline text-[#efbc4b] border-[#efbc4b] hover:bg-[#efbc4b] hover:text-black">
                      <Edit3 size={13} /> Düzenle
                    </button>
                    <button onClick={() => {
                      const doDel = typeof window !== 'undefined' && window.confirm
                        ? window.confirm('Bu arşivi kalıcı olarak silmek istediğinize emin misiniz?')
                        : true;
                      if (doDel) {
                        deleteAnnouncement(ann.id);
                        toast.success('Arşiv silindi.');
                      }
                    }} className="btn btn-sm btn-outline text-[#e40615] border-[#e40615] hover:bg-[#e40615] hover:text-white">
                      <Trash2 size={13} /> Sil
                    </button>
                  </div>
                )}
              </div>
              {ann.desc && <p className="text-[#666] text-sm mt-2 leading-relaxed whitespace-pre-wrap">{ann.desc}</p>}
              
              <div className="flex flex-wrap gap-4 mt-4 py-3 border-t border-[#1a1a1a] text-xs text-[#555]">
                {ann.date && (
                  <span className="flex items-center gap-1.5">
                    <Calendar size={13} className="text-[#efbc4b]" />
                    <span className="text-[#888]">{ann.date.replace('T', ' ')}</span>
                  </span>
                )}
                {ann.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin size={13} className="text-[#efbc4b]" />
                    <span className="text-[#888]">{ann.location}</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5 ml-auto">
                  Yayınlayan: <span className="font-stencil text-[#efbc4b]">{ann.author}</span>
                </span>
              </div>

              {(katilanlar.length > 0 || katilmayanlar.length > 0) && (
                <div className="mt-2 bg-[#0a0a0a] rounded-lg p-3 text-xs flex flex-col gap-2 opacity-80">
                  {katilanlar.length > 0 && (
                    <div>
                      <span className="text-[#16a34a] font-stencil">KATILANLAR ({katilanlar.length}):</span> <span className="text-[#666]">{katilanlar.join(', ')}</span>
                    </div>
                  )}
                  {katilmayanlar.length > 0 && (
                    <div>
                      <span className="text-[#e40615] font-stencil">KATILMAYANLAR ({katilmayanlar.length}):</span> <span className="text-[#666]">{katilmayanlar.join(', ')}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="page-header flex justify-between items-start">
        <div>
          <h1 className="page-title">ARŞİV</h1>
          <p className="page-sub">Geçmiş etkinlikler, duyurular, toplantılar ve eski üyeler</p>
        </div>
        {canEditArchive && (activeTab === 'Etkinlikler' || activeTab === 'Duyurular') && (
          <button onClick={() => {
            setEditId(null);
            setForm({ title: '', desc: '', date: '', location: '', isEvent: activeTab === 'Etkinlikler' });
            setShowForm(true);
          }} className="btn-gold">
            <Plus size={15} /> Yeni Ekle
          </button>
        )}
      </div>

      <div className="flex border-b border-[#222] gap-4 md:gap-6 overflow-x-auto whitespace-nowrap custom-scrollbar scroll-smooth pb-1 -mx-2 px-2">
        {['Etkinlikler', 'Duyurular', 'Toplantılar', 'Ayın Üyesi', 'Misafirler', 'Eski Üyeler', 'Yıllık Rapor'].map(tab => (
          <button 
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              if (tab === 'Yıllık Rapor') {
                localStorage.setItem('seen_feature_yearly_report_v2', 'true');
                setHasNewYearlyReportTab(false);
              }
              if (tab === 'Misafirler') {
                localStorage.setItem('seen_feature_guests_tab', 'true');
                setHasNewGuestsTab(false);
              }
            }} 
            className={`pb-3 font-stencil text-sm transition-colors flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${activeTab === tab ? 'border-b-2 border-[#efbc4b] text-[#efbc4b]' : 'text-[#555] hover:text-[#888]'}`}
          >
            <span>{tab.toUpperCase()}</span>
            {tab === 'Yıllık Rapor' && hasNewYearlyReportTab && (
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-[#e40615] rounded-full animate-pulse shadow-[0_0_8px_rgba(228,6,21,0.8)]" />
                <span className="text-[8px] font-stencil bg-[#e40615] text-white px-1 py-0.2 rounded animate-pulse">YENİ</span>
              </span>
            )}
            {tab === 'Misafirler' && hasNewGuestsTab && (
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 bg-[#e40615] rounded-full animate-pulse shadow-[0_0_8px_rgba(228,6,21,0.8)]" />
                <span className="text-[8px] font-stencil bg-[#e40615] text-white px-1 py-0.2 rounded animate-pulse">YENİ</span>
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {activeTab === 'Etkinlikler' && (
          events.length === 0 ? (
            <div className="card p-16 text-center"><ArchiveIcon size={40} className="mx-auto text-[#222] mb-4" /><div className="text-[#444] font-stencil">Arşivde etkinlik bulunmuyor.</div></div>
          ) : events.map(renderAnnouncement)
        )}

        {activeTab === 'Duyurular' && (
          notices.length === 0 ? (
            <div className="card p-16 text-center"><ArchiveIcon size={40} className="mx-auto text-[#222] mb-4" /><div className="text-[#444] font-stencil">Arşivde duyuru bulunmuyor.</div></div>
          ) : notices.map(renderAnnouncement)
        )}

        {activeTab === 'Toplantılar' && (
          meetings.length === 0 ? (
            <div className="card p-16 text-center"><ArchiveIcon size={40} className="mx-auto text-[#222] mb-4" /><div className="text-[#444] font-stencil">Arşivde toplantı bulunmuyor.</div></div>
          ) : meetings.map(m => {
            const geldi = m.records?.filter(r => r.status === 'Geldi').map(r => r.nick) || [];
            const yok = m.records?.filter(r => r.status === 'Yok').map(r => r.nick) || [];
            const mazeretli = m.records?.filter(r => r.status === 'Mazeretli').map(r => r.nick) || [];
            return (
              <div key={m.id} className="card border-[#efbc4b15] opacity-80 hover:opacity-100 transition-opacity">
                <div className="card-body">
                  <div className="flex justify-between items-center mb-4 border-b border-[#1a1a1a] pb-3">
                    <div className="font-stencil text-xl text-[#888]">KULÜP TOPLANTISI</div>
                    <div className="text-[#efbc4b] font-stencil">{m.date}</div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="bg-[#111] p-3 rounded-lg border border-[#1a1a1a]">
                      <div className="text-[#16a34a] font-stencil mb-2 flex items-center justify-between">
                        <span>GELENLER ({geldi.length})</span>
                        <span className="text-[#16a34a]">+50 KM</span>
                      </div>
                      <div className="text-[#888] leading-relaxed">{geldi.join(', ') || '-'}</div>
                    </div>
                    <div className="bg-[#111] p-3 rounded-lg border border-[#1a1a1a]">
                      <div className="text-[#efbc4b] font-stencil mb-2 flex items-center justify-between">
                        <span>MAZERETLİ ({mazeretli.length})</span>
                        <span className="text-[#efbc4b]">0 KM</span>
                      </div>
                      <div className="text-[#888] leading-relaxed">{mazeretli.join(', ') || '-'}</div>
                    </div>
                    <div className="bg-[#111] p-3 rounded-lg border border-[#1a1a1a]">
                      <div className="text-[#e40615] font-stencil mb-2 flex items-center justify-between">
                        <span>GELMEYENLER ({yok.length})</span>
                        <span className="text-[#e40615]">-100 KM</span>
                      </div>
                      <div className="text-[#888] leading-relaxed">{yok.join(', ') || '-'}</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}

        {activeTab === 'Ayın Üyesi' && (
          (() => {
            const motmList = announcements.filter(a =>
              a.title && (
                a.title.toUpperCase().includes('AYIN ÜYESİ') ||
                a.title.toUpperCase().includes('AYIN UYESI') ||
                a.title.toUpperCase().includes('AYIN')
              )
            ).sort((a, b) => new Date(b.date || b.id) - new Date(a.date || a.id));

            if (motmList.length === 0) {
              return (
                <div className="card p-16 text-center">
                  <Crown size={40} className="mx-auto text-[#222] mb-4" />
                  <div className="text-[#444] font-stencil">Arşivde Ayın Üyesi duyurusu bulunmuyor.</div>
                </div>
              );
            }

            return motmList.map(ann => (
              <div key={ann.id} className="card border-[#efbc4b33] bg-gradient-to-r from-[#efbc4b08] to-transparent hover:border-[#efbc4b66] transition-all">
                <div className="card-body space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#efbc4b22] border border-[#efbc4b] flex items-center justify-center text-[#efbc4b] flex-shrink-0">
                        <Crown size={20} />
                      </div>
                      <div>
                        <h3 className="font-stencil text-[#efbc4b] text-lg leading-tight">{ann.title}</h3>
                        <div className="text-[#666] text-xs font-mono mt-0.5">{ann.date}</div>
                      </div>
                    </div>
                    {canEditArchive && (
                      <button onClick={() => {
                        const doDel = typeof window !== 'undefined' && window.confirm
                          ? window.confirm('Bu Ayın Üyesi arşiv kaydını kalıcı olarak silmek istediğinize emin misiniz?')
                          : true;
                        if (doDel) {
                          deleteAnnouncement(ann.id);
                          toast.success('Kayıt silindi.');
                        }
                      }} className="btn btn-sm btn-outline text-[#e40615] border-[#e40615] hover:bg-[#e40615] hover:text-white">
                        <Trash2 size={13} /> Sil
                      </button>
                    )}
                  </div>

                  {ann.desc && (
                    <div className="bg-[#0a0a0a] border border-[#1a1a1a] p-4 rounded-xl text-white text-sm whitespace-pre-wrap leading-relaxed font-sans">
                      {ann.desc}
                    </div>
                  )}

                  <div className="flex justify-between items-center text-xs text-[#555] pt-1">
                    <span>İşlemi Yapan / Yayınlayan: <strong className="text-[#efbc4b] font-stencil">{ann.author || 'YÖNETİM'}</strong></span>
                  </div>
                </div>
              </div>
            ));
          })()
        )}

        {activeTab === 'Misafirler' && (
          <Guests />
        )}

        {activeTab === 'Yıllık Rapor' && (
          <YearlyReport />
        )}

        {activeTab === 'Eski Üyeler' && (
          (!archivedUsers || archivedUsers.length === 0) ? (
            <div className="card p-16 text-center"><Users size={40} className="mx-auto text-[#222] mb-4" /><div className="text-[#444] font-stencil">Arşivlenmiş eski üye bulunmuyor.</div></div>
          ) : archivedUsers.map(u => (
            <div key={u.id} className="card border-[#e4061515] opacity-80 hover:opacity-100 transition-opacity">
              <div className="card-body flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[#111] border border-[#222] flex items-center justify-center font-stencil text-[#555] text-xl overflow-hidden grayscale">
                    {u.avatar ? <img src={u.avatar} className="w-full h-full object-cover" alt={u.nick} /> : u.nick?.charAt(0)}
                  </div>
                  <div>
                    <div className="font-stencil text-[#888] text-lg">{u.nick} <span className="text-[#555] text-sm">({u.name})</span></div>
                    <div className="text-[#555] text-xs mt-1">Eski Görevi: <span className="text-[#efbc4b]">{u.role}</span></div>
                  </div>
                </div>
                <div className="flex items-center gap-4 md:text-right">
                  <div>
                    <div className="text-[#e40615] text-xs font-mono mb-1 flex items-center gap-1 md:justify-end"><AlertCircle size={10}/> Silinme Tarihi</div>
                    <div className="text-[#888] text-sm font-stencil">{new Date(u.archivedAt).toLocaleDateString('tr-TR')}</div>
                  </div>
                  {canManageArchivedUsers && (
                    <div className="flex flex-col gap-1 border-l border-[#222] pl-4 ml-2">
                      <button onClick={() => setEditArchivedUser(u)} className="btn-ghost btn-xs p-2 text-[#555] hover:text-[#efbc4b] hover:bg-[#efbc4b11]" title="Düzenle">
                        <Edit3 size={14} />
                      </button>
                      <button onClick={() => setDeleteArchivedUserModal(u)} className="btn-ghost btn-xs p-2 text-[#555] hover:text-[#e40615] hover:bg-[#e4061511]" title="Kalıcı Sil">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Düzenleme Modalı */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <span className="font-stencil text-white">{editId ? 'KAYDI DÜZENLE' : 'YENİ KAYIT EKLE'}</span>
              <button onClick={() => setShowForm(false)} className="btn-ghost p-1"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit} className="modal-body space-y-4">
              <div className="form-group">
                <label className="form-label">BAŞLIK *</label>
                <input className="input" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="form-label">TARİH</label>
                  <input className="input" type="datetime-local" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">KONUM</label>
                  <input className="input" value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">AÇIKLAMA</label>
                <textarea className="input resize-none" rows={4} value={form.desc} onChange={e => setForm(p => ({ ...p, desc: e.target.value }))} />
              </div>
              <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-[#111]">
                <button type="button" onClick={() => setShowForm(false)} className="btn-outline">İptal</button>
                <button type="submit" className="btn-gold">Kaydet</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Arşiv Kullanıcı Modalları */}
      {deleteArchivedUserModal && (
        <DeleteArchivedUserModal 
          user={deleteArchivedUserModal} 
          onClose={() => setDeleteArchivedUserModal(null)} 
          onConfirm={async (userObj) => {
            try {
              await deleteArchivedUser(userObj);
              toast.success('Kullanıcı arşivden kalıcı olarak silindi.');
            } catch (e) {
              toast.error('Silme hatası: ' + (e.message || 'Bilinmeyen hata'));
              console.error('ARŞİVDEN SİLME HATASI:', e);
            } finally {
              setDeleteArchivedUserModal(null);
            }
          }} 
        />
      )}
      
      {editArchivedUser && (
        <EditUserModal 
          user={editArchivedUser} 
          onClose={() => setEditArchivedUser(null)} 
          customUpdateFn={updateArchivedUser}
        />
      )}
    </div>
  );
}
