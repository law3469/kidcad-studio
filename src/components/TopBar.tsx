import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  ChevronDown,
  Download,
  FolderHeart,
  Palette,
  Printer,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BED_PRESETS } from '../utils/constants';
import { BedPresetId, NozzleLimit } from '../types/scene';
import { useKidCadStore } from '../store/useKidCadStore';

const NOZZLE_OPTIONS: NozzleLimit[] = [1, 2, 3, 4, 9];

export const TopBar: React.FC = () => {
  const mode = useKidCadStore((s) => s.mode);
  const setMode = useKidCadStore((s) => s.setMode);
  const bedId = useKidCadStore((s) => s.bedId);
  const setBedId = useKidCadStore((s) => s.setBedId);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const colorMode = useKidCadStore((s) => s.colorMode);
  const setColorMode = useKidCadStore((s) => s.setColorMode);
  const requestNozzleLimit = useKidCadStore((s) => s.requestNozzleLimit);
  const objects = useKidCadStore((s) => s.objects);
  const getUsedColors = useKidCadStore((s) => s.getUsedColors);
  const soundEnabled = useKidCadStore((s) => s.soundEnabled);
  const toggleSound = useKidCadStore((s) => s.toggleSound);
  const setExportModalOpen = useKidCadStore((s) => s.setExportModalOpen);
  const setGalleryOpen = useKidCadStore((s) => s.setGalleryOpen);
  const setSettingsOpen = useKidCadStore((s) => s.setSettingsOpen);
  const gallery = useKidCadStore((s) => s.gallery);
  const activeProjectTitle = useKidCadStore((s) => s.activeProjectTitle);
  const setProjectTitle = useKidCadStore((s) => s.setProjectTitle);
  const saveStatus = useKidCadStore((s) => s.saveStatus);
  const cloudSyncState = useKidCadStore((s) => s.cloudSyncState);

  const [popoverOpen, setPopoverOpen] = useState(false);
  const popRef = useRef<HTMLDivElement | null>(null);

  const usedCount = React.useMemo(
    () => getUsedColors().length,
    [objects, getUsedColors, nozzleLimit, colorMode]
  );
  const bed = BED_PRESETS.find((b) => b.id === bedId) ?? BED_PRESETS[1];
  const isStrict = colorMode === 'single' || colorMode === 'ams';
  const isOver = isStrict && usedCount > nozzleLimit;
  const isFull = isStrict && usedCount >= nozzleLimit;
  const modeShort =
    colorMode === 'parts'
      ? 'Parts'
      : colorMode === 'layers'
      ? 'Layers'
      : `${usedCount}/${nozzleLimit}`;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popoverOpen && popRef.current && !popRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [popoverOpen]);

  return (
    <header className="relative z-40 flex h-[54px] w-full shrink-0 items-center justify-between gap-2 border-b-2 border-slate-200/80 bg-white/95 px-2.5 shadow-sm backdrop-blur sm:px-3.5">
      {/* Left: Brand, Project Title & Desktop Mode Switcher */}
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          onClick={() => setMode('home')}
          className="toy-btn flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-br from-[#2B7DE9] to-[#7B2CBF] px-2.5 text-white shadow-toy sm:px-3"
          title="Back to My Designs & Home"
        >
          <Box className="h-[18px] w-[18px] shrink-0" />
          <span className="hidden font-display text-base font-bold tracking-tight sm:inline">
            KidCAD
          </span>
        </button>

        {mode !== 'home' && (
          <div className="hidden min-w-0 items-center gap-1.5 lg:flex">
            <input
              type="text"
              value={activeProjectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              maxLength={40}
              aria-label="Design name"
              className="h-8 w-36 rounded-lg border border-transparent bg-slate-100/80 px-2 font-display text-sm font-bold text-slate-800 outline-none focus:border-sky-400 focus:bg-white xl:w-44"
            />
            <span
              title={
                cloudSyncState === 'cloud'
                  ? 'Auto-saved to Cloudflare D1 cloud'
                  : 'Auto-saved in this browser'
              }
              className="whitespace-nowrap text-[10px] font-extrabold text-slate-400"
            >
              {saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'dirty'
                ? '•'
                : cloudSyncState === 'cloud'
                ? 'Cloud ✓'
                : 'Local ✓'}
            </span>
          </div>
        )}

        {mode !== 'home' && (
          <nav
            aria-label="Creator modes"
            className="hidden md:flex items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            {[
              { id: 'sketch', label: 'Keychain' },
              { id: 'bead', label: 'Beads' },
              { id: 'pal', label: 'Pal' },
              { id: 'animal', label: 'Pets' },
              { id: 'flexi', label: 'Flexi' },
              { id: 'voxel', label: 'Build' },
              { id: 'shape', label: 'CAD' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  setMode(m.id as 'sketch' | 'bead' | 'pal' | 'flexi' | 'voxel' | 'shape')
                }
                className={`h-8 rounded-lg px-2.5 text-xs font-extrabold transition ${
                  mode === m.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </nav>
        )}
      </div>

      {/* Right: Single Printer Chip Popover + Gallery + Export (Always fits 390px!) */}
      <div className="flex shrink-0 items-center gap-1.5">
        {/* Printer & Nozzle Chip */}
        <div ref={popRef} className="relative">
          <button
            type="button"
            onClick={() => setPopoverOpen((v) => !v)}
            aria-expanded={popoverOpen}
            aria-label="Printer and nozzle settings"
            className={`toy-btn flex h-10 items-center gap-1.5 rounded-xl border-2 px-2.5 text-xs font-extrabold transition ${
              isOver
                ? 'border-amber-400 bg-amber-50 text-amber-900'
                : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
            }`}
          >
            <span
              className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                isOver ? 'bg-red-500' : isFull ? 'bg-amber-400' : 'bg-emerald-500'
              }`}
            />
            <span className="sm:hidden">
              {bed.shortName} • {modeShort}
            </span>
            <span className="hidden sm:inline">
              {bed.name} • {nozzleLimit}N ({modeShort})
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
          </button>

          {popoverOpen && (
            <div className="fixed right-2.5 top-[60px] z-50 w-[300px] rounded-2xl border-2 border-slate-200 bg-white p-4 shadow-2xl sm:absolute sm:right-0 sm:top-12">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-display text-base font-bold text-slate-900">
                  Printer Settings
                </span>
                <button
                  type="button"
                  onClick={() => setPopoverOpen(false)}
                  aria-label="Close printer settings"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Bed Preset */}
              <div className="mb-3">
                <label className="mb-1 flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <Printer className="h-3.5 w-3.5 text-sky-600" />
                  Build Plate Size
                </label>
                <select
                  aria-label="Printer Bed Preset"
                  value={bedId}
                  onChange={(e) => setBedId(e.target.value as BedPresetId)}
                  className="h-10 w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 text-xs font-extrabold text-slate-800 outline-none focus:border-sky-400"
                >
                  {BED_PRESETS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.badge}, {b.defaultNozzles}N)
                    </option>
                  ))}
                </select>
              </div>

              {/* Multi-Color Print Strategy */}
              <div className="mb-3">
                <span className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Color Print Mode
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { id: 'single' as const, label: '1 Nozzle Only' },
                    { id: 'parts' as const, label: 'Separate Parts' },
                    { id: 'layers' as const, label: 'Swap by Layer' },
                    { id: 'ams' as const, label: 'Multi-Nozzle / AMS' },
                  ].map((cm) => (
                    <button
                      key={cm.id}
                      type="button"
                      onClick={() => setColorMode(cm.id)}
                      className={`h-8 rounded-xl px-2 text-[11px] font-extrabold transition ${
                        colorMode === cm.id
                          ? 'bg-sky-600 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cm.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nozzle Color Limit */}
              <div className="mb-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <Palette className="h-3.5 w-3.5 text-purple-600" />
                    Nozzles
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                      isOver
                        ? 'bg-red-100 text-red-700'
                        : isFull
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {colorMode === 'parts' || colorMode === 'layers'
                      ? `${usedCount} colors (${colorMode})`
                      : `${usedCount} / ${nozzleLimit} used`}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {NOZZLE_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => requestNozzleLimit(n)}
                      className={`h-9 rounded-xl text-xs font-extrabold transition ${
                        nozzleLimit === n
                          ? 'bg-[#7B2CBF] text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {n === 9 ? 'All' : n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sound Effects */}
              <button
                type="button"
                onClick={toggleSound}
                className="flex h-10 w-full items-center justify-between rounded-xl bg-slate-50 px-3 text-xs font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
              >
                <span className="flex items-center gap-2">
                  {soundEnabled ? (
                    <Volume2 className="h-4 w-4 text-amber-600" />
                  ) : (
                    <VolumeX className="h-4 w-4 text-slate-400" />
                  )}
                  Sound Effects
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                    soundEnabled ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {soundEnabled ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Age Mode & Studios Settings */}
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label="Age Mode and Studio Settings"
          title="Age Mode & Studios"
          className="toy-btn flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 shadow-sm hover:bg-slate-200"
        >
          <Settings className="h-[18px] w-[18px] shrink-0" />
        </button>

        {/* My Creations Gallery */}
        <button
          type="button"
          onClick={() => setGalleryOpen(true)}
          aria-label="My Creations Gallery"
          title="My Creations Gallery"
          className="toy-btn relative flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-900 shadow-toy hover:bg-amber-200 sm:w-auto sm:gap-1.5 sm:px-3"
        >
          <FolderHeart className="h-[18px] w-[18px] shrink-0" />
          <span className="hidden lg:inline text-xs font-extrabold">Gallery</span>
          {gallery.length > 0 && (
            <span className="absolute -right-1 -top-1 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-black leading-none text-white sm:static sm:px-1.5">
              {gallery.length}
            </span>
          )}
        </button>

        {/* Primary CTA */}
        {mode !== 'home' ? (
          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            disabled={objects.length === 0}
            className="toy-btn flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-extrabold text-white shadow-toy hover:bg-emerald-600 disabled:opacity-45 sm:px-3.5 sm:text-sm"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Export</span>
            <span className="hidden sm:inline">/ Print</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMode('sketch')}
            className="toy-btn flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-extrabold text-white shadow-toy hover:bg-emerald-600 sm:text-sm"
          >
            Start
          </button>
        )}
      </div>
    </header>
  );
};
