import React, { useState, useEffect } from 'react';
import { X, Share, PlusSquare, Download } from 'lucide-react';

export default function PWAInstallPrompt() {
  const [isReady, setIsReady] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);

  useEffect(() => {
    const isAppMode = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    setIsStandalone(isAppMode);

    if (isAppMode) return;

    const hasShown = localStorage.getItem('pwa_prompt_shown');
    if (hasShown === 'true') {
      setIsReady(false);
      return;
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsReady(true);
      localStorage.setItem('pwa_prompt_shown', 'true');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    if (isIosDevice) {
      setIsIOS(true);
      setIsReady(true);
      localStorage.setItem('pwa_prompt_shown', 'true');
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsReady(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem('pwa_prompt_shown', 'true');
    setIsReady(false);
  };

  if (!isReady || isStandalone) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-[100] p-4 animate-slide-up">
      <div className="bg-[#111] border border-[#efbc4b55] rounded-2xl shadow-2xl p-4 flex flex-col gap-3 relative">
        <button onClick={handleDismiss} className="absolute top-2 right-2 p-1 text-[#666] hover:text-white">
          <X size={18} />
        </button>

        <div className="flex items-center gap-4">
          <img src="/logo-malatya.png" alt="Logo" className="w-12 h-12 object-contain" />
          <div className="flex-1">
            <h3 className="font-stencil text-white text-base leading-tight">TRCC MALATYA APP</h3>
            <p className="text-[#888] text-xs mt-1">Uygulamayı telefona indir, daha hızlı ve tam ekran kullan.</p>
          </div>
        </div>

        {isIOS ? (
          <div className="bg-[#1a1a1a] rounded-lg p-3 text-xs text-[#aaa] mt-1 border border-[#222]">
            Apple (iOS) cihazlar için:<br/>
            1. Tarayıcının altındaki <Share size={12} className="inline mx-1 mb-1" /> (Paylaş) ikonuna basın.<br/>
            2. Çıkan menüden <PlusSquare size={12} className="inline mx-1 mb-1" /> <b>Ana Ekrana Ekle</b> seçeneğine dokunun.
          </div>
        ) : (
          <button onClick={handleInstallClick} className="btn-gold w-full flex items-center justify-center gap-2 py-2.5 mt-1">
            <Download size={16} />
            Hemen Yükle
          </button>
        )}
      </div>
    </div>
  );
}
