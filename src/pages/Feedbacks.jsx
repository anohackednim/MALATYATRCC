import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MessageSquare, Plus, CheckCircle2, User, Clock, Trash2 } from 'lucide-react';
import { db } from '../config/firebase';
import { setDoc, doc, deleteDoc } from 'firebase/firestore';
import toast from 'react-hot-toast';

export default function Feedbacks() {
  const { feedbacks, currentUser, hasRole } = useApp();
  const [desc, setDesc] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!desc.trim()) return;
    
    try {
      const id = Date.now();
      await setDoc(doc(db, 'feedbacks', id.toString()), {
        id,
        desc,
        author: currentUser?.nick || 'Üye',
        date: new Date().toISOString(),
        status: 'Beklemede'
      });
      toast.success('Talebiniz alındı!');
      setDesc('');
    } catch(err) {
      toast.error('Talep gönderilirken hata oluştu.');
    }
  };

  const markResolved = async (id) => {
    try {
      await setDoc(doc(db, 'feedbacks', id.toString()), { status: 'Çözüldü' }, { merge: true });
      toast.success('Çözüldü olarak işaretlendi.');
    } catch (err) {
      toast.error('Güncelleme başarısız: ' + (err.message || 'Bağlantı hatası'));
    }
  };
  
  const handleDelete = async (id) => {
    const doDelete = typeof window !== 'undefined' && window.confirm 
      ? window.confirm('Bu talebi silmek istediğinize emin misiniz?')
      : true;
    if (doDelete) {
      try {
        await deleteDoc(doc(db, 'feedbacks', id.toString()));
        toast.success('Talep silindi.');
      } catch (err) {
        toast.error('Silme başarısız: ' + (err.message || 'Bağlantı hatası'));
      }
    }
  };

  const isAdmin = hasRole(['Başkan', 'Koç']);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="page-header">
        <div>
          <h1 className="page-title text-[#efbc4b] flex items-center gap-3">
            <MessageSquare size={24} /> Geliştirici Forumu
          </h1>
          <p className="page-sub">Sistem hataları ve yeni özellik talepleri (Herkes Görebilir)</p>
        </div>
      </div>

      <div className="card fade-in border-[#efbc4b55]">
        <div className="card-header">
          <span className="font-stencil text-white">YENİ BİR HATA VEYA TALEP BİLDİR</span>
        </div>
        <form onSubmit={handleSubmit} className="card-body flex flex-col gap-3">
          <textarea 
            className="input resize-none min-h-[100px]" 
            placeholder="Karşılaştığınız bir hatayı veya olmasını istediğiniz bir özelliği detaylıca yazın..."
            value={desc}
            onChange={e => setDesc(e.target.value)}
            required
          />
          <div className="flex justify-end">
            <button type="submit" className="btn-gold"><Plus size={16}/> Gönder</button>
          </div>
        </form>
      </div>

      <div className="space-y-4 mt-6">
        {feedbacks.length === 0 ? (
          <div className="text-center text-[#555] font-stencil py-8">Henüz bir talep bulunmuyor.</div>
        ) : feedbacks.map(f => (
          <div key={f.id} className="card p-4 fade-in">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-[#222] pb-2">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-8 h-8 rounded-full bg-[#1a1a1a] flex items-center justify-center text-[#efbc4b] shrink-0">
                  <User size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-white font-stencil text-sm truncate">{f.author}</div>
                  <div className="text-[#555] text-[10px] flex items-center gap-1 whitespace-nowrap">
                    <Clock size={10} className="shrink-0" /> {new Date(f.date).toLocaleString('tr-TR')}
                  </div>
                </div>
              </div>
              <div className="shrink-0">
                {f.status === 'Çözüldü' ? (
                  <span className="badge bg-[#16a34a22] text-[#16a34a] border border-[#16a34a55] flex items-center gap-1">
                    <CheckCircle2 size={12}/> ÇÖZÜLDÜ
                  </span>
                ) : (
                  <span className="badge bg-[#efbc4b22] text-[#efbc4b] border border-[#efbc4b55]">BEKLEMEDE</span>
                )}
              </div>
            </div>
            <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
              {f.desc}
            </div>
            
            {isAdmin && (
              <div className="mt-4 flex justify-end gap-2">
                {f.status !== 'Çözüldü' && (
                  <button onClick={() => markResolved(f.id)} className="btn btn-sm btn-outline text-green-500 border-green-500 hover:bg-green-500 hover:text-white">
                    <CheckCircle2 size={14} /> Çözüldü İşaretle
                  </button>
                )}
                <button onClick={() => handleDelete(f.id)} className="btn btn-sm btn-outline text-[#e40615] border-[#e40615] hover:bg-[#e40615] hover:text-white">
                  <Trash2 size={14} /> Sil
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
