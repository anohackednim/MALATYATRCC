import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { X, Cake } from 'lucide-react';

export default function BirthdayCelebration() {
  const { currentUser } = useApp();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!currentUser || !currentUser.birthDate) return;
    
    // Zaten bu oturumda kutlandı mı? (Sayfa yenilenene kadar bir kere çıkar)
    if (sessionStorage.getItem('bday_celebrated_' + currentUser.id)) return;

    const today = new Date();
    const bDate = new Date(currentUser.birthDate);
    const isBirthday = bDate.getMonth() === today.getMonth() && bDate.getDate() === today.getDate();

    if (isBirthday) {
      setShow(true);
      sessionStorage.setItem('bday_celebrated_' + currentUser.id, 'true');
      
      confetti({
        particleCount: 200,
        spread: 120,
        origin: { y: 0.1 },
        colors: ['#efbc4b', '#ffffff', '#e40615', '#1a1a1a']
      });
    }
  }, [currentUser]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto bg-black/90 fade-in">
      <div className="relative z-10 text-center max-w-lg w-full mx-auto px-4 py-12 max-h-full overflow-y-auto">
        <button 
          onClick={() => setShow(false)} 
          className="fixed sm:absolute top-[max(1rem,env(safe-area-inset-top))] right-4 sm:top-2 sm:right-2 text-[#888] hover:text-white transition-colors p-2 rounded-full bg-black/60 border border-[#333] z-20"
          aria-label="Kapat"
        >
          <X size={24} />
        </button>
        
        <div className="w-32 h-32 bg-[#efbc4b] rounded-full mx-auto flex items-center justify-center mb-8 shadow-[0_0_50px_rgba(239,188,75,0.4)]">
          <Cake size={64} className="text-black" />
        </div>
        
        <h1 className="font-stencil text-5xl text-[#efbc4b] mb-4 drop-shadow-[0_0_15px_rgba(239,188,75,0.3)]">
          İYİ Kİ DOĞDUN!
        </h1>
        <h2 className="font-stencil text-3xl text-white mb-6 tracking-widest">
          {currentUser.nick}
        </h2>
        <p className="text-gray-300 text-lg leading-relaxed">
          TRCC Malatya ailesi olarak yeni yaşını kutlar, yollarda rüzgarın hep arkandan estiği bir yıl dileriz. 
          <br/><br/>
          BİRİMİZ HEPİMİZ! 🏍️🏁
        </p>
        
        <button 
          onClick={() => setShow(false)}
          className="mt-10 btn-gold px-8 py-3 text-lg"
        >
          Teşekkürler!
        </button>
      </div>
    </div>
  );
}
