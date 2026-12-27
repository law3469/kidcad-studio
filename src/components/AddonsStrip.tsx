import React from 'react';
import { useKidCadStore } from '../store/useKidCadStore';
import { ToyPartKind } from '../types/scene';

const ADDONS: { kind: ToyPartKind; label: string; emoji: string }[] = [
  { kind: 'addon_crown', label: 'Crown', emoji: '👑' },
  { kind: 'addon_tophat', label: 'Top Hat', emoji: '🎩' },
  { kind: 'addon_wings', label: 'Wings', emoji: '🪽' },
  { kind: 'addon_spikes', label: 'Spikes', emoji: '🦴' },
  { kind: 'addon_bow', label: 'Bow', emoji: '🎀' },
  { kind: 'addon_eyes', label: 'Eyes', emoji: '👀' },
  { kind: 'addon_horns', label: 'Horns', emoji: '🦄' },
  { kind: 'addon_charm', label: 'Charm', emoji: '⭐' },
];

export const AddonsStrip: React.FC = () => {
  const addAddonPart = useKidCadStore((s) => s.addAddonPart);

  return (
    <div className="flex flex-col gap-1.5 rounded-2xl bg-amber-50/80 p-2.5 ring-1 ring-amber-200">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900">
          Snap-On Add-Ons (Remix Anything!)
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        {ADDONS.map((a) => (
          <button
            key={a.kind}
            type="button"
            onClick={() => addAddonPart(a.kind, a.label)}
            className="toy-btn flex h-12 flex-col items-center justify-center rounded-xl bg-white text-[10px] font-extrabold text-slate-800 shadow-sm ring-1 ring-amber-200/80 hover:bg-amber-100"
          >
            <span className="text-base leading-none">{a.emoji}</span>
            <span>{a.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
