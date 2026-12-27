import React, { useState } from 'react';
import {
  Box,
  Circle,
  Copy,
  Cylinder,
  Expand,
  Group,
  Hexagon,
  Move,
  RotateCw,
  Scissors,
  Star,
  Trash2,
  Triangle,
  Type,
  Ungroup,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { PrimitiveType } from '../types/scene';
import { ColorPaletteBar } from './ColorPaletteBar';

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

export const ShapeLabPanel: React.FC = () => {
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

  const [customText, setCustomText] = useState('HI!');

  const selectedObjs = objects.filter((o) => selectedIds.includes(o.id));
  const anyHole = selectedObjs.some((o) => o.isHole);
  const canUngroup = selectedObjs.some((o) => o.kind === 'csg_group');

  return (
    <div className="nice-scroll flex h-full w-full flex-col gap-4 overflow-y-auto bg-white/95 p-4 shadow-lg">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Shape Lab</h2>
        <p className="text-xs font-bold text-slate-500">
          Add shapes, carve holes, and merge with real 3D math!
        </p>
      </div>

      {/* Add Primitives */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Add 3D Shapes
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {PRIMITIVES.map((p) => (
            <button
              key={p.type}
              type="button"
              onClick={() => addPrimitive(p.type, p.type === 'text' ? customText : undefined)}
              className="toy-btn flex h-14 flex-col items-center justify-center gap-0.5 rounded-2xl bg-sky-50 text-[11px] font-extrabold text-sky-900 hover:bg-sky-100"
            >
              {p.icon}
              <span>{p.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-1 flex items-center gap-1.5">
          <input
            type="text"
            maxLength={10}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="Text..."
            className="h-9 flex-1 rounded-xl border-2 border-slate-200 bg-slate-50 px-2.5 font-display text-sm font-bold uppercase text-slate-800 outline-none focus:border-sky-400"
          />
          <button
            type="button"
            onClick={() => addPrimitive('text', customText || 'HI!')}
            className="toy-btn h-9 rounded-xl bg-[#2B7DE9] px-3 text-xs font-extrabold text-white shadow-sm hover:bg-sky-600"
          >
            + Text
          </button>
        </div>
      </div>

      {/* Color Palette */}
      <ColorPaletteBar compact />

      {/* Transform Gizmo Mode + Grid Snap */}
      <div className="flex flex-col gap-2 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Move / Scale / Rotate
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
            className={`toy-btn flex h-11 items-center justify-center gap-1 rounded-xl text-xs font-extrabold ${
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
            className={`toy-btn flex h-11 items-center justify-center gap-1 rounded-xl text-xs font-extrabold ${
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
            className={`toy-btn flex h-11 items-center justify-center gap-1 rounded-xl text-xs font-extrabold ${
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

      {/* CSG Solid / Hole & Group / Merge */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
          Shape Magic (CSG)
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={toggleHoleSelected}
            className={`toy-btn flex h-11 items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold disabled:opacity-35 ${
              anyHole
                ? 'bg-slate-700 text-white shadow-toy'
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
            className="toy-btn flex h-11 items-center justify-center gap-1.5 rounded-2xl bg-[#7B2CBF] text-xs font-extrabold text-white shadow-toy hover:bg-purple-800 disabled:opacity-35"
          >
            <Group className="h-4 w-4" />
            Group / Merge
          </button>
          <button
            type="button"
            disabled={!canUngroup}
            onClick={ungroupSelectedCsg}
            className="toy-btn flex h-10 items-center justify-center gap-1.5 rounded-2xl bg-purple-100 text-xs font-extrabold text-purple-900 hover:bg-purple-200 disabled:opacity-35"
          >
            <Ungroup className="h-4 w-4" />
            Ungroup
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={duplicateSelected}
              title="Duplicate Selected"
              className="toy-btn flex h-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-800 hover:bg-sky-200 disabled:opacity-35"
            >
              <Copy className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={deleteSelected}
              title="Delete Selected"
              className="toy-btn flex h-10 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 hover:bg-rose-200 disabled:opacity-35"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Objects List (touch-friendly multi-select for tablets!) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Parts on Bed ({objects.length})
          </span>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => selectObject(null)}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-800"
            >
              Clear selection
            </button>
          )}
        </div>

        {objects.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 py-5 text-center text-xs font-bold text-slate-400">
            Tap any shape above to start!
          </div>
        ) : (
          <div className="flex max-h-44 flex-col gap-1 overflow-y-auto nice-scroll pr-1">
            {objects.map((o) => {
              const sel = selectedIds.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={(e) => selectObject(o.id, e.shiftKey || selectedIds.length > 0 && !sel ? true : false)}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-bold transition ${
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
                  {o.isHole && (
                    <span className="rounded bg-slate-700 px-1.5 py-0.5 text-[9px] font-black text-white">
                      HOLE
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        <p className="text-[11px] font-bold text-slate-400">
          Tip: Tap two or more shapes to multi-select, then hit Group / Merge!
        </p>
      </div>
    </div>
  );
};
