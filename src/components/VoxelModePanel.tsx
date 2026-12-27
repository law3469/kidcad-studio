import React from 'react';
import {
  ArrowDownToLine,
  Box,
  Boxes,
  Eraser,
  PaintBucket,
  Plus,
  RotateCw,
  ShieldAlert,
  ToyBrick,
  Triangle,
  Wrench,
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { TOY_KITS } from '../utils/toyKits';
import { ColorPaletteBar } from './ColorPaletteBar';
import { VoxelKind } from '../types/scene';

export const VoxelModePanel: React.FC = () => {
  const voxelSubTab = useKidCadStore((s) => s.voxelSubTab);
  const setVoxelSubTab = useKidCadStore((s) => s.setVoxelSubTab);
  const voxelTool = useKidCadStore((s) => s.voxelTool);
  const setVoxelTool = useKidCadStore((s) => s.setVoxelTool);
  const voxelKind = useKidCadStore((s) => s.voxelKind);
  const setVoxelKind = useKidCadStore((s) => s.setVoxelKind);
  const voxelRotSteps = useKidCadStore((s) => s.voxelRotSteps);
  const rotateVoxelPreview = useKidCadStore((s) => s.rotateVoxelPreview);
  const gravityCheck = useKidCadStore((s) => s.gravityCheck);
  const setGravityCheck = useKidCadStore((s) => s.setGravityCheck);
  const dropFloatingVoxels = useKidCadStore((s) => s.dropFloatingVoxels);
  const loadToyKit = useKidCadStore((s) => s.loadToyKit);
  const toggleToySocket = useKidCadStore((s) => s.toggleToySocket);
  const objects = useKidCadStore((s) => s.objects);

  const [selectedKitId, setSelectedKitId] = React.useState<'car' | 'buddy' | 'rocket'>('car');
  const activeKit = TOY_KITS.find((k) => k.id === selectedKitId) ?? TOY_KITS[0];

  const voxelKinds: { id: VoxelKind; label: string; icon: React.ReactNode }[] = [
    { id: 'cube', label: 'Cube', icon: <Box className="h-5 w-5" /> },
    { id: 'brick', label: 'Stud Brick', icon: <ToyBrick className="h-5 w-5" /> },
    { id: 'wedge', label: 'Slope', icon: <Triangle className="h-5 w-5" /> },
  ];

  return (
    <div className="nice-scroll flex h-full w-full flex-col gap-4 overflow-y-auto bg-white/95 p-4 shadow-lg">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-900">Toy & Voxel Builder</h2>
        <p className="text-xs font-bold text-slate-500">
          Stack snap-grid blocks or snap together a toy kit!
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setVoxelSubTab('blocks')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold transition ${
            voxelSubTab === 'blocks'
              ? 'bg-[#2A9D8F] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Boxes className="h-4 w-4" />
          Block Builder
        </button>
        <button
          type="button"
          onClick={() => setVoxelSubTab('toys')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold transition ${
            voxelSubTab === 'toys'
              ? 'bg-[#2A9D8F] text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wrench className="h-4 w-4" />
          Toy Assembler
        </button>
      </div>

      {/* Color Palette */}
      <ColorPaletteBar compact />

      {voxelSubTab === 'blocks' ? (
        <div className="flex flex-col gap-4">
          {/* Action Tool */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Tool
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setVoxelTool('place')}
                className={`toy-btn flex h-12 flex-col items-center justify-center rounded-2xl text-xs font-extrabold ${
                  voxelTool === 'place'
                    ? 'bg-[#2A9D8F] text-white shadow-toy'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Plus className="h-4 w-4" />
                Place
              </button>
              <button
                type="button"
                onClick={() => setVoxelTool('erase')}
                className={`toy-btn flex h-12 flex-col items-center justify-center rounded-2xl text-xs font-extrabold ${
                  voxelTool === 'erase'
                    ? 'bg-rose-500 text-white shadow-toy'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Eraser className="h-4 w-4" />
                Erase
              </button>
              <button
                type="button"
                onClick={() => setVoxelTool('paint')}
                className={`toy-btn flex h-12 flex-col items-center justify-center rounded-2xl text-xs font-extrabold ${
                  voxelTool === 'paint'
                    ? 'bg-[#7B2CBF] text-white shadow-toy'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <PaintBucket className="h-4 w-4" />
                Paint
              </button>
            </div>
          </div>

          {/* Block Shape Picker */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Block Shape
              </span>
              <button
                type="button"
                onClick={rotateVoxelPreview}
                className="flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                <RotateCw className="h-3.5 w-3.5" />
                {voxelRotSteps * 90}°
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {voxelKinds.map((vk) => (
                <button
                  key={vk.id}
                  type="button"
                  onClick={() => {
                    setVoxelKind(vk.id);
                    setVoxelTool('place');
                  }}
                  className={`toy-btn flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-xs font-extrabold ${
                    voxelKind === vk.id
                      ? 'bg-[#2B7DE9] text-white shadow-toy'
                      : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                  }`}
                >
                  {vk.icon}
                  {vk.label}
                </button>
              ))}
            </div>
          </div>

          {/* Gravity Check / No Floating Blocks */}
          <div className="flex flex-col gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Gravity Check (No Floating)
              </div>
              <button
                type="button"
                onClick={() => setGravityCheck(!gravityCheck)}
                className={`rounded-full px-3 py-1 text-xs font-black transition ${
                  gravityCheck ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {gravityCheck ? 'ON' : 'OFF'}
              </button>
            </div>
            <p className="text-[11px] font-bold text-amber-800/80">
              Unsupported blocks glow orange so your toy prints cleanly without falling apart!
            </p>
            <button
              type="button"
              onClick={dropFloatingVoxels}
              className="toy-btn flex h-10 items-center justify-center gap-1.5 rounded-xl bg-amber-500 text-xs font-extrabold text-white shadow hover:bg-amber-600"
            >
              <ArrowDownToLine className="h-4 w-4" />
              Drop Floating Blocks Down
            </button>
          </div>

          <div className="rounded-2xl bg-slate-50 p-3 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
            <span className="font-extrabold text-slate-800">Tip:</span> Left-click the grid or a
            block face to stack! Right-click any block to quickly erase it.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Choose a Toy Kit
          </span>
          <div className="grid grid-cols-1 gap-2">
            {TOY_KITS.map((kit) => (
              <button
                key={kit.id}
                type="button"
                onClick={() => {
                  setSelectedKitId(kit.id);
                  loadToyKit(kit.id);
                }}
                className={`toy-btn flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition ${
                  selectedKitId === kit.id
                    ? 'border-[#2A9D8F] bg-[#E8FBF5] shadow-toy'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl shadow-sm">
                  {kit.emoji}
                </span>
                <div className="flex-1">
                  <div className="font-display text-base font-bold text-slate-900">{kit.name}</div>
                  <div className="text-xs font-bold text-slate-500">{kit.tagline}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Snap-Socket Toggle List */}
          <div className="mt-1 flex flex-col gap-1.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Snap-Socket Parts ({activeKit.name})
            </span>
            <p className="text-[11px] font-bold text-slate-500">
              Toggle parts on/off, or click a part on the 3D toy to paint it!
            </p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {activeKit.sockets.map((sock) => {
                const attached = objects.some(
                  (o) =>
                    o.kind === 'toy_part' &&
                    o.kitId === activeKit.id &&
                    o.socketId === sock.socketId
                );
                return (
                  <button
                    key={sock.socketId}
                    type="button"
                    onClick={() => toggleToySocket(activeKit.id, sock.socketId)}
                    className={`h-9 rounded-xl px-2.5 text-xs font-extrabold transition ${
                      attached
                        ? 'bg-[#2A9D8F] text-white shadow-sm'
                        : 'bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {attached ? '✓ ' : '+ '}
                    {sock.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
