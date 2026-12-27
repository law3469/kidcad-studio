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

const PRIMITIVES: { type: PrimitiveType; label: string; icon: React.ReactNode }[] = [
  { type: 'box', label: 'Box', icon: <Box className="h-5 w-5" /> },
  { type: 'sphere', label: 'Sphere', icon: <Circle className="h-5 w-5" /> },
  { type: 'cylinder', label: 'Cylinder', icon: <Cylinder className="h-5 w-5" /> },
  { type: 'cone', label: 'Cone', icon: <Triangle className="h-5 w-5" /> },
  { type: 'torus', label: 'Torus', icon: <Circle className="h-5 w-5 stroke-[3]" /> },
  { type: 'pyramid', label: 'Pyramid', icon: <Hexagon className="h-5 w-5" /> },
  { type: 'star', label: 'Star', icon: <Star className="h-5 w-5" /> },
  { type: 'text', label: '3D Text', icon: <Type className="h-5 w-5" /> },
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
    onSubTabChange?.();
  };

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* 3 Clean Contextual Tabs — Zero Nested Scrolling! */}
      <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-slate-100 p-2.5">
        <button
          type="button"
          onClick={() => pickTab('add')}
          className={`h-10 rounded-xl text-xs font-extrabold transition ${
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
          className={`h-10 rounded-xl text-xs font-extrabold transition ${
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
          className={`h-10 rounded-xl text-xs font-extrabold transition ${
            tab === 'parts'
              ? 'bg-slate-800 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          Parts ({objects.length})
        </button>
      </div>

      {/* Single Clean Scroll Body */}
      <div className="nice-scroll flex flex-1 flex-col gap-3 overflow-y-auto p-3.5">
        {tab === 'add' && (
          <>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Tap a Shape to Add
            </span>
            <div className="grid grid-cols-4 gap-2">
              {PRIMITIVES.map((p) => (
                <button
                  key={p.type}
                  type="button"
                  onClick={() => addPrimitive(p.type, p.type === 'text' ? customText : undefined)}
                  className="toy-btn flex h-16 flex-col items-center justify-center gap-1 rounded-2xl bg-sky-50 text-[11px] font-extrabold text-sky-900 hover:bg-sky-100"
                >
                  {p.icon}
                  <span>{p.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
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

            <div className="mt-auto rounded-2xl bg-slate-50 p-3 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
              New shapes automatically appear beside existing parts so nothing overlaps! Switch to{' '}
              <span className="font-extrabold text-purple-700">Edit & CSG</span> to carve holes or
              merge.
            </div>
          </>
        )}

        {tab === 'edit' && (
          <>
            <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Transform
                </span>
                <div className="flex items-center gap-1">
                  {([1, 5, 0] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSnapGrid(g)}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-black ${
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
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setTransformMode('translate')}
                  className={`toy-btn flex h-12 flex-col items-center justify-center rounded-xl text-[11px] font-extrabold ${
                    transformMode === 'translate'
                      ? 'bg-[#2B7DE9] text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Move className="h-4 w-4" />
                  Move
                </button>
                <button
                  type="button"
                  onClick={() => setTransformMode('scale')}
                  className={`toy-btn flex h-12 flex-col items-center justify-center rounded-xl text-[11px] font-extrabold ${
                    transformMode === 'scale'
                      ? 'bg-[#2B7DE9] text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Expand className="h-4 w-4" />
                  Scale
                </button>
                <button
                  type="button"
                  onClick={() => setTransformMode('rotate')}
                  className={`toy-btn flex h-12 flex-col items-center justify-center rounded-xl text-[11px] font-extrabold ${
                    transformMode === 'rotate'
                      ? 'bg-[#2B7DE9] text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <RotateCw className="h-4 w-4" />
                  Rotate
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Boolean Magic (CSG)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={toggleHoleSelected}
                  className={`toy-btn flex h-12 items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold disabled:opacity-35 ${
                    anyHole
                      ? 'bg-slate-800 text-white shadow-toy'
                      : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  <Scissors className="h-4 w-4" />
                  {anyHole ? 'Make Solid' : 'Make Hole'}
                </button>
                <button
                  type="button"
                  disabled={selectedIds.length < 2}
                  onClick={groupSelectedCsg}
                  className="toy-btn flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-[#7B2CBF] text-xs font-extrabold text-white shadow-toy hover:bg-purple-800 disabled:opacity-35"
                >
                  <Group className="h-4 w-4" />
                  Merge ({selectedIds.length})
                </button>
                <button
                  type="button"
                  disabled={!canUngroup}
                  onClick={ungroupSelectedCsg}
                  className="toy-btn flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-purple-100 text-xs font-extrabold text-purple-900 hover:bg-purple-200 disabled:opacity-35"
                >
                  <Ungroup className="h-4 w-4" />
                  Ungroup
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={duplicateSelected}
                    aria-label="Duplicate selected"
                    title="Duplicate"
                    className="toy-btn flex h-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-800 hover:bg-sky-200 disabled:opacity-35"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={selectedIds.length === 0}
                    onClick={deleteSelected}
                    aria-label="Delete selected"
                    title="Delete"
                    className="toy-btn flex h-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 hover:bg-rose-200 disabled:opacity-35"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {selectedIds.length === 0 && (
              <div className="mt-auto rounded-2xl bg-amber-50 p-3 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                Tap a shape on the bed (or pick multiple in <strong>Parts</strong>) to edit or
                merge!
              </div>
            )}
          </>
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
