import React, { useState } from 'react';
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
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { PrimitiveType } from '../types/scene';
import { AddonsStrip } from './AddonsStrip';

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

type ShapeTab = 'add' | 'edit' | 'parts';

export const ShapeLabPanel: React.FC<{ onSubTabChange?: () => void }> = ({
  onSubTabChange,
}) => {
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

  const [tab, setTab] = useState<ShapeTab>('add');
  const [customText, setCustomText] = useState('HI!');

  const selectedObjs = objects.filter((o) => selectedIds.includes(o.id));
  const anyHole = selectedObjs.some((o) => o.isHole);
  const canUngroup = selectedObjs.some((o) => o.kind === 'csg_group');

  const pickTab = (next: ShapeTab) => {
    setTab(next);
    if (next === 'parts') onSubTabChange?.();
  };

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Compact 3-Tab Header */}
      <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-slate-100 px-2.5 py-2">
        <button
          type="button"
          onClick={() => pickTab('add')}
          className={`h-9 rounded-xl text-xs font-extrabold transition ${
            tab === 'add'
              ? 'bg-[#2B7DE9] text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          + Shapes
        </button>
        <button
          type="button"
          onClick={() => pickTab('edit')}
          className={`h-9 rounded-xl text-xs font-extrabold transition ${
            tab === 'edit'
              ? 'bg-[#7B2CBF] text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Edit & CSG
        </button>
        <button
          type="button"
          onClick={() => pickTab('parts')}
          className={`h-9 rounded-xl text-xs font-extrabold transition ${
            tab === 'parts'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Parts ({objects.length})
        </button>
      </div>

      {/* Primary Action Strip — ALWAYS visible immediately without scrolling! */}
      {tab !== 'parts' && (
        <div className="shrink-0 border-b border-slate-100 px-2.5 py-2">
          {tab === 'add' ? (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 md:grid md:grid-cols-3 md:overflow-visible">
              {PRIMITIVES.map((p) => (
                <button
                  key={p.type}
                  type="button"
                  onClick={() => addPrimitive(p.type, p.type === 'text' ? customText : undefined)}
                  className={`toy-btn flex h-12 min-w-[54px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-extrabold ${
                    p.type === 'hinge'
                      ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 ring-1 ring-emerald-200'
                      : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                  }`}
                >
                  {p.icon}
                  <span>{p.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 md:grid md:grid-cols-4 md:overflow-visible">
              <button
                type="button"
                onClick={() => setTransformMode('translate')}
                className={`toy-btn flex h-12 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl text-[10px] font-extrabold ${
                  transformMode === 'translate'
                    ? 'bg-[#2B7DE9] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Move className="h-4 w-4" />
                Move
              </button>
              <button
                type="button"
                onClick={() => setTransformMode('scale')}
                className={`toy-btn flex h-12 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl text-[10px] font-extrabold ${
                  transformMode === 'scale'
                    ? 'bg-[#2B7DE9] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Expand className="h-4 w-4" />
                Scale
              </button>
              <button
                type="button"
                onClick={() => setTransformMode('rotate')}
                className={`toy-btn flex h-12 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl text-[10px] font-extrabold ${
                  transformMode === 'rotate'
                    ? 'bg-[#2B7DE9] text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                <RotateCw className="h-4 w-4" />
                Rotate
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={toggleHoleSelected}
                className={`toy-btn flex h-12 min-w-[52px] shrink-0 flex-col items-center justify-center rounded-xl text-[10px] font-extrabold disabled:opacity-35 ${
                  anyHole ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Scissors className="h-4 w-4" />
                {anyHole ? 'Solid' : 'Hole'}
              </button>
              <button
                type="button"
                disabled={selectedIds.length < 2}
                onClick={groupSelectedCsg}
                className="toy-btn flex h-12 min-w-[56px] shrink-0 flex-col items-center justify-center rounded-xl bg-[#7B2CBF] text-[10px] font-extrabold text-white shadow-sm disabled:opacity-35"
              >
                <Group className="h-4 w-4" />
                Merge
              </button>
              <button
                type="button"
                disabled={!canUngroup}
                onClick={ungroupSelectedCsg}
                className="toy-btn flex h-12 min-w-[56px] shrink-0 flex-col items-center justify-center rounded-xl bg-purple-100 text-[10px] font-extrabold text-purple-900 disabled:opacity-35"
              >
                <Ungroup className="h-4 w-4" />
                Split
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={duplicateSelected}
                className="toy-btn flex h-12 min-w-[48px] shrink-0 flex-col items-center justify-center rounded-xl bg-sky-100 text-[10px] font-extrabold text-sky-800 disabled:opacity-35"
              >
                <Copy className="h-4 w-4" />
                Copy
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={deleteSelected}
                className="toy-btn flex h-12 min-w-[48px] shrink-0 flex-col items-center justify-center rounded-xl bg-rose-100 text-[10px] font-extrabold text-rose-700 disabled:opacity-35"
              >
                <Trash2 className="h-4 w-4" />
                Del
              </button>
            </div>
          )}
        </div>
      )}

      {/* Extra Details (desktop or expanded mobile sheet) */}
      <div className="nice-scroll flex flex-1 flex-col gap-3 overflow-y-auto p-3">
        {tab === 'add' && (
          <>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={10}
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                placeholder="3D Text..."
                className="h-10 flex-1 rounded-xl border-2 border-slate-200 bg-slate-50 px-3 font-display text-sm font-bold uppercase text-slate-800 outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={() => addPrimitive('text', customText || 'HI!')}
                className="toy-btn h-10 rounded-xl bg-[#2B7DE9] px-3.5 text-xs font-extrabold text-white shadow-sm hover:bg-sky-600"
              >
                + Text
              </button>
            </div>

            <div className="rounded-2xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900 ring-1 ring-emerald-200">
              <strong>Pro Tip:</strong> Drop a <span className="font-extrabold">Hinge</span> link
              between two shapes and hit <span className="font-extrabold">Merge</span> to invent
              your own articulating toy!
            </div>

            <AddonsStrip />
          </>
        )}

        {tab === 'edit' && (
          <div className="flex flex-col gap-2.5">
            {/* Mirror / Flip */}
            <div className="flex flex-col gap-1.5 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Mirror / Flip
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['x', 'y', 'z'] as const).map((axis) => (
                  <button
                    key={axis}
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={() => useKidCadStore.getState().mirrorSelected(axis)}
                    className="toy-btn h-8 rounded-lg bg-white text-[11px] font-extrabold uppercase text-slate-700 ring-1 ring-slate-200 hover:bg-sky-50 hover:text-sky-700 disabled:opacity-35"
                  >
                    Flip {axis.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Align (Tinkercad-style!) */}
            <div className="flex flex-col gap-1.5 rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Align {selectedIds.length === 1 ? '(to Bed)' : `(${selectedIds.length} parts)`}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => useKidCadStore.getState().alignSelected('x', 'min')}
                  className="h-7 rounded-lg bg-white text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-purple-50 disabled:opacity-35"
                >
                  Left
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => useKidCadStore.getState().alignSelected('x', 'center')}
                  className="h-7 rounded-lg bg-white text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-purple-50 disabled:opacity-35"
                >
                  Center X
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => useKidCadStore.getState().alignSelected('x', 'max')}
                  className="h-7 rounded-lg bg-white text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-purple-50 disabled:opacity-35"
                >
                  Right
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => useKidCadStore.getState().alignSelected('z', 'min')}
                  className="h-7 rounded-lg bg-white text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-purple-50 disabled:opacity-35"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => useKidCadStore.getState().alignSelected('z', 'center')}
                  className="h-7 rounded-lg bg-white text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-purple-50 disabled:opacity-35"
                >
                  Center Z
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => useKidCadStore.getState().alignSelected('y', 'min')}
                  className="h-7 rounded-lg bg-white text-[10px] font-extrabold text-slate-700 ring-1 ring-slate-200 hover:bg-purple-50 disabled:opacity-35"
                >
                  Floor
                </button>
              </div>
            </div>

            {/* Exact Position / Scale Inspector */}
            {selectedObjs.length === 1 && (
              <div className="flex flex-col gap-1.5 rounded-2xl bg-sky-50/70 p-2.5 ring-1 ring-sky-200">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-800">
                  Exact Position & Scale
                </span>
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
              </div>
            )}

            {/* Grid Snapping */}
            <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Grid Snap
              </span>
              <div className="flex items-center gap-1">
                {([1, 5, 0] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSnapGrid(g)}
                    className={`rounded-lg px-2.5 py-1 text-[10px] font-black ${
                      snapGrid === g
                        ? 'bg-slate-800 text-white'
                        : 'bg-white text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {g === 0 ? 'Off' : `${g}mm`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'parts' && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Tap to Multi-Select
              </span>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => selectObject(null)}
                  className="text-xs font-bold text-sky-600 hover:underline"
                >
                  Clear ({selectedIds.length})
                </button>
              )}
            </div>

            {objects.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 py-8 text-center text-xs font-bold text-slate-400">
                No shapes on the bed yet!
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                {objects.map((o) => {
                  const sel = selectedIds.includes(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={(e) => selectObject(o.id, e.shiftKey || (selectedIds.length > 0 && !sel))}
                      className={`flex h-11 items-center justify-between rounded-xl px-3 text-left text-xs font-bold transition ${
                        sel
                          ? 'bg-sky-100 text-sky-900 ring-2 ring-sky-400'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {sel ? (
                          <CheckSquare className="h-4 w-4 shrink-0 text-sky-600" />
                        ) : (
                          <Square className="h-4 w-4 shrink-0 text-slate-300" />
                        )}
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-slate-400"
                          style={{ backgroundColor: o.isHole ? '#94A3B8' : o.color }}
                        />
                        <span className="truncate">{o.name}</span>
                      </div>
                      {o.isHole ? (
                        <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[9px] font-black text-white">
                          HOLE
                        </span>
                      ) : (
                        <span className="text-[10px] font-extrabold text-slate-400">SOLID</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {selectedIds.length >= 2 && (
              <button
                type="button"
                onClick={groupSelectedCsg}
                className="toy-btn mt-auto flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#7B2CBF] text-sm font-extrabold text-white shadow-toy hover:bg-purple-800"
              >
                <Group className="h-4 w-4" />
                Merge {selectedIds.length} Selected Shapes
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
