import React from 'react';
import { useApp } from '../context/AppContext';
import { RotateCcw, ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function AdminLogs() {
  const { adminLogs, rollbackAdminLog, hasRole } = useApp();
  const canAccess = hasRole(['Başkan', 'Koç']);

  if (!canAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <ShieldAlert size={48} className="text-[#e40615]" />
        <div className="font-stencil text-white text-xl">YETKİSİZ ERİŞİM</div>
        <div className="text-[#666] text-sm">İşlem loglarına yalnızca Başkan ve Koç erişebilir.</div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <ShieldAlert className="text-[#efbc4b]" size={28} />
        <h1 className="font-stencil text-2xl text-white">YÖNETİCİ İŞLEM LOGLARI</h1>
      </div>

      <div className="card">
        <div className="card-header border-b border-[#1a1a1a] p-5">
          <span className="font-stencil text-[#efbc4b]">SON YAPILAN İŞLEMLER</span>
        </div>
        
        <div className="p-2">
          {adminLogs.length === 0 ? (
            <div className="text-center py-10 text-[#444] font-stencil">Henüz loglanan bir işlem bulunmuyor.</div>
          ) : (
            <div className="space-y-3 p-3">
              {adminLogs.map(log => (
                <div key={log.id} className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="bg-[#efbc4b11] text-[#efbc4b] px-2 py-0.5 rounded font-stencil text-[10px] border border-[#efbc4b33] break-words">
                        {log.actionType}
                      </span>
                      <span className="text-[#888] text-xs font-mono whitespace-nowrap">
                        {new Date(log.date).toLocaleString('tr-TR')}
                      </span>
                    </div>
                    <div className="text-white text-sm mb-1">{log.description}</div>
                    <div className="text-[#555] text-xs font-stencil">İşlemi Yapan: <span className="text-[#efbc4b]">{log.performedBy}</span></div>
                  </div>

                  <div className="flex items-center justify-end">
                    {log.rolledBack ? (
                      <div className="flex items-center gap-1.5 text-[#16a34a] text-xs font-stencil bg-[#16a34a11] px-3 py-1.5 rounded-lg border border-[#16a34a33]">
                        <CheckCircle2 size={14} /> GERİ ALINDI
                      </div>
                    ) : (
                      <button 
                        onClick={() => {
                          if (typeof window !== 'undefined' && window.confirm) {
                            if (window.confirm('Bu işlemi geri almak istediğinize emin misiniz?')) {
                              rollbackAdminLog(log.id);
                            }
                          } else {
                            rollbackAdminLog(log.id);
                          }
                        }}
                        disabled={!log.previousState}
                        className="btn-outline flex items-center gap-1.5 text-xs !py-1.5 border-[#333] hover:border-[#efbc4b] hover:text-[#efbc4b] disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <RotateCcw size={13} />
                        GERİ AL
                      </button>
                    )}
                  </div>
                  
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
