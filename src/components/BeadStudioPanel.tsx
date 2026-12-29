import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Heart,
  Hexagon,
  Plus,
  Shapes,
  Square,
  Star,
  X,
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { BeadFaceStyle, BeadPattern, BeadShape } from '../types/scene';
import { FILAMENT_COLORS } from '../utils/constants';
import { resolveBeadRows } from '../utils/beadBuilder';
import { BEAD_FONTS } from '../utils/vectorText';

type PageId = 'text' | 'shape' | 'font' | 'color';

const PAGES: { id: PageId; label: string }[] = [
  { id: 'text', label: 'Text' },
  { id: 'shape', label: 'Shape' },
  { id: 'font', label: 'Font' },
  { id: 'color', label: 'Color' },
];

const SHAPES: { id: BeadShape; label: string; icon: React.ReactNode }[] = [
  { id: 'round', label: 'Round', icon: <Circle className="h-4 w-4" /> },
  { id: 'cube', label: 'Cube', icon: <Square className="h-4 w-4" /> },
  { id: 'heart', label: 'Heart', icon: <Heart className="h-4 w-4" /> },
  { id: 'star', label: 'Star', icon: <Star className="h-4 w-4" /> },
  { id: 'hex', label: 'Hex', icon: <Hexagon className="h-4 w-4" /> },
];

const QUICK_SYMBOLS: { sym: string; label: string; img?: string; icon?: React.ReactNode }[] = [
  { sym: '★', label: 'Star', icon: <Star className="h-4 w-4 fill-amber-400 text-amber-500" /> },
  { sym: '♥', label: 'Heart', icon: <Heart className="h-4 w-4 fill-rose-400 text-rose-500" /> },
  { sym: '◯', label: 'Space', icon: <Circle className="h-4 w-4 text-slate-400" /> },
  { sym: '👑', label: 'Crown', img: '/icons/addons/crown.webp' },
  { sym: '⚡', label: 'Bolt', img: '/icons/pal/stamp_bolt.webp' },
  { sym: '🐾', label: 'Paw', img: '/icons/pal/stamp_paw.webp' },
];

function SwatchRow({
  label,
  selectedHex,
  onPick,
}: {
  label: string;
  selectedHex: string;
  onPick: (hex: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <div className="grid grid-cols-9 gap-1">
        {FILAMENT_COLORS.map((c) => {
          const isWhite = c.hex.toUpperCase() === '#F8F9FA';
          const active = selectedHex.toUpperCase() === c.hex.toUpperCase();
          return (
            <button
              key={c.hex}
              type="button"
              onClick={() => onPick(c.hex)}
              aria-label={`${label} ${c.name}`}
              className={`h-6 w-full rounded-md transition ${
                active
                  ? 'ring-2 ring-sky-500 ring-offset-1'
                  : isWhite
                  ? 'border-2 border-slate-400'
                  : 'border border-slate-300/70'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          );
        })}
      </div>
    </div>
  );
}

export const BeadStudioPanel: React.FC<{ compact?: boolean }> = () => {
  const bead = useKidCadStore((s) => s.beadConfig);
  const updateBeadConfig = useKidCadStore((s) => s.updateBeadConfig);
  const setMode = useKidCadStore((s) => s.setMode);

  const [pageIdx, setPageIdx] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState(0);

  const currentPage = PAGES[pageIdx].id;

  const lines: string[] =
    bead.lines && bead.lines.length > 0 ? bead.lines.slice(0, 3) : [bead.word || 'ZOEY'];
  const safeActiveIdx = Math.min(activeLineIdx, lines.length - 1);

  const rows = resolveBeadRows(bead);
  const totalBeads = rows.reduce((sum, r) => sum + r.length, 0);

  const fontStyle = bead.fontStyle ?? 'rounded';
  const artScale = bead.artScale ?? 1.0;
  const reliefMm = bead.reliefMm ?? 1.8;
  const holeMode = bead.holeMode ?? 'pendant';
  const spacingMm = bead.spacingMm ?? 4.5;

  const stepPage = (dir: -1 | 1) => {
    setPageIdx((prev) => (prev + dir + PAGES.length) % PAGES.length);
  };

  const commitLines = (next: string[], skipHistory = false) => {
    const trimmed = next.slice(0, 3);
    updateBeadConfig(
      {
        lines: trimmed,
        word: (trimmed[0] ?? '').slice(0, 12),
        items: undefined,
      },
      skipHistory
    );
  };

  const handleLineChange = (idx: number, val: string) => {
    const next = [...lines];
    next[idx] = Array.from(val.toUpperCase()).slice(0, 8).join('');
    commitLines(next, true);
  };

  const handleAddLine = () => {
    if (lines.length >= 3) return;
    const defaultWord = lines.length === 1 ? 'ROCKS' : '★ 2026';
    const next = [...lines, defaultWord];
    commitLines(next);
    setActiveLineIdx(next.length - 1);
  };

  const handleRemoveLine = (idx: number) => {
    if (lines.length <= 1) return;
    const next = lines.filter((_, i) => i !== idx);
    commitLines(next);
    setActiveLineIdx(Math.max(0, Math.min(activeLineIdx, next.length - 1)));
  };

  const handleInsertSymbol = (sym: string) => {
    const cur = Array.from(lines[safeActiveIdx] ?? '');
    if (cur.length >= 8) return;
    const next = [...lines];
    next[safeActiveIdx] = [...cur, sym].join('');
    commitLines(next);
  };

  const setFace = (faceStyle: BeadFaceStyle) => updateBeadConfig({ faceStyle });
  const setPattern = (pattern: BeadPattern) => updateBeadConfig({ pattern });

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Pinned Top Page Bar: [ ◀ ] Text • Shape • Font • Color [ ▶ ] */}
      <div className="flex shrink-0 items-center justify-between gap-1 border-b border-slate-100 bg-slate-50/80 px-2 py-1.5">
        <button
          type="button"
          onClick={() => stepPage(-1)}
          aria-label="Previous page"
          className="toy-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="grid flex-1 grid-cols-4 gap-1 px-1">
          {PAGES.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPageIdx(i)}
              className={`h-8 rounded-xl text-[11px] font-extrabold transition ${
                pageIdx === i
                  ? 'bg-[#E63946] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => stepPage(1)}
          aria-label="Next page"
          className="toy-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Single Active Page Body — zero accordion chrome, zero scrolling! */}
      <div className="flex flex-1 flex-col gap-2.5 p-3">
        {currentPage === 'text' && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">
                Bead Text ({totalBeads} beads)
              </span>
              <button
                type="button"
                onClick={handleAddLine}
                disabled={lines.length >= 3}
                className="flex h-7 items-center gap-1 rounded-lg bg-sky-100 px-2 text-[10.5px] font-extrabold text-sky-900 hover:bg-sky-200 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                {lines.length >= 3 ? '3/3 Max' : `Add Line (${lines.length}/3)`}
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              {lines.map((val, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span className="w-10 shrink-0 text-[10px] font-extrabold uppercase text-slate-500">
                    Line {idx + 1}
                  </span>
                  <input
                    type="text"
                    maxLength={16}
                    value={val}
                    onFocus={() => setActiveLineIdx(idx)}
                    onChange={(e) => handleLineChange(idx, e.target.value)}
                    placeholder={idx === 0 ? 'ZOEY...' : 'WORD...'}
                    aria-label={`Bead line ${idx + 1}`}
                    className={`h-9 min-w-0 flex-1 rounded-xl border-2 px-2.5 font-display text-sm font-bold uppercase tracking-wider text-slate-900 outline-none ${
                      safeActiveIdx === idx
                        ? 'border-rose-400 bg-white'
                        : 'border-slate-200 bg-slate-50 focus:border-rose-400'
                    }`}
                  />
                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLine(idx)}
                      aria-label={`Remove line ${idx + 1}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-6 gap-1">
              {QUICK_SYMBOLS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => handleInsertSymbol(q.sym)}
                  title={`Add ${q.label} to Line ${safeActiveIdx + 1}`}
                  className="toy-btn flex h-11 flex-col items-center justify-center overflow-hidden rounded-xl border border-amber-200 bg-[#FFF9F0] p-0.5 text-[9px] font-extrabold text-amber-900 hover:bg-amber-100"
                >
                  {q.img ? (
                    <img
                      src={q.img}
                      alt={q.label}
                      className="h-5 w-5 shrink-0 rounded object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span className="flex h-5 w-5 items-center justify-center">{q.icon}</span>
                  )}
                  <span className="mt-0.5 leading-none">{q.label}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {currentPage === 'shape' && (
          <>
            <div className="grid grid-cols-5 gap-1.5">
              {SHAPES.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => updateBeadConfig({ shape: sh.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-extrabold ${
                    bead.shape === sh.id
                      ? 'bg-[#2B7DE9] text-white shadow-sm'
                      : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                  }`}
                >
                  {sh.icon}
                  <span>{sh.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[10.5px] font-extrabold text-slate-600">
                  <span>Bead Size</span>
                  <span className="text-sky-700">{bead.beadSize} mm</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={28}
                  step={1}
                  value={bead.beadSize}
                  onChange={(e) => updateBeadConfig({ beadSize: Number(e.target.value) }, true)}
                  className="kid-slider w-full"
                />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[10.5px] font-extrabold text-slate-600">
                  <span>Thickness</span>
                  <span className="text-sky-700">{bead.thickness} mm</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={14}
                  step={1}
                  value={bead.thickness}
                  onChange={(e) => updateBeadConfig({ thickness: Number(e.target.value) }, true)}
                  className="kid-slider w-full"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
              <span className="whitespace-nowrap text-[10.5px] font-extrabold text-slate-600">
                Bed Spacing
              </span>
              <input
                type="range"
                min={2}
                max={10}
                step={0.5}
                value={spacingMm}
                onChange={(e) => updateBeadConfig({ spacingMm: Number(e.target.value) }, true)}
                className="kid-slider flex-1"
              />
              <span className="w-11 text-right text-[11px] font-black text-amber-700">
                {spacingMm.toFixed(1)}mm
              </span>
            </div>
          </>
        )}

        {currentPage === 'font' && (
          <>
            <div className="grid grid-cols-5 gap-1.5">
              {BEAD_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => updateBeadConfig({ fontStyle: f.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center rounded-xl text-[10px] font-extrabold ${
                    fontStyle === f.id
                      ? 'bg-[#7B2CBF] text-white shadow-sm'
                      : 'bg-purple-50 text-purple-900 hover:bg-purple-100'
                  }`}
                >
                  <span className="font-display text-sm leading-none">{f.sample}</span>
                  <span className="mt-0.5">{f.label}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setFace('raised')}
                className={`toy-btn h-9 rounded-xl text-xs font-extrabold ${
                  bead.faceStyle !== 'carved'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                ▲ Raised Letters
              </button>
              <button
                type="button"
                onClick={() => setFace('carved')}
                className={`toy-btn h-9 rounded-xl text-xs font-extrabold ${
                  bead.faceStyle === 'carved'
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                ▼ Carved Letters
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[10.5px] font-extrabold text-slate-600">
                  <span>Letter Size</span>
                  <span className="text-purple-700">{Math.round(artScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.3}
                  step={0.05}
                  value={artScale}
                  onChange={(e) => updateBeadConfig({ artScale: Number(e.target.value) }, true)}
                  className="kid-slider w-full"
                />
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[10.5px] font-extrabold text-slate-600">
                  <span>{bead.faceStyle === 'carved' ? 'Carve Depth' : 'Raise Height'}</span>
                  <span className="text-rose-600">{reliefMm.toFixed(1)}mm</span>
                </div>
                <input
                  type="range"
                  min={0.6}
                  max={3.0}
                  step={0.2}
                  value={reliefMm}
                  onChange={(e) => updateBeadConfig({ reliefMm: Number(e.target.value) }, true)}
                  className="kid-slider w-full"
                />
              </div>
            </div>
          </>
        )}

        {currentPage === 'color' && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updateBeadConfig({ holeMode: 'pendant' })}
                className={`toy-btn h-8 rounded-xl text-[11px] font-extrabold ${
                  holeMode === 'pendant'
                    ? 'bg-[#2B7DE9] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Top Pendant Hole
              </button>
              <button
                type="button"
                onClick={() => updateBeadConfig({ holeMode: 'bracelet' })}
                className={`toy-btn h-8 rounded-xl text-[11px] font-extrabold ${
                  holeMode === 'bracelet'
                    ? 'bg-[#2A9D8F] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Bracelet Pass-Thru
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 ring-1 ring-slate-200">
              <span className="whitespace-nowrap text-[10px] font-extrabold text-slate-600">
                Hole Size
              </span>
              <input
                type="range"
                min={2}
                max={5}
                step={0.2}
                value={bead.holeDiameter}
                onChange={(e) => updateBeadConfig({ holeDiameter: Number(e.target.value) }, true)}
                className="kid-slider flex-1"
              />
              <span className="w-10 text-right text-[10.5px] font-black text-emerald-700">
                {bead.holeDiameter.toFixed(1)}mm
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'solid', label: 'Solid' },
                  { id: 'alternating', label: '2-Color' },
                  { id: 'rainbow', label: 'Rainbow' },
                ] as const
              ).map((pat) => (
                <button
                  key={pat.id}
                  type="button"
                  onClick={() => setPattern(pat.id)}
                  className={`h-7 rounded-lg text-[10.5px] font-extrabold ${
                    bead.pattern === pat.id
                      ? 'bg-[#7B2CBF] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {pat.label}
                </button>
              ))}
            </div>

            {bead.pattern !== 'rainbow' && (
              <div className="flex flex-col gap-2">
                <SwatchRow
                  label="Bead Color"
                  selectedHex={bead.primaryColor}
                  onPick={(hex) => updateBeadConfig({ primaryColor: hex })}
                />
                {bead.pattern === 'alternating' && (
                  <SwatchRow
                    label="Alternating Bead Color"
                    selectedHex={bead.secondaryColor}
                    onPick={(hex) => updateBeadConfig({ secondaryColor: hex })}
                  />
                )}
                {bead.faceStyle !== 'carved' && (
                  <SwatchRow
                    label="Letter / Stamp Color"
                    selectedHex={bead.accentColor}
                    onPick={(hex) => updateBeadConfig({ accentColor: hex })}
                  />
                )}
              </div>
            )}
          </>
        )}

        {/* Desktop-only Remix button pinned neatly at bottom */}
        <button
          type="button"
          onClick={() => setMode('shape')}
          className="toy-btn mt-auto hidden h-10 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#7B2CBF] text-xs font-extrabold text-white shadow-toy hover:bg-purple-800 md:flex"
        >
          <Shapes className="h-4 w-4" />
          Remix in Free CAD Lab
        </button>
      </div>
    </div>
  );
};
