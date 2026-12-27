import React from 'react';
import { TopBar } from './components/TopBar';
import { HomeScreen } from './components/HomeScreen';
import { Viewport3D } from './components/Viewport3D';
import { SketchModePanel } from './components/SketchModePanel';
import { VoxelModePanel } from './components/VoxelModePanel';
import { ShapeLabPanel } from './components/ShapeLabPanel';
import { ExportModal } from './components/ExportModal';
import { GalleryDrawer } from './components/GalleryDrawer';
import { ClearConfirmModal, NozzlePromptModal } from './components/Modals';
import { useKidCadStore } from './store/useKidCadStore';

export const App: React.FC = () => {
  const mode = useKidCadStore((s) => s.mode);
  const toastMessage = useKidCadStore((s) => s.toastMessage);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#FFF9F0]">
      <TopBar />

      <main className="relative flex flex-1 overflow-hidden">
        {mode === 'home' ? (
          <HomeScreen />
        ) : (
          <div className="flex h-full w-full flex-col-reverse lg:flex-row">
            {/* Side Tool Panel */}
            <aside className="z-20 h-[44%] w-full shrink-0 border-t-2 border-slate-200 lg:h-full lg:w-[340px] lg:border-t-0 lg:border-r-2 xl:w-[370px]">
              {mode === 'sketch' && <SketchModePanel />}
              {mode === 'voxel' && <VoxelModePanel />}
              {mode === 'shape' && <ShapeLabPanel />}
            </aside>

            {/* Shared 3D Print Bed Viewport */}
            <section className="relative h-[56%] w-full flex-1 lg:h-full">
              <Viewport3D />
            </section>
          </div>
        )}

        {/* Friendly Toast Banner */}
        {toastMessage && (
          <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-2xl bg-slate-900/90 px-5 py-2.5 text-sm font-extrabold text-white shadow-xl backdrop-blur">
            {toastMessage}
          </div>
        )}
      </main>

      <ExportModal />
      <GalleryDrawer />
      <NozzlePromptModal />
      <ClearConfirmModal />
    </div>
  );
};

export default App;
