import React, { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { FILAMENT_COLORS } from '../utils/constants';
import { useKidCadStore } from '../store/useKidCadStore';

/**
 * Floating Color Dot button that opens a clean 3×3 filament swatch popover.
 * Keeps the 3D build plate completely unobstructed on phones & desktops!
 */
export const FloatingColorDock: React.FC = () => {
  const activeColor = useKidCadStore((s) => s.activeColor);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const colorMode = useKidCadStore((s) => s.colorMode);
  const objects = useKidCadStore((s) => s.objects);
  const selectedIds = useKidCadStore((s) => s.selectedIds);
  const recolorSelected = useKidCadStore((s) => s.recolorSelected);
  const getUsedColors = useKidCadStore((s) => s.getUsedColors);
  const setActiveColor = useKidCadStore((s) => s.setActiveColor);

  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const usedColors = React.useMemo(
    () => getUsedColors(),
    [objects, getUsedColors, nozzleLimit, colorMode]
  );
  const currentHex = activeColor.toUpperCase();
  const isStrict = colorMode === 'single' || colorMode === 'ams';
  const isOver = isStrict && usedColors.length > nozzleLimit;
  const limitReached = isStrict && usedColors.length >= nozzleLimit;

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (open && wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const handleClick = (hex: string, locked: boolean) => {
    if (locked) {
      setActiveColor(hex);
      return;
    }
    if (selectedIds.length > 0) {
      recolorSelected(hex);
    } else {
      setActiveColor(hex);
    }
    setOpen(false);
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Pick filament color"
        title="Filament Color"
        className="toy-btn relative flex h-[42px] w-[42px] items-center justify-center rounded-2xl bg-white/95 shadow-lg ring-1 ring-slate-900/10 backdrop-blur"
      >
        <span
          className="h-6 w-6 rounded-full border-[3px] border-white shadow-sm ring-1 ring-slate-900/20"
          style={{ backgroundColor: activeColor }}
        />
        <span
          className={`absolute -bottom-1 -right-1 rounded-full px-1 py-0.5 text-[8px] font-black leading-none text-white shadow ${
            isOver ? 'bg-red-500' : limitReached ? 'bg-amber-500' : 'bg-sky-600'
          }`}
        >
          {usedColors.length}
        </span>
      </button>

      {open && (
        <div className="absolute right-[52px] top-0 z-40 w-[166px] rounded-2xl border border-slate-200 bg-white/98 p-2.5 shadow-2xl backdrop-blur">
          <div className="mb-2 flex items-center justify-between px-0.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
              Filaments
            </span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[9px] font-black ${
                isOver
                  ? 'bg-red-100 text-red-700'
                  : limitReached
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-sky-100 text-sky-800'
              }`}
            >
              {isStrict ? `${usedColors.length}/${nozzleLimit}` : `${usedColors.length} used`}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {FILAMENT_COLORS.map((c) => {
              const upper = c.hex.toUpperCase();
              const isUsed = usedColors.includes(upper);
              const isActive = currentHex === upper;
              const slotIdx = usedColors.indexOf(upper);
              const locked = !isUsed && limitReached;

              return (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => handleClick(c.hex, locked)}
                  aria-label={`${c.name}${locked ? ' (locked by nozzle limit)' : ''}`}
                  title={
                    locked
                      ? 'Nozzle limit reached! Switch to Separate Parts or raise nozzle count.'
                      : `${c.name}${slotIdx >= 0 ? ` (T${slotIdx})` : ''}`
                  }
                  className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-transform ${
                    isActive
                      ? 'scale-105 ring-[3px] ring-sky-400 ring-offset-2 ring-offset-white'
                      : 'ring-2 ring-slate-900/15 hover:scale-105'
                  } ${locked ? 'cursor-not-allowed opacity-35' : 'cursor-pointer'}`}
                  style={{ backgroundColor: c.hex }}
                >
                  {locked && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900/80 text-white">
                      <Lock className="h-2.5 w-2.5" />
                    </span>
                  )}
                  {!locked && slotIdx >= 0 && (
                    <span
                      className={`absolute -bottom-1 -right-1 rounded bg-slate-900/85 px-1 text-[8px] font-black leading-tight text-white`}
                    >
                      T{slotIdx}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
