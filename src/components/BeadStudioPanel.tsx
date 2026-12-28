import React, { useState } from 'react';
import {
  ChevronDown,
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

type AccordionId = 'text' | 'shape' | 'font' | 'hole';

const SHAPES: { id: BeadShape; label: string; icon: React.ReactNode }[] = [
  { id: 'round', label: 'Round', icon: <Circle className="h-4 w-4" /> },
  { id: 'cube', label: 'Cube', icon: <Square className="h-4 w-4" /> },
  { id: 'heart', label: 'Heart', icon: <Heart className="h-4 w-4" /> },
  { id: 'star', label: 'Star', icon: <Star className="h-4 w-4" /> },
  { id: 'hex', label: 'Hex', icon: <Hexagon className="h-4 w-4" /> },
];

const QUICK_SYMBOLS: { sym: string; label: string }[] = [
  { sym: '★', label: 'Star' },
  { sym: '♥', label: 'Heart' },
  { sym: '◯', label: 'Space' },
  { sym: '👑', label: 'Crown' },
  { sym: '⚡', label: 'Bolt' },
  { sym: '🐾', label: 'Paw' },
];

export const BeadStudioPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const bead = useKidCadStore((s) => s.beadConfig);
  const updateBeadConfig = useKidCadStore((s) => s.updateBeadConfig);
  const setMode = useKidCadStore((s) => s.setMode);

  const [openSection, setOpenSection] = useState<AccordionId>('text');
  const [activeLineIdx, setActiveLineIdx] = useState<number>(0);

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

  const commitLines = (next: string[], skipHistory = false) => {
    const trimmed = next.slice(0, 3);
    updateBeadConfig(
      {
        lines: trimmed,
        word: (trimmed[0] ?? '').slice(0, 12),
        items: undefined, // Clear legacy flat items so lines[] drives the 3D plate cleanly
      },
      skipHistory
    );
  };

  const handleLineChange = (idx: number, val: string) => {
    const next = [...lines];
    // Preserve emoji/symbol chars cleanly while uppercasing letters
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

  const shapeLabel = SHAPES.find((s) => s.id === bead.shape)?.label ?? 'Round';
  const fontLabel = BEAD_FONTS.find((f) => f.id === fontStyle)?.label ?? 'Round';
  const reliefLabel = bead.faceStyle === 'carved' ? 'Carved' : 'Raised';
  const patLabel =
    bead.pattern === 'rainbow'
      ? 'Rainbow'
      : bead.pattern === 'alternating'
      ? '2-Color'
      : 'Solid';

  const summaryText = `${lines.length} ${lines.length === 1 ? 'line' : 'lines'} • ${totalBeads} beads`;

  const renderSection = (
    id: AccordionId,
    title: string,
    summary: string,
    accentClass: string,
    body: React.ReactNode
  ) => {
    const isOpen = openSection === id;
    // In ultra-compact collapsed mobile dock, only render the open card's body with zero chrome!
    if (compact && !isOpen) return null;
    return (
      <div
        className={`rounded-2xl border-2 transition ${
          isOpen
            ? `${accentClass} bg-white shadow-sm`
            : 'border-slate-200 bg-slate-50 hover:bg-slate-100/80'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpenSection(id)}
          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
        >
          <span className="text-[12px] font-extrabold text-slate-900">{title}</span>
          <span className="flex items-center gap-1 text-[10.5px] font-extrabold text-slate-500">
            <span className={isOpen ? 'text-rose-600' : 'text-sky-600'}>{summary}</span>
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            )}
          </span>
        </button>
        {isOpen && <div className="flex flex-col gap-2 px-2.5 pb-2.5">{body}</div>}
      </div>
    );
  };

  return (
    <div className="flex h-full w-full flex-col gap-2 bg-white p-2.5">
      {/* Compact quick-switcher pills when mobile sheet is collapsed */}
      {compact && (
        <div className="grid shrink-0 grid-cols-4 gap-1">
          {(
            [
              { id: 'text', label: 'Text' },
              { id: 'shape', label: 'Shape' },
              { id: 'font', label: 'Font' },
              { id: 'hole', label: 'Hole/Col' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setOpenSection(t.id)}
              className={`h-7 rounded-lg text-[10px] font-extrabold transition ${
                openSection === t.id
                  ? 'bg-[#E63946] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Smart Accordion Cards (Only 1 open at a time = ZERO tiny-box scrolling!) */}
      <div className="flex flex-col gap-1.5">
        {renderSection(
          'text',
          '1. Text & Beads',
          summaryText,
          'border-[#E63946]',
          <>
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

            {!compact && (
              <>
                <button
                  type="button"
                  onClick={handleAddLine}
                  disabled={lines.length >= 3}
                  className="toy-btn flex h-8 w-full items-center justify-center gap-1 rounded-xl border-2 border-dashed border-sky-300 bg-sky-50 text-[11px] font-extrabold text-sky-800 hover:bg-sky-100 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {lines.length >= 3 ? 'Max 3 lines reached' : `Add Line (${lines.length}/3)`}
                </button>

                <div className="grid grid-cols-6 gap-1">
                  {QUICK_SYMBOLS.map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => handleInsertSymbol(q.sym)}
                      title={`Add ${q.label} to Line ${safeActiveIdx + 1}`}
                      className="toy-btn flex h-9 flex-col items-center justify-center rounded-lg bg-amber-50 text-[9px] font-extrabold text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
                    >
                      <span className="text-sm leading-none">{q.sym}</span>
                      <span className="mt-0.5 leading-none">{q.label}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {renderSection(
          'shape',
          '2. Shape & Size',
          `${shapeLabel} • ${bead.beadSize}mm`,
          'border-[#2B7DE9]',
          <>
            <div className="grid grid-cols-5 gap-1">
              {SHAPES.map((sh) => (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => updateBeadConfig({ shape: sh.id })}
                  className={`toy-btn flex h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-extrabold ${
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
            {!compact && (
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[9.5px] font-extrabold text-slate-600">
                    <span>Size</span>
                    <span className="text-sky-700">{bead.beadSize}</span>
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
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[9.5px] font-extrabold text-slate-600">
                    <span>Thick</span>
                    <span className="text-sky-700">{bead.thickness}</span>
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
                <div className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[9.5px] font-extrabold text-slate-600">
                    <span>Gap</span>
                    <span className="text-amber-700">{spacingMm.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={10}
                    step={0.5}
                    value={spacingMm}
                    onChange={(e) => updateBeadConfig({ spacingMm: Number(e.target.value) }, true)}
                    className="kid-slider w-full"
                  />
                </div>
              </div>
            )}
          </>
        )}

        {renderSection(
          'font',
          '3. Font & Depth',
          `${fontLabel} • ${reliefLabel}`,
          'border-[#7B2CBF]',
          <>
            <div className="grid grid-cols-5 gap-1">
              {BEAD_FONTS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => updateBeadConfig({ fontStyle: f.id })}
                  className={`toy-btn flex h-11 flex-col items-center justify-center rounded-xl px-1 text-[9.5px] font-extrabold ${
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
            {!compact && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setFace('raised')}
                    className={`h-8 rounded-xl text-[11px] font-extrabold ${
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
                    className={`h-8 rounded-xl text-[11px] font-extrabold ${
                      bead.faceStyle === 'carved'
                        ? 'bg-rose-500 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    ▼ Carved Letters
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex justify-between text-[9.5px] font-extrabold text-slate-600">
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
                  <div className="flex flex-col gap-0.5">
                    <div className="flex justify-between text-[9.5px] font-extrabold text-slate-600">
                      <span>{bead.faceStyle === 'carved' ? 'Carve' : 'Raise'}</span>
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
          </>
        )}

        {renderSection(
          'hole',
          '4. Hole & Colors',
          `${holeMode === 'pendant' ? 'Pendant' : 'Bracelet'} • ${patLabel}`,
          'border-[#2A9D8F]',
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
                Top Pendant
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

            {!compact && (
              <>
                <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 ring-1 ring-slate-200">
                  <span className="whitespace-nowrap text-[10px] font-extrabold text-slate-600">
                    Hole
                  </span>
                  <input
                    type="range"
                    min={2}
                    max={5}
                    step={0.2}
                    value={bead.holeDiameter}
                    onChange={(e) =>
                      updateBeadConfig({ holeDiameter: Number(e.target.value) }, true)
                    }
                    className="kid-slider flex-1"
                  />
                  <span className="w-10 text-right text-[10px] font-black text-emerald-700">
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
                  <div className="flex flex-col gap-1.5">
                    <div className="grid grid-cols-9 gap-1">
                      {FILAMENT_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => updateBeadConfig({ primaryColor: c.hex })}
                          aria-label={`Bead color ${c.name}`}
                          className={`h-6 w-full rounded-md ${
                            bead.primaryColor.toUpperCase() === c.hex.toUpperCase()
                              ? 'ring-2 ring-sky-500 ring-offset-1'
                              : 'ring-1 ring-slate-300'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>

                    {bead.pattern === 'alternating' && (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9.5px] font-extrabold uppercase text-slate-400">
                          2nd Color
                        </span>
                        <div className="grid grid-cols-9 gap-1">
                          {FILAMENT_COLORS.map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => updateBeadConfig({ secondaryColor: c.hex })}
                              aria-label={`Second color ${c.name}`}
                              className={`h-6 w-full rounded-md ${
                                bead.secondaryColor.toUpperCase() === c.hex.toUpperCase()
                                  ? 'ring-2 ring-sky-500 ring-offset-1'
                                  : 'ring-1 ring-slate-300'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {bead.faceStyle !== 'carved' && (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[9.5px] font-extrabold uppercase text-slate-400">
                          Letter / Stamp Color
                        </span>
                        <div className="grid grid-cols-9 gap-1">
                          {FILAMENT_COLORS.map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => updateBeadConfig({ accentColor: c.hex })}
                              aria-label={`Accent color ${c.name}`}
                              className={`h-6 w-full rounded-md ${
                                bead.accentColor.toUpperCase() === c.hex.toUpperCase()
                                  ? 'ring-2 ring-sky-500 ring-offset-1'
                                  : 'ring-1 ring-slate-300'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Desktop Remix Button */}
      {!compact && (
        <button
          type="button"
          onClick={() => setMode('shape')}
          className="toy-btn mt-auto flex h-10 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#7B2CBF] text-xs font-extrabold text-white shadow-toy hover:bg-purple-800"
        >
          <Shapes className="h-4 w-4" />
          Remix in Free CAD Lab
        </button>
      )}
    </div>
  );
};
