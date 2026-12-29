import React, { useRef, useState } from 'react';
import {
  Box,
  CheckSquare,
  Circle,
  Copy,
  Cylinder,
  Expand,
  Group,
  Hexagon,
  Link2,
  Move,
  RotateCw,
  Scissors,
  Square,
  Star,
  Trash2,
  Triangle,
  Type,
  Ungroup,
  Upload,
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { PrimitiveType } from '../types/scene';
import { BED_PRESETS } from '../utils/constants';
import {
  importStlToGeometry,
  importSvgToGeometry,
  registerImportedGeometry,
} from '../utils/cadImport';
import { AddonsStrip } from './AddonsStrip';
import { EditorPageDef, PagedCardShell } from './PagedCardShell';

const PRIMITIVES: { type: PrimitiveType; label: string; icon: React.ReactNode }[] = [
  { type: 'box', label: 'Box', icon: <Box className="h-4 w-4" /> },
  { type: 'sphere', label: 'Sphere', icon: <Circle className="h-4 w-4" /> },
  { type: 'cylinder', label: 'Cyl', icon: <Cylinder className="h-4 w-4" /> },
  { type: 'cone', label: 'Cone', icon: <Triangle className="h-4 w-4" /> },
  { type: 'torus', label: 'Torus', icon: <Circle className="h-4 w-4 stroke-[3]" /> },
  { type: 'pyramid', label: 'Pyramid', icon: <Hexagon className="h-4 w-4" /> },
  { type: 'star', label: 'Star', icon: <Star className="h-4 w-4" /> },
  { type: 'hinge', label: 'Hinge', icon: <Link2 className="h-4 w-4" /> },
  { type: 'text', label: 'Text', icon: <Type className="h-4 w-4" /> },
];

type ShapePage = 'add' | 'csg' | 'measure' | 'parts';

export const ShapeLabPanel: React.FC<{ onSubTabChange?: () => void }> = () => {
  const objects = useKidCadStore((s) => s.objects);
  const selectedIds = useKidCadStore((s) => s.selectedIds);
  const selectObject = useKidCadStore((s) => s.selectObject);
  const addPrimitive = useKidCadStore((s) => s.addPrimitive);
  const transformMode = useKidCadStore((s) => s.transformMode);
  const setTransformMode = useKidCadStore((s) => s.setTransformMode);
  const snapGrid = useKidCadStore((s) => s.snapGrid);
  const setSnapGrid = useKidCadStore((s) => s.setSnapGrid);
  const toggleHoleSelected = useKidCadStore((s) => s.toggleHoleSelected);
  const groupSelectedCsg = useKidCadStore((s) => s.groupSelectedCsg);
  const ungroupSelectedCsg = useKidCadStore((s) => s.ungroupSelectedCsg);
  const duplicateSelected = useKidCadStore((s) => s.duplicateSelected);
  const deleteSelected = useKidCadStore((s) => s.deleteSelected);
  const addImportedObject = useKidCadStore((s) => s.addImportedObject);
  const bedId = useKidCadStore((s) => s.bedId);
  const showToast = useKidCadStore((s) => s.showToast);

  const [page, setPage] = useState<ShapePage>('add');
  const [customText, setCustomText] = useState('HI!');
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const handleCadFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    const bed = BED_PRESETS.find((b) => b.id === bedId) ?? BED_PRESETS[1];
    const maxDim = Math.round(Math.min(bed.width, bed.depth) * 0.68);
    const lower = file.name.toLowerCase();
    try {
      if (lower.endsWith('.svg')) {
        const text = await file.text();
        const geo = importSvgToGeometry(text, Math.min(60, maxDim), 6);
        if (!geo) return showToast('Could not find shapes in that SVG.');
        const meshId = `svg_${Date.now()}`;
        registerImportedGeometry(meshId, geo);
        addImportedObject('svg', file.name, meshId);
      } else if (lower.endsWith('.stl')) {
        const buf = await file.arrayBuffer();
        const geo = importStlToGeometry(buf, Math.min(72, maxDim));
        if (!geo) return showToast('Could not read triangles from that STL.');
        const meshId = `stl_${Date.now()}`;
        registerImportedGeometry(meshId, geo);
        addImportedObject('stl', file.name, meshId);
      } else {
        showToast('Pick an .svg or .stl file.');
      }
    } catch {
      showToast('Import failed — try another SVG or STL.');
    }
  };

  const selectedObjs = objects.filter((o) => selectedIds.includes(o.id));
  const anyHole = selectedObjs.some((o) => o.isHole);
  const canUngroup = selectedObjs.some((o) => o.kind === 'csg_group');

  const pages: EditorPageDef<ShapePage>[] = [
    { id: 'add', label: 'Add' },
    { id: 'csg', label: 'CSG' },
    { id: 'measure', label: 'Size' },
    { id: 'parts', label: `Parts(${objects.length})` },
  ];

  const pinnedBar = (
    <div className="grid grid-cols-5 gap-1">
      <button
        type="button"
        onClick={() => setTransformMode('translate')}
        className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10px] font-extrabold ${
          transformMode === 'translate'
            ? 'bg-[#2B7DE9] text-white shadow-sm'
            : 'bg-slate-100 text-slate-700'
        }`}
      >
        <Move className="h-3 w-3" />
        Move
      </button>
      <button
        type="button"
        onClick={() => setTransformMode('scale')}
        className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10px] font-extrabold ${
          transformMode === 'scale'
            ? 'bg-[#2B7DE9] text-white shadow-sm'
            : 'bg-slate-100 text-slate-700'
        }`}
      >
        <Expand className="h-3 w-3" />
        Scale
      </button>
      <button
        type="button"
        onClick={() => setTransformMode('rotate')}
        className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10px] font-extrabold ${
          transformMode === 'rotate'
            ? 'bg-[#2B7DE9] text-white shadow-sm'
            : 'bg-slate-100 text-slate-700'
        }`}
      >
        <RotateCw className="h-3 w-3" />
        Rot
      </button>
      <button
        type="button"
        disabled={selectedIds.length === 0}
        onClick={toggleHoleSelected}
        className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10px] font-extrabold disabled:opacity-35 ${
          anyHole ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-700'
        }`}
      >
        {anyHole ? <Scissors className="h-3 w-3" /> : <Square className="h-3 w-3" />}
        {anyHole ? 'Hole' : 'Solid'}
      </button>
      <button
        type="button"
        disabled={selectedIds.length === 0}
        onClick={deleteSelected}
        className="flex h-7 items-center justify-center gap-1 rounded-lg bg-rose-100 text-[10px] font-extrabold text-rose-700 disabled:opacity-35"
      >
        <Trash2 className="h-3 w-3" />
        Del
      </button>
    </div>
  );

  return (
    <PagedCardShell
      pages={pages}
      activePage={page}
      onSelectPage={setPage}
      accentClass="bg-[#7B2CBF]"
      pinnedBar={pinnedBar}
    >
      {page === 'add' && (
        <>
          <div className="grid grid-cols-5 gap-1">
            {PRIMITIVES.slice(0, 5).map((p) => (
              <button
                key={p.type}
                type="button"
                onClick={() => addPrimitive(p.type)}
                className="toy-btn flex h-11 flex-col items-center justify-center gap-0.5 rounded-xl bg-sky-50 text-[9.5px] font-extrabold text-sky-900 hover:bg-sky-100"
              >
                {p.icon}
                <span>{p.label}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 gap-1">
            {PRIMITIVES.slice(5).map((p) => (
              <button
                key={p.type}
                type="button"
                onClick={() => addPrimitive(p.type, p.type === 'text' ? customText : undefined)}
                className={`toy-btn flex h-11 flex-col items-center justify-center gap-0.5 rounded-xl text-[9.5px] font-extrabold ${
                  p.type === 'hinge'
                    ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-100'
                    : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                }`}
              >
                {p.icon}
                <span>{p.label}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              maxLength={10}
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="3D Text..."
              className="h-8 min-w-0 flex-1 rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 font-display text-xs font-bold uppercase text-slate-800 outline-none focus:border-sky-400"
            />
            <button
              type="button"
              onClick={() => addPrimitive('text', customText || 'HI!')}
              className="toy-btn h-8 shrink-0 rounded-xl bg-[#2B7DE9] px-2.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-sky-600"
            >
              + Text
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              title="Import .svg logo (2D to 3D) or .stl model"
              className="toy-btn flex h-8 shrink-0 items-center gap-1 rounded-xl bg-purple-100 px-2.5 text-[10.5px] font-extrabold text-purple-900 hover:bg-purple-200"
            >
              <Upload className="h-3.5 w-3.5" />
              SVG/STL
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".svg,.stl,image/svg+xml"
              className="hidden"
              onChange={handleCadFileImport}
            />
          </div>
          <div className="hidden md:block">
            <AddonsStrip />
          </div>
        </>
      )}

      {page === 'csg' && (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              disabled={selectedIds.length < 2}
              onClick={groupSelectedCsg}
              className="toy-btn flex h-9 items-center justify-center gap-1 rounded-xl bg-[#7B2CBF] text-[11px] font-extrabold text-white disabled:opacity-35"
            >
              <Group className="h-3.5 w-3.5" />
              Merge
            </button>
            <button
              type="button"
              disabled={!canUngroup}
              onClick={ungroupSelectedCsg}
              className="toy-btn flex h-9 items-center justify-center gap-1 rounded-xl bg-purple-100 text-[11px] font-extrabold text-purple-900 disabled:opacity-35"
            >
              <Ungroup className="h-3.5 w-3.5" />
              Split
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={duplicateSelected}
              className="toy-btn flex h-9 items-center justify-center gap-1 rounded-xl bg-sky-100 text-[11px] font-extrabold text-sky-900 disabled:opacity-35"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {(['x', 'y', 'z'] as const).map((axis) => (
              <button
                key={axis}
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => useKidCadStore.getState().mirrorSelected(axis)}
                className="toy-btn h-8 rounded-lg bg-slate-100 text-[10.5px] font-extrabold uppercase text-slate-700 hover:bg-sky-50 disabled:opacity-35"
              >
                Flip {axis}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => useKidCadStore.getState().alignSelected('x', 'min')}
              className="h-7 rounded-lg bg-slate-50 text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 disabled:opacity-35"
            >
              Left
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => useKidCadStore.getState().alignSelected('x', 'center')}
              className="h-7 rounded-lg bg-slate-50 text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 disabled:opacity-35"
            >
              Center X
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => useKidCadStore.getState().alignSelected('x', 'max')}
              className="h-7 rounded-lg bg-slate-50 text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 disabled:opacity-35"
            >
              Right
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => useKidCadStore.getState().alignSelected('z', 'min')}
              className="h-7 rounded-lg bg-slate-50 text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 disabled:opacity-35"
            >
              Back
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => useKidCadStore.getState().alignSelected('z', 'center')}
              className="h-7 rounded-lg bg-slate-50 text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 disabled:opacity-35"
            >
              Center Z
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => useKidCadStore.getState().alignSelected('y', 'min')}
              className="h-7 rounded-lg bg-slate-50 text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 disabled:opacity-35"
            >
              Floor
            </button>
          </div>
        </>
      )}

      {page === 'measure' && (
        <>
          {selectedObjs.length === 1 ? (
            <div className="flex flex-col gap-2 rounded-2xl bg-sky-50/70 p-2.5 ring-1 ring-sky-200">
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-extrabold text-slate-600">
                {(['X', 'Y (Up)', 'Z'] as const).map((label, idx) => (
                  <label key={label} className="flex flex-col gap-0.5">
                    <span>{label}</span>
                    <input
                      type="number"
                      step={snapGrid || 0.5}
                      value={Number(selectedObjs[0].position[idx].toFixed(1))}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isNaN(v)) return;
                        const nextPos: [number, number, number] = [...selectedObjs[0].position];
                        nextPos[idx] = v;
                        useKidCadStore.getState().updateObject(selectedObjs[0].id, { position: nextPos });
                      }}
                      className="h-8 rounded-lg border border-sky-200 bg-white px-2 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                    />
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-extrabold text-slate-600">
                {(['Scale X', 'Scale Y', 'Scale Z'] as const).map((label, idx) => (
                  <label key={label} className="flex flex-col gap-0.5">
                    <span>{label}</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0.1}
                      value={Number(Math.abs(selectedObjs[0].scale[idx]).toFixed(2))}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (Number.isNaN(v) || v <= 0) return;
                        const nextScale: [number, number, number] = [...selectedObjs[0].scale];
                        const sign = nextScale[idx] < 0 ? -1 : 1;
                        nextScale[idx] = Math.max(0.1, v) * sign;
                        useKidCadStore.getState().updateObject(selectedObjs[0].id, { scale: nextScale });
                      }}
                      className="h-8 rounded-lg border border-sky-200 bg-white px-2 text-xs font-bold text-slate-800 outline-none focus:border-sky-500"
                    />
                  </label>
                ))}
              </div>
              {selectedObjs[0].kind === 'primitive' &&
                ['box', 'cylinder', 'star'].includes(selectedObjs[0].primitiveType) && (
                  <label className="block pt-0.5">
                    <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                      <span>Roundness (Bevel)</span>
                      <span>{(selectedObjs[0].bevelMm ?? 0).toFixed(1)} mm</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={3}
                      step={0.5}
                      value={selectedObjs[0].bevelMm ?? 0}
                      onChange={(e) =>
                        useKidCadStore.getState().updateObject(
                          selectedObjs[0].id,
                          { bevelMm: Number(e.target.value) } as any,
                          true
                        )
                      }
                      className="w-full accent-[#7B2CBF]"
                    />
                  </label>
                )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-[11px] font-bold text-slate-500">
              Tap one shape on the bed to edit exact Position & Scale (mm).
            </div>
          )}

          <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
            <span className="text-[10.5px] font-extrabold uppercase text-slate-500">Grid Snap</span>
            <div className="flex items-center gap-1">
              {([1, 5, 0] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setSnapGrid(g)}
                  className={`h-7 rounded-lg px-2.5 text-[10.5px] font-extrabold ${
                    snapGrid === g ? 'bg-sky-600 text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200'
                  }`}
                >
                  {g === 0 ? 'Off' : `${g}mm`}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {page === 'parts' && (
        <div className="flex flex-1 flex-col gap-1 overflow-y-auto">
          {objects.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3 text-center text-[11px] font-bold text-slate-500">
              No parts yet! Go to Add to drop a shape.
            </div>
          ) : (
            objects.map((o) => {
              const sel = selectedIds.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={(e) => selectObject(o.id, e.shiftKey)}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-extrabold transition ${
                    sel
                      ? 'bg-sky-100 text-sky-900 ring-2 ring-sky-400'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-400"
                      style={{ backgroundColor: o.isHole ? '#94A3B8' : o.color }}
                    />
                    <span className="truncate">{o.name}</span>
                  </span>
                  {sel && <CheckSquare className="h-3.5 w-3.5 shrink-0 text-sky-600" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </PagedCardShell>
  );
};
