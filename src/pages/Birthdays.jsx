import React from 'react';
import { useApp } from '../context/AppContext';
import { Cake, Calendar } from 'lucide-react';

export default function Birthdays() {
  const { users } = useApp();

  const getDaysUntilBirthday = (birthDate) => {
    if (!birthDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const bDate = new Date(birthDate);
    
    let nextBday = new Date(today.getFullYear(), bDate.getMonth(), bDate.getDate());
    if (nextBday < today) {
      nextBday.setFullYear(today.getFullYear() + 1);
    }
    
    const diffTime = nextBday - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getAge = (birthDate) => {
    if (!birthDate) return '?';
    const today = new Date();
    const bDate = new Date(birthDate);
    let age = today.getFullYear() - bDate.getFullYear();
    const m = today.getMonth() - bDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < bDate.getDate())) {
      age--;
    }
    return age;
  };

  const upcomingBirthdays = users
    .filter(u => u.status === 'Aktif' && u.birthDate)
    .map(u => {
      const daysLeft = getDaysUntilBirthday(u.birthDate);
      const currentAge = getAge(u.birthDate);
      return {
        ...u,
        daysLeft,
        ageToTurn: daysLeft === 0 ? currentAge : currentAge + 1
      };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">DOĞUM GÜNLERİ</h1>
          <p className="page-sub">Kulüp üyelerinin yaklaşan doğum günleri</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {upcomingBirthdays.length === 0 ? (
          <div className="col-span-full card p-16 text-center">
            <Cake size={40} className="mx-auto text-[#222] mb-4" />
            <div className="text-[#444] font-stencil">Kayıtlı doğum tarihi bulunmuyor.</div>
          </div>
        ) : (
          upcomingBirthdays.map((u) => {
            const isToday = u.daysLeft === 0;
            const isSoon = u.daysLeft > 0 && u.daysLeft <= 7;
            
            return (
              <div key={u.id} className={`card fade-in ${isToday ? 'border-[#efbc4b] shadow-[0_0_15px_rgba(239,188,75,0.2)]' : isSoon ? 'border-[#efbc4b55]' : 'border-[#1a1a1a]'}`}>
                <div className="p-5 flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${isToday ? 'bg-[#efbc4b] text-black' : 'bg-[#1a1a1a] border border-[#222] text-[#efbc4b]'}`}>
                    <Cake size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`font-stencil text-lg truncate ${isToday ? 'text-[#efbc4b]' : 'text-white'}`}>{u.nick}</h3>
                    <div className="text-[#888] text-xs font-stencil mb-2">{u.name}</div>
                    
                    <div className="flex items-center gap-2 text-xs text-[#555] mb-1">
                      <Calendar size={12} className={isToday ? 'text-[#efbc4b]' : ''} />
                      {new Date(u.birthDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}
                      <span className="opacity-50">({u.birthDate.split('-')[0]})</span>
                    </div>
                    
                    <div className={`font-stencil text-sm mt-3 ${isToday ? 'text-[#efbc4b]' : isSoon ? 'text-white' : 'text-[#555]'}`}>
                      {isToday ? (
                        <span className="animate-pulse">🎉 BUGÜN DOĞUM GÜNÜ! ({u.ageToTurn} yaşına girdi)</span>
                      ) : (
                        <span>{u.daysLeft} GÜN KALDI ({u.ageToTurn}. Yaş)</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
