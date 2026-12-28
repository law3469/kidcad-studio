import React, { useState } from 'react';
import { Download, Pause, Play, Shapes } from 'lucide-react';
import {
  FLEXI_ADDONS,
  FLEXI_CREATURES,
  FLEXI_HEADS,
  FLEXI_SIDES,
  FLEXI_TAILS,
} from '../catalog/flexiParts';
import { useKidCadStore } from '../store/useKidCadStore';
import { FILAMENT_COLORS } from '../utils/constants';
import { buildFlexiColoredParts } from '../utils/flexiBuilder';
import { geometryToBinarySTL, triggerDownload } from '../utils/exportPipeline';
import { safeMerge } from '../utils/geometryBuilder';

type FlexiTab = 'creature' | 'head' | 'sides' | 'links';

export const FlexiStudioPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const flexi = useKidCadStore((s) => s.flexiConfig);
  const flexiWiggle = useKidCadStore((s) => s.flexiWiggle);
  const selectFlexiCreature = useKidCadStore((s) => s.selectFlexiCreature);
  const updateFlexiConfig = useKidCadStore((s) => s.updateFlexiConfig);
  const toggleFlexiWiggle = useKidCadStore((s) => s.toggleFlexiWiggle);
  const setMode = useKidCadStore((s) => s.setMode);
  const showToast = useKidCadStore((s) => s.showToast);

  const [tab, setTab] = useState<FlexiTab>('creature');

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

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Compact 4-Tab Bar */}
      <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-slate-100 px-2 py-2">
        {(
          [
            { id: 'creature', label: 'Creature' },
            { id: 'head', label: 'Head/Tail' },
            { id: 'sides', label: 'Sides' },
            { id: 'links', label: 'Links' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-xl text-[11px] font-extrabold transition ${
              tab === t.id
                ? 'bg-[#2A9D8F] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Zero-Scroll Horizontal Active Tray (wraps cleanly on desktop!) */}
      <div className="shrink-0 border-b border-slate-100 px-2.5 py-2">
        {tab === 'creature' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            {FLEXI_CREATURES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => selectFlexiCreature(c.id)}
                className={`toy-btn flex h-12 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl px-1.5 text-[10px] font-extrabold ${
                  flexi.creature === c.id
                    ? 'bg-[#2A9D8F] text-white shadow-sm'
                    : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <span className="text-base leading-none">{c.emoji}</span>
                <span className="mt-0.5">{c.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={toggleFlexiWiggle}
              className={`toy-btn flex h-12 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl px-1.5 text-[10px] font-extrabold ${
                flexiWiggle
                  ? 'bg-amber-400 text-slate-900 shadow-sm'
                  : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
              }`}
            >
              {flexiWiggle ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span className="mt-0.5">{flexiWiggle ? 'Stop' : 'Play'}</span>
            </button>
          </div>
        )}

        {tab === 'head' && (
          <div className={compact ? 'flex gap-1.5 overflow-x-auto pb-0.5' : 'flex flex-col gap-2'}>
            <div className={compact ? 'flex gap-1.5' : 'flex flex-col gap-1'}>
              {!compact && <span className="text-[10px] font-extrabold uppercase text-slate-400">Head</span>}
              <div className="flex flex-wrap gap-1.5">
                {FLEXI_HEADS.map((h) => (
                  <button
                    key={`h-${h.id}`}
                    type="button"
                    onClick={() => updateFlexiConfig({ headId: h.id })}
                    className={`toy-btn flex h-11 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl px-1.5 text-[10px] font-extrabold ${
                      flexi.headId === h.id
                        ? 'bg-[#2B7DE9] text-white shadow-sm'
                        : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                    }`}
                  >
                    <span className="text-base leading-none">{h.emoji}</span>
                    <span className="mt-0.5">{h.label}</span>
                  </button>
                ))}
              </div>
            </div>
            {compact && <div className="mx-0.5 w-px shrink-0 bg-slate-200" />}
            <div className={compact ? 'flex gap-1.5' : 'flex flex-col gap-1'}>
              {!compact && <span className="text-[10px] font-extrabold uppercase text-slate-400">Tail</span>}
              <div className="flex flex-wrap gap-1.5">
                {FLEXI_TAILS.map((tl) => (
                  <button
                    key={`t-${tl.id}`}
                    type="button"
                    onClick={() => updateFlexiConfig({ tailId: tl.id })}
                    className={`toy-btn flex h-11 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl px-1.5 text-[10px] font-extrabold ${
                      flexi.tailId === tl.id
                        ? 'bg-[#7B2CBF] text-white shadow-sm'
                        : 'bg-purple-50 text-purple-900 hover:bg-purple-100'
                    }`}
                  >
                    <span className="text-base leading-none">{tl.emoji}</span>
                    <span className="mt-0.5">{tl.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'sides' && (
          <div className={compact ? 'flex gap-1.5 overflow-x-auto pb-0.5' : 'flex flex-col gap-2'}>
            <div className={compact ? 'flex gap-1.5' : 'flex flex-col gap-1'}>
              {!compact && <span className="text-[10px] font-extrabold uppercase text-slate-400">Sides</span>}
              <div className="flex flex-wrap gap-1.5">
                {FLEXI_SIDES.map((s) => (
                  <button
                    key={`s-${s.id}`}
                    type="button"
                    onClick={() => updateFlexiConfig({ sidesId: s.id })}
                    className={`toy-btn flex h-11 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl px-1.5 text-[10px] font-extrabold ${
                      flexi.sidesId === s.id
                        ? 'bg-[#F77F00] text-white shadow-sm'
                        : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    <span className="text-base leading-none">{s.emoji}</span>
                    <span className="mt-0.5">{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
            {compact && <div className="mx-0.5 w-px shrink-0 bg-slate-200" />}
            <div className={compact ? 'flex gap-1.5' : 'flex flex-col gap-1'}>
              {!compact && <span className="text-[10px] font-extrabold uppercase text-slate-400">Back Add-On</span>}
              <div className="flex flex-wrap gap-1.5">
                {FLEXI_ADDONS.map((a) => (
                  <button
                    key={`a-${a.id}`}
                    type="button"
                    onClick={() => updateFlexiConfig({ addonId: a.id })}
                    className={`toy-btn flex h-11 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl px-1.5 text-[10px] font-extrabold ${
                      flexi.addonId === a.id
                        ? 'bg-[#E63946] text-white shadow-sm'
                        : 'bg-rose-50 text-rose-900 hover:bg-rose-100'
                    }`}
                  >
                    <span className="text-base leading-none">{a.emoji}</span>
                    <span className="mt-0.5">{a.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'links' && (
          <div className="flex items-center gap-3 px-1">
            <span className="whitespace-nowrap text-[11px] font-extrabold text-slate-600">
              Links
            </span>
            <input
              type="range"
              min={3}
              max={10}
              step={1}
              value={flexi.links}
              onChange={(e) => updateFlexiConfig({ links: Number(e.target.value) }, true)}
              className="kid-slider flex-1"
            />
            <span className="w-8 text-right text-xs font-black text-emerald-700">
              {flexi.links}
            </span>
          </div>
        )}
      </div>

      {/* Desktop / Expanded Controls */}
      {!compact && (
        <div className="nice-scroll flex flex-1 flex-col gap-3 overflow-y-auto p-3.5">
          {/* Wiggle Preview + Test Print CTA */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={toggleFlexiWiggle}
              className={`toy-btn flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition ${
                flexiWiggle
                  ? 'bg-amber-400 text-slate-900 shadow-sm'
                  : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
              }`}
            >
              {flexiWiggle ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {flexiWiggle ? 'Stop Wiggle' : 'Wiggle Preview'}
            </button>

            <button
              type="button"
              onClick={handleTestPairDownload}
              className="toy-btn flex h-10 items-center justify-center gap-1.5 rounded-xl bg-sky-100 text-xs font-extrabold text-sky-900 hover:bg-sky-200"
              title="Download a fast 2-link STL to verify your printer's hinge clearance"
            >
              <Download className="h-4 w-4" />
              2-Link Test STL
            </button>
          </div>

          {/* 45° Diagonal Fit for Long Creatures on Toybox Luna */}
          <button
            type="button"
            onClick={() => {
              const st = useKidCadStore.getState();
              const obj = st.objects.find((o) => o.kind === 'flexi');
              if (!obj) return;
              const isDiag = Math.abs(obj.rotation[1] - Math.PI / 4) < 0.08;
              st.updateObject(obj.id, {
                rotation: [0, isDiag ? 0 : Math.PI / 4, 0],
              });
              showToast(isDiag ? 'Straightened to 0°' : 'Rotated 45° to fit diagonally!');
            }}
            className="toy-btn flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-50 text-xs font-extrabold text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-100"
          >
            ↻ Toggle 45° Diagonal Fit (Fits Longer Links!)
          </button>

          {/* Hinge Clearance & Body Taper Sliders */}
          <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-700">
              <span>Hinge Gap (Print-in-Place)</span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-800">
                {flexi.clearanceMm.toFixed(1)} mm
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={1.2}
              step={0.1}
              value={flexi.clearanceMm}
              onChange={(e) =>
                updateFlexiConfig({ clearanceMm: Number(e.target.value) }, true)
              }
              className="kid-slider w-full"
            />
            <div className="flex items-center justify-between pt-1 text-[11px] font-extrabold text-slate-700">
              <span>Body Taper</span>
              <span className="text-[10px] font-black text-sky-700">
                {Math.round((flexi.taper ?? 1.0) * 100)}%
              </span>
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
            <p className="text-[10px] font-bold text-slate-500">
              0.8 mm gap prints freely with zero fusing on Toybox Alpha/Luna and home FDM
              printers.
            </p>
          </div>

          {/* Body & Accent Filament Colors */}
          <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-500">
                Body Color
              </span>
              <div className="grid grid-cols-9 gap-1">
                {FILAMENT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => updateFlexiConfig({ bodyColor: c.hex })}
                    aria-label={`Body color ${c.name}`}
                    className={`h-7 w-7 rounded-lg transition ${
                      flexi.bodyColor.toUpperCase() === c.hex.toUpperCase()
                        ? 'ring-2 ring-sky-500 ring-offset-2'
                        : 'ring-1 ring-slate-300'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-1 pt-1">
              <span className="text-[10px] font-extrabold uppercase text-slate-500">
                Accent Color (Eyes / Spikes / Fins)
              </span>
              <div className="grid grid-cols-9 gap-1">
                {FILAMENT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => updateFlexiConfig({ accentColor: c.hex })}
                    aria-label={`Accent color ${c.name}`}
                    className={`h-7 w-7 rounded-lg transition ${
                      flexi.accentColor.toUpperCase() === c.hex.toUpperCase()
                        ? 'ring-2 ring-sky-500 ring-offset-2'
                        : 'ring-1 ring-slate-300'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMode('shape')}
            className="toy-btn mt-auto flex h-11 items-center justify-center gap-2 rounded-2xl bg-[#7B2CBF] text-xs font-extrabold text-white shadow-toy hover:bg-purple-800"
          >
            <Shapes className="h-4 w-4" />
            Remix in Free CAD Lab
          </button>
        </div>
      )}
    </div>
  );
};
