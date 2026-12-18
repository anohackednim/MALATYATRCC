import React from 'react';
import { ScrollText, FileText, Download } from 'lucide-react';

export default function Rules() {
  return (
    <div className="space-y-6 fade-in pb-12">
      <div className="page-header">
        <div>
          <h1 className="page-title text-[#efbc4b] flex items-center gap-3">
            <ScrollText size={24} className="shrink-0" />
            TRCC MALATYA TÜZÜK & MANİFESTO
          </h1>
          <p className="page-sub">
            Kulüp kültürümüz, kurallarımız ve kortej düzenimiz. Aşağıdaki butonlara tıklayarak güncel tüzük dosyalarımızı cihazınıza indirebilirsiniz.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        {/* Genel Tüzük İndir */}
        <div className="card p-5 flex flex-col items-center justify-center text-center border border-[#efbc4b33] bg-gradient-to-b from-[#efbc4b0a] to-transparent group hover:border-[#efbc4b] transition-all">
          <div className="w-12 h-12 rounded-full bg-[#1a1a1a] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <FileText size={24} className="text-[#efbc4b]" />
          </div>
          <h2 className="font-stencil text-xl text-white mb-1">TRCC GENEL TÜZÜK</h2>
          <p className="text-[#555] text-xs mb-4 px-2">Kulübümüzün ulusal çapta geçerli olan ana tüzüğü, hiyerarşi kuralları ve disiplin yönetmeliği.</p>
          
          <a 
            href="https://drive.google.com/file/d/1vhhzNcUPgv_0zEEsj7gpsb9VrEXedp1e/view?usp=drive_link" 
            target="_blank" rel="noopener noreferrer"
            className="btn-gold flex items-center gap-2 px-6 py-2 w-full justify-center text-sm"
          >
            <Download size={16} />
            Tüzüğü İndir
          </a>
        </div>

        {/* İç Tüzük İndir */}
        <div className="card p-5 flex flex-col items-center justify-center text-center border border-[#e4061533] bg-gradient-to-b from-[#e406150a] to-transparent group hover:border-[#e40615] transition-all">
          <div className="w-12 h-12 rounded-full bg-[#1a1a1a] flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <FileText size={24} className="text-[#e40615]" />
          </div>
          <h2 className="font-stencil text-xl text-white mb-1">MALATYA İÇ TÜZÜK</h2>
          <p className="text-[#555] text-xs mb-4 px-2">TRCC Malatya'ya özgü yerel kurallar, kulüp evi kullanımı ve özel kararların yer aldığı iç tüzük.</p>
          
          <a 
            href="https://drive.google.com/file/d/12KOSGHH7DMADPOc_Q8yc4u-LmY2Fnieo/view?usp=drive_link" 
            target="_blank" rel="noopener noreferrer"
            className="btn-outline border-[#e40615] text-[#e40615] hover:bg-[#e40615] hover:text-white flex items-center gap-2 px-6 py-2 w-full justify-center text-sm transition-colors"
          >
            <Download size={16} />
            İç Tüzüğü İndir
          </a>
        </div>
      </div>
    </div>
  );
}
