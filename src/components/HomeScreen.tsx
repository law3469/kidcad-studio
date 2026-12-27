import React from 'react';
import { Boxes, PencilRuler, Shapes, Sparkles, Printer, ShieldCheck } from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';

export const HomeScreen: React.FC = () => {
  const setMode = useKidCadStore((s) => s.setMode);
  const setVoxelSubTab = useKidCadStore((s) => s.setVoxelSubTab);

  return (
    <div className="nice-scroll flex h-full w-full flex-col items-center justify-start overflow-y-auto px-4 py-8 md:py-12">
      {/* Hero */}
      <div className="mb-8 flex max-w-2xl flex-col items-center text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-extrabold text-amber-800 shadow-sm">
          <Sparkles className="h-4 w-4" />
          No login required • Ready for Toybox & home 3D printers
        </div>
        <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl md:text-6xl">
          Design your own{' '}
          <span className="bg-gradient-to-r from-[#E63946] via-[#F77F00] to-[#2B7DE9] bg-clip-text text-transparent">
            3D Toys!
          </span>
        </h1>
        <p className="mt-3 max-w-xl text-base font-bold text-slate-600 sm:text-lg">
          Pick a creator mode below. Every design lands on the same printable build plate with
          kid-proof size checks and one-click STL, OBJ & color 3MF downloads.
        </p>
      </div>

      {/* Three Progressive Creator Mode Cards */}
      <div className="grid w-full max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
        {/* Card 1: Sketch & Stamp */}
        <button
          type="button"
          onClick={() => setMode('sketch')}
          className="toy-btn group flex flex-col items-start rounded-3xl border-4 border-[#FCBF49] bg-gradient-to-b from-[#FFF9E6] to-white p-6 text-left shadow-toy-lg hover:-translate-y-1"
        >
          <div className="mb-4 flex w-full items-center justify-between">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FCBF49] text-white shadow-md">
              <PencilRuler className="h-9 w-9" />
            </div>
            <span className="rounded-full bg-[#FCBF49]/25 px-3 py-1 text-xs font-black uppercase tracking-wide text-amber-900">
              Ages 5–7
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Sketch & Stamp</h2>
          <p className="mt-2 flex-1 text-sm font-bold leading-relaxed text-slate-600">
            Draw doodles, pop on stars, hearts, crowns & paws, type your name, and watch it pop
            up into a 3D keychain or badge!
          </p>
          <div className="mt-5 flex w-full items-center justify-center rounded-2xl bg-[#F77F00] py-3 text-base font-extrabold text-white shadow-toy group-hover:bg-[#e57400]">
            Let’s Draw!
          </div>
        </button>

        {/* Card 2: Toy & Voxel Builder */}
        <button
          type="button"
          onClick={() => {
            setVoxelSubTab('blocks');
            setMode('voxel');
          }}
          className="toy-btn group flex flex-col items-start rounded-3xl border-4 border-[#2A9D8F] bg-gradient-to-b from-[#E8FBF5] to-white p-6 text-left shadow-toy-lg hover:-translate-y-1"
        >
          <div className="mb-4 flex w-full items-center justify-between">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2A9D8F] text-white shadow-md">
              <Boxes className="h-9 w-9" />
            </div>
            <span className="rounded-full bg-[#2A9D8F]/20 px-3 py-1 text-xs font-black uppercase tracking-wide text-teal-900">
              Ages 6–10
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Toy & Voxel Builder</h2>
          <p className="mt-2 flex-1 text-sm font-bold leading-relaxed text-slate-600">
            Stack snap-grid blocks like LEGO with gravity safety checks, or snap together a Zoom
            Racer, Block Buddy, or Rocket!
          </p>
          <div className="mt-5 flex w-full items-center justify-center rounded-2xl bg-[#2A9D8F] py-3 text-base font-extrabold text-white shadow-toy group-hover:bg-[#23867a]">
            Start Building!
          </div>
        </button>

        {/* Card 3: Shape Lab */}
        <button
          type="button"
          onClick={() => setMode('shape')}
          className="toy-btn group flex flex-col items-start rounded-3xl border-4 border-[#2B7DE9] bg-gradient-to-b from-[#EBF5FF] to-white p-6 text-left shadow-toy-lg hover:-translate-y-1"
        >
          <div className="mb-4 flex w-full items-center justify-between">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#2B7DE9] text-white shadow-md">
              <Shapes className="h-9 w-9" />
            </div>
            <span className="rounded-full bg-[#2B7DE9]/20 px-3 py-1 text-xs font-black uppercase tracking-wide text-sky-900">
              Ages 9–12
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Shape Lab</h2>
          <p className="mt-2 flex-1 text-sm font-bold leading-relaxed text-slate-600">
            Real 3D CAD! Move, scale, rotate, carve holes with boolean cutouts, and merge shapes
            into custom inventions.
          </p>
          <div className="mt-5 flex w-full items-center justify-center rounded-2xl bg-[#2B7DE9] py-3 text-base font-extrabold text-white shadow-toy group-hover:bg-[#1e6cd1]">
            Open Shape Lab!
          </div>
        </button>
      </div>

      {/* Footer Kid-Proof Badges */}
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-sm font-bold text-slate-600">
        <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2 shadow-sm ring-1 ring-slate-200">
          <Printer className="h-4 w-4 text-sky-600" />
          Toybox Alpha, Luna & Standard beds
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2 shadow-sm ring-1 ring-slate-200">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          Nozzle-count color limiter & auto-fit guardrails
        </div>
      </div>
    </div>
  );
};
