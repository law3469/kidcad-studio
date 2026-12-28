import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Circle,
  Copy,
  Crown,
  Heart,
  Hexagon,
  PawPrint,
  Plus,
  Shapes,
  Square,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import { genId, useKidCadStore } from '../store/useKidCadStore';
import {
  BeadFaceStyle,
  BeadItem,
  BeadPattern,
  BeadShape,
  StampType,
} from '../types/scene';
import { FILAMENT_COLORS } from '../utils/constants';
import { resolveBeadItems } from '../utils/beadBuilder';
import { BEAD_FONTS } from '../utils/vectorText';

type BeadTab = 'items' | 'shape' | 'fonts' | 'fit';

const SHAPES: { id: BeadShape; label: string; icon: React.ReactNode }[] = [
  { id: 'round', label: 'Round', icon: <Circle className="h-4 w-4" /> },
  { id: 'cube', label: 'Cube', icon: <Square className="h-4 w-4" /> },
  { id: 'heart', label: 'Heart', icon: <Heart className="h-4 w-4" /> },
  { id: 'star', label: 'Star', icon: <Star className="h-4 w-4" /> },
  { id: 'hex', label: 'Hex', icon: <Hexagon className="h-4 w-4" /> },
];

const STAMPS: { id: StampType; label: string; emoji: string; icon: React.ReactNode }[] = [
  { id: 'star', label: 'Star', emoji: '⭐', icon: <Star className="h-4 w-4" /> },
  { id: 'heart', label: 'Heart', emoji: '❤️', icon: <Heart className="h-4 w-4" /> },
  { id: 'crown', label: 'Crown', emoji: '👑', icon: <Crown className="h-4 w-4" /> },
  { id: 'bolt', label: 'Bolt', emoji: '⚡', icon: <Zap className="h-4 w-4" /> },
  { id: 'paw', label: 'Paw', emoji: '🐾', icon: <PawPrint className="h-4 w-4" /> },
  { id: 'circle', label: 'Dot', emoji: '●', icon: <Circle className="h-4 w-4" /> },
  { id: 'square', label: 'Gem', emoji: '◆', icon: <Square className="h-4 w-4" /> },
];

export const BeadStudioPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const bead = useKidCadStore((s) => s.beadConfig);
  const updateBeadConfig = useKidCadStore((s) => s.updateBeadConfig);
  const setMode = useKidCadStore((s) => s.setMode);

  const [tab, setTab] = useState<BeadTab>('items');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const items = resolveBeadItems(bead);
  const selectedItem = items.find((it) => it.id === selectedItemId) ?? null;
  const selectedIdx = selectedItem ? items.findIndex((it) => it.id === selectedItem.id) : -1;

  const fontStyle = bead.fontStyle ?? 'rounded';
  const artScale = bead.artScale ?? 1.0;
  const reliefMm = bead.reliefMm ?? 1.8;
  const holeMode = bead.holeMode ?? 'pendant';
  const spacingMm = bead.spacingMm ?? 4.5;

  const commitItems = (next: BeadItem[], wordHint?: string) => {
    updateBeadConfig({
      items: next,
      ...(wordHint !== undefined ? { word: wordHint } : {}),
    });
  };

  const applyQuickWord = (word: string) => {
    const clean = word.toUpperCase().slice(0, 12);
    const next: BeadItem[] = (clean || 'A').split('').map((ch, i) => ({
      id: items[i]?.id && items[i].kind === 'letter' ? items[i].id : genId('b'),
      kind: 'letter',
      char: ch,
      shape: items[i]?.shape,
      color: items[i]?.color,
      accentColor: items[i]?.accentColor,
    }));
    updateBeadConfig(
      { word: clean, items: next, faceStyle: bead.faceStyle === 'stamp' ? 'raised' : bead.faceStyle },
      true
    );
  };

  const addItem = (kind: BeadItem['kind']) => {
    if (items.length >= 12) return;
    const newItem: BeadItem = {
      id: genId('b'),
      kind,
      char: kind === 'letter' ? 'A' : undefined,
      stamp: kind === 'stamp' ? bead.stamp : undefined,
      shape: bead.shape,
    };
    const next = [...items, newItem];
    commitItems(next);
    setSelectedItemId(newItem.id);
  };

  const updateSelectedItem = (patch: Partial<BeadItem>) => {
    if (!selectedItem) return;
    const next = items.map((it) => (it.id === selectedItem.id ? { ...it, ...patch } : it));
    commitItems(next);
  };

  const duplicateSelected = () => {
    if (!selectedItem || items.length >= 12) return;
    const copy: BeadItem = { ...selectedItem, id: genId('b') };
    const next = [...items];
    next.splice(selectedIdx + 1, 0, copy);
    commitItems(next);
    setSelectedItemId(copy.id);
  };

  const deleteSelected = () => {
    if (!selectedItem || items.length <= 1) return;
    const next = items.filter((it) => it.id !== selectedItem.id);
    commitItems(next);
    setSelectedItemId(next[Math.max(0, selectedIdx - 1)]?.id ?? null);
  };

  const moveSelected = (dir: -1 | 1) => {
    if (selectedIdx < 0) return;
    const target = selectedIdx + dir;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(selectedIdx, 1);
    next.splice(target, 0, moved);
    commitItems(next);
  };

  const setFace = (faceStyle: BeadFaceStyle) => updateBeadConfig({ faceStyle });
  const setPattern = (pattern: BeadPattern) => updateBeadConfig({ pattern });

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Compact 4-Tab Bar */}
      <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-slate-100 px-2 py-2">
        {(
          [
            { id: 'items', label: `Beads (${items.length})` },
            { id: 'shape', label: 'Shape' },
            { id: 'fonts', label: 'Font' },
            { id: 'fit', label: 'Hole/Color' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-xl text-[10px] font-extrabold transition sm:text-[11px] ${
              tab === t.id
                ? 'bg-[#E63946] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Zero-Scroll Active Tray */}
      <div className="shrink-0 border-b border-slate-100 px-2.5 py-2">
        {tab === 'items' && (
          <div className={`flex items-center gap-1 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            {items.map((it) => {
              const active = selectedItem?.id === it.id;
              const badge =
                it.kind === 'letter'
                  ? (it.char || 'A').toUpperCase()
                  : it.kind === 'stamp'
                  ? STAMPS.find((s) => s.id === (it.stamp ?? bead.stamp))?.emoji ?? '⭐'
                  : '◯';
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => setSelectedItemId(active ? null : it.id)}
                  className={`toy-btn flex h-9 min-w-[34px] shrink-0 items-center justify-center rounded-xl px-1.5 font-display text-sm font-bold transition ${
                    active
                      ? 'bg-[#E63946] text-white ring-2 ring-rose-300'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  {badge}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => addItem('letter')}
              disabled={items.length >= 12}
              className="toy-btn flex h-9 shrink-0 items-center gap-0.5 rounded-xl bg-sky-100 px-2 text-[10px] font-extrabold text-sky-900 hover:bg-sky-200 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              Abc
            </button>
            <button
              type="button"
              onClick={() => addItem('stamp')}
              disabled={items.length >= 12}
              className="toy-btn flex h-9 shrink-0 items-center gap-0.5 rounded-xl bg-amber-100 px-2 text-[10px] font-extrabold text-amber-900 hover:bg-amber-200 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              ★
            </button>
            <button
              type="button"
              onClick={() => addItem('blank')}
              disabled={items.length >= 12}
              className="toy-btn flex h-9 shrink-0 items-center gap-0.5 rounded-xl bg-emerald-100 px-2 text-[10px] font-extrabold text-emerald-900 hover:bg-emerald-200 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
              ◯
            </button>
          </div>
        )}

        {tab === 'shape' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'grid grid-cols-5'}`}>
            {SHAPES.map((sh) => {
              const currentShape = selectedItem?.shape ?? bead.shape;
              return (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() =>
                    selectedItem
                      ? updateSelectedItem({ shape: sh.id })
                      : updateBeadConfig({ shape: sh.id })
                  }
                  className={`toy-btn flex h-11 min-w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-extrabold ${
                    currentShape === sh.id
                      ? 'bg-[#2B7DE9] text-white shadow-sm'
                      : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                  }`}
                >
                  {sh.icon}
                  <span>{sh.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'fonts' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'grid grid-cols-5'}`}>
            {BEAD_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => updateBeadConfig({ fontStyle: f.id })}
                className={`toy-btn flex h-11 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl px-1 text-[10px] font-extrabold ${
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
        )}

        {tab === 'fit' && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateBeadConfig({ holeMode: 'pendant' })}
              className={`toy-btn flex h-9 flex-1 items-center justify-center rounded-xl text-[11px] font-extrabold ${
                holeMode === 'pendant'
                  ? 'bg-[#2B7DE9] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Top Pendant
            </button>
            <button
              type="button"
              onClick={() => updateBeadConfig({ holeMode: 'bracelet' })}
              className={`toy-btn flex h-9 flex-1 items-center justify-center rounded-xl text-[11px] font-extrabold ${
                holeMode === 'bracelet'
                  ? 'bg-[#2A9D8F] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Bracelet Pass-Thru
            </button>
          </div>
        )}
      </div>

      {/* Tab-Scoped Body — ZERO inner scrolling needed! */}
      {!compact && (
        <div className="flex flex-1 flex-col gap-3 p-3">
          {tab === 'items' && (
            <>
              <div className="flex flex-col gap-1.5 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
                <span className="text-[10px] font-extrabold uppercase text-slate-500">
                  Quick Word Fill
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    maxLength={12}
                    value={bead.word}
                    onChange={(e) => applyQuickWord(e.target.value)}
                    placeholder="ZOEY..."
                    aria-label="Quick word for beads"
                    className="h-9 min-w-0 flex-1 rounded-xl border-2 border-slate-200 bg-white px-2.5 font-display text-sm font-bold uppercase tracking-wider text-slate-900 outline-none focus:border-rose-400"
                  />
                  <button
                    type="button"
                    onClick={() => setFace('raised')}
                    className={`h-9 rounded-xl px-2 text-[11px] font-extrabold ${
                      bead.faceStyle !== 'carved'
                        ? 'bg-rose-500 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200'
                    }`}
                  >
                    ▲ Raise
                  </button>
                  <button
                    type="button"
                    onClick={() => setFace('carved')}
                    className={`h-9 rounded-xl px-2 text-[11px] font-extrabold ${
                      bead.faceStyle === 'carved'
                        ? 'bg-rose-500 text-white'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200'
                    }`}
                  >
                    ▼ Carve
                  </button>
                </div>
              </div>

              {selectedItem ? (
                <div className="flex flex-col gap-2 rounded-2xl border-2 border-rose-200 bg-rose-50/70 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase text-rose-700">
                      Bead #{selectedIdx + 1} ({selectedItem.kind})
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSelected(-1)}
                        disabled={selectedIdx <= 0}
                        aria-label="Move bead left"
                        className="rounded-lg bg-white p-1 text-slate-600 ring-1 ring-slate-200 disabled:opacity-35"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSelected(1)}
                        disabled={selectedIdx >= items.length - 1}
                        aria-label="Move bead right"
                        className="rounded-lg bg-white p-1 text-slate-600 ring-1 ring-slate-200 disabled:opacity-35"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={duplicateSelected}
                        disabled={items.length >= 12}
                        aria-label="Duplicate bead"
                        className="rounded-lg bg-white p-1 text-sky-600 ring-1 ring-slate-200 disabled:opacity-35"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={deleteSelected}
                        disabled={items.length <= 1}
                        aria-label="Delete bead"
                        className="rounded-lg bg-white p-1 text-rose-600 ring-1 ring-slate-200 disabled:opacity-35"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {selectedItem.kind === 'letter' && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-extrabold text-slate-600">Letter:</span>
                      <input
                        type="text"
                        maxLength={1}
                        value={selectedItem.char ?? 'A'}
                        onChange={(e) =>
                          updateSelectedItem({
                            char: (e.target.value || 'A').toUpperCase().slice(0, 1),
                          })
                        }
                        className="h-9 w-12 rounded-xl border-2 border-rose-300 bg-white text-center font-display text-base font-bold uppercase text-slate-900 outline-none"
                      />
                    </div>
                  )}

                  {selectedItem.kind === 'stamp' && (
                    <div className="grid grid-cols-7 gap-1">
                      {STAMPS.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => updateSelectedItem({ stamp: st.id })}
                          className={`flex h-9 items-center justify-center rounded-xl text-base ${
                            (selectedItem.stamp ?? bead.stamp) === st.id
                              ? 'bg-amber-400 text-white shadow-sm'
                              : 'bg-white text-slate-700 ring-1 ring-slate-200'
                          }`}
                        >
                          {st.emoji}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-9 gap-1">
                    {FILAMENT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateSelectedItem({ color: c.hex })}
                        aria-label={`Set bead color ${c.name}`}
                        className={`h-6 w-full rounded-md ${
                          (selectedItem.color ?? '').toUpperCase() === c.hex.toUpperCase()
                            ? 'ring-2 ring-sky-500 ring-offset-1'
                            : 'ring-1 ring-slate-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-3 text-center text-[11px] font-bold text-slate-500">
                  Tap any bead chip above to edit its letter, stamp, shape, color, or order!
                </div>
              )}
            </>
          )}

          {tab === 'shape' && (
            <div className="flex flex-col gap-2.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-600">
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
                <div className="flex justify-between text-[11px] font-extrabold text-slate-600">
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
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-600">
                  <span>Print Bed Spacing</span>
                  <span className="text-amber-700">{spacingMm.toFixed(1)} mm</span>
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

          {tab === 'fonts' && (
            <div className="flex flex-col gap-2.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setFace('raised')}
                  className={`h-9 rounded-xl text-xs font-extrabold ${
                    bead.faceStyle !== 'carved'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'bg-white text-slate-700 ring-1 ring-slate-200'
                  }`}
                >
                  ▲ Raised Letters
                </button>
                <button
                  type="button"
                  onClick={() => setFace('carved')}
                  className={`h-9 rounded-xl text-xs font-extrabold ${
                    bead.faceStyle === 'carved'
                      ? 'bg-rose-500 text-white shadow-sm'
                      : 'bg-white text-slate-700 ring-1 ring-slate-200'
                  }`}
                >
                  ▼ Carved Letters
                </button>
              </div>
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-600">
                  <span>Letter / Stamp Size</span>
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
                <div className="flex justify-between text-[11px] font-extrabold text-slate-600">
                  <span>{bead.faceStyle === 'carved' ? 'Carve Depth' : 'Raise Height'}</span>
                  <span className="text-rose-600">{reliefMm.toFixed(1)} mm</span>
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
          )}

          {tab === 'fit' && (
            <div className="flex flex-col gap-2.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <div className="flex flex-col gap-1">
                <div className="flex justify-between text-[11px] font-extrabold text-slate-600">
                  <span>Cord Hole Size</span>
                  <span className="text-emerald-700">{bead.holeDiameter.toFixed(1)} mm</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={5}
                  step={0.2}
                  value={bead.holeDiameter}
                  onChange={(e) => updateBeadConfig({ holeDiameter: Number(e.target.value) }, true)}
                  className="kid-slider w-full"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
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
                    className={`h-8 rounded-xl text-[11px] font-extrabold transition ${
                      bead.pattern === pat.id
                        ? 'bg-[#7B2CBF] text-white shadow-sm'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200'
                    }`}
                  >
                    {pat.label}
                  </button>
                ))}
              </div>

              {bead.pattern !== 'rainbow' && (
                <div className="flex flex-col gap-2 pt-0.5">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-extrabold uppercase text-slate-500">
                      Bead Color
                    </span>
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
                  </div>
                  {bead.pattern === 'alternating' && (
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-extrabold uppercase text-slate-500">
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
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-extrabold uppercase text-slate-500">
                        Letter Color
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
            </div>
          )}

          <button
            type="button"
            onClick={() => setMode('shape')}
            className="toy-btn mt-auto flex h-10 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#7B2CBF] text-xs font-extrabold text-white shadow-toy hover:bg-purple-800"
          >
            <Shapes className="h-4 w-4" />
            Remix in Free CAD Lab
          </button>
        </div>
      )}
    </div>
  );
};
