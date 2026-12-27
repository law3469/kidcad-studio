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
import { VoxelKind } from '../types/scene';

export const VoxelModePanel: React.FC<{ onSubTabChange?: () => void }> = ({
  onSubTabChange,
}) => {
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
  const [replaceBed, setReplaceBed] = React.useState(true);
  const activeKit = TOY_KITS.find((k) => k.id === selectedKitId) ?? TOY_KITS[0];
  const hasNonToy = objects.some((o) => o.kind !== 'toy_part');

  const voxelKinds: { id: VoxelKind; label: string; icon: React.ReactNode }[] = [
    { id: 'cube', label: 'Cube', icon: <Box className="h-5 w-5" /> },
    { id: 'brick', label: 'Brick', icon: <ToyBrick className="h-5 w-5" /> },
    { id: 'wedge', label: 'Slope', icon: <Triangle className="h-5 w-5" /> },
  ];

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Sub-Tabs pinned at top */}
      <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-slate-100 p-2.5">
        <button
          type="button"
          onClick={() => {
            setVoxelSubTab('blocks');
            onSubTabChange?.();
          }}
          className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition ${
            voxelSubTab === 'blocks'
              ? 'bg-[#2A9D8F] text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Boxes className="h-4 w-4" />
          Blocks
        </button>
        <button
          type="button"
          onClick={() => {
            setVoxelSubTab('toys');
            onSubTabChange?.();
          }}
          className={`flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition ${
            voxelSubTab === 'toys'
              ? 'bg-[#2A9D8F] text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Wrench className="h-4 w-4" />
          Toy Kits
        </button>
      </div>

      <div className="nice-scroll flex flex-1 flex-col gap-3 overflow-y-auto p-3.5">
        {voxelSubTab === 'blocks' ? (
          <>
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Tool
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setVoxelTool('place')}
                  className={`toy-btn flex h-12 flex-col items-center justify-center rounded-xl text-xs font-extrabold ${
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
                  className={`toy-btn flex h-12 flex-col items-center justify-center rounded-xl text-xs font-extrabold ${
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
                  className={`toy-btn flex h-12 flex-col items-center justify-center rounded-xl text-xs font-extrabold ${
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

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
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
              <div className="grid grid-cols-3 gap-1.5">
                {voxelKinds.map((vk) => (
                  <button
                    key={vk.id}
                    type="button"
                    onClick={() => {
                      setVoxelKind(vk.id);
                      setVoxelTool('place');
                    }}
                    className={`toy-btn flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-extrabold ${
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

            <div className="flex flex-col gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                  <ShieldAlert className="h-4 w-4 text-amber-600" />
                  Gravity Check
                </div>
                <button
                  type="button"
                  onClick={() => setGravityCheck(!gravityCheck)}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black transition ${
                    gravityCheck ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {gravityCheck ? 'ON' : 'OFF'}
                </button>
              </div>
              <button
                type="button"
                onClick={dropFloatingVoxels}
                className="toy-btn flex h-10 items-center justify-center gap-1.5 rounded-xl bg-amber-500 text-xs font-extrabold text-white shadow hover:bg-amber-600"
              >
                <ArrowDownToLine className="h-4 w-4" />
                Drop Floating Blocks
              </button>
            </div>
          </>
        ) : (
          <>
            {hasNonToy && (
              <div className="flex items-center justify-between rounded-xl bg-sky-50 px-2.5 py-2 text-[11px] font-bold text-sky-900 ring-1 ring-sky-200">
                <span>On load:</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setReplaceBed(true)}
                    className={`rounded-lg px-2 py-1 font-extrabold ${
                      replaceBed ? 'bg-sky-600 text-white' : 'bg-white text-sky-700'
                    }`}
                  >
                    Clear Bed
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplaceBed(false)}
                    className={`rounded-lg px-2 py-1 font-extrabold ${
                      !replaceBed ? 'bg-sky-600 text-white' : 'bg-white text-sky-700'
                    }`}
                  >
                    Add Beside
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2">
              {TOY_KITS.map((kit) => (
                <button
                  key={kit.id}
                  type="button"
                  onClick={() => {
                    setSelectedKitId(kit.id);
                    loadToyKit(kit.id, replaceBed);
                  }}
                  className={`toy-btn flex items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition ${
                    selectedKitId === kit.id
                      ? 'border-[#2A9D8F] bg-[#E8FBF5] shadow-toy'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-sm">
                    {kit.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold text-slate-900">{kit.name}</div>
                    <div className="truncate text-[11px] font-bold text-slate-500">
                      {kit.tagline}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1.5 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Parts ({activeKit.name})
              </span>
              <div className="flex flex-wrap gap-1.5">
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
                      className={`h-8 rounded-lg px-2 text-[11px] font-extrabold transition ${
                        attached
                          ? 'bg-[#2A9D8F] text-white'
                          : 'bg-white text-slate-600 ring-1 ring-slate-300'
                      }`}
                    >
                      {attached ? '✓ ' : '+ '}
                      {sock.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
