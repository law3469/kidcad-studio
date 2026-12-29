import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Box,
  Clock,
  Download,
  FileArchive,
  Layers,
  Palette,
  Printer,
  X,
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { BED_PRESETS, getColorName } from '../utils/constants';
import {
  computePrintStats,
  export3MF,
  exportMergedSTL,
  exportOBJ,
  exportSTLsByColorZip,
  triggerDownload,
} from '../utils/exportPipeline';
import { computeLayerPlan } from '../utils/layerPlan';
import { analyzePrintability } from '../utils/printabilityCheck';
import {
  buildSupportsGeometry,
  generateAutoSupportPoints,
} from '../utils/supportGenerator';
import { sfx } from '../utils/sound';

export const ExportModal: React.FC = () => {
  const open = useKidCadStore((s) => s.exportModalOpen);
  const setOpen = useKidCadStore((s) => s.setExportModalOpen);
  const objects = useKidCadStore((s) => s.objects);
  const bedId = useKidCadStore((s) => s.bedId);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const soundEnabled = useKidCadStore((s) => s.soundEnabled);
  const showToast = useKidCadStore((s) => s.showToast);
  const supportsEnabled = useKidCadStore((s) => s.supportsEnabled);
  const supportStyle = useKidCadStore((s) => s.supportStyle);
  const manualSupports = useKidCadStore((s) => s.manualSupports);
  const includeSupportsInExport = useKidCadStore((s) => s.includeSupportsInExport);
  const toggleIncludeSupportsInExport = useKidCadStore((s) => s.toggleIncludeSupportsInExport);

  const [filename, setFilename] = useState('my-kidcad-toy');
  const [busy, setBusy] = useState<string | null>(null);

  const bed = BED_PRESETS.find((b) => b.id === bedId) ?? BED_PRESETS[1];
  const colorMode = useKidCadStore((s) => s.colorMode);
  const autoMergeCurrentToNozzleLimit = useKidCadStore((s) => s.autoMergeCurrentToNozzleLimit);
  const stats = useMemo(() => (open ? computePrintStats(objects, bed) : null), [open, objects, bed]);
  const layerPlan = useMemo(
    () => (open ? computeLayerPlan(objects, nozzleLimit) : null),
    [open, objects, nozzleLimit]
  );
  const printReport = useMemo(
    () => (open && objects.length > 0 ? analyzePrintability(objects, bed, false).report : null),
    [open, objects, bed]
  );
  const supportPoints = useMemo(() => {
    if (!open || (!supportsEnabled && manualSupports.length === 0)) return [];
    const autoPts = supportsEnabled ? generateAutoSupportPoints(objects, bed) : [];
    return [...autoPts, ...manualSupports];
  }, [open, supportsEnabled, manualSupports, objects, bed]);

  if (!open || !stats) return null;

  const cleanName = (filename.trim() || 'kidcad-toy').replace(/[^a-zA-Z0-9_-]/g, '_');

  const buildActiveSupportsGeo = () =>
    includeSupportsInExport && supportPoints.length > 0
      ? buildSupportsGeometry(supportPoints, supportStyle)
      : null;

  const handleExportSTL = () => {
    setBusy('stl');
    setTimeout(() => {
      const supGeo = buildActiveSupportsGeo();
      const blob = exportMergedSTL(objects, supGeo);
      supGeo?.dispose();
      setBusy(null);
      if (!blob) return showToast('Nothing to export yet!');
      triggerDownload(blob, `${cleanName}.stl`);
      if (soundEnabled) sfx.success();
      showToast(supGeo ? 'Downloaded STL with supports!' : 'Downloaded STL file!');
    }, 20);
  };

  const handleExportOBJ = () => {
    setBusy('obj');
    setTimeout(() => {
      const supGeo = buildActiveSupportsGeo();
      const blob = exportOBJ(objects, supGeo);
      supGeo?.dispose();
      setBusy(null);
      if (!blob) return showToast('Nothing to export yet!');
      triggerDownload(blob, `${cleanName}.obj`);
      if (soundEnabled) sfx.success();
      showToast('Downloaded OBJ file!');
    }, 20);
  };

  const handleExport3MF = async () => {
    setBusy('3mf');
    try {
      const supGeo = buildActiveSupportsGeo();
      const blob = await export3MF(objects, cleanName, supGeo);
      supGeo?.dispose();
      if (!blob) return showToast('Nothing to export yet!');
      triggerDownload(blob, `${cleanName}.3mf`);
      if (soundEnabled) sfx.success();
      showToast('Downloaded color-preserving 3MF!');
    } finally {
      setBusy(null);
    }
  };

  const handleExportColorZip = async () => {
    setBusy('zip');
    try {
      const blob = await exportSTLsByColorZip(objects, cleanName);
      if (!blob) return showToast('Nothing to export yet!');
      triggerDownload(blob, `${cleanName}_by_color.zip`);
      if (soundEnabled) sfx.success();
      showToast('Downloaded multi-color STL ZIP!');
    } finally {
      setBusy(null);
    }
  };

  const isStrict = colorMode === 'single' || colorMode === 'ams';
  const overNozzleLimit = isStrict && stats.colorCount > nozzleLimit;
  const colorModeLabel =
    colorMode === 'parts'
      ? 'Separate Parts'
      : colorMode === 'layers'
      ? 'Swap by Layer'
      : colorMode === 'ams'
      ? `Multi-Nozzle (${nozzleLimit}N)`
      : `Single Nozzle (${nozzleLimit}N)`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Export and print settings"
    >
      <div className="nice-scroll max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border-4 border-white bg-[#FFF9F0] p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow">
              <Printer className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">Export / Print</h2>
              <p className="text-xs font-bold text-slate-500">
                {bed.name} • {colorModeLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close export modal"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-200 text-slate-700 hover:bg-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Print Summary */}
        <div className="mb-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-slate-200">
            <Box className="mx-auto mb-1 h-4 w-4 text-sky-600" />
            <div className="text-[10px] font-extrabold uppercase text-slate-400">Size (mm)</div>
            <div className="font-display text-[11.5px] font-bold tabular-nums text-slate-800 sm:text-sm">
              {stats.widthMm}×{stats.depthMm}×{stats.heightMm}
            </div>
          </div>
          <div
            className={`rounded-2xl p-3 text-center shadow-sm ring-1 ${
              overNozzleLimit
                ? 'bg-amber-50 ring-amber-300'
                : 'bg-white ring-slate-200'
            }`}
          >
            <Palette
              className={`mx-auto mb-1 h-4 w-4 ${
                overNozzleLimit ? 'text-amber-600' : 'text-purple-600'
              }`}
            />
            <div className="text-[10px] font-extrabold uppercase text-slate-400">Colors</div>
            <div
              className={`font-display text-sm font-bold ${
                overNozzleLimit ? 'text-amber-800' : 'text-slate-800'
              }`}
            >
              {isStrict ? `${stats.colorCount} / ${nozzleLimit}` : `${stats.colorCount} (${colorMode})`}
            </div>
          </div>
          <div className="rounded-2xl bg-white p-3 text-center shadow-sm ring-1 ring-slate-200">
            <Clock className="mx-auto mb-1 h-4 w-4 text-amber-500" />
            <div className="text-[10px] font-extrabold uppercase text-slate-400">Est. Time</div>
            <div className="font-display text-sm font-bold text-slate-800">
              ~{stats.estimatedMinutes} min
            </div>
          </div>
        </div>

        {/* Smart Slicer Recipe Card (Tailored to Prusa MK4S / Toybox / Standard) */}
        {printReport && (
          <div
            className={`mb-3 rounded-2xl border-2 p-3 text-xs ${
              printReport.isFloating || printReport.supportLevel === 'recommended'
                ? 'border-orange-200 bg-orange-50 text-orange-950'
                : printReport.supportLevel === 'light'
                ? 'border-amber-200 bg-amber-50 text-amber-950'
                : 'border-emerald-200 bg-emerald-50 text-emerald-950'
            }`}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-extrabold">
                Slicer Recipe • {bed.shortName}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                  printReport.isFloating || printReport.supportLevel === 'recommended'
                    ? 'bg-orange-200 text-orange-950'
                    : printReport.supportLevel === 'light'
                    ? 'bg-amber-200 text-amber-950'
                    : 'bg-emerald-200 text-emerald-950'
                }`}
              >
                {printReport.isFloating
                  ? `Floating (${printReport.minY}mm)`
                  : printReport.supportLevel === 'none'
                  ? 'Support-Free ✓'
                  : `${printReport.overhangPct}% overhang`}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-bold">
              <div>
                <span className="opacity-70">Supports:</span> {printReport.recipe.supportsLabel}
              </div>
              <div>
                <span className="opacity-70">Brim:</span> {printReport.recipe.brimLabel}
              </div>
              <div>
                <span className="opacity-70">Layer:</span> {printReport.recipe.layerHeightLabel}
              </div>
              <div>
                <span className="opacity-70">Infill:</span> {printReport.recipe.infillLabel}
              </div>
            </div>
            <p className="mt-1.5 text-[10.5px] font-bold opacity-85">{printReport.recipe.tip}</p>
            {supportPoints.length > 0 && (
              <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-xl bg-cyan-100/80 px-2.5 py-1.5 text-[11px] font-extrabold text-cyan-950 ring-1 ring-cyan-300">
                <input
                  type="checkbox"
                  checked={includeSupportsInExport}
                  onChange={toggleIncludeSupportsInExport}
                  className="h-4 w-4 accent-cyan-600"
                />
                <span>
                  Include {supportStyle === 'tree' ? 'Tree' : 'Pillar'} Supports (
                  {supportPoints.length} cyan {supportStyle === 'tree' ? 'branches' : 'pillars'})
                </span>
              </label>
            )}
          </div>
        )}

        {/* Nozzle Slot Mapping (T0, T1, ...) */}
        {layerPlan && layerPlan.slots.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-2xl bg-white px-3 py-2 ring-1 ring-slate-200">
            <span className="mr-1 text-xs font-extrabold text-slate-500">Nozzle Slots:</span>
            {layerPlan.slots.map((slot) => (
              <span
                key={slot.label}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700"
              >
                <span className="font-black text-slate-500">{slot.label}</span>
                <span
                  className="h-3 w-3 rounded-full border border-slate-400"
                  style={{ backgroundColor: slot.color }}
                />
                {slot.name}
              </span>
            ))}
          </div>
        )}

        {/* Automatic Pause & Swap Layer Plan */}
        {layerPlan && layerPlan.steps.length > 1 && (colorMode === 'layers' || layerPlan.needsManualSwap) && (
          <div className="mb-3 rounded-2xl border-2 border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-950">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-extrabold text-amber-900">
                Pause & Swap Plan ({layerPlan.layerHeightMm}mm layers)
              </span>
              <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black text-amber-900">
                {layerPlan.pauseHeightsMm.length} swap{layerPlan.pauseHeightsMm.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              {layerPlan.steps.map((step, i) => (
                <div key={i} className="flex items-center gap-2 text-[11px]">
                  <span className="w-16 shrink-0 font-black text-amber-800">
                    {step.pauseBeforeMm === null ? 'Start' : `Pause ${step.pauseBeforeMm.toFixed(1)}mm`}
                  </span>
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border border-slate-500"
                    style={{ backgroundColor: step.color }}
                  />
                  <span>
                    {step.slotLabel} {step.colorName} (L{step.fromLayer}–{step.toLayer})
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] text-amber-800/80">
              In PrusaSlicer/Bambu/Orca: add pause (<code>M600</code>/<code>M601</code>) at each
              height above. In Cura: <em>Pause at Height</em>.
            </p>
          </div>
        )}

        {overNozzleLimit && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              Uses {stats.colorCount} colors (nozzle limit is {nozzleLimit}).
            </span>
            <button
              type="button"
              onClick={autoMergeCurrentToNozzleLimit}
              className="rounded-xl bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-sm hover:bg-amber-600"
            >
              Auto-merge to {nozzleLimit}
            </button>
          </div>
        )}

        {colorMode === 'parts' && stats.colorCount > 1 && (
          <div className="mb-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900">
            <strong>Separate Parts:</strong> Use <em>Export by Color ZIP</em> below to print each
            filament slot cleanly on your {bed.name}!
          </div>
        )}

        {stats.outOfBounds && (
          <div className="mb-3 flex items-center gap-2 rounded-2xl border-2 border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Heads up! Your model extends outside the {bed.name} build plate. You can still export,
            or shrink it to fit first.
          </div>
        )}

        {/* Filename input */}
        <div className="mb-4">
          <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-slate-500">
            File Name
          </label>
          <input
            type="text"
            value={filename}
            onChange={(e) => setFilename(e.target.value)}
            className="h-11 w-full rounded-2xl border-2 border-slate-200 bg-white px-3 font-display text-base font-bold text-slate-800 outline-none focus:border-emerald-400"
          />
        </div>

        {/* Export Format Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleExportSTL}
            className="toy-btn flex h-14 items-center justify-between rounded-2xl bg-emerald-500 px-4 text-white shadow-toy hover:bg-emerald-600 disabled:opacity-50"
          >
            <div className="flex items-center gap-3 text-left">
              <Download className="h-5 w-5" />
              <div>
                <div className="font-display text-base font-bold">Download STL (.stl)</div>
                <div className="text-[11px] font-bold text-emerald-100">
                  Best for Toybox Creator Space, Cura & PrusaSlicer
                </div>
              </div>
            </div>
            <span className="rounded-xl bg-white/20 px-2.5 py-1 text-xs font-black">
              {busy === 'stl' ? '...' : 'Z-UP'}
            </span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleExport3MF}
            className="toy-btn flex h-14 items-center justify-between rounded-2xl bg-[#7B2CBF] px-4 text-white shadow-toy hover:bg-purple-800 disabled:opacity-50"
          >
            <div className="flex items-center gap-3 text-left">
              <Layers className="h-5 w-5" />
              <div>
                <div className="font-display text-base font-bold">Download 3MF (.3mf)</div>
                <div className="text-[11px] font-bold text-purple-100">
                  Preserves filament colors for multi-nozzle & Toybox Luna
                </div>
              </div>
            </div>
            <span className="rounded-xl bg-white/20 px-2.5 py-1 text-xs font-black">
              {busy === '3mf' ? '...' : 'COLOR'}
            </span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleExportOBJ}
            className="toy-btn flex h-[52px] items-center justify-between rounded-2xl bg-[#2B7DE9] px-4 py-3 text-white shadow-toy hover:bg-sky-600 disabled:opacity-50"
          >
            <div className="flex items-center gap-3 text-left">
              <Box className="h-5 w-5" />
              <div>
                <div className="font-display text-base font-bold">Download OBJ (.obj)</div>
                <div className="text-[11px] font-bold text-sky-100">
                  Standard 3D mesh with clean normals
                </div>
              </div>
            </div>
            <span className="rounded-xl bg-white/20 px-2.5 py-1 text-xs font-black">
              {busy === 'obj' ? '...' : 'MESH'}
            </span>
          </button>

          {stats.colorCount > 1 && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleExportColorZip}
              className="toy-btn flex h-12 items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-100 text-sm font-extrabold text-amber-900 hover:bg-amber-200 disabled:opacity-50"
            >
              <FileArchive className="h-4 w-4" />
              {busy === 'zip'
                ? 'Bundling ZIP...'
                : `Export by Color (${stats.colorCount} Separate STLs ZIP)`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
