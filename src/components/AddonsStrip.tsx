import React from 'react';
import { Eye } from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { ToyPartKind } from '../types/scene';

const ADDONS: { kind: ToyPartKind; label: string; img?: string }[] = [
  { kind: 'addon_crown', label: 'Crown', img: '/icons/addons/crown.webp' },
  { kind: 'addon_tophat', label: 'Top Hat', img: '/icons/addons/tophat.webp' },
  { kind: 'addon_wings', label: 'Wings', img: '/icons/addons/wings.webp' },
  { kind: 'addon_spikes', label: 'Spikes', img: '/icons/addons/spikes.webp' },
  { kind: 'addon_bow', label: 'Bow', img: '/icons/addons/bow.webp' },
  { kind: 'addon_eyes', label: 'Eyes' },
  { kind: 'addon_horns', label: 'Horns', img: '/icons/addons/horn.webp' },
  { kind: 'addon_charm', label: 'Charm', img: '/icons/studios/keychain.webp' },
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
            className="toy-btn flex h-[52px] flex-col items-center justify-center overflow-hidden rounded-xl bg-[#FFF9F0] p-0.5 text-[10px] font-extrabold text-slate-800 shadow-sm ring-1 ring-amber-200/80 hover:bg-amber-100"
          >
            {a.img ? (
              <img src={a.img} alt={a.label} className="h-8 w-8 rounded-lg object-cover" loading="lazy" />
            ) : (
              <Eye className="h-6 w-6 text-slate-700" />
            )}
            <span className="mt-0.5 leading-none">{a.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
