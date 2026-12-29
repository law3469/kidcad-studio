import React, { useState } from 'react';
import { Ban, Circle, Download, Minus, Pause, Play, Plus } from 'lucide-react';
import {
  FLEXI_ADDONS,
  FLEXI_CREATURES,
  FLEXI_HEADS,
  FLEXI_SIDES,
  FLEXI_TAILS,
} from '../catalog/flexiParts';
import { useKidCadStore } from '../store/useKidCadStore';
import { buildFlexiColoredParts } from '../utils/flexiBuilder';
import { geometryToBinarySTL, triggerDownload } from '../utils/exportPipeline';
import { safeMerge } from '../utils/geometryBuilder';
import { EditorPageDef, PagedCardShell, SwatchRow } from './PagedCardShell';

const FLEXI_HEAD_ICON: Record<string, string> = {
  gator: '/icons/flexi/gator.webp',
  snake: '/icons/flexi/snake.webp',
  dragon: '/icons/flexi/dragon.webp',
  shark: '/icons/flexi/shark.webp',
  bug: '/icons/flexi/caterpillar.webp',
};

const FLEXI_TAIL_ICON: Record<string, string> = {
  spiky: '/icons/addons/spikes.webp',
  rattle: '/icons/flexi/snake.webp',
  spade: '/icons/flexi/dragon.webp',
  fluke: '/icons/flexi/whale.webp',
};

const FLEXI_SIDE_ICON: Record<string, string> = {
  legs: '/icons/flexi/gecko.webp',
  fins: '/icons/flexi/shark.webp',
  wings: '/icons/addons/wings.webp',
  nubs: '/icons/flexi/caterpillar.webp',
};

const FLEXI_ADDON_ICON: Record<string, string> = {
  scutes: '/icons/flexi/gator.webp',
  spikes: '/icons/addons/spikes.webp',
  dorsal: '/icons/flexi/shark.webp',
  stripes: '/icons/flexi/snake.webp',
  dots: '/icons/flexi/caterpillar.webp',
};

type FlexiPage = 'creature' | 'head' | 'sides' | 'print';

const PAGES: EditorPageDef<FlexiPage>[] = [
  { id: 'creature', label: 'Creature' },
  { id: 'head', label: 'Head/Tail' },
  { id: 'sides', label: 'Sides' },
  { id: 'print', label: 'Print' },
];

export const FlexiStudioPanel: React.FC<{ compact?: boolean }> = () => {
  const flexi = useKidCadStore((s) => s.flexiConfig);
  const flexiWiggle = useKidCadStore((s) => s.flexiWiggle);
  const selectFlexiCreature = useKidCadStore((s) => s.selectFlexiCreature);
  const updateFlexiConfig = useKidCadStore((s) => s.updateFlexiConfig);
  const toggleFlexiWiggle = useKidCadStore((s) => s.toggleFlexiWiggle);
  const setMode = useKidCadStore((s) => s.setMode);
  const showToast = useKidCadStore((s) => s.showToast);

  const [page, setPage] = useState<FlexiPage>('creature');

  const handleTestPairDownload = () => {
    const parts = buildFlexiColoredParts(flexi, true);
    const merged = safeMerge(parts.map((p) => p.geometry));
    parts.forEach((p) => p.geometry.dispose());
    if (!merged) return;
    const stl = geometryToBinarySTL(merged);
    merged.dispose();
    triggerDownload(
      new Blob([stl], { type: 'model/stl' }),
      `kidcad-flexi-${flexi.creature}-2link-test.stl`
    );
    showToast('Downloaded 2-link hinge test STL (~15 min print)!');
  };

  const handleToggleDiagonal = () => {
    const st = useKidCadStore.getState();
    const obj = st.objects.find((o) => o.kind === 'flexi');
    if (!obj) return;
    const isDiag = Math.abs(obj.rotation[1] - Math.PI / 4) < 0.08;
    st.updateObject(obj.id, { rotation: [0, isDiag ? 0 : Math.PI / 4, 0] });
    showToast(isDiag ? 'Straightened to 0°' : 'Rotated 45° to fit diagonally!');
  };

  const pinnedBar = (
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={toggleFlexiWiggle}
        className={`toy-btn flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl text-[11px] font-extrabold transition ${
          flexiWiggle
            ? 'bg-amber-400 text-slate-900 shadow-sm'
            : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
        }`}
      >
        {flexiWiggle ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {flexiWiggle ? 'Stop Wiggle' : 'Wiggle'}
      </button>

      <div className="flex h-8 shrink-0 items-center gap-1 rounded-xl bg-slate-100 px-1.5">
        <span className="text-[10px] font-extrabold text-slate-500">Links</span>
        <button
          type="button"
          onClick={() => updateFlexiConfig({ links: Math.max(3, flexi.links - 1) })}
          aria-label="Remove link"
          className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm"
        >
          <Minus className="h-3 w-3" />
        </button>
        <span className="w-5 text-center text-xs font-black text-emerald-700">{flexi.links}</span>
        <button
          type="button"
          onClick={() => updateFlexiConfig({ links: Math.min(10, flexi.links + 1) })}
          aria-label="Add link"
          className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );

  return (
    <PagedCardShell
      pages={PAGES}
      activePage={page}
      onSelectPage={setPage}
      accentClass="bg-[#2A9D8F]"
      pinnedBar={pinnedBar}
      onRemixCad={() => setMode('shape')}
    >
      {page === 'creature' && (
        <>
          <div className="grid grid-cols-5 gap-1.5">
            {FLEXI_CREATURES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => selectFlexiCreature(c.id)}
                className={`toy-btn flex h-14 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                  flexi.creature === c.id
                    ? 'border-[#2A9D8F] bg-emerald-50 text-emerald-900 shadow-sm ring-2 ring-[#2A9D8F]/40'
                    : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-emerald-300'
                }`}
              >
                <img
                  src={`/icons/flexi/${c.id}.webp`}
                  alt={c.label}
                  className="h-9 w-9 rounded-lg object-cover"
                  loading="lazy"
                />
                <span className="mt-0.5 truncate leading-none">{c.label}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleToggleDiagonal}
              className="toy-btn flex h-9 items-center justify-center rounded-xl bg-indigo-50 text-[11px] font-extrabold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-100"
            >
              ↻ 45° Diagonal Fit
            </button>
            <button
              type="button"
              onClick={handleTestPairDownload}
              className="toy-btn flex h-9 items-center justify-center gap-1 rounded-xl bg-sky-100 text-[11px] font-extrabold text-sky-900 hover:bg-sky-200"
            >
              <Download className="h-3.5 w-3.5" />
              2-Link Test STL
            </button>
          </div>
        </>
      )}

      {page === 'head' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Head
            </span>
            <div className="grid grid-cols-5 gap-1">
              {FLEXI_HEADS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => updateFlexiConfig({ headId: h.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                    flexi.headId === h.id
                      ? 'border-[#2B7DE9] bg-sky-50 text-sky-900 shadow-sm ring-1 ring-[#2B7DE9]/40'
                      : 'border-slate-200 bg-[#FFF9F0] text-slate-800'
                  }`}
                >
                  <img
                    src={FLEXI_HEAD_ICON[h.id]}
                    alt={h.label}
                    className="h-7 w-7 rounded-md object-cover"
                    loading="lazy"
                  />
                  <span className="mt-0.5 leading-none">{h.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Tail
            </span>
            <div className="grid grid-cols-5 gap-1">
              {FLEXI_TAILS.map((tl) => (
                <button
                  key={tl.id}
                  type="button"
                  onClick={() => updateFlexiConfig({ tailId: tl.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                    flexi.tailId === tl.id
                      ? 'border-[#7B2CBF] bg-purple-50 text-purple-900 shadow-sm ring-1 ring-[#7B2CBF]/40'
                      : 'border-slate-200 bg-[#FFF9F0] text-slate-800'
                  }`}
                >
                  {FLEXI_TAIL_ICON[tl.id] ? (
                    <img
                      src={FLEXI_TAIL_ICON[tl.id]}
                      alt={tl.label}
                      className="h-7 w-7 rounded-md object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Circle className="h-5 w-5 text-slate-400" />
                  )}
                  <span className="mt-0.5 leading-none">{tl.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {page === 'sides' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Sides (Legs / Fins / Wings)
            </span>
            <div className="grid grid-cols-5 gap-1">
              {FLEXI_SIDES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateFlexiConfig({ sidesId: s.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                    flexi.sidesId === s.id
                      ? 'border-[#F77F00] bg-amber-50 text-amber-900 shadow-sm ring-1 ring-[#F77F00]/40'
                      : 'border-slate-200 bg-[#FFF9F0] text-slate-800'
                  }`}
                >
                  {FLEXI_SIDE_ICON[s.id] ? (
                    <img
                      src={FLEXI_SIDE_ICON[s.id]}
                      alt={s.label}
                      className="h-7 w-7 rounded-md object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Ban className="h-5 w-5 text-slate-400" />
                  )}
                  <span className="mt-0.5 leading-none">{s.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Back Add-On
            </span>
            <div className="grid grid-cols-6 gap-1">
              {FLEXI_ADDONS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => updateFlexiConfig({ addonId: a.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9px] font-extrabold transition ${
                    flexi.addonId === a.id
                      ? 'border-[#E63946] bg-rose-50 text-rose-900 shadow-sm ring-1 ring-[#E63946]/40'
                      : 'border-slate-200 bg-[#FFF9F0] text-slate-800'
                  }`}
                >
                  {FLEXI_ADDON_ICON[a.id] ? (
                    <img
                      src={FLEXI_ADDON_ICON[a.id]}
                      alt={a.label}
                      className="h-7 w-7 rounded-md object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Minus className="h-5 w-5 text-slate-400" />
                  )}
                  <span className="mt-0.5 truncate leading-none">{a.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {page === 'print' && (
        <>
          <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-2 ring-1 ring-slate-200">
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Hinge Gap</span>
                <span className="text-emerald-700">{flexi.clearanceMm.toFixed(1)}mm</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.2}
                step={0.1}
                value={flexi.clearanceMm}
                onChange={(e) => updateFlexiConfig({ clearanceMm: Number(e.target.value) }, true)}
                className="kid-slider w-full"
              />
            </div>
            <div className="flex flex-col gap-0.5">
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Taper</span>
                <span className="text-sky-700">{Math.round((flexi.taper ?? 1.0) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.2}
                step={0.05}
                value={flexi.taper ?? 1.0}
                onChange={(e) => updateFlexiConfig({ taper: Number(e.target.value) }, true)}
                className="kid-slider w-full"
              />
            </div>
          </div>
          <SwatchRow
            label="Body Color"
            selectedHex={flexi.bodyColor}
            onPick={(hex) => updateFlexiConfig({ bodyColor: hex })}
          />
          <SwatchRow
            label="Accent Color"
            selectedHex={flexi.accentColor}
            onPick={(hex) => updateFlexiConfig({ accentColor: hex })}
          />
        </>
      )}
    </PagedCardShell>
  );
};
