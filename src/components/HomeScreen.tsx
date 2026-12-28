import React, { useRef } from 'react';
import {
  Cloud,
  Copy,
  HardDrive,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { BED_PRESETS } from '../utils/constants';

function timeAgo(ts: number): string {
  const sec = Math.floor((Date.now() - ts) / 1000);
  if (sec < 60) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return new Date(ts).toLocaleDateString();
}

export const HomeScreen: React.FC = () => {
  const gallery = useKidCadStore((s) => s.gallery);
  const cloudSyncState = useKidCadStore((s) => s.cloudSyncState);
  const startNewDesign = useKidCadStore((s) => s.startNewDesign);
  const openStarterKit = useKidCadStore((s) => s.openStarterKit);
  const setMode = useKidCadStore((s) => s.setMode);
  const loadFromGallery = useKidCadStore((s) => s.loadFromGallery);
  const duplicateGalleryItem = useKidCadStore((s) => s.duplicateGalleryItem);
  const deleteFromGallery = useKidCadStore((s) => s.deleteFromGallery);
  const importDesignJson = useKidCadStore((s) => s.importDesignJson);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      importDesignJson(String(reader.result ?? ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="nice-scroll flex h-full w-full flex-col items-center overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex w-full max-w-5xl flex-col gap-7">
        {/* Hero Header + Primary Actions */}
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border-4 border-white bg-gradient-to-br from-[#EBF5FF] via-white to-[#FFF9E6] p-5 shadow-md sm:flex-row sm:items-center sm:p-7">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-slate-700 shadow-sm ring-1 ring-slate-200">
              {cloudSyncState === 'cloud' ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-emerald-500" />
                  Synced with Cloudflare D1
                </>
              ) : (
                <>
                  <HardDrive className="h-3.5 w-3.5 text-sky-500" />
                  Auto-saved on this device
                </>
              )}
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Your 3D{' '}
              <span className="bg-gradient-to-r from-[#2B7DE9] to-[#7B2CBF] bg-clip-text text-transparent">
                Maker Studio
              </span>
            </h1>
            <p className="mt-1 text-sm font-bold text-slate-600">
              Pick up where you left off, start blank, or remix a Starter Kit!
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => startNewDesign()}
              className="toy-btn flex h-12 items-center gap-2 rounded-2xl bg-[#2B7DE9] px-5 text-sm font-extrabold text-white shadow-toy hover:bg-sky-600"
            >
              <Plus className="h-5 w-5" />
              New Blank Design
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="toy-btn flex h-12 items-center gap-1.5 rounded-2xl bg-white px-4 text-xs font-extrabold text-slate-700 shadow-sm ring-2 ring-slate-200 hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              Import .json
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileImport}
            />
          </div>
        </div>

        {/* My Designs (Auto-Saved Dashboard!) */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900">
              My Designs {gallery.length > 0 && `(${gallery.length})`}
            </h2>
          </div>

          {gallery.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 bg-white/60 px-6 py-8 text-center">
              <Sparkles className="mb-2 h-8 w-8 text-amber-400" />
              <p className="font-display text-lg font-bold text-slate-700">
                No saved designs yet!
              </p>
              <p className="text-xs font-bold text-slate-500">
                Every creation auto-saves right here so you can come back and tweak it anytime.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {gallery.map((item) => {
                const bed = BED_PRESETS.find((b) => b.id === item.bedId);
                return (
                  <div
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <button
                      type="button"
                      onClick={() => loadFromGallery(item.id)}
                      className="flex flex-1 flex-col text-left"
                    >
                      <div className="flex h-28 w-full items-center justify-center bg-[#E8F3FF]">
                        {item.thumbnail ? (
                          <img
                            src={item.thumbnail}
                            alt={item.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-3xl">🧊</span>
                        )}
                      </div>
                      <div className="p-2.5">
                        <div className="truncate font-display text-sm font-bold text-slate-900">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[10px] font-bold text-slate-400">
                          {bed?.shortName ?? 'Bed'} • {item.objects.length} parts •{' '}
                          {timeAgo(item.savedAt)}
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center justify-between border-t border-slate-100 px-2 py-1.5">
                      <button
                        type="button"
                        onClick={() => loadFromGallery(item.id)}
                        className="rounded-lg px-2 py-0.5 text-xs font-extrabold text-sky-600 hover:bg-sky-50"
                      >
                        Open
                      </button>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => duplicateGalleryItem(item.id)}
                          aria-label={`Duplicate ${item.title}`}
                          title="Duplicate"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFromGallery(item.id)}
                          aria-label={`Delete ${item.title}`}
                          title="Delete"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Consolidated Start Creating Grid (Zero Duplicates) */}
        <section className="flex flex-col gap-3 pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Start Creating
            </h2>
            <p className="text-xs font-bold text-slate-500">
              Pick a builder — every creation can be remixed inside Free CAD Lab!
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => openStarterKit('bead')}
              className="toy-btn flex flex-col items-start gap-1.5 rounded-3xl border-2 border-rose-200 bg-gradient-to-br from-rose-50 to-white p-4 text-left shadow-sm hover:-translate-y-0.5 hover:border-[#E63946]"
            >
              <span className="text-3xl">📿</span>
              <span className="font-display text-base font-bold text-slate-900">Bead Maker</span>
              <span className="text-[11px] font-bold text-rose-700">
                3 lines, raised/carved letters & holes
              </span>
            </button>
            <button
              type="button"
              onClick={() => openStarterKit('buddy')}
              className="toy-btn flex flex-col items-start gap-1.5 rounded-3xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 to-white p-4 text-left shadow-sm hover:-translate-y-0.5 hover:border-[#2B7DE9]"
            >
              <span className="text-3xl">🤖</span>
              <span className="font-display text-base font-bold text-slate-900">Printer Pal</span>
              <span className="text-[11px] font-bold text-sky-700">
                32 mix & match parts + flat print bed
              </span>
            </button>
            <button
              type="button"
              onClick={() => openStarterKit('gator')}
              className="toy-btn flex flex-col items-start gap-1.5 rounded-3xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-4 text-left shadow-sm hover:-translate-y-0.5 hover:border-[#2A9D8F]"
            >
              <span className="text-3xl">🐊</span>
              <span className="font-display text-base font-bold text-slate-900">Flexi Lab</span>
              <span className="text-[11px] font-bold text-emerald-700">
                5 wiggle creatures + 2-link test STL
              </span>
            </button>
            <button
              type="button"
              onClick={() => openStarterKit('keychain')}
              className="toy-btn flex flex-col items-start gap-1.5 rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 text-left shadow-sm hover:-translate-y-0.5 hover:border-[#F77F00]"
            >
              <span className="text-3xl">⭐</span>
              <span className="font-display text-base font-bold text-slate-900">Name Keychain</span>
              <span className="text-[11px] font-bold text-amber-800">
                2D draw, stamps & keychain loop
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode('voxel')}
              className="toy-btn flex flex-col items-start gap-1.5 rounded-3xl border-2 border-teal-200 bg-gradient-to-br from-teal-50 to-white p-4 text-left shadow-sm hover:-translate-y-0.5 hover:border-[#2A9D8F]"
            >
              <span className="text-3xl">🏎️</span>
              <span className="font-display text-base font-bold text-slate-900">
                Blocks & Toy Kits
              </span>
              <span className="text-[11px] font-bold text-teal-800">
                Voxel bricks, Zoom Racer & Star Hopper
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMode('shape')}
              className="toy-btn flex flex-col items-start gap-1.5 rounded-3xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-white p-4 text-left shadow-sm hover:-translate-y-0.5 hover:border-[#7B2CBF]"
            >
              <span className="text-3xl">🔷</span>
              <span className="font-display text-base font-bold text-slate-900">Free CAD Lab</span>
              <span className="text-[11px] font-bold text-purple-800">
                Shapes, holes, hinges & CSG merge
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
