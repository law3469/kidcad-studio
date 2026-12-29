import React from 'react';
import { Settings, X } from 'lucide-react';
import {
  AgeMode,
  StudioToggleId,
  useKidCadStore,
} from '../store/useKidCadStore';

const AGE_MODES: { id: AgeMode; label: string; age: string; desc: string }[] = [
  { id: 'little', label: 'Little', age: 'Ages 5–7', desc: 'Beads, Pets, Keychain & Flexi' },
  { id: 'builder', label: 'Builder', age: 'Ages 8–10', desc: 'Adds Printer Pal, Blocks & Kits' },
  { id: 'pro', label: 'Pro / Parent', age: 'Ages 11+', desc: 'All 7 studios + CAD, SVG & STL' },
];

const STUDIO_LIST: { id: StudioToggleId; label: string; icon: string }[] = [
  { id: 'bead', label: 'Bead Maker', icon: '/icons/studios/bead.webp' },
  { id: 'pal', label: 'Printer Pal', icon: '/icons/studios/pal.webp' },
  { id: 'animal', label: 'Pets & Dinos', icon: '/icons/studios/animal.webp' },
  { id: 'flexi', label: 'Flexi Lab', icon: '/icons/studios/flexi.webp' },
  { id: 'keychain', label: 'Keychain', icon: '/icons/studios/keychain.webp' },
  { id: 'voxel', label: 'Blocks & Kits', icon: '/icons/studios/voxel.webp' },
  { id: 'shape', label: 'Free CAD Lab', icon: '/icons/studios/shape.webp' },
];

export const SettingsModal: React.FC = () => {
  const open = useKidCadStore((s) => s.settingsOpen);
  const setOpen = useKidCadStore((s) => s.setSettingsOpen);
  const ageMode = useKidCadStore((s) => s.ageMode);
  const setAgeMode = useKidCadStore((s) => s.setAgeMode);
  const enabledStudios = useKidCadStore((s) => s.enabledStudios);
  const toggleStudioEnabled = useKidCadStore((s) => s.toggleStudioEnabled);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Age mode and studio settings"
    >
      <div className="nice-scroll max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border-4 border-white bg-[#FFF9F0] p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-800 text-white shadow">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">Age Mode & Studios</h2>
              <p className="text-[11px] font-bold text-slate-500">
                Keep the app simple for any age
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-2xl bg-slate-200 text-slate-700 hover:bg-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Age Mode Presets */}
        <div className="mb-4">
          <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
            Quick Age Preset
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {AGE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setAgeMode(m.id)}
                className={`toy-btn flex flex-col items-center justify-center rounded-2xl border-2 p-2 text-center transition ${
                  ageMode === m.id
                    ? 'border-[#2B7DE9] bg-sky-50 text-sky-900 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                }`}
              >
                <span className="font-display text-sm font-bold leading-tight">{m.label}</span>
                <span className="text-[10px] font-extrabold text-sky-600">{m.age}</span>
                <span className="mt-0.5 text-[9px] font-bold leading-tight text-slate-500">
                  {m.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Individual Studio Toggles */}
        <div className="mb-3">
          <div className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
            Show or Hide Studios
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {STUDIO_LIST.map((st) => {
              const on = enabledStudios.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => toggleStudioEnabled(st.id)}
                  className={`flex items-center gap-1.5 rounded-xl border-2 px-1.5 py-1.5 text-left transition ${
                    on
                      ? 'border-emerald-300 bg-emerald-50/70 text-slate-900'
                      : 'border-slate-200 bg-slate-100 text-slate-400 opacity-70'
                  }`}
                >
                  <img
                    src={st.icon}
                    alt={st.label}
                    className={`h-6 w-6 shrink-0 rounded-lg object-cover ${on ? '' : 'grayscale'}`}
                  />
                  <span className="min-w-0 flex-1 truncate text-[11px] font-extrabold">
                    {st.label}
                  </span>
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      on ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-center text-[10px] font-bold text-slate-400">
          Saved automatically in this browser. Hidden studios disappear from Home & Nav.
        </p>
      </div>
    </div>
  );
};
