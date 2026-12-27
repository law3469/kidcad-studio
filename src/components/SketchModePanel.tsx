import React, { useEffect, useRef, useState } from 'react';
import {
  Brush,
  Circle,
  Crown,
  Eraser,
  Heart,
  KeyRound,
  PawPrint,
  Square,
  Star,
  Trash2,
  Type,
  Zap,
} from 'lucide-react';
import { useKidCadStore, genId } from '../store/useKidCadStore';
import { StampType } from '../types/scene';
import { ColorPaletteBar } from './ColorPaletteBar';
import { sfx } from '../utils/sound';

type DrawTool = 'brush' | 'eraser' | StampType;

const STAMPS: { id: StampType; label: string; icon: React.ReactNode }[] = [
  { id: 'star', label: 'Star', icon: <Star className="h-5 w-5" /> },
  { id: 'heart', label: 'Heart', icon: <Heart className="h-5 w-5" /> },
  { id: 'crown', label: 'Crown', icon: <Crown className="h-5 w-5" /> },
  { id: 'bolt', label: 'Bolt', icon: <Zap className="h-5 w-5" /> },
  { id: 'paw', label: 'Paw', icon: <PawPrint className="h-5 w-5" /> },
  { id: 'circle', label: 'Circle', icon: <Circle className="h-5 w-5" /> },
  { id: 'square', label: 'Square', icon: <Square className="h-5 w-5" /> },
];

function drawStampOnCanvas(
  ctx: CanvasRenderingContext2D,
  type: StampType,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  const r = size / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (type === 'star') {
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.45;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (type === 'circle') {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'square') {
    const s = r * 0.85;
    ctx.roundRect(-s, -s, s * 2, s * 2, s * 0.22);
    ctx.fill();
  } else if (type === 'heart') {
    const k = r / 12;
    ctx.moveTo(0, 10 * k);
    ctx.bezierCurveTo(-14 * k, 1 * k, -15 * k, -11 * k, -6 * k, -11 * k);
    ctx.bezierCurveTo(-2 * k, -11 * k, 0, -7 * k, 0, -5 * k);
    ctx.bezierCurveTo(0, -7 * k, 2 * k, -11 * k, 6 * k, -11 * k);
    ctx.bezierCurveTo(15 * k, -11 * k, 14 * k, 1 * k, 0, 10 * k);
    ctx.fill();
  } else if (type === 'crown') {
    ctx.moveTo(-r * 0.9, r * 0.55);
    ctx.lineTo(-r * 0.95, -r * 0.55);
    ctx.lineTo(-r * 0.4, -r * 0.05);
    ctx.lineTo(0, -r * 0.72);
    ctx.lineTo(r * 0.4, -r * 0.05);
    ctx.lineTo(r * 0.95, -r * 0.55);
    ctx.lineTo(r * 0.9, r * 0.55);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'bolt') {
    ctx.moveTo(r * 0.15, -r * 0.95);
    ctx.lineTo(-r * 0.65, -r * 0.05);
    ctx.lineTo(-r * 0.05, -r * 0.05);
    ctx.lineTo(-r * 0.25, r * 0.95);
    ctx.lineTo(r * 0.65, -r * 0.1);
    ctx.lineTo(r * 0.05, -r * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'paw') {
    ctx.ellipse(0, r * 0.28, r * 0.52, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    [
      [-r * 0.58, -r * 0.22, r * 0.2],
      [-r * 0.22, -r * 0.52, r * 0.22],
      [r * 0.22, -r * 0.52, r * 0.22],
      [r * 0.58, -r * 0.22, r * 0.2],
    ].forEach(([tx, ty, tr]) => {
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

export const SketchModePanel: React.FC = () => {
  const sketch = useKidCadStore((s) => s.sketch);
  const updateSketch = useKidCadStore((s) => s.updateSketch);
  const activeColor = useKidCadStore((s) => s.activeColor);
  const canUseColor = useKidCadStore((s) => s.canUseColor);
  const soundEnabled = useKidCadStore((s) => s.soundEnabled);
  const showToast = useKidCadStore((s) => s.showToast);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [tool, setTool] = useState<DrawTool>('star');
  const [isDrawing, setIsDrawing] = useState(false);
  const [draftPoints, setDraftPoints] = useState<{ x: number; y: number }[]>([]);

  // Repaint 2D canvas whenever sketch changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = sketch.canvasSize;
    ctx.clearRect(0, 0, size, size);

    // Base Plate preview
    ctx.fillStyle = sketch.baseColor;
    ctx.beginPath();
    ctx.roundRect(4, 4, size - 8, size - 8, 28);
    ctx.fill();

    // Stamps
    for (const st of sketch.stamps) {
      drawStampOnCanvas(ctx, st.type, st.x, st.y, st.size, st.color);
    }

    // Strokes
    for (const stroke of sketch.strokes) {
      if (stroke.isEraser || stroke.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      stroke.points.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Live draft stroke
    if (draftPoints.length > 1 && tool === 'brush') {
      ctx.save();
      ctx.strokeStyle = activeColor;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      draftPoints.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // Name text preview near bottom
    if (sketch.text.trim()) {
      ctx.save();
      ctx.fillStyle = sketch.textColor;
      ctx.font = 'bold 34px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sketch.text.toUpperCase().slice(0, 12), size / 2, size * 0.78);
      ctx.restore();
    }
  }, [sketch, draftPoints, tool, activeColor]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = sketch.canvasSize / rect.width;
    const scaleY = sketch.canvasSize / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);

    if (tool === 'eraser') {
      // Remove nearest stamp or stroke
      const hitStampIdx = [...sketch.stamps].reverse().findIndex((st) => {
        const d = Math.hypot(st.x - pt.x, st.y - pt.y);
        return d < st.size * 0.65;
      });
      if (hitStampIdx >= 0) {
        const realIdx = sketch.stamps.length - 1 - hitStampIdx;
        if (soundEnabled) sfx.erase();
        updateSketch({ stamps: sketch.stamps.filter((_, i) => i !== realIdx) });
        return;
      }
      const nextStrokes = sketch.strokes.filter(
        (sk) => !sk.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < 18)
      );
      if (nextStrokes.length !== sketch.strokes.length) {
        if (soundEnabled) sfx.erase();
        updateSketch({ strokes: nextStrokes });
      }
      return;
    }

    if (tool === 'brush') {
      if (!canUseColor(activeColor)) {
        showToast('Nozzle limit reached! Raise nozzle count to draw in another color.');
        return;
      }
      setIsDrawing(true);
      setDraftPoints([pt]);
      return;
    }

    // Stamp tool
    if (!canUseColor(activeColor)) {
      showToast('Nozzle limit reached! Raise nozzle count to stamp in another color.');
      return;
    }
    if (soundEnabled) sfx.pop();
    updateSketch({
      stamps: [
        ...sketch.stamps,
        {
          id: genId('stamp'),
          type: tool,
          x: pt.x,
          y: pt.y,
          size: 72,
          color: activeColor,
        },
      ],
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || tool !== 'brush') return;
    const pt = getCanvasPoint(e);
    setDraftPoints((prev) => {
      const last = prev[prev.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 6) return prev;
      return [...prev, pt];
    });
  };

  const handlePointerUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (draftPoints.length >= 2) {
      if (soundEnabled) sfx.snap();
      updateSketch({
        strokes: [
          ...sketch.strokes,
          {
            id: genId('stroke'),
            points: draftPoints,
            width: 14,
            color: activeColor,
          },
        ],
      });
    }
    setDraftPoints([]);
  };

  const handleClearCanvas = () => {
    if (soundEnabled) sfx.erase();
    updateSketch({ strokes: [], stamps: [], text: '' });
  };

  return (
    <div className="nice-scroll flex h-full w-full flex-col gap-4 overflow-y-auto bg-white/95 p-4 shadow-lg">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Sketch & Stamp</h2>
        <p className="text-xs font-bold text-slate-500">
          Draw or stamp on the pad — watch it pop into 3D!
        </p>
      </div>

      {/* 2D Drawing Canvas */}
      <div className="relative mx-auto w-full max-w-[300px] overflow-hidden rounded-3xl border-4 border-slate-200 bg-slate-100 shadow-inner">
        {sketch.hasKeychainLoop && (
          <div className="pointer-events-none flex justify-center -mb-3 pt-1">
            <div
              className="h-6 w-6 rounded-full border-4"
              style={{ borderColor: sketch.baseColor }}
            />
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={sketch.canvasSize}
          height={sketch.canvasSize}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="aspect-square w-full touch-none cursor-crosshair block"
        />
      </div>

      {/* Brush / Eraser / Stamps */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Tools & Stamps
          </span>
          <button
            type="button"
            onClick={handleClearCanvas}
            className="flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-xs font-bold text-rose-600 hover:bg-rose-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Pad
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setTool('brush')}
            className={`toy-btn flex h-11 items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold ${
              tool === 'brush'
                ? 'bg-[#2B7DE9] text-white shadow-toy'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Brush className="h-4 w-4" />
            Brush
          </button>
          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`toy-btn flex h-11 items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold ${
              tool === 'eraser'
                ? 'bg-rose-500 text-white shadow-toy'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Eraser className="h-4 w-4" />
            Erase
          </button>
          <button
            type="button"
            onClick={() => updateSketch({ baseColor: activeColor })}
            disabled={!canUseColor(activeColor)}
            title="Paint base plate with selected filament color"
            className="toy-btn flex h-11 items-center justify-center gap-1 rounded-2xl bg-slate-100 text-xs font-extrabold text-slate-700 hover:bg-slate-200 disabled:opacity-40"
          >
            <span
              className="h-3.5 w-3.5 rounded-full border border-slate-400"
              style={{ backgroundColor: sketch.baseColor }}
            />
            Base
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {STAMPS.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setTool(st.id)}
              title={st.label}
              className={`toy-btn flex h-12 flex-col items-center justify-center rounded-2xl text-[10px] font-extrabold ${
                tool === st.id
                  ? 'bg-[#F77F00] text-white shadow-toy'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {st.icon}
              <span>{st.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Filament Color Palette */}
      <ColorPaletteBar compact />

      {/* Name / Text Input */}
      <div className="flex flex-col gap-1.5">
        <label className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-slate-500">
          <span className="flex items-center gap-1">
            <Type className="h-3.5 w-3.5" /> Name / Text
          </span>
          <button
            type="button"
            onClick={() => updateSketch({ textColor: activeColor })}
            className="text-[11px] font-bold text-sky-600 hover:underline"
          >
            Use active color
          </button>
        </label>
        <input
          type="text"
          maxLength={12}
          value={sketch.text}
          onChange={(e) => updateSketch({ text: e.target.value }, true)}
          placeholder="Type your name..."
          className="h-11 rounded-2xl border-2 border-slate-200 bg-slate-50 px-3 font-display text-base font-bold uppercase tracking-wider text-slate-800 outline-none focus:border-sky-400"
        />
      </div>

      {/* Height Sliders */}
      <div className="flex flex-col gap-3 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-extrabold text-slate-700">
            <span>Base Plate Height</span>
            <span className="text-sky-700">{sketch.baseHeight} mm</span>
          </div>
          <input
            type="range"
            min={2}
            max={6}
            step={0.5}
            value={sketch.baseHeight}
            onChange={(e) => updateSketch({ baseHeight: Number(e.target.value) }, true)}
            className="kid-slider w-full"
          />
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-xs font-extrabold text-slate-700">
            <span>Raised Art Height</span>
            <span className="text-sky-700">{sketch.artHeight} mm</span>
          </div>
          <input
            type="range"
            min={2}
            max={8}
            step={0.5}
            value={sketch.artHeight}
            onChange={(e) => updateSketch({ artHeight: Number(e.target.value) }, true)}
            className="kid-slider w-full"
          />
        </div>
      </div>

      {/* Keychain Loop Toggle */}
      <button
        type="button"
        onClick={() => updateSketch({ hasKeychainLoop: !sketch.hasKeychainLoop })}
        className={`toy-btn flex h-12 items-center justify-between rounded-2xl px-4 text-sm font-extrabold shadow-toy ${
          sketch.hasKeychainLoop
            ? 'bg-emerald-500 text-white'
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
        }`}
      >
        <span className="flex items-center gap-2">
          <KeyRound className="h-5 w-5" />
          Keychain Loop
        </span>
        <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs">
          {sketch.hasKeychainLoop ? 'ON' : 'OFF'}
        </span>
      </button>
    </div>
  );
};
