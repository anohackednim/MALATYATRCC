import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';

export default function LiveNotificationToast({ t, title, body }) {
  const startRef = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const dismiss = () => toast.dismiss(t.id);

  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    startRef.current = { x: touch.clientX, y: touch.clientY };
    setDragging(true);
  };

  const handleTouchMove = (e) => {
    if (!startRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - startRef.current.x;
    const dy = touch.clientY - startRef.current.y;
    // Yukarı veya sağa-sola kaydırmaya izin ver (aşağı sürüklemeyi hafif dirençle sınırla)
    const clampedY = dy < 0 ? dy : Math.min(dy * 0.25, 18);
    setOffset({ x: dx, y: clampedY });
  };

  const handleTouchEnd = () => {
    if (!startRef.current) return;
    const { x, y } = offset;
    startRef.current = null;
    setDragging(false);
    if (y < -28 || Math.abs(x) > 55) {
      dismiss();
    } else {
      setOffset({ x: 0, y: 0 });
    }
  };

  const dragDistance = Math.max(Math.abs(offset.x), offset.y < 0 ? Math.abs(offset.y) * 1.4 : 0);
  const opacity = t.visible ? Math.max(0.15, 1 - dragDistance / 160) : 0;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        opacity,
        transition: dragging ? 'none' : 'transform 220ms ease, opacity 220ms ease',
        touchAction: 'none',
      }}
      className="w-[calc(100vw-24px)] max-w-[380px] bg-[#111111]/95 backdrop-blur-md text-white border border-[#efbc4b] rounded-2xl shadow-[0_14px_38px_rgba(0,0,0,0.9)] px-4 pt-3 pb-2 relative select-none pointer-events-auto"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label="Bildirimi kapat"
        className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#1e1e1e] text-[#888] hover:text-white flex items-center justify-center cursor-pointer"
      >
        <X size={13} />
      </button>

      <div className="pr-6 text-center">
        <div className="text-[13px] font-semibold text-[#efbc4b] leading-snug">
          {title}
        </div>
        {body && (
          <div className="text-[12px] text-[#e5e5e5] mt-1 leading-relaxed whitespace-pre-line">
            {body}
          </div>
        )}
      </div>

      {/* Yukarı / yana kaydır ipucu çubuğu */}
      <div className="mt-2 flex justify-center">
        <span className="w-9 h-1 rounded-full bg-[#333]" />
      </div>
    </div>
  );
}
