import React, { useState } from 'react';
import {
  Circle,
  Crown,
  Heart,
  Hexagon,
  PawPrint,
  Shapes,
  Square,
  Star,
  Zap,
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { BeadFaceStyle, BeadPattern, BeadShape, StampType } from '../types/scene';
import { FILAMENT_COLORS } from '../utils/constants';

type BeadTab = 'letters' | 'shape' | 'stamps' | 'size';

const SHAPES: { id: BeadShape; label: string; icon: React.ReactNode }[] = [
  { id: 'round', label: 'Round', icon: <Circle className="h-4 w-4" /> },
  { id: 'cube', label: 'Cube', icon: <Square className="h-4 w-4" /> },
  { id: 'heart', label: 'Heart', icon: <Heart className="h-4 w-4" /> },
  { id: 'star', label: 'Star', icon: <Star className="h-4 w-4" /> },
  { id: 'hex', label: 'Hex', icon: <Hexagon className="h-4 w-4" /> },
];

const STAMPS: { id: StampType; label: string; icon: React.ReactNode }[] = [
  { id: 'star', label: 'Star', icon: <Star className="h-4 w-4" /> },
  { id: 'heart', label: 'Heart', icon: <Heart className="h-4 w-4" /> },
  { id: 'crown', label: 'Crown', icon: <Crown className="h-4 w-4" /> },
  { id: 'bolt', label: 'Bolt', icon: <Zap className="h-4 w-4" /> },
  { id: 'paw', label: 'Paw', icon: <PawPrint className="h-4 w-4" /> },
  { id: 'circle', label: 'Dot', icon: <Circle className="h-4 w-4" /> },
  { id: 'square', label: 'Gem', icon: <Square className="h-4 w-4" /> },
];

export const BeadStudioPanel: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const bead = useKidCadStore((s) => s.beadConfig);
  const updateBeadConfig = useKidCadStore((s) => s.updateBeadConfig);
  const setMode = useKidCadStore((s) => s.setMode);

  const [tab, setTab] = useState<BeadTab>('letters');

  const setFace = (faceStyle: BeadFaceStyle) => updateBeadConfig({ faceStyle });
  const setPattern = (pattern: BeadPattern) => updateBeadConfig({ pattern });

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Compact 4-Tab Bar */}
      <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-slate-100 px-2 py-2">
        {(
          [
            { id: 'letters', label: 'Letters' },
            { id: 'shape', label: 'Shape' },
            { id: 'stamps', label: 'Stamps' },
            { id: 'size', label: 'Hole/Fit' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`h-9 rounded-xl text-[11px] font-extrabold transition ${
              tab === t.id
                ? 'bg-[#E63946] text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Zero-Scroll Horizontal Active Tray (wraps cleanly on desktop!) */}
      <div className="shrink-0 border-b border-slate-100 px-2.5 py-2">
        {tab === 'letters' && (
          <div className={`flex items-center gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            <input
              type="text"
              maxLength={8}
              value={bead.word}
              onChange={(e) => updateBeadConfig({ word: e.target.value }, true)}
              placeholder="NAME..."
              aria-label="Letters for beads"
              className="h-10 w-24 shrink-0 rounded-xl border-2 border-slate-200 bg-slate-50 px-2 font-display text-sm font-bold uppercase tracking-wider text-slate-900 outline-none focus:border-rose-400"
            />
            {(
              [
                { id: 'raised', label: '▲ Raise' },
                { id: 'carved', label: '▼ Carve' },
                { id: 'stamp', label: '★ Stamp' },
              ] as const
            ).map((fs) => (
              <button
                key={fs.id}
                type="button"
                onClick={() => setFace(fs.id)}
                className={`toy-btn flex h-10 shrink-0 items-center justify-center rounded-xl px-2.5 text-[11px] font-extrabold ${
                  bead.faceStyle === fs.id
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {fs.label}
              </button>
            ))}
          </div>
        )}

        {tab === 'shape' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            {SHAPES.map((sh) => (
              <button
                key={sh.id}
                type="button"
                onClick={() => updateBeadConfig({ shape: sh.id })}
                className={`toy-btn flex h-12 min-w-[56px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-extrabold ${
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
        )}

        {tab === 'stamps' && (
          <div className={`flex gap-1.5 ${compact ? 'overflow-x-auto pb-0.5' : 'flex-wrap'}`}>
            {STAMPS.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => updateBeadConfig({ faceStyle: 'stamp', stamp: st.id })}
                className={`toy-btn flex h-12 min-w-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-extrabold ${
                  bead.faceStyle === 'stamp' && bead.stamp === st.id
                    ? 'bg-[#F77F00] text-white shadow-sm'
                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                {st.icon}
                <span>{st.label}</span>
              </button>
            ))}
          </div>
        )}

        {tab === 'size' && (
          <div className="flex items-center gap-3 px-1">
            <span className="whitespace-nowrap text-[11px] font-extrabold text-slate-600">
              Cord Hole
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
            <span className="w-10 text-right text-xs font-black text-rose-600">
              {bead.holeDiameter.toFixed(1)}mm
            </span>
          </div>
        )}
      </div>

      {/* Desktop / Expanded Controls */}
      {!compact && (
        <div className="nice-scroll flex flex-1 flex-col gap-3 overflow-y-auto p-3.5">
          {/* Color Pattern */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Color Pattern
            </span>
            <div className="grid grid-cols-3 gap-1.5">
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
                  className={`h-9 rounded-xl text-xs font-extrabold transition ${
                    bead.pattern === pat.id
                      ? 'bg-[#7B2CBF] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {pat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Primary & Letter Accent Swatches */}
          {bead.pattern !== 'rainbow' && (
            <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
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
                      className={`h-7 w-7 rounded-lg transition ${
                        bead.primaryColor.toUpperCase() === c.hex.toUpperCase()
                          ? 'ring-2 ring-sky-500 ring-offset-2'
                          : 'ring-1 ring-slate-300'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>

              {bead.pattern === 'alternating' && (
                <div className="flex flex-col gap-1 pt-1">
                  <span className="text-[10px] font-extrabold uppercase text-slate-500">
                    Alternating Color
                  </span>
                  <div className="grid grid-cols-9 gap-1">
                    {FILAMENT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateBeadConfig({ secondaryColor: c.hex })}
                        aria-label={`Second color ${c.name}`}
                        className={`h-7 w-7 rounded-lg transition ${
                          bead.secondaryColor.toUpperCase() === c.hex.toUpperCase()
                            ? 'ring-2 ring-sky-500 ring-offset-2'
                            : 'ring-1 ring-slate-300'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {bead.faceStyle !== 'carved' && (
                <div className="flex flex-col gap-1 pt-1">
                  <span className="text-[10px] font-extrabold uppercase text-slate-500">
                    Letter / Stamp Color
                  </span>
                  <div className="grid grid-cols-9 gap-1">
                    {FILAMENT_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => updateBeadConfig({ accentColor: c.hex })}
                        aria-label={`Accent color ${c.name}`}
                        className={`h-7 w-7 rounded-lg transition ${
                          bead.accentColor.toUpperCase() === c.hex.toUpperCase()
                            ? 'ring-2 ring-sky-500 ring-offset-2'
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

          {/* Bead Size & Thickness Sliders */}
          <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Size</span>
                <span className="text-sky-700">{bead.beadSize}mm</span>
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
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Thick</span>
                <span className="text-sky-700">{bead.thickness}mm</span>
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
