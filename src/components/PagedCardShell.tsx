import React from 'react';
import { ChevronLeft, ChevronRight, Shapes } from 'lucide-react';
import { FILAMENT_COLORS } from '../utils/constants';

export interface EditorPageDef<T extends string> {
  id: T;
  label: string;
}

export function SwatchRow({
  label,
  selectedHex,
  onPick,
}: {
  label: string;
  selectedHex: string;
  onPick: (hex: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <div className="grid grid-cols-9 gap-1">
        {FILAMENT_COLORS.map((c) => {
          const isWhite = c.hex.toUpperCase() === '#F8F9FA';
          const active = selectedHex.toUpperCase() === c.hex.toUpperCase();
          return (
            <button
              key={c.hex}
              type="button"
              onClick={() => onPick(c.hex)}
              aria-label={`${label} ${c.name}`}
              className={`h-6 w-full rounded-md transition ${
                active
                  ? 'ring-2 ring-sky-500 ring-offset-1'
                  : isWhite
                  ? 'border-2 border-slate-400'
                  : 'border border-slate-300/70'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          );
        })}
      </div>
    </div>
  );
}

/**
 * Unified zero-scroll Paged Card Editor shell used across all KidCAD studios.
 * Renders:
 * - Pinned [<] Page1 • Page2 • ... [>] bar
 * - Optional studio-specific pinned mini-controls row (e.g. Wiggle + Links, Standing/Flat + Shuffle)
 * - Clean single-page content area (zero accordion chrome, zero nested scroll)
 * - Optional desktop-only "Remix in Free CAD Lab" button
 */
export function PagedCardShell<T extends string>({
  pages,
  activePage,
  onSelectPage,
  accentClass = 'bg-[#2B7DE9]',
  pinnedBar,
  onRemixCad,
  children,
}: {
  pages: EditorPageDef<T>[];
  activePage: T;
  onSelectPage: (id: T) => void;
  accentClass?: string;
  pinnedBar?: React.ReactNode;
  onRemixCad?: () => void;
  children: React.ReactNode;
}) {
  const idx = Math.max(
    0,
    pages.findIndex((p) => p.id === activePage)
  );
  const step = (dir: -1 | 1) => {
    const next = (idx + dir + pages.length) % pages.length;
    onSelectPage(pages[next].id);
  };

  return (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Pinned Left/Right Page Bar */}
      <div className="flex shrink-0 items-center justify-between gap-1 border-b border-slate-100 bg-slate-50/85 px-2 py-1.5">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous page"
          className="toy-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          className="grid flex-1 gap-1 px-0.5"
          style={{ gridTemplateColumns: `repeat(${pages.length}, minmax(0, 1fr))` }}
        >
          {pages.map((p) => {
            const active = p.id === activePage;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPage(p.id)}
                className={`h-8 truncate rounded-xl px-1 text-[10.5px] font-extrabold transition sm:text-[11px] ${
                  active ? `${accentClass} text-white shadow-sm` : 'text-slate-600 hover:bg-white'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next page"
          className="toy-btn flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-100"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Optional Studio-Wide Pinned Quick Controls */}
      {pinnedBar && (
        <div className="shrink-0 border-b border-slate-100 bg-white px-2.5 py-1.5">
          {pinnedBar}
        </div>
      )}

      {/* Single Page Content Body */}
      <div className="flex flex-1 flex-col gap-2 p-2.5 sm:gap-2.5 sm:p-3">
        {children}

        {onRemixCad && (
          <button
            type="button"
            onClick={onRemixCad}
            className="toy-btn mt-auto hidden h-10 shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#7B2CBF] text-xs font-extrabold text-white shadow-toy hover:bg-purple-800 md:flex"
          >
            <Shapes className="h-4 w-4" />
            Remix in Free CAD Lab
          </button>
        )}
      </div>
    </div>
  );
}
