import React from 'react';
import { Lock } from 'lucide-react';
import { FILAMENT_COLORS } from '../utils/constants';
import { useKidCadStore } from '../store/useKidCadStore';

export const FloatingColorDock: React.FC = () => {
  const activeColor = useKidCadStore((s) => s.activeColor);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const colorMode = useKidCadStore((s) => s.colorMode);
  const objects = useKidCadStore((s) => s.objects);
  const selectedIds = useKidCadStore((s) => s.selectedIds);
  const recolorSelected = useKidCadStore((s) => s.recolorSelected);
  const getUsedColors = useKidCadStore((s) => s.getUsedColors);
  const setActiveColor = useKidCadStore((s) => s.setActiveColor);

  const usedColors = React.useMemo(() => getUsedColors(), [objects, getUsedColors]);
  const currentHex = activeColor.toUpperCase();
  const isStrict = colorMode === 'single' || colorMode === 'ams';
  const isOver = isStrict && usedColors.length > nozzleLimit;
  const limitReached = isStrict && usedColors.length >= nozzleLimit;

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
  };

  return (
    <div className="pointer-events-auto absolute bottom-3 left-1/2 z-20 flex max-w-[calc(100%-16px)] -translate-x-1/2 items-center gap-2 overflow-x-auto rounded-2xl bg-white/95 px-2.5 py-2 shadow-xl ring-1 ring-slate-900/10 backdrop-blur sm:gap-2.5 sm:px-3.5">
      <div className="flex shrink-0 items-center gap-2">
        {FILAMENT_COLORS.map((c) => {
          const upper = c.hex.toUpperCase();
          const isUsed = usedColors.includes(upper);
          const isActive = currentHex === upper;
          const locked = !isUsed && limitReached;

          return (
            <button
              key={c.hex}
              type="button"
              onClick={() => handleClick(c.hex, locked)}
              aria-label={`${c.name}${locked ? ' (locked by nozzle limit)' : ''}`}
              title={
                locked
                  ? 'Nozzle limit reached! Switch to a higher nozzle count or recolor an existing part.'
                  : `${c.name}${isUsed ? ' (in use)' : ''}`
              }
              className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform sm:h-9 sm:w-9 ${
                isActive
                  ? 'scale-105 ring-[3px] ring-sky-400 ring-offset-2 ring-offset-white'
                  : 'ring-2 ring-slate-900/15 hover:scale-105'
              } ${locked ? 'opacity-35 cursor-not-allowed' : 'cursor-pointer'}`}
              style={{ backgroundColor: c.hex }}
            >
              {locked && (
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-slate-900/80 text-white">
                  <Lock className="h-2.5 w-2.5" />
                </span>
              )}
              {!locked && isUsed && (
                <span
                  className={`absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${
                    upper === '#F8F9FA' ? 'bg-slate-600' : 'bg-emerald-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <span
        className={`hidden shrink-0 items-center rounded-full px-2.5 py-1 text-[11px] font-black sm:inline-flex ${
          isOver
            ? 'bg-red-100 text-red-700 ring-1 ring-red-300'
            : limitReached
            ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
            : 'bg-sky-100 text-sky-800'
        }`}
      >
        {usedColors.length} / {nozzleLimit}
      </span>
    </div>
  );
};
