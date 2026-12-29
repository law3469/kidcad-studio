import React, { useState } from 'react';
import { Ban, Dices, Layers, UserRound } from 'lucide-react';
import {
  PAL_BODIES,
  PAL_FACES,
  PAL_GEARS,
  PAL_HATS,
  PAL_PRESET_CHARACTERS,
} from '../catalog/palParts';
import { useKidCadStore } from '../store/useKidCadStore';
import { PalColorSlot } from '../types/scene';
import { EditorPageDef, PagedCardShell, SwatchRow } from './PagedCardShell';

type PalPage = 'body' | 'face' | 'hat' | 'gear' | 'color';

const PAGES: EditorPageDef<PalPage>[] = [
  { id: 'body', label: 'Body' },
  { id: 'face', label: 'Face' },
  { id: 'hat', label: 'Hat' },
  { id: 'gear', label: 'Gear' },
  { id: 'color', label: 'Color' },
];

const COLOR_SLOTS: { id: PalColorSlot; label: string }[] = [
  { id: 'body', label: 'Body' },
  { id: 'head', label: 'Head' },
  { id: 'limbs', label: 'Limbs' },
  { id: 'face', label: 'Face' },
  { id: 'hat', label: 'Hat' },
  { id: 'gear', label: 'Gear' },
];

export const PalStudioPanel: React.FC<{ compact?: boolean }> = () => {
  const pal = useKidCadStore((s) => s.palConfig);
  const activePalSlot = useKidCadStore((s) => s.activePalSlot);
  const setActivePalSlot = useKidCadStore((s) => s.setActivePalSlot);
  const updatePalConfig = useKidCadStore((s) => s.updatePalConfig);
  const setPalPartColor = useKidCadStore((s) => s.setPalPartColor);
  const randomizePal = useKidCadStore((s) => s.randomizePal);
  const setMode = useKidCadStore((s) => s.setMode);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const colorMode = useKidCadStore((s) => s.colorMode);
  const singleColorPal = nozzleLimit === 1 && colorMode === 'single';

  const [page, setPage] = useState<PalPage>('body');

  const pinnedBar = (
    <div className="flex items-center gap-1.5">
      <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-slate-100 p-0.5">
        <button
          type="button"
          onClick={() => updatePalConfig({ layout: 'display' })}
          className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10.5px] font-extrabold transition ${
            pal.layout === 'display'
              ? 'bg-sky-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-white'
          }`}
        >
          <UserRound className="h-3.5 w-3.5" />
          Standing
        </button>
        <button
          type="button"
          onClick={() => updatePalConfig({ layout: 'flat' })}
          className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10.5px] font-extrabold transition ${
            pal.layout === 'flat'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-white'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Flat Bed
        </button>
      </div>
      <button
        type="button"
        onClick={randomizePal}
        className="toy-btn flex h-8 shrink-0 items-center gap-1 rounded-xl bg-amber-100 px-2.5 text-[10.5px] font-extrabold text-amber-900 hover:bg-amber-200"
      >
        <Dices className="h-3.5 w-3.5" />
        Shuffle
      </button>
    </div>
  );

  return (
    <PagedCardShell
      pages={PAGES}
      activePage={page}
      onSelectPage={setPage}
      accentClass="bg-[#2B7DE9]"
      pinnedBar={pinnedBar}
      onRemixCad={() => setMode('shape')}
    >
      {page === 'body' && (
        <>
          <div className="grid grid-cols-4 gap-1.5">
            {PAL_BODIES.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => updatePalConfig({ bodyStyle: b.id })}
                className={`toy-btn flex h-14 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[10px] font-extrabold transition ${
                  pal.bodyStyle === b.id
                    ? 'border-[#2B7DE9] bg-sky-50 text-sky-900 shadow-sm ring-2 ring-[#2B7DE9]/40'
                    : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-sky-300'
                }`}
              >
                <img
                  src={`/icons/pal/${b.id}.webp`}
                  alt={b.label}
                  className="h-9 w-9 rounded-lg object-cover"
                  loading="lazy"
                />
                <span className="mt-0.5 leading-none">{b.label}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {PAL_PRESET_CHARACTERS.map((p) => {
              const presetIcon: Record<string, string> = {
                crown: '/icons/addons/crown.webp',
                rocket: '/icons/studios/rocket.webp',
                bunny_ears: '/icons/pets/bunny.webp',
                wizard_hat: '/icons/pal/chonk.webp',
              };
              const src =
                presetIcon[p.config.hatId] ??
                `/icons/pal/${p.config.bodyStyle}.webp`;
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() =>
                    updatePalConfig({
                      ...JSON.parse(JSON.stringify(p.config)),
                      layout: pal.layout,
                    })
                  }
                  className="toy-btn flex h-9 items-center gap-1.5 rounded-xl bg-slate-100 px-2 text-[11px] font-extrabold text-slate-800 hover:bg-slate-200"
                >
                  <img src={src} alt={p.name} className="h-6 w-6 shrink-0 rounded-md object-cover" />
                  <span className="truncate">{p.name}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {page === 'face' && (
        <div className="grid grid-cols-5 gap-1.5">
          {PAL_FACES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => updatePalConfig({ faceId: f.id })}
              className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                pal.faceId === f.id
                  ? 'border-[#7B2CBF] bg-purple-50 text-purple-900 shadow-sm ring-1 ring-[#7B2CBF]/40'
                  : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-purple-300'
              }`}
            >
              <img
                src={`/icons/pal/face_${f.id}.webp`}
                alt={f.label}
                className="h-7 w-7 shrink-0 rounded-md object-cover"
                loading="lazy"
              />
              <span className="mt-0.5 truncate leading-none">{f.label}</span>
            </button>
          ))}
        </div>
      )}

      {page === 'hat' && (
        <div className="grid grid-cols-5 gap-1.5">
          {PAL_HATS.map((h) => {
            const hatIcon: Record<string, string> = {
              crown: '/icons/addons/crown.webp',
              top_hat: '/icons/addons/tophat.webp',
              wizard_hat: '/icons/pal/hat_wizard_hat.webp',
              beanie: '/icons/pal/hat_beanie.webp',
              mohawk: '/icons/pal/hat_mohawk.webp',
              bunny_ears: '/icons/pets/bunny.webp',
              cat_ears: '/icons/pets/cat.webp',
              propeller: '/icons/pal/hat_propeller.webp',
              antenna: '/icons/pal/hat_antenna.webp',
            };
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => updatePalConfig({ hatId: h.id })}
                className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                  pal.hatId === h.id
                    ? 'border-[#F77F00] bg-orange-50 text-[#C25E00] shadow-sm ring-1 ring-[#F77F00]/40'
                    : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-orange-300'
                }`}
              >
                {hatIcon[h.id] ? (
                  <img
                    src={hatIcon[h.id]}
                    alt={h.label}
                    className="h-7 w-7 shrink-0 rounded-md object-cover"
                    loading="lazy"
                  />
                ) : (
                  <Ban className="h-5 w-5 text-slate-400" />
                )}
                <span className="mt-0.5 truncate leading-none">{h.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {page === 'gear' && (
        <div className="grid grid-cols-5 gap-1.5">
          {PAL_GEARS.map((g) => {
            const gearIcon: Record<string, string> = {
              backpack: '/icons/pal/gear_backpack.webp',
              cape: '/icons/pal/gear_cape.webp',
              wings: '/icons/addons/wings.webp',
              bow: '/icons/addons/bow.webp',
              shield: '/icons/pal/gear_shield.webp',
              wand: '/icons/pal/gear_wand.webp',
              tail: '/icons/flexi/gecko.webp',
              jetpack: '/icons/studios/rocket.webp',
            };
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => updatePalConfig({ gearId: g.id })}
                className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                  pal.gearId === g.id
                    ? 'border-[#2A9D8F] bg-emerald-50 text-emerald-900 shadow-sm ring-1 ring-[#2A9D8F]/40'
                    : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-emerald-300'
                }`}
              >
                {gearIcon[g.id] ? (
                  <img
                    src={gearIcon[g.id]}
                    alt={g.label}
                    className="h-7 w-7 shrink-0 rounded-md object-cover"
                    loading="lazy"
                  />
                ) : (
                  <Ban className="h-5 w-5 text-slate-400" />
                )}
                <span className="mt-0.5 truncate leading-none">{g.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {page === 'color' && (
        <>
          {singleColorPal ? (
            <SwatchRow
              label="Filament Color (1 Nozzle)"
              selectedHex={pal.colors.body}
              onPick={(hex) => {
                const c = hex.toUpperCase();
                updatePalConfig({
                  colors: { body: c, head: c, limbs: c, face: c, hat: c, gear: c },
                });
              }}
            />
          ) : (
            <>
              <div className="grid grid-cols-6 gap-1">
                {COLOR_SLOTS.map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setActivePalSlot(slot.id)}
                    className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[9.5px] font-extrabold transition ${
                      activePalSlot === slot.id
                        ? 'bg-sky-100 text-sky-900 ring-2 ring-sky-500'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full border border-slate-400"
                      style={{ backgroundColor: pal.colors[slot.id] }}
                    />
                    <span>{slot.label}</span>
                  </button>
                ))}
              </div>

              <SwatchRow
                label={`${activePalSlot.charAt(0).toUpperCase()}${activePalSlot.slice(1)} Color`}
                selectedHex={pal.colors[activePalSlot]}
                onPick={(hex) => setPalPartColor(activePalSlot, hex)}
              />
            </>
          )}

          <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-slate-50 p-2 ring-1 ring-slate-200">
            <div className="flex flex-col gap-0.5">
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
            <div className="flex flex-col gap-0.5">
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
        </>
      )}
    </PagedCardShell>
  );
};
