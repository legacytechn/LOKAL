"use client";

import { useEffect, useRef, useState } from "react";

const VIEW = 288;
const OUT = 512;

export default function PhotoCropper({ file, onCancel, onConfirm }: { file: File; onCancel: () => void; onConfirm: (blob: Blob) => void }) {
  const [url, setUrl] = useState("");
  const imgRef = useRef<HTMLImageElement>(null);
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ sx: number; sy: number; px: number; py: number } | null>(null);

  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const base = nat ? Math.max(VIEW / nat.w, VIEW / nat.h) : 1;
  const scale = base * zoom;
  const dw = nat ? nat.w * scale : VIEW;
  const dh = nat ? nat.h * scale : VIEW;
  const clamp = (p: { x: number; y: number }) => ({
    x: Math.min(Math.max(p.x, -(dw - VIEW) / 2), (dw - VIEW) / 2),
    y: Math.min(Math.max(p.y, -(dh - VIEW) / 2), (dh - VIEW) / 2),
  });
  const cp = clamp(pos);

  function down(e: React.PointerEvent) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { sx: e.clientX, sy: e.clientY, px: cp.x, py: cp.y };
  }
  function move(e: React.PointerEvent) {
    if (!drag.current) return;
    setPos(clamp({ x: drag.current.px + e.clientX - drag.current.sx, y: drag.current.py + e.clientY - drag.current.sy }));
  }

  function confirm() {
    const img = imgRef.current;
    if (!img || !nat) return;
    const sx = ((dw - VIEW) / 2 - cp.x) / scale;
    const sy = ((dh - VIEW) / 2 - cp.y) / scale;
    const c = document.createElement("canvas");
    c.width = c.height = OUT;
    c.getContext("2d")!.drawImage(img, sx, sy, VIEW / scale, VIEW / scale, 0, 0, OUT, OUT);
    c.toBlob((b) => b && onConfirm(b), "image/jpeg", 0.88);
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 px-4">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#0b1514] p-6 text-white">
        <h2 className="text-xl font-bold">Adjust your photo</h2>
        <p className="mt-1 text-sm text-white/60">Drag to reposition, use the slider to zoom.</p>

        <div
          className="relative mx-auto mt-5 cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-black active:cursor-grabbing"
          style={{ width: VIEW, height: VIEW }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={imgRef}
            src={url || undefined}
            alt=""
            draggable={false}
            onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
            style={{ position: "absolute", maxWidth: "none", width: dw, height: dh, left: VIEW / 2 - dw / 2 + cp.x, top: VIEW / 2 - dh / 2 + cp.y }}
          />
          <div className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-[#19f5c0]" style={{ boxShadow: "0 0 0 999px rgba(4,16,15,0.7)" }} />
        </div>

        <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(+e.target.value)} className="mt-5 w-full accent-[#19f5c0]" />

        <div className="mt-5 flex gap-3">
          <button onClick={onCancel} className="h-12 flex-1 rounded-xl border border-white/15">Cancel</button>
          <button onClick={confirm} disabled={!nat} className="h-12 flex-1 rounded-xl bg-[#19f5c0] font-semibold text-black disabled:opacity-60">Use photo</button>
        </div>
      </div>
    </div>
  );
}
