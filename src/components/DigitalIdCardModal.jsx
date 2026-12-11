import React, { useEffect, useRef, useState } from 'react';
import { X, Download, Share2, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const STORY_W = 1080;
const STORY_H = 1920;

function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src, allowAnonymous = true) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    if (allowAnonymous && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawSpacedText(ctx, text, centerX, centerY, letterSpacing = 0) {
  const str = String(text || '');
  if (!letterSpacing) {
    ctx.fillText(str, centerX, centerY);
    return;
  }
  const chars = Array.from(str);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + letterSpacing * Math.max(0, chars.length - 1);
  let x = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, x, centerY);
    x += widths[idx] + letterSpacing;
  });
  ctx.textAlign = 'center';
}

function fitFontSize(ctx, text, maxWidth, startSize, minSize, fontWeight, fontFamily) {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${fontWeight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

async function renderStoryCanvas(user) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const ctx = canvas.getContext('2d');

  // 1. Zemin (Tam 1080x1920 koyu obsidian + altın/kırmızı radial parlama)
  ctx.fillStyle = '#070707';
  ctx.fillRect(0, 0, STORY_W, STORY_H);

  const glow = ctx.createRadialGradient(540, 620, 40, 540, 620, 700);
  glow.addColorStop(0, 'rgba(239, 188, 75, 0.24)');
  glow.addColorStop(0.45, 'rgba(228, 6, 21, 0.08)');
  glow.addColorStop(1, 'rgba(7, 7, 7, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, STORY_W, STORY_H);

  // 2. Dış Altın Çerçeve (Instagram 9:16 ekranına tam orantılı oturan simetrik çerçeve)
  const frameX = 44;
  const frameY = 54;
  const frameW = STORY_W - frameX * 2;
  const frameH = STORY_H - frameY * 2;

  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 48);
  ctx.clip();

  // Üst altın → şampanya → kırmızı şerit
  const topBar = ctx.createLinearGradient(frameX, frameY, frameX + frameW, frameY);
  topBar.addColorStop(0, '#efbc4b');
  topBar.addColorStop(0.55, '#ffe08a');
  topBar.addColorStop(1, '#e40615');
  ctx.fillStyle = topBar;
  ctx.fillRect(frameX, frameY, frameW, 14);
  ctx.restore();

  // Ana altın dış çizgi
  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 48);
  ctx.strokeStyle = '#efbc4b';
  ctx.lineWidth = 6;
  ctx.stroke();

  // İnce iç dekoratif çizgi
  drawRoundedRect(ctx, frameX + 18, frameY + 18, frameW - 36, frameH - 36, 36);
  ctx.strokeStyle = 'rgba(239, 188, 75, 0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // 3. Üst Kulüp Logosu + Antet
  const logoImg = await loadImage('/logo-malatya.png', true);
  if (logoImg) {
    const maxLogo = 176;
    const ratio = Math.min(maxLogo / logoImg.width, maxLogo / logoImg.height);
    const lw = logoImg.width * ratio;
    const lh = logoImg.height * ratio;
    ctx.save();
    ctx.shadowColor = 'rgba(239, 188, 75, 0.35)';
    ctx.shadowBlur = 28;
    ctx.drawImage(logoImg, (STORY_W - lw) / 2, 130 + (maxLogo - lh) / 2, lw, lh);
    ctx.restore();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#efbc4b';
  ctx.font = `800 50px 'Barlow Condensed', Arial, sans-serif`;
  drawSpacedText(ctx, 'TRCC MALATYA', 540, 358, 9);

  ctx.fillStyle = '#8b8b8b';
  ctx.font = `700 23px 'Barlow Condensed', Arial, sans-serif`;
  drawSpacedText(ctx, 'TURK RIDERS CHOPPER CLUB', 540, 408, 7);

  // 4. Orta Büyük Dairesel Profil Fotoğrafı (bozulmadan center-crop) veya Tam Nickname
  const avatarCx = 540;
  const avatarCy = 680;
  const avatarR = 196;

  // Dış halka (altın-kırmızı gradient)
  ctx.save();
  ctx.shadowColor = 'rgba(239, 188, 75, 0.38)';
  ctx.shadowBlur = 42;
  const ringGrad = ctx.createLinearGradient(
    avatarCx - avatarR,
    avatarCy + avatarR,
    avatarCx + avatarR,
    avatarCy - avatarR
  );
  ringGrad.addColorStop(0, '#efbc4b');
  ringGrad.addColorStop(0.5, '#fff0be');
  ringGrad.addColorStop(1, '#e40615');
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR + 12, 0, Math.PI * 2);
  ctx.fillStyle = ringGrad;
  ctx.fill();
  ctx.restore();

  // Siyah iç ayırıcı halka
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR + 3, 0, Math.PI * 2);
  ctx.fillStyle = '#070707';
  ctx.fill();

  const nickText = (user.nick || 'ÜYE').toString().trim().toUpperCase();
  let avatarImg = null;
  if (user.avatar) {
    avatarImg = await loadImage(user.avatar, true);
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarCx, avatarCy, avatarR - 3, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#141414';
  ctx.fillRect(avatarCx - avatarR, avatarCy - avatarR, avatarR * 2, avatarR * 2);

  if (avatarImg && avatarImg.width > 0 && avatarImg.height > 0) {
    const diameter = (avatarR - 3) * 2;
    const scale = Math.max(diameter / avatarImg.width, diameter / avatarImg.height);
    const drawW = avatarImg.width * scale;
    const drawH = avatarImg.height * scale;
    ctx.drawImage(avatarImg, avatarCx - drawW / 2, avatarCy - drawH / 2, drawW, drawH);
  } else {
    const fallbackSize = fitFontSize(ctx, nickText, (avatarR - 24) * 2, 76, 30, '800', `'Barlow Condensed', Arial, sans-serif`);
    ctx.fillStyle = '#efbc4b';
    ctx.font = `800 ${fallbackSize}px 'Barlow Condensed', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nickText, avatarCx, avatarCy + 2);
  }
  ctx.restore();

  // 5. Nickname, Ad Soyad ve Rol Rozetleri (Tam ortalı, kayma sıfır)
  const nickFontSize = fitFontSize(ctx, nickText, 880, 96, 52, '800', `'Barlow Condensed', Arial, sans-serif`);
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${nickFontSize}px 'Barlow Condensed', Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(nickText, 540, 968);
  ctx.restore();

  if (user.name) {
    const nameStr = String(user.name).trim();
    const nameSize = fitFontSize(ctx, nameStr, 840, 36, 24, '600', `'Barlow', Arial, sans-serif`);
    ctx.fillStyle = '#c8c8c8';
    ctx.font = `600 ${nameSize}px 'Barlow', Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(nameStr, 540, 1044);
  }

  // Rol rozetleri (YTR, Başkan, AR-GE vb.)
  const roles = (user.role || 'YTR')
    .split(',')
    .map((r) => r.trim().toUpperCase())
    .filter(Boolean);

  const pillY = user.name ? 1126 : 1074;
  const pillH = 56;
  const pillPadX = 34;
  const pillGap = 16;
  ctx.font = `800 27px 'Barlow Condensed', Arial, sans-serif`;

  const pillMetrics = roles.map((roleLabel) => ({
    label: roleLabel,
    w: Math.max(110, ctx.measureText(roleLabel).width + pillPadX * 2),
  }));
  const totalPillsW =
    pillMetrics.reduce((sum, p) => sum + p.w, 0) + pillGap * Math.max(0, pillMetrics.length - 1);

  let curPillX = 540 - totalPillsW / 2;
  pillMetrics.forEach((p) => {
    ctx.save();
    drawRoundedRect(ctx, curPillX, pillY - pillH / 2, p.w, pillH, pillH / 2);
    ctx.fillStyle = '#efbc4b';
    ctx.fill();
    ctx.fillStyle = '#070707';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.label, curPillX + p.w / 2, pillY + 2);
    ctx.restore();
    curPillX += p.w + pillGap;
  });

  // 6. KM Kutusu (Tam ortalı, büyük altın rakam + beyaz KM)
  const cardX = 112;
  const cardW = STORY_W - cardX * 2;
  const kmBoxY = 1222;
  const kmBoxH = 228;

  ctx.save();
  drawRoundedRect(ctx, cardX, kmBoxY, cardW, kmBoxH, 32);
  ctx.fillStyle = '#111111';
  ctx.fill();
  ctx.strokeStyle = 'rgba(239, 188, 75, 0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#999999';
  ctx.font = `700 24px 'Barlow Condensed', Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawSpacedText(ctx, 'TOPLAM YOL', 540, kmBoxY + 56, 6);

  const kmNum = Number(user.totalKm || 0).toLocaleString('tr-TR');
  const kmUnit = 'KM';
  ctx.font = `800 92px 'Barlow Condensed', Arial, sans-serif`;
  const numW = ctx.measureText(kmNum).width;
  ctx.font = `800 44px 'Barlow Condensed', Arial, sans-serif`;
  const unitW = ctx.measureText(kmUnit).width;
  const gap = 18;
  const startKmX = 540 - (numW + gap + unitW) / 2;
  const kmTextY = kmBoxY + 148;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(239, 188, 75, 0.35)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#efbc4b';
  ctx.font = `800 92px 'Barlow Condensed', Arial, sans-serif`;
  ctx.fillText(kmNum, startKmX, kmTextY + 28);

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e5e5e5';
  ctx.font = `800 44px 'Barlow Condensed', Arial, sans-serif`;
  ctx.fillText(kmUnit, startKmX + numW + gap, kmTextY + 26);
  ctx.restore();

  // 7. Motosiklet Kutusu
  const bikeBoxY = 1482;
  const bikeBoxH = 128;
  const bikeText = user.bike?.brand
    ? `${user.bike.brand} ${user.bike.model || ''}`.trim().toUpperCase()
    : 'TRCC MALATYA SÜRÜCÜSÜ';

  ctx.save();
  drawRoundedRect(ctx, cardX, bikeBoxY, cardW, bikeBoxH, 28);
  ctx.fillStyle = '#111111';
  ctx.fill();
  ctx.strokeStyle = '#292929';
  ctx.lineWidth = 3;
  ctx.stroke();

  const bikeFontSize = fitFontSize(ctx, bikeText, cardW - 90, 38, 22, '800', `'Barlow Condensed', Arial, sans-serif`);
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${bikeFontSize}px 'Barlow Condensed', Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(bikeText, 540, bikeBoxY + bikeBoxH / 2 + 2);
  ctx.restore();

  // 8. Alt Ayırıcı Çizgi & Kulüp Sloganı
  ctx.save();
  const divGrad = ctx.createLinearGradient(300, 1682, 780, 1682);
  divGrad.addColorStop(0, 'rgba(239, 188, 75, 0)');
  divGrad.addColorStop(0.5, 'rgba(239, 188, 75, 0.5)');
  divGrad.addColorStop(1, 'rgba(239, 188, 75, 0)');
  ctx.fillStyle = divGrad;
  ctx.fillRect(300, 1682, 480, 2);

  ctx.fillStyle = '#777777';
  ctx.font = `700 24px 'Barlow Condensed', Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawSpacedText(ctx, 'BİRİMİZ HEPİMİZ  •  MALATYA', 540, 1742, 7);
  ctx.restore();

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Görsel oluşturulamadı.'))),
      'image/jpeg',
      0.95
    );
  });

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  return { blob, dataUrl };
}

export default function DigitalIdCardModal({ user, onClose }) {
  const [previewUrl, setPreviewUrl] = useState(null);
  const [rendering, setRendering] = useState(true);
  const [actionBusy, setActionBusy] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const blobRef = useRef(null);

  useEffect(() => {
    if (!user) return undefined;
    let cancelled = false;
    setRendering(true);
    setSavedNotice('');
    blobRef.current = null;

    renderStoryCanvas(user)
      .then(({ blob, dataUrl }) => {
        if (cancelled) return;
        blobRef.current = blob;
        setPreviewUrl(dataUrl);
      })
      .catch((err) => {
        if (!cancelled) {
          console.error('Story kartı çizim hatası:', err);
          toast.error('Story kartı hazırlanırken hata oluştu.');
        }
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!user) return null;

  const getFileName = () => `TRCC_Story_${(user.nick || 'Uye').replace(/\s+/g, '_')}.jpg`;

  const ensureBlob = async () => {
    if (blobRef.current) return blobRef.current;
    const { blob, dataUrl } = await renderStoryCanvas(user);
    blobRef.current = blob;
    setPreviewUrl(dataUrl);
    return blob;
  };

  const triggerBlobDownload = (blob, fileName) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
    }, 2000);
  };

  const handleDownloadStory = async () => {
    if (actionBusy || rendering) return;
    setActionBusy(true);
    try {
      const blob = await ensureBlob();
      const fileName = getFileName();
      const isIOS =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

      if (isIOS && navigator.share && navigator.canShare) {
        const file = new File([blob], fileName, { type: 'image/jpeg' });
        if (navigator.canShare({ files: [file] })) {
          toast('Açılan menüden "Görüntüyü Kaydet" seçeneğine basarak galerinize kaydedebilirsiniz.', {
            icon: '📸',
            duration: 4500,
          });
          await navigator.share({
            files: [file],
            title: `TRCC Malatya • ${user.nick}`,
          });
          setSavedNotice('Galeriye kaydetme menüsü tamamlandı!');
          toast.success('Fotoğraf galerinize kaydedildi!');
          return;
        }
      }

      triggerBlobDownload(blob, fileName);
      setSavedNotice('Fotoğraf indirildi ve galerinize / İndirilenler klasörüne yüklendi!');
      toast.success('Fotoğraf indirildi, galerinize yüklendi!', { duration: 4000 });
    } catch (err) {
      if (err?.name !== 'AbortError') {
        toast.error('İndirme başarısız: ' + (err.message || 'Hata'));
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleShareStory = async () => {
    if (actionBusy || rendering) return;
    setActionBusy(true);
    try {
      const blob = await ensureBlob();
      const fileName = getFileName();
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `TRCC Malatya • ${user.nick}`,
        });
      } else {
        triggerBlobDownload(blob, fileName);
        setSavedNotice('Fotoğraf indirildi ve galerinize yüklendi!');
        toast.success('Fotoğraf indirildi, galerinize yüklendi!');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        toast.error('Paylaşım başarısız: ' + (err.message || 'Hata'));
      }
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div
      className="modal-overlay !items-center !justify-center !p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] overflow-y-auto"
      onClick={onClose}
      style={{ zIndex: 9999 }}
    >
      <div
        className="w-full max-w-[360px] mx-auto fade-in flex flex-col items-center my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Kapat Barı — Çentikli telefonlarda daima görünür, yüksek kontrastlı */}
        <div className="w-full flex items-center justify-between mb-2 px-1">
          <span className="font-stencil text-[#efbc4b] text-xs tracking-widest">
            INSTAGRAM STORY KARTI (9:16 HD)
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="px-3 py-1.5 rounded-full bg-[#e40615] hover:bg-[#ff1a2a] text-white font-stencil text-xs flex items-center gap-1 shadow-[0_0_14px_rgba(228,6,21,0.45)] cursor-pointer active:scale-95 transition-transform"
          >
            <X size={14} /> Kapat
          </button>
        </div>

        {/* 1080×1920 Gerçek Canvas Çıktısının Birebir Önizlemesi */}
        <div
          className="w-full relative rounded-2xl overflow-hidden bg-[#070707] shadow-[0_25px_70px_rgba(0,0,0,0.95)] flex items-center justify-center border border-[#222]"
          style={{ aspectRatio: '9 / 16', maxHeight: '62dvh' }}
        >
          {rendering || !previewUrl ? (
            <div className="text-center space-y-2 p-6">
              <div className="w-8 h-8 border-2 border-[#efbc4b] border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="font-stencil text-xs text-[#888] tracking-widest">
                STORY KARTI HAZIRLANIYOR...
              </div>
            </div>
          ) : (
            <img
              src={previewUrl}
              alt={`TRCC Story - ${user.nick}`}
              className="w-full h-full object-contain select-none"
            />
          )}
        </div>

        {/* İndirildi / Galeriye Yüklendi Bildirim Bandı */}
        {savedNotice && (
          <div className="w-full mt-2 px-3 py-2 rounded-xl bg-[#16a34a22] border border-[#16a34a55] text-[#4ade80] text-xs font-medium flex items-center justify-center gap-2 text-center">
            <CheckCircle2 size={14} className="flex-shrink-0" />
            <span>{savedNotice}</span>
          </div>
        )}

        {/* Alt İndir / Paylaş Butonları */}
        <div className="w-full flex gap-2 mt-3">
          <button
            onClick={handleDownloadStory}
            disabled={actionBusy || rendering}
            className="btn-gold flex-1"
          >
            <Download size={15} />
            {actionBusy ? 'Hazırlanıyor...' : 'Fotoğrafı İndir'}
          </button>
          <button
            onClick={handleShareStory}
            disabled={actionBusy || rendering}
            className="btn-outline border-[#efbc4b55] text-[#efbc4b] hover:bg-[#efbc4b] hover:text-black px-4"
            title="Instagram Story / Paylaş"
          >
            <Share2 size={15} /> Paylaş
          </button>
        </div>
      </div>
    </div>
  );
}
