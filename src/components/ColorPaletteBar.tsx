import React from 'react';
import { Lock } from 'lucide-react';
import { FILAMENT_COLORS } from '../utils/constants';
import { useKidCadStore } from '../store/useKidCadStore';

interface ColorPaletteBarProps {
  compact?: boolean;
  onPickColor?: (hex: string) => void;
  selectedHex?: string;
}

export const ColorPaletteBar: React.FC<ColorPaletteBarProps> = ({
  compact = false,
  onPickColor,
  selectedHex,
}) => {
  const activeColor = useKidCadStore((s) => s.activeColor);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const objects = useKidCadStore((s) => s.objects);
  const selectedIds = useKidCadStore((s) => s.selectedIds);
  const recolorSelected = useKidCadStore((s) => s.recolorSelected);
  const getUsedColors = useKidCadStore((s) => s.getUsedColors);
  const setActiveColor = useKidCadStore((s) => s.setActiveColor);

  // Recompute whenever objects change
  const usedColors = React.useMemo(() => getUsedColors(), [objects, getUsedColors]);
  const currentHex = (selectedHex ?? activeColor).toUpperCase();
  const limitReached = usedColors.length >= nozzleLimit;

  const handleClick = (hex: string, locked: boolean) => {
    if (locked) {
      setActiveColor(hex); // triggers friendly toast & warning sound
      return;
    }
    if (onPickColor) {
      onPickColor(hex);
    } else if (selectedIds.length > 0) {
      recolorSelected(hex);
    } else {
      setActiveColor(hex);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Filament Colors
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
            limitReached
              ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300'
              : 'bg-sky-100 text-sky-800'
          }`}
        >
          Colors used: {usedColors.length} / {nozzleLimit}
        </span>
      </div>

      <div className={`grid ${compact ? 'grid-cols-9 gap-1.5' : 'grid-cols-5 sm:grid-cols-9 gap-2'}`}>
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
              title={
                locked
                  ? 'Nozzle limit reached! Switch to a higher nozzle count or recolor an existing part.'
                  : `${c.name}${isUsed ? ' (in use)' : ''}`
              }
              className={`relative flex items-center justify-center rounded-xl transition-transform ${
                compact ? 'h-9 w-9' : 'h-11 w-11'
              } ${
                isActive
                  ? 'scale-105 ring-4 ring-sky-400 shadow-md'
                  : 'ring-2 ring-slate-900/15 hover:scale-105'
              } ${locked ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}`}
              style={{ backgroundColor: c.hex }}
            >
              {locked && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/75 text-white shadow">
                  <Lock className="h-3 w-3" />
                </span>
              )}
              {!locked && isUsed && (
                <span
                  className={`absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-white ${
                    upper === '#F8F9FA' ? 'bg-slate-600' : 'bg-emerald-500'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
