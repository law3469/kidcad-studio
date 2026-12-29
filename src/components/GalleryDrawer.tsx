import React, { useState } from 'react';
import { FolderHeart, Save, Trash2, X } from 'lucide-react';
import { useKidCadStore } from '../store/useKidCadStore';
import { BED_PRESETS } from '../utils/constants';

export const GalleryDrawer: React.FC = () => {
  const open = useKidCadStore((s) => s.galleryOpen);
  const setOpen = useKidCadStore((s) => s.setGalleryOpen);
  const gallery = useKidCadStore((s) => s.gallery);
  const objects = useKidCadStore((s) => s.objects);
  const saveToGallery = useKidCadStore((s) => s.saveToGallery);
  const loadFromGallery = useKidCadStore((s) => s.loadFromGallery);
  const deleteFromGallery = useKidCadStore((s) => s.deleteFromGallery);
  const cloudSyncState = useKidCadStore((s) => s.cloudSyncState);

  const [title, setTitle] = useState('');

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (objects.length === 0) return;
    saveToGallery(title || `My Toy #${gallery.length + 1}`);
    setTitle('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="My Creations Gallery"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#FFF9F0] shadow-2xl">
        <div className="flex items-center justify-between border-b-2 border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400 text-white shadow">
              <FolderHeart className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900">My Creations</h2>
              <p className="text-xs font-bold text-slate-500">
                {cloudSyncState === 'cloud'
                  ? 'Synced with Cloudflare D1'
                  : 'Saved safely in your browser'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close gallery"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Save Current Form */}
        <form
          onSubmit={handleSave}
          className="border-b-2 border-slate-200 bg-amber-50 p-4"
        >
          <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-amber-900">
            Save Current Design
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={32}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Name your creation..."
              className="h-11 flex-1 rounded-2xl border-2 border-amber-200 bg-white px-3 text-sm font-bold text-slate-800 outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={objects.length === 0}
              className="toy-btn flex h-11 items-center gap-1.5 rounded-2xl bg-amber-500 px-4 text-sm font-extrabold text-white shadow-toy hover:bg-amber-600 disabled:opacity-40"
            >
              <Save className="h-4 w-4" />
              Save
            </button>
          </div>
        </form>

        {/* Saved Gallery Items */}
        <div className="nice-scroll flex-1 overflow-y-auto p-4">
          {gallery.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-slate-300 text-center">
              <FolderHeart className="mb-2 h-10 w-10 text-slate-300" />
              <p className="font-display text-lg font-bold text-slate-500">No saved toys yet!</p>
              <p className="text-xs font-bold text-slate-400">
                Build something awesome and hit Save above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {gallery.map((item) => {
                const bed = BED_PRESETS.find((b) => b.id === item.bedId);
                return (
                  <div
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-md"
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
                          <span className="text-3xl">🎨</span>
                        )}
                      </div>
                      <div className="p-2.5">
                        <div className="truncate font-display text-sm font-bold text-slate-900">
                          {item.title}
                        </div>
                        <div className="text-[10px] font-bold text-slate-400">
                          {bed?.shortName ?? 'Bed'} • {item.objects.length}{' '}
                          {item.objects.length === 1 ? 'part' : 'parts'}
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center justify-between border-t border-slate-100 px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => loadFromGallery(item.id)}
                        className="text-xs font-extrabold text-sky-600 hover:underline"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteFromGallery(item.id)}
                        title="Delete"
                        className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
