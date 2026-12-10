import React, { useRef, useState } from 'react';
import { X, Bike, Download, Share2, Gauge } from 'lucide-react';
import html2canvas from 'html2canvas';
import toast from 'react-hot-toast';

export default function DigitalIdCardModal({ user, onClose }) {
  const storyExportRef = useRef(null);
  const [exporting, setExporting] = useState(false);

  if (!user) return null;

  const bikeText = user.bike?.brand
    ? `${user.bike.brand} ${user.bike.model || ''}`.trim()
    : 'TRCC Malatya Sürücüsü';
  const roles = (user.role || 'YTR').split(',').map((r) => r.trim()).filter(Boolean);
  const kmFormatted = Number(user.totalKm || 0).toLocaleString('tr-TR');
  const nickText = (user.nick || 'ÜYE').toString().trim().toUpperCase();
  const previewFallbackFont = nickText.length > 10 ? '13px' : nickText.length > 7 ? '16px' : '20px';
  const exportFallbackFont = nickText.length > 10 ? '24px' : nickText.length > 7 ? '30px' : '38px';

  const captureStoryBlob = async () => {
    if (!storyExportRef.current) throw new Error('Story şablonu bulunamadı.');
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await new Promise((r) => setTimeout(r, 120));

    const canvas = await html2canvas(storyExportRef.current, {
      scale: 2, // 540x960 * 2 = tam 1080x1920 HD Instagram Story
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#070707',
      logging: false,
      windowWidth: 540,
      windowHeight: 960,
    });

    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    return { dataUrl, blob };
  };

  const handleDownloadStory = async () => {
    if (exporting) return;
    setExporting(true);
    const toastId = toast.loading('Instagram Story görseli (1080×1920) hazırlanıyor...');
    try {
      const { dataUrl } = await captureStoryBlob();
      const link = document.createElement('a');
      link.download = `TRCC_Story_${(user.nick || 'Uye').replace(/\s+/g, '_')}.jpg`;
      link.href = dataUrl;
      link.click();
      toast.success('Instagram Story fotoğrafı indirildi!', { id: toastId });
    } catch (err) {
      toast.error('Görsel oluşturulamadı: ' + (err.message || 'Hata'), { id: toastId });
    } finally {
      setExporting(false);
    }
  };

  const handleShareStory = async () => {
    if (exporting) return;
    setExporting(true);
    const toastId = toast.loading('Paylaşım hazırlanıyor...');
    try {
      const { dataUrl, blob } = await captureStoryBlob();
      const fileName = `TRCC_Story_${(user.nick || 'Uye').replace(/\s+/g, '_')}.jpg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        toast.dismiss(toastId);
        await navigator.share({
          files: [file],
          title: `TRCC Malatya • ${user.nick}`,
        });
      } else {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
        toast.success('Story fotoğrafı cihazınıza indirildi!', { id: toastId });
      }
    } catch (err) {
      if (err?.name === 'AbortError') {
        toast.dismiss(toastId);
      } else {
        toast.error('Paylaşım başarısız: ' + (err.message || 'Hata'), { id: toastId });
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div
        className="w-full max-w-[360px] mx-auto p-3 fade-in flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Kapat Barı */}
        <div className="w-full flex items-center justify-between mb-2 px-1">
          <span className="font-stencil text-[#efbc4b] text-xs tracking-widest">
            INSTAGRAM STORY KARTI (9:16)
          </span>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1a1a1a] border border-[#2a2a2a] text-[#888] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Ekranda Görünen 9:16 Önizleme Kartı */}
        <div
          className="w-full relative rounded-3xl overflow-hidden border-2 border-[#efbc4b] bg-[#070707] shadow-[0_25px_70px_rgba(0,0,0,0.95)] flex flex-col justify-between"
          style={{ aspectRatio: '9 / 16', maxHeight: '72vh' }}
        >
          {/* Arka Plan Altın Parlama */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 50% 24%, rgba(239,188,75,0.22) 0%, rgba(228,6,21,0.06) 45%, rgba(7,7,7,1) 78%)',
            }}
          />
          <div className="h-1.5 w-full bg-gradient-to-r from-[#efbc4b] via-[#ffe08a] to-[#e40615] relative z-10" />

          {/* Üst Logo & Kulüp Başlığı */}
          <div className="relative z-10 pt-5 px-5 flex flex-col items-center text-center">
            <img
              src="/logo-malatya.png"
              alt="TRCC Malatya"
              className="w-14 h-14 object-contain drop-shadow-[0_0_20px_rgba(239,188,75,0.35)]"
            />
            <div className="font-stencil text-[#efbc4b] text-sm tracking-[0.22em] mt-2">
              TRCC MALATYA
            </div>
            <div className="text-[9px] text-[#777] font-stencil tracking-[0.28em]">
              TURK RIDERS CHOPPER CLUB
            </div>
          </div>

          {/* Orta: Büyük Profil Fotoğrafı + Nick + Ad Soyad */}
          <div className="relative z-10 px-6 flex flex-col items-center text-center">
            <div className="relative mb-4">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full p-1 bg-gradient-to-tr from-[#efbc4b] via-[#fff2c2] to-[#e40615] shadow-[0_0_35px_rgba(239,188,75,0.35)]">
                <div
                  className="w-full h-full rounded-full overflow-hidden bg-[#141414] flex items-center justify-center border-2 border-[#070707] px-2 text-center"
                  style={
                    user.avatar
                      ? {
                          backgroundImage: `url("${user.avatar}")`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center center',
                          backgroundRepeat: 'no-repeat',
                        }
                      : undefined
                  }
                >
                  {!user.avatar && (
                    <span
                      className="font-stencil text-[#efbc4b] leading-tight break-words"
                      style={{ fontSize: previewFallbackFont }}
                    >
                      {nickText}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="font-stencil text-white text-3xl sm:text-4xl tracking-wider leading-none drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
              {user.nick}
            </div>
            {user.name && (
              <div className="text-[#bbb] text-xs sm:text-sm font-medium mt-1.5 tracking-wide">
                {user.name}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-1.5 mt-2.5">
              {roles.map((r, i) => (
                <span
                  key={i}
                  className="px-3 py-0.5 rounded-full bg-[#efbc4b] text-black font-stencil text-[10px] tracking-wider"
                >
                  {r}
                </span>
              ))}
            </div>
          </div>

          {/* Alt Bilgiler: KM + Motosiklet */}
          <div className="relative z-10 px-5 pb-5 space-y-2.5">
            <div className="rounded-2xl bg-[#111]/90 border border-[#efbc4b44] px-4 py-3 text-center">
              <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#888] font-stencil tracking-widest">
                <Gauge size={12} className="text-[#efbc4b]" /> TOPLAM YOL
              </div>
              <div className="font-stencil text-3xl text-[#efbc4b] leading-tight mt-0.5 drop-shadow-[0_0_12px_rgba(239,188,75,0.3)]">
                {kmFormatted} <span className="text-base text-white/80">KM</span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#111]/90 border border-[#242424] px-4 py-2.5 flex items-center justify-center gap-2.5">
              <Bike size={16} className="text-[#efbc4b] flex-shrink-0" />
              <span className="font-stencil text-white text-xs sm:text-sm tracking-wide truncate">
                {bikeText}
              </span>
            </div>

            <div className="text-center pt-1 font-stencil text-[9px] text-[#555] tracking-[0.3em]">
              BİRİMİZ HEPİMİZ • MALATYA
            </div>
          </div>
        </div>

        {/* Alt İndir / Paylaş Butonları */}
        <div className="w-full flex gap-2 mt-3">
          <button
            onClick={handleDownloadStory}
            disabled={exporting}
            className="btn-gold flex-1"
          >
            <Download size={15} />
            {exporting ? 'Hazırlanıyor...' : 'Fotoğrafı İndir'}
          </button>
          <button
            onClick={handleShareStory}
            disabled={exporting}
            className="btn-outline border-[#efbc4b55] text-[#efbc4b] hover:bg-[#efbc4b] hover:text-black px-4"
            title="Instagram Story / Paylaş"
          >
            <Share2 size={15} /> Paylaş
          </button>
        </div>
      </div>

      {/* ── GİZLİ 1080×1920 (540×960 @2x) YÜKSEK ÇÖZÜNÜRLÜKLÜ INSTAGRAM STORY ŞABLONU ── */}
      <div
        style={{
          position: 'fixed',
          left: '-10000px',
          top: 0,
          width: '540px',
          height: '960px',
          pointerEvents: 'none',
          opacity: 1,
          zIndex: -999,
        }}
        aria-hidden="true"
      >
        <div
          ref={storyExportRef}
          style={{
            width: '540px',
            height: '960px',
            backgroundColor: '#070707',
            backgroundImage:
              'radial-gradient(circle at 50% 28%, rgba(239,188,75,0.22) 0%, rgba(228,6,21,0.07) 48%, rgba(7,7,7,1) 80%)',
            border: '4px solid #efbc4b',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '44px 36px 38px 36px',
            fontFamily: "'Barlow', Arial, sans-serif",
            color: '#ffffff',
          }}
        >
          {/* Üst Antet */}
          <div style={{ textAlign: 'center', width: '100%' }}>
            <img
              src="/logo-malatya.png"
              alt="TRCC Malatya"
              crossOrigin="anonymous"
              style={{
                width: '96px',
                height: '96px',
                objectFit: 'contain',
                margin: '0 auto 12px auto',
                display: 'block',
              }}
            />
            <div
              style={{
                fontFamily: "'Barlow Condensed', Arial, sans-serif",
                fontSize: '26px',
                fontWeight: 800,
                letterSpacing: '0.2em',
                color: '#efbc4b',
                textTransform: 'uppercase',
              }}
            >
              TRCC MALATYA
            </div>
            <div
              style={{
                fontFamily: "'Barlow Condensed', Arial, sans-serif",
                fontSize: '12px',
                fontWeight: 700,
                letterSpacing: '0.28em',
                color: '#777777',
                marginTop: '4px',
              }}
            >
              TURK RIDERS CHOPPER CLUB
            </div>
          </div>

          {/* Orta Profil & İsim */}
          <div style={{ textAlign: 'center', width: '100%' }}>
            <div
              style={{
                width: '210px',
                height: '210px',
                borderRadius: '50%',
                border: '5px solid #efbc4b',
                margin: '0 auto 24px auto',
                overflow: 'hidden',
                backgroundColor: '#151515',
                backgroundImage: user.avatar ? `url("${user.avatar}")` : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center center',
                backgroundRepeat: 'no-repeat',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: user.avatar ? '0' : '0 14px',
                boxSizing: 'border-box',
                textAlign: 'center',
                boxShadow: '0 0 40px rgba(239,188,75,0.35)',
              }}
            >
              {!user.avatar && (
                <span
                  style={{
                    fontFamily: "'Barlow Condensed', Arial, sans-serif",
                    fontSize: exportFallbackFont,
                    fontWeight: 800,
                    color: '#efbc4b',
                    lineHeight: 1.1,
                    letterSpacing: '0.06em',
                    wordBreak: 'break-word',
                  }}
                >
                  {nickText}
                </span>
              )}
            </div>

            <div
              style={{
                fontFamily: "'Barlow Condensed', Arial, sans-serif",
                fontSize: '54px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: '#ffffff',
                lineHeight: 1.05,
                textTransform: 'uppercase',
              }}
            >
              {user.nick}
            </div>

            {user.name && (
              <div
                style={{
                  fontSize: '20px',
                  fontWeight: 500,
                  color: '#cccccc',
                  marginTop: '8px',
                }}
              >
                {user.name}
              </div>
            )}

            <div style={{ marginTop: '14px' }}>
              {roles.map((r, i) => (
                <span
                  key={i}
                  style={{
                    display: 'inline-block',
                    backgroundColor: '#efbc4b',
                    color: '#000000',
                    fontFamily: "'Barlow Condensed', Arial, sans-serif",
                    fontSize: '14px',
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    padding: '4px 14px',
                    borderRadius: '999px',
                    margin: '0 4px',
                    textTransform: 'uppercase',
                  }}
                >
                  {r}
                </span>
              ))}
            </div>
          </div>

          {/* Alt KM & Motor Kutuları */}
          <div style={{ width: '100%' }}>
            <div
              style={{
                backgroundColor: '#111111',
                border: '2px solid rgba(239,188,75,0.45)',
                borderRadius: '18px',
                padding: '18px 20px',
                textAlign: 'center',
                marginBottom: '14px',
              }}
            >
              <div
                style={{
                  fontFamily: "'Barlow Condensed', Arial, sans-serif",
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '0.18em',
                  color: '#888888',
                }}
              >
                TOPLAM SÜRÜŞ MESAFESİ
              </div>
              <div
                style={{
                  fontFamily: "'Barlow Condensed', Arial, sans-serif",
                  fontSize: '52px',
                  fontWeight: 800,
                  color: '#efbc4b',
                  lineHeight: 1.1,
                  marginTop: '4px',
                }}
              >
                {kmFormatted}{' '}
                <span style={{ fontSize: '26px', color: '#ffffff' }}>KM</span>
              </div>
            </div>

            <div
              style={{
                backgroundColor: '#111111',
                border: '1.5px solid #2a2a2a',
                borderRadius: '16px',
                padding: '14px 20px',
                textAlign: 'center',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  fontFamily: "'Barlow Condensed', Arial, sans-serif",
                  fontSize: '11px',
                  fontWeight: 700,
                  letterSpacing: '0.18em',
                  color: '#777777',
                }}
              >
                MOTOSİKLET
              </div>
              <div
                style={{
                  fontFamily: "'Barlow Condensed', Arial, sans-serif",
                  fontSize: '24px',
                  fontWeight: 800,
                  color: '#ffffff',
                  letterSpacing: '0.06em',
                  marginTop: '3px',
                }}
              >
                {bikeText}
              </div>
            </div>

            <div
              style={{
                textAlign: 'center',
                fontFamily: "'Barlow Condensed', Arial, sans-serif",
                fontSize: '13px',
                fontWeight: 700,
                letterSpacing: '0.32em',
                color: '#555555',
              }}
            >
              BİRİMİZ HEPİMİZ • MALATYA
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
