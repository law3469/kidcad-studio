import React, { useEffect, useRef, useState } from 'react';
import {
  Brush,
  Circle,
  Crown,
  Eraser,
  Heart,
  KeyRound,
  PawPrint,
  Plus,
  Square,
  Star,
  Trash2,
  Type,
  Zap,
} from 'lucide-react';
import { useKidCadStore, genId } from '../store/useKidCadStore';
import { StampType } from '../types/scene';
import { sfx } from '../utils/sound';
import { EditorPageDef, PagedCardShell, SwatchRow } from './PagedCardShell';

export type SketchDrawTool = 'brush' | 'eraser' | StampType;

const STAMPS: { id: StampType; label: string; emoji: string; icon: React.ReactNode }[] = [
  { id: 'star', label: 'Star', emoji: '⭐', icon: <Star className="h-4 w-4" /> },
  { id: 'heart', label: 'Heart', emoji: '❤️', icon: <Heart className="h-4 w-4" /> },
  { id: 'crown', label: 'Crown', emoji: '👑', icon: <Crown className="h-4 w-4" /> },
  { id: 'bolt', label: 'Bolt', emoji: '⚡', icon: <Zap className="h-4 w-4" /> },
  { id: 'paw', label: 'Paw', emoji: '🐾', icon: <PawPrint className="h-4 w-4" /> },
  { id: 'circle', label: 'Circle', emoji: '●', icon: <Circle className="h-4 w-4" /> },
  { id: 'square', label: 'Square', emoji: '■', icon: <Square className="h-4 w-4" /> },
];

function isStampTool(t: SketchDrawTool): t is StampType {
  return t !== 'brush' && t !== 'eraser';
}

function drawStampOnCanvas(
  ctx: CanvasRenderingContext2D,
  type: StampType,
  cx: number,
  cy: number,
  size: number,
  color: string,
  alpha = 1
) {
  const r = size / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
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

export const SketchPadCanvas: React.FC<{ tool: SketchDrawTool }> = ({ tool }) => {
  const sketch = useKidCadStore((s) => s.sketch);
  const updateSketch = useKidCadStore((s) => s.updateSketch);
  const activeColor = useKidCadStore((s) => s.activeColor);
  const canUseColor = useKidCadStore((s) => s.canUseColor);
  const soundEnabled = useKidCadStore((s) => s.soundEnabled);
  const showToast = useKidCadStore((s) => s.showToast);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [draftPoints, setDraftPoints] = useState<{ x: number; y: number }[]>([]);
  const [draggingStampId, setDraggingStampId] = useState<string | null>(null);
  const [hoverPt, setHoverPt] = useState<{ x: number; y: number } | null>(null);

  const activeStampMeta = isStampTool(tool) ? STAMPS.find((s) => s.id === tool) : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = sketch.canvasSize;
    ctx.clearRect(0, 0, size, size);

    const shapeKind = sketch.baseShape ?? 'square';
    const traceBasePath = (pad: number) => {
      const m = pad;
      const w = size - pad * 2;
      const cx = size / 2;
      const cy = size / 2;
      ctx.beginPath();
      if (shapeKind === 'heart') {
        const k = w / 26;
        ctx.moveTo(cx, cy + 10 * k);
        ctx.bezierCurveTo(cx - 14 * k, cy + 1 * k, cx - 15 * k, cy - 11 * k, cx - 6 * k, cy - 11 * k);
        ctx.bezierCurveTo(cx - 2 * k, cy - 11 * k, cx, cy - 7 * k, cx, cy - 5 * k);
        ctx.bezierCurveTo(cx, cy - 7 * k, cx + 2 * k, cy - 11 * k, cx + 6 * k, cy - 11 * k);
        ctx.bezierCurveTo(cx + 15 * k, cy - 11 * k, cx + 14 * k, cy + 1 * k, cx, cy + 10 * k);
        ctx.closePath();
      } else if (shapeKind === 'pill') {
        const ph = w * 0.62;
        ctx.roundRect(m, cy - ph / 2, w, ph, ph / 2);
      } else if (shapeKind === 'tag') {
        const c = w * 0.18;
        ctx.moveTo(m + c, m);
        ctx.lineTo(m + w - c, m);
        ctx.lineTo(m + w, m + c);
        ctx.lineTo(m + w, m + w - c);
        ctx.lineTo(m + w - c, m + w);
        ctx.lineTo(m + c, m + w);
        ctx.lineTo(m, m + w - c);
        ctx.lineTo(m, m + c);
        ctx.closePath();
      } else if (shapeKind === 'cloud') {
        const r = w * 0.28;
        ctx.arc(cx - w * 0.21, cy, r * 0.92, Math.PI * 0.5, Math.PI * 1.5);
        ctx.arc(cx, cy - w * 0.1, r * 1.05, Math.PI, 0);
        ctx.arc(cx + w * 0.21, cy, r * 0.92, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.arc(cx, cy + w * 0.1, r * 1.05, 0, Math.PI);
        ctx.closePath();
      } else {
        ctx.roundRect(m, m, w, w, Math.max(12, 28 - pad * 0.6));
      }
    };

    ctx.fillStyle = sketch.baseColor;
    traceBasePath(4);
    ctx.fill();

    // Subtle inner guide ring matching active base shape
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    traceBasePath(14);
    ctx.stroke();
    ctx.restore();

    for (const st of sketch.stamps) {
      drawStampOnCanvas(ctx, st.type, st.x, st.y, st.size, st.color);
      if (draggingStampId === st.id) {
        ctx.save();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.size * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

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

    // Hover ghost preview for active stamp tool
    if (isStampTool(tool) && hoverPt && !draggingStampId) {
      drawStampOnCanvas(ctx, tool, hoverPt.x, hoverPt.y, 72, activeColor, 0.45);
    }

    if (sketch.text.trim()) {
      ctx.save();
      ctx.fillStyle = sketch.textColor;
      ctx.font = 'bold 34px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sketch.text.toUpperCase().slice(0, 12), size / 2, size * 0.78);
      ctx.restore();
    }
  }, [sketch, draftPoints, tool, activeColor, hoverPt, draggingStampId]);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = sketch.canvasSize / rect.width;
    const scaleY = sketch.canvasSize / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const findStampAt = (pt: { x: number; y: number }) => {
    return [...sketch.stamps].reverse().find((st) => {
      const d = Math.hypot(st.x - pt.x, st.y - pt.y);
      return d < st.size * 0.55;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    if (tool === 'eraser') {
      const hitStamp = findStampAt(pt);
      if (hitStamp) {
        if (soundEnabled) sfx.erase();
        updateSketch({ stamps: sketch.stamps.filter((st) => st.id !== hitStamp.id) });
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

    // Stamp mode: drag existing stamp if tapped directly on it, else place a new stamp!
    const existing = findStampAt(pt);
    if (existing) {
      setDraggingStampId(existing.id);
      if (soundEnabled) sfx.click();
      return;
    }

    if (!canUseColor(activeColor)) {
      showToast('Nozzle limit reached! Raise nozzle count to stamp in another color.');
      return;
    }
    if (soundEnabled) sfx.pop();
    const newStamp = {
      id: genId('stamp'),
      type: tool,
      x: pt.x,
      y: pt.y,
      size: 72,
      color: activeColor,
    };
    updateSketch({ stamps: [...sketch.stamps, newStamp] });
    setDraggingStampId(newStamp.id);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    setHoverPt(pt);

    if (draggingStampId) {
      const clampedX = Math.max(24, Math.min(sketch.canvasSize - 24, pt.x));
      const clampedY = Math.max(24, Math.min(sketch.canvasSize - 24, pt.y));
      updateSketch(
        {
          stamps: sketch.stamps.map((st) =>
            st.id === draggingStampId ? { ...st, x: clampedX, y: clampedY } : st
          ),
        },
        true
      );
      return;
    }

    if (!isDrawing || tool !== 'brush') return;
    setDraftPoints((prev) => {
      const last = prev[prev.length - 1];
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 6) return prev;
      return [...prev, pt];
    });
  };

  const handlePointerUp = () => {
    if (draggingStampId) {
      setDraggingStampId(null);
      return;
    }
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

  return (
    <div className="flex w-full max-w-[290px] shrink-0 flex-col items-center gap-2">
      {/* Dynamic Friendly Active Tool Hint */}
      <div
        className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold shadow-sm ${
          tool === 'eraser'
            ? 'bg-rose-100 text-rose-700'
            : tool === 'brush'
            ? 'bg-sky-100 text-sky-800'
            : 'bg-amber-100 text-amber-900'
        }`}
      >
        {tool === 'brush' && 'Drag on the pad to draw!'}
        {tool === 'eraser' && 'Tap a stamp or line to erase!'}
        {activeStampMeta && (
          <span className="inline-flex items-center gap-1">
            <span>Tap pad to stamp</span>
            <span className="inline-flex h-3.5 w-3.5 items-center justify-center">
              {activeStampMeta.icon}
            </span>
            <span>{activeStampMeta.label} • Drag to move</span>
          </span>
        )}
      </div>

      <div className="relative w-full">
        {sketch.hasKeychainLoop && (
          <div
            className={
              sketch.loopPosition === 'left'
                ? 'pointer-events-none absolute -left-3.5 top-1/2 z-10 -translate-y-1/2'
                : 'pointer-events-none relative z-10 -mb-3 flex justify-center'
            }
          >
            <div
              className="h-7 w-7 rounded-full border-[5px] bg-[#E8F3FF]"
              style={{ borderColor: sketch.baseColor }}
            />
          </div>
        )}
        <div className="aspect-square w-full overflow-hidden rounded-3xl border-4 border-slate-200 bg-white shadow-inner">
          <canvas
            ref={canvasRef}
            width={sketch.canvasSize}
            height={sketch.canvasSize}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              setHoverPt(null);
              handlePointerUp();
            }}
            className="block h-full w-full touch-none cursor-crosshair"
          />
        </div>
      </div>
    </div>
  );
};

interface SketchModePanelProps {
  tool: SketchDrawTool;
  setTool: (t: SketchDrawTool) => void;
  hideCanvas?: boolean;
  onToolSelect?: () => void;
}

export const SketchModePanel: React.FC<SketchModePanelProps> = ({
  tool,
  setTool,
  hideCanvas = false,
  onToolSelect,
}) => {
  const sketch = useKidCadStore((s) => s.sketch);
  const updateSketch = useKidCadStore((s) => s.updateSketch);
  const activeColor = useKidCadStore((s) => s.activeColor);
  const canUseColor = useKidCadStore((s) => s.canUseColor);
  const soundEnabled = useKidCadStore((s) => s.soundEnabled);
  const showToast = useKidCadStore((s) => s.showToast);

  const pickTool = (next: SketchDrawTool) => {
    setTool(next);
    onToolSelect?.();
  };

  const handleDropStampCenter = () => {
    if (!isStampTool(tool)) return;
    if (!canUseColor(activeColor)) {
      showToast('Nozzle limit reached! Raise nozzle count to add another color.');
      return;
    }
    if (soundEnabled) sfx.pop();
    const jitter = (sketch.stamps.length % 4) * 16 - 24;
    updateSketch({
      stamps: [
        ...sketch.stamps,
        {
          id: genId('stamp'),
          type: tool,
          x: sketch.canvasSize / 2 + jitter,
          y: sketch.canvasSize * 0.42 + (jitter % 18),
          size: 72,
          color: activeColor,
        },
      ],
    });
    onToolSelect?.();
  };

  const handleClearCanvas = () => {
    if (soundEnabled) sfx.erase();
    updateSketch({ strokes: [], stamps: [], text: '' });
  };

  const [page, setPage] = useState<'draw' | 'shape' | 'text' | 'color'>('draw');

  const pages: EditorPageDef<'draw' | 'shape' | 'text' | 'color'>[] = [
    { id: 'draw', label: 'Draw' },
    { id: 'shape', label: 'Shape' },
    { id: 'text', label: 'Text' },
    { id: 'color', label: 'Color' },
  ];

  const pinnedBar = (
    <div className="grid grid-cols-3 gap-1.5">
      <button
        type="button"
        onClick={() => updateSketch({ hasKeychainLoop: !sketch.hasKeychainLoop })}
        className={`toy-btn flex h-7 items-center justify-center gap-1 rounded-lg text-[10.5px] font-extrabold transition ${
          sketch.hasKeychainLoop
            ? 'bg-emerald-500 text-white shadow-sm'
            : 'bg-slate-100 text-slate-600'
        }`}
      >
        <KeyRound className="h-3.5 w-3.5" />
        Loop: {sketch.hasKeychainLoop ? 'ON' : 'OFF'}
      </button>
      <button
        type="button"
        onClick={() => updateSketch({ baseColor: activeColor })}
        disabled={!canUseColor(activeColor)}
        className="toy-btn flex h-7 items-center justify-center gap-1 rounded-lg bg-slate-100 text-[10.5px] font-extrabold text-slate-700 disabled:opacity-40"
      >
        <span
          className="h-3 w-3 rounded-full border border-slate-400"
          style={{ backgroundColor: sketch.baseColor }}
        />
        Paint Base
      </button>
      <button
        type="button"
        onClick={handleClearCanvas}
        className="toy-btn flex h-7 items-center justify-center gap-1 rounded-lg bg-rose-50 text-[10.5px] font-extrabold text-rose-600 hover:bg-rose-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Clear
      </button>
    </div>
  );

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {!hideCanvas && (
        <div className="flex shrink-0 flex-col items-center gap-1.5 border-b border-slate-100 p-3">
          <SketchPadCanvas tool={tool} />
        </div>
      )}

      <div className="min-h-0 flex-1">
        <PagedCardShell
          pages={pages}
          activePage={page}
          onSelectPage={setPage}
          accentClass="bg-[#F77F00]"
          pinnedBar={pinnedBar}
        >
          {page === 'draw' && (
            <>
              <div className="grid grid-cols-5 gap-1">
                <button
                  type="button"
                  onClick={() => pickTool('brush')}
                  className={`toy-btn flex h-11 flex-col items-center justify-center rounded-xl text-[9.5px] font-extrabold ${
                    tool === 'brush'
                      ? 'bg-[#2B7DE9] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Brush className="h-4 w-4" />
                  Draw
                </button>
                <button
                  type="button"
                  onClick={() => pickTool('eraser')}
                  className={`toy-btn flex h-11 flex-col items-center justify-center rounded-xl text-[9.5px] font-extrabold ${
                    tool === 'eraser'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Eraser className="h-4 w-4" />
                  Erase
                </button>
                {STAMPS.slice(0, 3).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => pickTool(st.id)}
                    className={`toy-btn flex h-11 flex-col items-center justify-center rounded-xl text-[9.5px] font-extrabold ${
                      tool === st.id
                        ? 'bg-[#F77F00] text-white shadow-sm'
                        : 'bg-amber-50 text-amber-900'
                    }`}
                  >
                    {st.icon}
                    {st.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-1">
                {STAMPS.slice(3).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => pickTool(st.id)}
                    className={`toy-btn flex h-11 flex-col items-center justify-center rounded-xl text-[9.5px] font-extrabold ${
                      tool === st.id
                        ? 'bg-[#F77F00] text-white shadow-sm'
                        : 'bg-amber-50 text-amber-900'
                    }`}
                  >
                    {st.icon}
                    {st.label}
                  </button>
                ))}
                {isStampTool(tool) && (
                  <button
                    type="button"
                    onClick={handleDropStampCenter}
                    className="toy-btn flex h-11 flex-col items-center justify-center rounded-xl bg-amber-500 text-[9px] font-black text-white shadow-sm"
                  >
                    <Plus className="h-4 w-4" />
                    Center
                  </button>
                )}
              </div>
            </>
          )}

          {page === 'shape' && (
            <>
              <div className="grid grid-cols-5 gap-1.5">
                {(
                  [
                    { id: 'square', label: 'Square' },
                    { id: 'pill', label: 'Pill' },
                    { id: 'heart', label: 'Heart' },
                    { id: 'tag', label: 'Tag' },
                    { id: 'cloud', label: 'Cloud' },
                  ] as const
                ).map((sh) => (
                  <button
                    key={sh.id}
                    type="button"
                    onClick={() => updateSketch({ baseShape: sh.id })}
                    className={`toy-btn h-11 rounded-xl text-[10.5px] font-extrabold transition ${
                      (sketch.baseShape ?? 'square') === sh.id
                        ? 'bg-[#2B7DE9] text-white shadow-sm'
                        : 'bg-sky-50 text-sky-900'
                    }`}
                  >
                    {sh.label}
                  </button>
                ))}
              </div>
              {sketch.hasKeychainLoop && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSketch({ loopPosition: 'top' })}
                    className={`toy-btn h-9 rounded-xl text-xs font-extrabold ${
                      (sketch.loopPosition ?? 'top') === 'top'
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Loop Top
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSketch({ loopPosition: 'left' })}
                    className={`toy-btn h-9 rounded-xl text-xs font-extrabold ${
                      sketch.loopPosition === 'left'
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Loop Left
                  </button>
                </div>
              )}
            </>
          )}

          {page === 'text' && (
            <>
              <div className="flex items-center gap-1.5">
                <Type className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  maxLength={12}
                  value={sketch.text}
                  onChange={(e) => updateSketch({ text: e.target.value }, true)}
                  placeholder="Type your name..."
                  className="h-9 flex-1 rounded-xl border-2 border-slate-200 bg-slate-50 px-3 font-display text-sm font-bold uppercase tracking-wider text-slate-800 outline-none focus:border-sky-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                    <span>Base Height</span>
                    <span className="text-sky-700">{sketch.baseHeight}mm</span>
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
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                    <span>Art Height</span>
                    <span className="text-sky-700">{sketch.artHeight}mm</span>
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
            </>
          )}

          {page === 'color' && (
            <>
              <SwatchRow
                label="Base Color"
                selectedHex={sketch.baseColor}
                onPick={(hex) => updateSketch({ baseColor: hex })}
              />
              <SwatchRow
                label="Name / Text Color"
                selectedHex={sketch.textColor}
                onPick={(hex) => updateSketch({ textColor: hex })}
              />
            </>
          )}
        </PagedCardShell>
      </div>
    </div>
  );
};
