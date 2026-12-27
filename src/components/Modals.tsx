import React from 'react';
import { Palette, Trash2 } from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';

export const NozzlePromptModal: React.FC = () => {
  const prompt = useKidCadStore((s) => s.pendingNozzlePrompt);
  const confirmAutoMergeColors = useKidCadStore((s) => s.confirmAutoMergeColors);
  const dismissNozzlePrompt = useKidCadStore((s) => s.dismissNozzlePrompt);

  if (!prompt) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border-4 border-white bg-[#FFF9F0] p-6 shadow-2xl">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
            <Palette className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-slate-900">Too Many Colors!</h3>
            <p className="text-xs font-bold text-slate-500">
              You have {prompt.usedColors.length} colors, but selected {prompt.targetLimit} nozzle
              {prompt.targetLimit > 1 ? 's' : ''}.
            </p>
          </div>
        </div>

        <div className="mb-4 flex flex-wrap gap-2 rounded-2xl bg-white p-3 ring-1 ring-slate-200">
          {prompt.usedColors.map((hex) => (
            <span
              key={hex}
              className="h-8 w-8 rounded-full border-2 border-slate-300 shadow-sm"
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={confirmAutoMergeColors}
            className="toy-btn flex h-12 items-center justify-center rounded-2xl bg-[#7B2CBF] text-sm font-extrabold text-white shadow-toy hover:bg-purple-800"
          >
            Auto-merge extra colors to {prompt.targetLimit}
          </button>
          <button
            type="button"
            onClick={dismissNozzlePrompt}
            className="toy-btn flex h-11 items-center justify-center rounded-2xl bg-slate-200 text-sm font-extrabold text-slate-700 hover:bg-slate-300"
          >
            Cancel (I’ll recolor manually)
          </button>
        </div>
      </div>
    </div>
  );
};

export const ClearConfirmModal: React.FC = () => {
  const open = useKidCadStore((s) => s.clearConfirmOpen);
  const setOpen = useKidCadStore((s) => s.setClearConfirmOpen);
  const clearBed = useKidCadStore((s) => s.clearBed);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border-4 border-white bg-[#FFF9F0] p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
          <Trash2 className="h-7 w-7" />
        </div>
        <h3 className="font-display text-xl font-bold text-slate-900">Clear the build plate?</h3>
        <p className="mt-1 mb-5 text-sm font-bold text-slate-500">
          Don’t worry — you can always press Undo to bring it back!
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="toy-btn h-12 rounded-2xl bg-slate-200 text-sm font-extrabold text-slate-700 hover:bg-slate-300"
          >
            Keep It
          </button>
          <button
            type="button"
            onClick={clearBed}
            className="toy-btn h-12 rounded-2xl bg-rose-500 text-sm font-extrabold text-white shadow-toy hover:bg-rose-600"
          >
            Clear All
          </button>
        </div>
      </div>
    </div>
  );
};
