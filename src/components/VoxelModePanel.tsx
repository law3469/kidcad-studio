import React, { useState } from 'react';
import {
  ArrowDownToLine,
  Box,
  Eraser,
  PaintBucket,
  Plus,
  RotateCw,
  ShieldAlert,
  ToyBrick,
  Triangle,
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { TOY_KITS } from '../utils/toyKits';
import { ToyKitId, VoxelKind } from '../types/scene';
import { AddonsStrip } from './AddonsStrip';
import { EditorPageDef, PagedCardShell } from './PagedCardShell';

type VoxelPage = 'blocks' | 'kits' | 'addons';

const PAGES: EditorPageDef<VoxelPage>[] = [
  { id: 'blocks', label: 'Blocks' },
  { id: 'kits', label: 'Kits' },
  { id: 'addons', label: 'Add-Ons' },
];

export const VoxelModePanel: React.FC<{ onSubTabChange?: () => void }> = () => {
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

  const [page, setPage] = useState<VoxelPage>('blocks');
  const [selectedKitId, setSelectedKitId] = useState<ToyKitId>('gator');
  const [replaceBed, setReplaceBed] = useState(true);
  const activeKit = TOY_KITS.find((k) => k.id === selectedKitId) ?? TOY_KITS[0];

  const handleSelectPage = (next: VoxelPage) => {
    setPage(next);
    setVoxelSubTab(next === 'kits' ? 'toys' : 'blocks');
  };

  const voxelKinds: { id: VoxelKind; label: string; icon: React.ReactNode }[] = [
    { id: 'cube', label: 'Cube', icon: <Box className="h-4 w-4" /> },
    { id: 'brick', label: 'Brick', icon: <ToyBrick className="h-4 w-4" /> },
    { id: 'wedge', label: 'Slope', icon: <Triangle className="h-4 w-4" /> },
  ];

  const pinnedBar = (
    <div className="grid grid-cols-5 gap-1">
      <button
        type="button"
        onClick={() => setVoxelTool('place')}
        className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10px] font-extrabold ${
          voxelTool === 'place' ? 'bg-[#2A9D8F] text-white shadow-sm' : 'bg-slate-100 text-slate-700'
        }`}
      >
        <Plus className="h-3 w-3" />
        Place
      </button>
      <button
        type="button"
        onClick={() => setVoxelTool('erase')}
        className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10px] font-extrabold ${
          voxelTool === 'erase' ? 'bg-rose-500 text-white shadow-sm' : 'bg-slate-100 text-slate-700'
        }`}
      >
        <Eraser className="h-3 w-3" />
        Erase
      </button>
      <button
        type="button"
        onClick={() => setVoxelTool('paint')}
        className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10px] font-extrabold ${
          voxelTool === 'paint' ? 'bg-[#7B2CBF] text-white shadow-sm' : 'bg-slate-100 text-slate-700'
        }`}
      >
        <PaintBucket className="h-3 w-3" />
        Paint
      </button>
      <button
        type="button"
        onClick={rotateVoxelPreview}
        className="flex h-7 items-center justify-center gap-1 rounded-lg bg-slate-100 text-[10px] font-extrabold text-slate-700"
      >
        <RotateCw className="h-3 w-3" />
        {voxelRotSteps * 90}°
      </button>
      <button
        type="button"
        onClick={dropFloatingVoxels}
        className="flex h-7 items-center justify-center gap-1 rounded-lg bg-amber-500 text-[10px] font-extrabold text-white"
      >
        <ArrowDownToLine className="h-3 w-3" />
        Drop
      </button>
    </div>
  );

  return (
    <PagedCardShell
      pages={PAGES}
      activePage={page}
      onSelectPage={handleSelectPage}
      accentClass="bg-[#2A9D8F]"
      pinnedBar={pinnedBar}
    >
      {page === 'blocks' && (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {voxelKinds.map((vk) => (
              <button
                key={vk.id}
                type="button"
                onClick={() => {
                  setVoxelKind(vk.id);
                  setVoxelTool('place');
                }}
                className={`toy-btn flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-[10.5px] font-extrabold ${
                  voxelKind === vk.id
                    ? 'bg-[#2B7DE9] text-white shadow-sm'
                    : 'bg-sky-50 text-sky-900 hover:bg-sky-100'
                }`}
              >
                {vk.icon}
                {vk.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2">
            <span className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-900">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Gravity Check (No Floating)
            </span>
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
        </>
      )}

      {page === 'kits' && (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {TOY_KITS.map((kit) => {
              const kitIcons: Record<string, string> = {
                gator: '/icons/flexi/gator.webp',
                snake: '/icons/flexi/snake.webp',
                bead: '/icons/studios/bead.webp',
                car: '/icons/studios/voxel.webp',
                buddy: '/icons/studios/pal.webp',
                rocket: '/icons/studios/rocket.webp',
              };
              return (
              <button
                key={kit.id}
                type="button"
                onClick={() => {
                  setSelectedKitId(kit.id);
                  loadToyKit(kit.id, replaceBed);
                }}
                className={`toy-btn flex h-14 flex-col items-center justify-center overflow-hidden rounded-xl border-2 p-0.5 text-[10px] font-extrabold transition ${
                  selectedKitId === kit.id
                    ? 'border-[#2A9D8F] bg-[#E8FBF5] text-emerald-900'
                    : 'border-slate-200 bg-[#FFF9F0] text-slate-700'
                }`}
              >
                <img
                  src={kitIcons[kit.id] ?? '/icons/studios/voxel.webp'}
                  alt={kit.name}
                  className="h-9 w-9 rounded-lg object-cover"
                  loading="lazy"
                />
                <span className="mt-0.5 truncate leading-none">{kit.name}</span>
              </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-2.5 py-1.5 text-[10px] font-extrabold text-slate-600 ring-1 ring-slate-200">
            <span>Tap kit to load ({activeKit.name})</span>
            <button
              type="button"
              onClick={() => setReplaceBed((v) => !v)}
              className={`rounded-lg px-2 py-0.5 font-black ${
                replaceBed ? 'bg-slate-800 text-white' : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {replaceBed ? 'Replace Bed' : '+ Add to Bed'}
            </button>
          </div>

          <div className="hidden flex-wrap gap-1 md:flex">
            {activeKit.sockets.slice(0, 8).map((sock) => {
              const present = objects.some(
                (o) => o.kind === 'toy_part' && o.kitId === activeKit.id && o.socketId === sock.socketId
              );
              return (
                <button
                  key={sock.socketId}
                  type="button"
                  onClick={() => toggleToySocket(activeKit.id, sock.socketId)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-extrabold ${
                    present ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {present ? '✓ ' : '+ '}
                  {sock.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {page === 'addons' && <AddonsStrip />}
    </PagedCardShell>
  );
};
