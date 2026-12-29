import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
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

interface StudioCardDef {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  cardClass: string;
  subClass: string;
  onOpen: () => void;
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
  const [designPage, setDesignPage] = useState(0);
  const [studioPage, setStudioPage] = useState(0);
  const enabledStudios = useKidCadStore((s) => s.enabledStudios);

  const studios: StudioCardDef[] = useMemo(
    () =>
      [
      {
        id: 'bead',
        emoji: '📿',
        title: 'Bead Maker',
        subtitle: '3 lines, stamps & holes',
        cardClass: 'border-rose-200 bg-gradient-to-br from-rose-50 to-white hover:border-[#E63946]',
        subClass: 'text-rose-700',
        onOpen: () => openStarterKit('bead'),
      },
      {
        id: 'pal',
        emoji: '🤖',
        title: 'Printer Pal',
        subtitle: '32 parts + flat bed',
        cardClass: 'border-sky-200 bg-gradient-to-br from-sky-50 to-white hover:border-[#2B7DE9]',
        subClass: 'text-sky-700',
        onOpen: () => openStarterKit('buddy'),
      },
      {
        id: 'animal',
        emoji: '🐶',
        title: 'Pets & Dinos',
        subtitle: 'Dogs, cats & dinos',
        cardClass:
          'border-orange-200 bg-gradient-to-br from-orange-50 to-white hover:border-[#F77F00]',
        subClass: 'text-orange-800',
        onOpen: () => {
          useKidCadStore.setState({ objects: [], selectedIds: [] });
          setMode('animal');
        },
      },
      {
        id: 'flexi',
        emoji: '🐊',
        title: 'Flexi Lab',
        subtitle: '5 wiggle creatures',
        cardClass:
          'border-emerald-200 bg-gradient-to-br from-emerald-50 to-white hover:border-[#2A9D8F]',
        subClass: 'text-emerald-700',
        onOpen: () => openStarterKit('gator'),
      },
      {
        id: 'keychain',
        emoji: '⭐',
        title: 'Name Keychain',
        subtitle: 'Draw, stamps & loop',
        cardClass:
          'border-amber-200 bg-gradient-to-br from-amber-50 to-white hover:border-[#F77F00]',
        subClass: 'text-amber-800',
        onOpen: () => openStarterKit('keychain'),
      },
      {
        id: 'voxel',
        emoji: '🏎️',
        title: 'Blocks & Kits',
        subtitle: 'Voxels, car & rocket',
        cardClass: 'border-teal-200 bg-gradient-to-br from-teal-50 to-white hover:border-[#2A9D8F]',
        subClass: 'text-teal-800',
        onOpen: () => setMode('voxel'),
      },
      {
        id: 'shape',
        emoji: '🔷',
        title: 'Free CAD Lab',
        subtitle: 'Shapes, holes & CSG',
        cardClass:
          'border-purple-200 bg-gradient-to-br from-purple-50 to-white hover:border-[#7B2CBF]',
        subClass: 'text-purple-800',
        onOpen: () => setMode('shape'),
      },
    ].filter((s) => enabledStudios.includes(s.id as any)),
    [openStarterKit, setMode, enabledStudios]
  );

  // Horizontal paging sizes (ready to paginate automatically as more designs or studios are added!)
  const DESIGNS_PER_PAGE = 4; // desktop shows 4 across; mobile scrolls/pages 2×1 cleanly
  const designPageCount = Math.max(1, Math.ceil(gallery.length / DESIGNS_PER_PAGE));
  const safeDesignPage = Math.min(designPage, designPageCount - 1);
  const visibleDesigns = gallery.slice(
    safeDesignPage * DESIGNS_PER_PAGE,
    safeDesignPage * DESIGNS_PER_PAGE + DESIGNS_PER_PAGE
  );

  const STUDIOS_PER_PAGE = 6; // 2×3 compact on mobile, 3×2 on desktop — auto-pages when > 6 studios!
  const studioPageCount = Math.max(1, Math.ceil(studios.length / STUDIOS_PER_PAGE));
  const safeStudioPage = Math.min(studioPage, studioPageCount - 1);
  const visibleStudios = studios.slice(
    safeStudioPage * STUDIOS_PER_PAGE,
    safeStudioPage * STUDIOS_PER_PAGE + STUDIOS_PER_PAGE
  );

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
    <div className="flex h-full w-full flex-col items-center overflow-hidden px-3 py-3 sm:px-6 sm:py-4">
      <div className="flex h-full w-full max-w-5xl flex-col justify-between gap-3">
        {/* Compact Action Strip (replaces the tall Hero Banner!) */}
        <div className="flex shrink-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate font-display text-lg font-bold text-slate-900 sm:text-xl">
              My Designs {gallery.length > 0 && `(${gallery.length})`}
            </h2>
            <span
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-slate-600 shadow-sm ring-1 ring-slate-200"
              title={cloudSyncState === 'cloud' ? 'Synced with Cloudflare D1' : 'Auto-saved locally'}
            >
              {cloudSyncState === 'cloud' ? (
                <>
                  <Cloud className="h-3 w-3 text-emerald-500" />
                  <span className="hidden sm:inline">Cloud</span>
                </>
              ) : (
                <>
                  <HardDrive className="h-3 w-3 text-sky-500" />
                  <span className="hidden sm:inline">Local</span>
                </>
              )}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => startNewDesign()}
              className="toy-btn flex h-9 items-center gap-1 rounded-xl bg-[#2B7DE9] px-3 text-xs font-extrabold text-white shadow-toy hover:bg-sky-600"
            >
              <Plus className="h-4 w-4" />
              New
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Import .json design"
              className="toy-btn flex h-9 items-center gap-1 rounded-xl bg-white px-2.5 text-xs font-extrabold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Import</span>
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

        {/* My Designs — Paged Horizontal Shelf (No Vertical Scroll!) */}
        <section className="flex min-h-0 flex-1 flex-col justify-center">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDesignPage((p) => (p - 1 + designPageCount) % designPageCount)}
              disabled={designPageCount <= 1}
              aria-label="Previous designs page"
              className="toy-btn flex h-10 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-30 sm:w-9"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex-1">
              {gallery.length === 0 ? (
                <div className="flex h-[132px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white/70 px-4 text-center sm:h-[176px]">
                  <Sparkles className="mb-1 h-6 w-6 text-amber-400" />
                  <p className="font-display text-sm font-bold text-slate-700 sm:text-base">
                    No saved designs yet
                  </p>
                  <p className="text-[11px] font-bold text-slate-500">
                    Pick a builder below — everything auto-saves here!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                  {visibleDesigns.map((item) => {
                    const bed = BED_PRESETS.find((b) => b.id === item.bedId);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200"
                      >
                        <button
                          type="button"
                          onClick={() => loadFromGallery(item.id)}
                          className="flex flex-1 flex-col text-left"
                        >
                          <div className="flex h-[74px] w-full items-center justify-center bg-[#E8F3FF] sm:h-[104px]">
                            {item.thumbnail ? (
                              <img
                                src={item.thumbnail}
                                alt={item.title}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="text-2xl">🧊</span>
                            )}
                          </div>
                          <div className="px-2 py-1.5">
                            <div className="truncate font-display text-xs font-bold text-slate-900 sm:text-sm">
                              {item.title}
                            </div>
                            <div className="truncate text-[9.5px] font-bold text-slate-400">
                              {bed?.shortName ?? 'Bed'} • {item.objects.length}p •{' '}
                              {timeAgo(item.savedAt)}
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center justify-between border-t border-slate-100 px-1.5 py-0.5">
                          <button
                            type="button"
                            onClick={() => loadFromGallery(item.id)}
                            className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-sky-600 hover:bg-sky-50"
                          >
                            Open
                          </button>
                          <div className="flex items-center">
                            <button
                              type="button"
                              onClick={() => duplicateGalleryItem(item.id)}
                              aria-label={`Duplicate ${item.title}`}
                              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteFromGallery(item.id)}
                              aria-label={`Delete ${item.title}`}
                              className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDesignPage((p) => (p + 1) % designPageCount)}
              disabled={designPageCount <= 1}
              aria-label="Next designs page"
              className="toy-btn flex h-10 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-30 sm:w-9"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {designPageCount > 1 && (
            <div className="mt-1.5 flex items-center justify-center gap-1">
              {Array.from({ length: designPageCount }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setDesignPage(i)}
                  aria-label={`Designs page ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === safeDesignPage ? 'w-5 bg-[#2B7DE9]' : 'w-1.5 bg-slate-300'
                  }`}
                />
              ))}
            </div>
          )}
        </section>

        {/* Start Creating — Thin Paged Studio Cards (No Vertical Scroll!) */}
        <section className="flex shrink-0 flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 sm:text-xl">
              Start Creating
            </h2>
            {studioPageCount > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setStudioPage((p) => (p - 1 + studioPageCount) % studioPageCount)}
                  aria-label="Previous studios page"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm ring-1 ring-slate-200"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="px-1 text-[10px] font-black text-slate-500">
                  {safeStudioPage + 1}/{studioPageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setStudioPage((p) => (p + 1) % studioPageCount)}
                  aria-label="Next studios page"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-700 shadow-sm ring-1 ring-slate-200"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {studioPageCount > 1 && (
              <button
                type="button"
                onClick={() => setStudioPage((p) => (p - 1 + studioPageCount) % studioPageCount)}
                aria-label="Previous studios"
                className="toy-btn hidden h-10 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 sm:flex"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}

            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-2.5">
              {visibleStudios.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={s.onOpen}
                  className={`toy-btn flex h-[64px] items-center gap-2.5 rounded-2xl border-2 px-3 text-left shadow-sm transition hover:-translate-y-0.5 sm:h-[74px] sm:px-3.5 ${s.cardClass}`}
                >
                  <img
                    src={`/icons/studios/${s.id}.webp`}
                    alt={s.title}
                    className="h-11 w-11 shrink-0 rounded-xl border border-slate-200/80 object-cover shadow-sm sm:h-12 sm:w-12"
                  />
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold leading-tight text-slate-900 sm:text-base">
                      {s.title}
                    </div>
                    <div className={`truncate text-[10px] font-bold sm:text-[11px] ${s.subClass}`}>
                      {s.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {studioPageCount > 1 && (
              <button
                type="button"
                onClick={() => setStudioPage((p) => (p + 1) % studioPageCount)}
                aria-label="Next studios"
                className="toy-btn hidden h-10 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 sm:flex"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
