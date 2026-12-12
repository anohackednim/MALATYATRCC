import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';

export default function LiveNotificationToast({ t, title, body, isSos = false, onOpen }) {
  const startRef = useRef(null);
  const movedRef = useRef(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const dismiss = () => toast.dismiss(t.id);

  const handleTouchStart = (e) => {
    const touch = e.touches[0];
    if (!touch) return;
    startRef.current = { x: touch.clientX, y: touch.clientY };
    movedRef.current = false;
    setDragging(true);
  };

  const handleTouchMove = (e) => {
    if (!startRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = touch.clientX - startRef.current.x;
    const dy = touch.clientY - startRef.current.y;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) movedRef.current = true;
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

  const handleCardClick = () => {
    if (movedRef.current) return;
    dismiss();
    if (onOpen) onOpen();
  };

  const dragDistance = Math.max(Math.abs(offset.x), offset.y < 0 ? Math.abs(offset.y) * 1.4 : 0);
  const opacity = t.visible ? Math.max(0.15, 1 - dragDistance / 160) : 0;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      onClick={handleCardClick}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        opacity,
        transition: dragging ? 'none' : 'transform 220ms ease, opacity 220ms ease',
        touchAction: 'none',
      }}
      className={`w-[calc(100vw-24px)] max-w-[380px] backdrop-blur-md text-white rounded-2xl px-4 pt-3 pb-2 relative select-none pointer-events-auto cursor-pointer ${
        isSos
          ? 'bg-[#1f0709]/95 border-2 border-[#e40615] shadow-[0_14px_45px_rgba(228,6,21,0.65)]'
          : 'bg-[#111111]/95 border border-[#efbc4b] shadow-[0_14px_38px_rgba(0,0,0,0.9)]'
      }`}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          dismiss();
        }}
        aria-label="Bildirimi kapat"
        className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#1e1e1e] text-[#888] hover:text-white flex items-center justify-center cursor-pointer"
      >
        <X size={13} />
      </button>

      <div className="pr-6 text-center">
        <div className={`text-[13px] font-semibold leading-snug ${isSos ? 'text-[#f87171]' : 'text-[#efbc4b]'}`}>
          {title}
        </div>
        {body && (
          <div className="text-[12px] text-[#e5e5e5] mt-1 leading-relaxed whitespace-pre-line">
            {body}
          </div>
        )}
        {isSos && (
          <div className="mt-1.5 text-[10px] font-stencil text-[#efbc4b] tracking-wider">
            ▶ KONUM &amp; ARAMA İÇİN DOKUN
          </div>
        )}
      </div>

      {/* Yukarı / yana kaydır ipucu çubuğu */}
      <div className="mt-2 flex justify-center">
        <span className={`w-9 h-1 rounded-full ${isSos ? 'bg-[#e40615]/60' : 'bg-[#333]'}`} />
      </div>
    </div>
  );
}
