import React, { useEffect, useState } from 'react';
import { Bot, ChevronDown, ChevronUp, CircleDot, PencilRuler, Shapes, Waves } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { HomeScreen } from './components/HomeScreen';
import { Viewport3D } from './components/Viewport3D';
import {
  SketchDrawTool,
  SketchModePanel,
  SketchPadCanvas,
} from './components/SketchModePanel';
import { FloatingColorDock } from './components/FloatingColorDock';
import { VoxelModePanel } from './components/VoxelModePanel';
import { ShapeLabPanel } from './components/ShapeLabPanel';
import { BeadStudioPanel } from './components/BeadStudioPanel';
import { PalStudioPanel } from './components/PalStudioPanel';
import { FlexiStudioPanel } from './components/FlexiStudioPanel';
import { ExportModal } from './components/ExportModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GalleryDrawer } from './components/GalleryDrawer';
import { ClearConfirmModal, NozzlePromptModal } from './components/Modals';
import { useKidCadStore } from './store/useKidCadStore';

export const App: React.FC = () => {
  const mode = useKidCadStore((s) => s.mode);
  const setMode = useKidCadStore((s) => s.setMode);
  const toastMessage = useKidCadStore((s) => s.toastMessage);
  const objects = useKidCadStore((s) => s.objects);
  const activeProjectTitle = useKidCadStore((s) => s.activeProjectTitle);
  const syncFromCloud = useKidCadStore((s) => s.syncFromCloud);
  const autoSaveActiveProject = useKidCadStore((s) => s.autoSaveActiveProject);

  const [sketchTool, setSketchTool] = useState<SketchDrawTool>('star');
  const [mobileSketchView, setMobileSketchView] = useState<'2d' | '3d'>('2d');
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);

  // Sync saved designs from Cloudflare D1 (gracefully falls back to localStorage)
  useEffect(() => {
    void syncFromCloud();
  }, [syncFromCloud]);

  // Debounced auto-save whenever design changes inside the studio
  useEffect(() => {
    if (mode === 'home' || objects.length === 0) return;
    const timer = setTimeout(() => {
      void autoSaveActiveProject();
    }, 1800);
    return () => clearTimeout(timer);
  }, [mode, objects, activeProjectTitle, autoSaveActiveProject]);

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#FFF9F0]">
      <TopBar />

      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {mode === 'home' ? (
          <HomeScreen />
        ) : (
          <>
            {/* ===== DESKTOP / TABLET LANDSCAPE (md+) ===== */}
            <div className="hidden h-full w-full md:flex">
              <aside className="z-20 h-full w-[348px] shrink-0 overflow-hidden border-r-2 border-slate-200 bg-white lg:w-[368px]">
                {mode === 'sketch' && (
                  <SketchModePanel tool={sketchTool} setTool={setSketchTool} />
                )}
                {mode === 'bead' && <BeadStudioPanel />}
                {mode === 'pal' && <PalStudioPanel />}
                {mode === 'flexi' && <FlexiStudioPanel />}
                {mode === 'voxel' && <VoxelModePanel />}
                {mode === 'shape' && <ShapeLabPanel />}
              </aside>

              <section className="relative h-full min-w-0 flex-1">
                <Viewport3D />
              </section>
            </div>

            {/* ===== MOBILE PORTRAIT (< md) ===== */}
            <div className="flex h-full w-full flex-col md:hidden">
              {/* Dedicated Slim Strip for Sketch 2D/3D Toggle (NEVER overlaps floating 3D HUD!) */}
              {mode === 'sketch' && (
                <div className="flex h-11 shrink-0 items-center justify-center border-b border-slate-200 bg-[#E8F3FF] px-3">
                  <div className="flex items-center rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-900/10">
                    <button
                      type="button"
                      onClick={() => setMobileSketchView('2d')}
                      className={`h-7 rounded-lg px-4 text-xs font-extrabold transition ${
                        mobileSketchView === '2d'
                          ? 'bg-[#F77F00] text-white shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      2D Pad
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileSketchView('3d')}
                      className={`h-7 rounded-lg px-4 text-xs font-extrabold transition ${
                        mobileSketchView === '3d'
                          ? 'bg-[#2B7DE9] text-white shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      3D View
                    </button>
                  </div>
                </div>
              )}

              {/* Main Visual Stage */}
              <section className="relative min-h-0 flex-1 overflow-hidden bg-[#E8F3FF]">
                {mode === 'sketch' && mobileSketchView === '2d' ? (
                  <div className="relative flex h-full w-full flex-col items-center justify-center px-5 pb-4 pt-2">
                    <div className="absolute right-2.5 top-2.5 z-20">
                      <FloatingColorDock />
                    </div>
                    <SketchPadCanvas tool={sketchTool} />
                  </div>
                ) : (
                  <Viewport3D />
                )}
              </section>

              {/* Mobile Bottom Dock — Unified Paged Card Editor (fixed height, no handle) for Beads/Pal/Flexi */}
              <div
                className={`z-20 flex shrink-0 flex-col overflow-hidden rounded-t-[28px] border-t border-slate-200/80 bg-white/98 shadow-[0_-10px_28px_rgba(15,23,42,0.1)] transition-[height] duration-200 ${
                  mode === 'bead' || mode === 'pal' || mode === 'flexi'
                    ? 'h-[248px]'
                    : mobileSheetExpanded
                    ? 'h-[320px]'
                    : 'h-[152px]'
                }`}
              >
                {mode !== 'bead' && mode !== 'pal' && mode !== 'flexi' && (
                  <button
                    type="button"
                    onClick={() => setMobileSheetExpanded((v) => !v)}
                    className="flex h-8 w-full shrink-0 items-center justify-center gap-1.5 border-b border-slate-100 bg-slate-50/70 text-[11px] font-extrabold text-slate-600"
                  >
                    <span className="h-1 w-9 rounded-full bg-slate-300" />
                    <span className="ml-1">
                      {mobileSheetExpanded ? 'Less' : 'More Tools'}
                    </span>
                    {mobileSheetExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronUp className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}

                <div
                  className={
                    mode === 'bead' || mode === 'pal' || mode === 'flexi'
                      ? 'min-h-0 flex-1 overflow-hidden'
                      : 'min-h-0 flex-1 overflow-y-auto'
                  }
                >
                  {mode === 'sketch' && (
                    <SketchModePanel
                      tool={sketchTool}
                      setTool={setSketchTool}
                      hideCanvas
                      onToolSelect={() => setMobileSketchView('2d')}
                    />
                  )}
                  {mode === 'bead' && <BeadStudioPanel />}
                  {mode === 'pal' && <PalStudioPanel />}
                  {mode === 'flexi' && <FlexiStudioPanel />}
                  {mode === 'voxel' && (
                    <VoxelModePanel
                      onSubTabChange={() => setMobileSheetExpanded(true)}
                    />
                  )}
                  {mode === 'shape' && (
                    <ShapeLabPanel
                      onSubTabChange={() => setMobileSheetExpanded(true)}
                    />
                  )}
                </div>
              </div>

              {/* Fixed Bottom Navigation Bar (54px + safe-area inset) */}
              <nav
                aria-label="Mobile creator modes"
                className="grid min-h-[54px] shrink-0 grid-cols-5 gap-0.5 border-t border-slate-200 bg-white px-1.5 pb-[max(4px,env(safe-area-inset-bottom))] pt-1"
              >
                {[
                  { id: 'bead' as const, label: 'Beads', icon: CircleDot },
                  { id: 'pal' as const, label: 'Pal', icon: Bot },
                  { id: 'flexi' as const, label: 'Flexi', icon: Waves },
                  { id: 'sketch' as const, label: 'Key', icon: PencilRuler },
                  { id: 'shape' as const, label: 'CAD', icon: Shapes },
                ].map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMode(m.id);
                        setMobileSheetExpanded(false);
                      }}
                      className={`flex flex-col items-center justify-center rounded-xl text-[10px] font-extrabold transition ${
                        active
                          ? 'bg-sky-100 text-sky-700'
                          : 'text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </>
        )}

        {/* Friendly Toast Banner (positioned clear of top utility pills AND bottom dock!) */}
        {toastMessage && (
          <div className="pointer-events-none fixed left-1/2 top-[112px] z-[60] max-w-[calc(100%-32px)] -translate-x-1/2 truncate rounded-2xl bg-slate-900/90 px-4 py-2 text-xs font-extrabold text-white shadow-xl backdrop-blur md:top-auto md:bottom-[72px] md:text-sm">
            {toastMessage}
          </div>
        )}
      </main>

      <ErrorBoundary label="Export">
        <ExportModal />
      </ErrorBoundary>
      <GalleryDrawer />
      <NozzlePromptModal />
      <ClearConfirmModal />
    </div>
  );
};

export default App;
