import React, { useState } from 'react';
import { Dices, Layers, Shapes, UserRound } from 'lucide-react';
import {
  PAL_BODIES,
  PAL_FACES,
  PAL_GEARS,
  PAL_HATS,
  PAL_PRESET_CHARACTERS,
} from '../catalog/palParts';
import { useKidCadStore } from '../store/useKidCadStore';
import { PalColorSlot } from '../types/scene';
import { FILAMENT_COLORS } from '../utils/constants';

type PalTab = 'body' | 'face' | 'hat' | 'gear';

const COLOR_SLOTS: { id: PalColorSlot; label: string }[] = [
  { id: 'body', label: 'Body' },
  { id: 'head', label: 'Head' },
  { id: 'limbs', label: 'Limbs' },
  { id: 'face', label: 'Face' },
  { id: 'hat', label: 'Hat' },
  { id: 'gear', label: 'Gear' },
];

export const PalStudioPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const pal = useKidCadStore((s) => s.palConfig);
  const activePalSlot = useKidCadStore((s) => s.activePalSlot);
  const setActivePalSlot = useKidCadStore((s) => s.setActivePalSlot);
  const updatePalConfig = useKidCadStore((s) => s.updatePalConfig);
  const setPalPartColor = useKidCadStore((s) => s.setPalPartColor);
  const randomizePal = useKidCadStore((s) => s.randomizePal);
  const setMode = useKidCadStore((s) => s.setMode);

  const [tab, setTab] = useState<PalTab>('body');

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Compact 4-Tab Bar */}
      <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-slate-100 px-2 py-2">
        {(
          [
            { id: 'body', label: 'Body' },
            { id: 'face', label: 'Face' },
            { id: 'hat', label: 'Hat' },
            { id: 'gear', label: 'Gear' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-xl text-[11px] font-extrabold transition ${
              tab === t.id
                ? 'bg-[#2B7DE9] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Zero-Scroll Horizontal Active Tray (wraps cleanly on desktop!) */}
      <div className="shrink-0 border-b border-slate-100 px-2.5 py-2">
        {tab === 'body' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            {PAL_BODIES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => updatePalConfig({ bodyStyle: b.id })}
                className={`toy-btn flex h-12 min-w-[60px] shrink-0 flex-col items-center justify-center rounded-xl px-2 text-[10px] font-extrabold ${
                  pal.bodyStyle === b.id
                    ? 'bg-[#2B7DE9] text-white shadow-sm'
                    : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                }`}
              >
                <span className="text-base leading-none">{b.emoji}</span>
                <span className="mt-0.5">{b.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={randomizePal}
              className="toy-btn flex h-12 min-w-[60px] shrink-0 flex-col items-center justify-center rounded-xl bg-amber-100 px-2 text-[10px] font-extrabold text-amber-900 hover:bg-amber-200"
            >
              <Dices className="h-4 w-4" />
              <span className="mt-0.5">Shuffle</span>
            </button>
          </div>
        )}

        {tab === 'face' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            {PAL_FACES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => updatePalConfig({ faceId: f.id })}
                className={`toy-btn flex h-12 min-w-[56px] shrink-0 flex-col items-center justify-center rounded-xl px-2 text-[10px] font-extrabold ${
                  pal.faceId === f.id
                    ? 'bg-[#7B2CBF] text-white shadow-sm'
                    : 'bg-purple-50 text-purple-900 hover:bg-purple-100'
                }`}
              >
                <span className="text-base leading-none">{f.emoji}</span>
                <span className="mt-0.5">{f.label}</span>
              </button>
            ))}
          </div>
        )}

        {tab === 'hat' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            {PAL_HATS.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => updatePalConfig({ hatId: h.id })}
                className={`toy-btn flex h-12 min-w-[56px] shrink-0 flex-col items-center justify-center rounded-xl px-2 text-[10px] font-extrabold ${
                  pal.hatId === h.id
                    ? 'bg-[#F77F00] text-white shadow-sm'
                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                <span className="text-base leading-none">{h.emoji}</span>
                <span className="mt-0.5">{h.label}</span>
              </button>
            ))}
          </div>
        )}

        {tab === 'gear' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            {PAL_GEARS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => updatePalConfig({ gearId: g.id })}
                className={`toy-btn flex h-12 min-w-[56px] shrink-0 flex-col items-center justify-center rounded-xl px-2 text-[10px] font-extrabold ${
                  pal.gearId === g.id
                    ? 'bg-[#2A9D8F] text-white shadow-sm'
                    : 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <span className="text-base leading-none">{g.emoji}</span>
                <span className="mt-0.5">{g.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Desktop / Expanded Controls */}
      {!compact && (
        <div className="nice-scroll flex flex-1 flex-col gap-3 overflow-y-auto p-3.5">
          {/* Randomize & Quick Presets */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Quick Pals
              </span>
              <button
                type="button"
                onClick={randomizePal}
                className="flex h-7 items-center gap-1 rounded-lg bg-amber-100 px-2.5 text-[11px] font-extrabold text-amber-900 hover:bg-amber-200"
              >
                <Dices className="h-3.5 w-3.5" />
                Randomize
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {PAL_PRESET_CHARACTERS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() =>
                    updatePalConfig({
                      ...JSON.parse(JSON.stringify(p.config)),
                      layout: pal.layout,
                    })
                  }
                  className="flex h-9 items-center gap-1.5 rounded-xl bg-slate-100 px-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-200"
                >
                  <span>{p.emoji}</span>
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Print Layout Toggle: Display Pose vs Flat Print Bed */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Print Layout
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => updatePalConfig({ layout: 'display' })}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition ${
                  pal.layout === 'display'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <UserRound className="h-3.5 w-3.5" />
                Standing Pose
              </button>
              <button
                type="button"
                onClick={() => updatePalConfig({ layout: 'flat' })}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition ${
                  pal.layout === 'flat'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Flat Print Bed
              </button>
            </div>
            <p className="text-[10px] font-bold text-slate-500">
              Tip: Use <b>Flat Print Bed</b> for zero-support Toybox prints! Tap any 3D part to
              recolor it.
            </p>
          </div>

          {/* Per-Part Color Slot Picker */}
          <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <span className="text-[10px] font-extrabold uppercase text-slate-500">
              Part Colors
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {COLOR_SLOTS.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setActivePalSlot(slot.id)}
                  className={`flex h-8 items-center gap-1.5 rounded-xl px-2 text-[11px] font-extrabold transition ${
                    activePalSlot === slot.id
                      ? 'bg-white text-slate-900 shadow-sm ring-2 ring-sky-500'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-slate-300"
                    style={{ backgroundColor: pal.colors[slot.id] }}
                  />
                  <span>{slot.label}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-9 gap-1 pt-1">
              {FILAMENT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setPalPartColor(activePalSlot, c.hex)}
                  aria-label={`Color ${activePalSlot} ${c.name}`}
                  className={`h-7 w-7 rounded-lg transition ${
                    pal.colors[activePalSlot].toUpperCase() === c.hex.toUpperCase()
                      ? 'ring-2 ring-sky-500 ring-offset-2'
                      : 'ring-1 ring-slate-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Size Scale & Snap-Fit Gap Sliders */}
          <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Size</span>
                <span className="text-sky-700">{Math.round(pal.scaleMm * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={pal.scaleMm}
                onChange={(e) => updatePalConfig({ scaleMm: Number(e.target.value) }, true)}
                className="kid-slider w-full"
              />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Snap Gap</span>
                <span className="text-emerald-700">{(pal.snapGapMm ?? 0.4).toFixed(1)}mm</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={0.8}
                step={0.1}
                value={pal.snapGapMm ?? 0.4}
                onChange={(e) => updatePalConfig({ snapGapMm: Number(e.target.value) }, true)}
                className="kid-slider w-full"
              />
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
