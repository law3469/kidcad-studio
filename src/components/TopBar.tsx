import React from 'react';
import {
  Box,
  Download,
  FolderHeart,
  Home,
  Palette,
  Printer,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  ArrowDownToLine,
} from 'lucide-react';
import { BED_PRESETS } from '../utils/constants';
import { NozzleLimit, BedPresetId } from '../types/scene';
import { useKidCadStore } from '../store/useKidCadStore';

const NOZZLE_OPTIONS: NozzleLimit[] = [1, 2, 3, 4, 9];

export const TopBar: React.FC = () => {
  const mode = useKidCadStore((s) => s.mode);
  const setMode = useKidCadStore((s) => s.setMode);
  const bedId = useKidCadStore((s) => s.bedId);
  const setBedId = useKidCadStore((s) => s.setBedId);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const requestNozzleLimit = useKidCadStore((s) => s.requestNozzleLimit);
  const objects = useKidCadStore((s) => s.objects);
  const getUsedColors = useKidCadStore((s) => s.getUsedColors);
  const past = useKidCadStore((s) => s.past);
  const future = useKidCadStore((s) => s.future);
  const undo = useKidCadStore((s) => s.undo);
  const redo = useKidCadStore((s) => s.redo);
  const soundEnabled = useKidCadStore((s) => s.soundEnabled);
  const toggleSound = useKidCadStore((s) => s.toggleSound);
  const triggerCameraReset = useKidCadStore((s) => s.triggerCameraReset);
  const setExportModalOpen = useKidCadStore((s) => s.setExportModalOpen);
  const setGalleryOpen = useKidCadStore((s) => s.setGalleryOpen);
  const setClearConfirmOpen = useKidCadStore((s) => s.setClearConfirmOpen);
  const requestAutoDrop = useKidCadStore((s) => s.requestAutoDrop);
  const gallery = useKidCadStore((s) => s.gallery);

  const usedCount = React.useMemo(() => getUsedColors().length, [objects, getUsedColors]);

  return (
    <header className="z-30 flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-200/80 bg-white/95 px-3 py-2 shadow-sm backdrop-blur">
      {/* Left: Brand & Home */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMode('home')}
          className="toy-btn flex h-11 items-center gap-2 rounded-2xl bg-gradient-to-br from-[#2B7DE9] to-[#7B2CBF] px-3.5 text-white shadow-toy"
          title="Back to Home Modes"
        >
          <Box className="h-5 w-5" />
          <span className="font-display text-lg font-bold tracking-tight">KidCAD</span>
        </button>

        {mode !== 'home' && (
          <div className="hidden xl:flex items-center gap-1 rounded-2xl bg-slate-100 p-1">
            {[
              { id: 'sketch', label: 'Sketch' },
              { id: 'voxel', label: 'Blocks & Toys' },
              { id: 'shape', label: 'Shape Lab' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id as 'sketch' | 'voxel' | 'shape')}
                className={`h-9 rounded-xl px-3 text-sm font-bold transition ${
                  mode === m.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Center: Bed Size & Nozzle Limiter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-slate-50 px-2.5 py-1">
          <Printer className="h-4 w-4 text-sky-600 shrink-0" />
          <select
            aria-label="Printer Bed Preset"
            value={bedId}
            onChange={(e) => setBedId(e.target.value as BedPresetId)}
            className="h-9 bg-transparent text-sm font-bold text-slate-800 outline-none cursor-pointer"
          >
            {BED_PRESETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.badge})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 rounded-2xl border-2 border-slate-200 bg-slate-50 px-2.5 py-1">
          <Palette className="h-4 w-4 text-purple-600 shrink-0" />
          <span className="hidden sm:inline text-xs font-extrabold uppercase tracking-wide text-slate-500">
            Nozzles:
          </span>
          <div className="flex items-center gap-1">
            {NOZZLE_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => requestNozzleLimit(n)}
                className={`h-8 min-w-[32px] rounded-xl px-2 text-xs font-extrabold transition ${
                  nozzleLimit === n
                    ? 'bg-[#7B2CBF] text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-200'
                }`}
              >
                {n === 9 ? 'All (9)' : n}
              </button>
            ))}
          </div>
          <span
            className={`hidden md:inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${
              usedCount >= nozzleLimit
                ? 'bg-amber-100 text-amber-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {usedCount}/{nozzleLimit}
          </span>
        </div>
      </div>

      {/* Right: Utility Actions & Export */}
      <div className="flex items-center gap-1.5">
        {mode !== 'home' && (
          <>
            <button
              type="button"
              onClick={undo}
              disabled={past.length === 0}
              title="Undo"
              className="toy-btn flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-35"
            >
              <Undo2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={future.length === 0}
              title="Redo"
              className="toy-btn flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-35"
            >
              <Redo2 className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={requestAutoDrop}
              title="Auto-Drop to Bed (Y=0)"
              className="toy-btn hidden sm:flex h-11 items-center gap-1 rounded-2xl bg-sky-100 px-3 text-xs font-extrabold text-sky-800 hover:bg-sky-200"
            >
              <ArrowDownToLine className="h-4 w-4" />
              Drop
            </button>
            <button
              type="button"
              onClick={triggerCameraReset}
              title="Reset Camera"
              className="toy-btn flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setClearConfirmOpen(true)}
              disabled={objects.length === 0}
              title="Clear Bed"
              className="toy-btn flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 hover:bg-rose-100 disabled:opacity-35"
            >
              <Trash2 className="h-5 w-5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={toggleSound}
          title={soundEnabled ? 'Mute sound effects' : 'Enable playful sound effects'}
          className={`toy-btn flex h-11 w-11 items-center justify-center rounded-2xl ${
            soundEnabled ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-500'
          }`}
        >
          {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
        </button>

        <button
          type="button"
          onClick={() => setGalleryOpen(true)}
          title="My Creations Gallery"
          className="toy-btn relative flex h-11 items-center gap-1.5 rounded-2xl bg-amber-100 px-3 text-sm font-extrabold text-amber-900 hover:bg-amber-200 shadow-toy"
        >
          <FolderHeart className="h-5 w-5" />
          <span className="hidden md:inline">My Creations</span>
          {gallery.length > 0 && (
            <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">
              {gallery.length}
            </span>
          )}
        </button>

        {mode !== 'home' ? (
          <button
            type="button"
            onClick={() => setExportModalOpen(true)}
            disabled={objects.length === 0}
            className="toy-btn flex h-11 items-center gap-2 rounded-2xl bg-emerald-500 px-4 text-sm font-extrabold text-white shadow-toy hover:bg-emerald-600 disabled:opacity-45"
          >
            <Download className="h-5 w-5" />
            <span>Export / Print</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMode('sketch')}
            className="toy-btn flex h-11 items-center gap-1.5 rounded-2xl bg-emerald-500 px-4 text-sm font-extrabold text-white shadow-toy hover:bg-emerald-600"
          >
            <Home className="h-4 w-4 hidden" />
            Start Designing
          </button>
        )}
      </div>
    </header>
  );
};
