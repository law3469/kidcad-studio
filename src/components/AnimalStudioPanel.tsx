import React, { useMemo, useState } from 'react';
import { Ban, Dices, Layers, PawPrint, Sparkles } from 'lucide-react';
import {
  ANIMAL_CATEGORIES,
  ANIMAL_EARS,
  ANIMAL_HEADS,
  ANIMAL_POSES,
  ANIMAL_PROPS,
  ANIMAL_RECIPES,
  ANIMAL_TAILS,
} from '../catalog/animalParts';
import { useKidCadStore } from '../store/useKidCadStore';
import { AnimalCategoryId, AnimalColorSlot, BeadFontStyle } from '../types/scene';
import { EditorPageDef, PagedCardShell, SwatchRow } from './PagedCardShell';

const CATEGORY_ICON: Record<AnimalCategoryId, string> = {
  pets: '/icons/pets/corgi.webp',
  wild: '/icons/pets/fox.webp',
  magic: '/icons/pets/trex.webp',
};

const HEAD_ICON: Record<string, string> = {
  dog_round: '/icons/pets/corgi.webp',
  dog_snout: '/icons/pets/retriever.webp',
  pug_squish: '/icons/pets/pug.webp',
  cat_cute: '/icons/pets/cat.webp',
  bunny_cheeks: '/icons/pets/bunny.webp',
  fox_sleek: '/icons/pets/fox.webp',
  capy_chill: '/icons/pets/capybara.webp',
  bear_round: '/icons/pets/bear.webp',
  dino_trex: '/icons/pets/trex.webp',
  dino_trike: '/icons/pets/trike.webp',
  unicorn_grace: '/icons/pets/unicorn.webp',
};

const EAR_ICON: Record<string, string> = {
  pointy: '/icons/pets/cat.webp',
  floppy: '/icons/pets/retriever.webp',
  round_bear: '/icons/pets/bear.webp',
  bunny_long: '/icons/pets/bunny.webp',
  trike_frill: '/icons/pets/trike.webp',
  unicorn_horn: '/icons/addons/horn.webp',
};

const TAIL_ICON: Record<string, string> = {
  wag: '/icons/pets/retriever.webp',
  curly: '/icons/pets/pug.webp',
  fluffy: '/icons/pets/fox.webp',
  nub: '/icons/pets/bunny.webp',
  dino_long: '/icons/pets/trike.webp',
  dino_spiky: '/icons/addons/spikes.webp',
};

const PROP_ICON: Record<string, string> = {
  collar: '/icons/addons/collar.webp',
  crown: '/icons/addons/crown.webp',
  wings: '/icons/addons/wings.webp',
  scarf: '/icons/addons/scarf.webp',
  spikes: '/icons/addons/spikes.webp',
};

const POSE_ICON: Record<string, string> = {
  stand: '/icons/pets/dachshund.webp',
  sit: '/icons/pets/corgi.webp',
  bow: '/icons/pets/retriever.webp',
};

type AnimalPage = 'presets' | 'parts' | 'pose' | 'tag' | 'color';
type PartTab = 'head' | 'ear' | 'tail' | 'prop';

const PAGES: EditorPageDef<AnimalPage>[] = [
  { id: 'presets', label: 'Pets' },
  { id: 'parts', label: 'Mix' },
  { id: 'pose', label: 'Pose' },
  { id: 'tag', label: 'Tag' },
  { id: 'color', label: 'Color' },
];

const COLOR_SLOTS: { id: AnimalColorSlot; label: string }[] = [
  { id: 'body', label: 'Body' },
  { id: 'head', label: 'Head' },
  { id: 'accent', label: 'Belly' },
  { id: 'tail', label: 'Tail' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'prop', label: 'Prop' },
];

const TAG_FONTS: { id: BeadFontStyle; label: string }[] = [
  { id: 'rounded', label: 'Round' },
  { id: 'bubble', label: 'Bubble' },
  { id: 'block', label: 'Block' },
  { id: 'bold', label: 'Bold' },
  { id: 'pixel', label: 'Pixel' },
];

export const AnimalStudioPanel: React.FC = () => {
  const animal = useKidCadStore((s) => s.animalConfig);
  const activeAnimalSlot = useKidCadStore((s) => s.activeAnimalSlot);
  const setActiveAnimalSlot = useKidCadStore((s) => s.setActiveAnimalSlot);
  const updateAnimalConfig = useKidCadStore((s) => s.updateAnimalConfig);
  const setAnimalPartColor = useKidCadStore((s) => s.setAnimalPartColor);
  const applyAnimalRecipe = useKidCadStore((s) => s.applyAnimalRecipe);
  const randomizeAnimal = useKidCadStore((s) => s.randomizeAnimal);
  const setMode = useKidCadStore((s) => s.setMode);
  const nozzleLimit = useKidCadStore((s) => s.nozzleLimit);
  const colorMode = useKidCadStore((s) => s.colorMode);
  const singleColorPet = nozzleLimit === 1 && colorMode === 'single';

  const [page, setPage] = useState<AnimalPage>('presets');
  const [category, setCategory] = useState<AnimalCategoryId>('pets');
  const [partTab, setPartTab] = useState<PartTab>('head');

  const categoryRecipes = useMemo(
    () => ANIMAL_RECIPES.filter((r) => r.category === category),
    [category]
  );

  const activeRecipe = useMemo(
    () => ANIMAL_RECIPES.find((r) => r.id === animal.recipeId),
    [animal.recipeId]
  );

  const pinnedBar = (
    <div className="flex items-center gap-1.5">
      <div className="grid flex-1 grid-cols-2 gap-1 rounded-xl bg-slate-100 p-0.5">
        <button
          type="button"
          onClick={() => updateAnimalConfig({ printMode: 'standing' })}
          className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10.5px] font-extrabold transition ${
            animal.printMode === 'standing'
              ? 'bg-[#F77F00] text-white shadow-sm'
              : 'text-slate-600 hover:bg-white'
          }`}
        >
          <PawPrint className="h-3.5 w-3.5" />
          Standing
        </button>
        <button
          type="button"
          onClick={() => updateAnimalConfig({ printMode: 'split_flat' })}
          className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10.5px] font-extrabold transition ${
            animal.printMode === 'split_flat'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-white'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Split-Flat
        </button>
      </div>
      <button
        type="button"
        onClick={randomizeAnimal}
        className="toy-btn flex h-8 shrink-0 items-center gap-1 rounded-xl bg-amber-100 px-2.5 text-[10.5px] font-extrabold text-amber-900 hover:bg-amber-200"
      >
        <Dices className="h-3.5 w-3.5" />
        Shuffle
      </button>
    </div>
  );

  return (
    <PagedCardShell
      pages={PAGES}
      activePage={page}
      onSelectPage={setPage}
      accentClass="bg-[#F77F00]"
      pinnedBar={pinnedBar}
      onRemixCad={() => setMode('shape')}
    >
      {page === 'presets' && (
        <>
          <div className="grid grid-cols-3 gap-1">
            {ANIMAL_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[10.5px] font-extrabold transition ${
                  category === c.id
                    ? 'bg-[#F77F00] text-white shadow-sm'
                    : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
                }`}
              >
                <img
                  src={CATEGORY_ICON[c.id]}
                  alt={c.label}
                  className="h-4 w-4 shrink-0 rounded object-cover"
                />
                <span className="truncate">{c.label}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {categoryRecipes.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => applyAnimalRecipe(r.id)}
                className={`toy-btn flex h-[50px] flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                  animal.recipeId === r.id
                    ? 'border-[#F77F00] bg-orange-50 text-[#C25E00] shadow-sm ring-2 ring-[#F77F00]/40'
                    : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-orange-300'
                }`}
              >
                <img
                  src={`/icons/pets/${r.id}.webp`}
                  alt={r.name}
                  className="h-8 w-8 shrink-0 rounded-md object-cover"
                  loading="lazy"
                />
                <span className="mt-0.5 truncate leading-none">{r.name}</span>
              </button>
            ))}
          </div>
          {activeRecipe && (
            <div className="flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800">
              <Sparkles className="h-3 w-3 shrink-0 text-emerald-600" />
              <span className="truncate">
                {animal.printMode === 'split_flat'
                  ? 'Split-Flat: zero supports! Glue halves flat together.'
                  : activeRecipe.supportNote}
              </span>
            </div>
          )}
        </>
      )}

      {page === 'parts' && (
        <>
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'head', label: 'Head' },
                { id: 'ear', label: 'Ears' },
                { id: 'tail', label: 'Tail' },
                { id: 'prop', label: 'Prop' },
              ] as { id: PartTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPartTab(t.id)}
                className={`h-7 rounded-lg text-[10.5px] font-extrabold transition ${
                  partTab === t.id
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {partTab === 'head' && (
            <div className="grid grid-cols-4 gap-1">
              {ANIMAL_HEADS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => updateAnimalConfig({ headId: h.id })}
                  className={`toy-btn flex h-11 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9px] font-extrabold transition ${
                    animal.headId === h.id
                      ? 'border-[#F77F00] bg-orange-50 text-[#C25E00] shadow-sm ring-1 ring-[#F77F00]/40'
                      : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-orange-300'
                  }`}
                >
                  <img
                    src={HEAD_ICON[h.id]}
                    alt={h.label}
                    className="h-6 w-6 shrink-0 rounded-md object-cover"
                    loading="lazy"
                  />
                  <span className="mt-0.5 truncate leading-none">{h.label}</span>
                </button>
              ))}
            </div>
          )}

          {partTab === 'ear' && (
            <div className="grid grid-cols-4 gap-1.5">
              {ANIMAL_EARS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => updateAnimalConfig({ earId: e.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                    animal.earId === e.id
                      ? 'border-[#7B2CBF] bg-purple-50 text-purple-900 shadow-sm ring-1 ring-[#7B2CBF]/40'
                      : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-purple-300'
                  }`}
                >
                  {EAR_ICON[e.id] ? (
                    <img
                      src={EAR_ICON[e.id]}
                      alt={e.label}
                      className="h-7 w-7 rounded-md object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Ban className="h-5 w-5 text-slate-400" />
                  )}
                  <span className="mt-0.5 truncate leading-none">{e.label}</span>
                </button>
              ))}
            </div>
          )}

          {partTab === 'tail' && (
            <div className="grid grid-cols-4 gap-1.5">
              {ANIMAL_TAILS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => updateAnimalConfig({ tailId: t.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[9.5px] font-extrabold transition ${
                    animal.tailId === t.id
                      ? 'border-[#2A9D8F] bg-emerald-50 text-emerald-900 shadow-sm ring-1 ring-[#2A9D8F]/40'
                      : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-emerald-300'
                  }`}
                >
                  {TAIL_ICON[t.id] ? (
                    <img
                      src={TAIL_ICON[t.id]}
                      alt={t.label}
                      className="h-7 w-7 rounded-md object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Ban className="h-5 w-5 text-slate-400" />
                  )}
                  <span className="mt-0.5 truncate leading-none">{t.label}</span>
                </button>
              ))}
            </div>
          )}

          {partTab === 'prop' && (
            <div className="grid grid-cols-3 gap-1.5">
              {ANIMAL_PROPS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateAnimalConfig({ propId: p.id })}
                  className={`toy-btn flex h-12 flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[10px] font-extrabold transition ${
                    animal.propId === p.id
                      ? 'border-[#2B7DE9] bg-sky-50 text-sky-900 shadow-sm ring-1 ring-[#2B7DE9]/40'
                      : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-sky-300'
                  }`}
                >
                  {PROP_ICON[p.id] ? (
                    <img
                      src={PROP_ICON[p.id]}
                      alt={p.label}
                      className="h-7 w-7 rounded-md object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <Ban className="h-5 w-5 text-slate-400" />
                  )}
                  <span className="mt-0.5 truncate leading-none">{p.label}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {page === 'pose' && (
        <>
          <div className="grid grid-cols-3 gap-1.5">
            {ANIMAL_POSES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => updateAnimalConfig({ pose: p.id })}
                className={`toy-btn flex h-[52px] flex-col items-center justify-center overflow-hidden rounded-xl border p-0.5 text-[10px] font-extrabold transition ${
                  animal.pose === p.id
                    ? 'border-[#F77F00] bg-orange-50 text-[#C25E00] shadow-sm ring-1 ring-[#F77F00]/40'
                    : 'border-slate-200 bg-[#FFF9F0] text-slate-800 hover:border-orange-300'
                }`}
              >
                <img
                  src={POSE_ICON[p.id]}
                  alt={p.label}
                  className="h-8 w-8 rounded-md object-cover"
                  loading="lazy"
                />
                <span className="mt-0.5 leading-none">{p.label}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 pt-0.5">
            <label className="block">
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Body Length</span>
                <span>{Math.round(animal.bodyLength * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.55}
                step={0.05}
                value={animal.bodyLength}
                onChange={(e) => updateAnimalConfig({ bodyLength: Number(e.target.value) })}
                className="w-full accent-[#F77F00]"
              />
            </label>
            <label className="block">
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Chonkiness</span>
                <span>{Math.round(animal.chunkiness * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.8}
                max={1.35}
                step={0.05}
                value={animal.chunkiness}
                onChange={(e) => updateAnimalConfig({ chunkiness: Number(e.target.value) })}
                className="w-full accent-[#F77F00]"
              />
            </label>
            <label className="col-span-2 block">
              <div className="flex justify-between text-[10px] font-extrabold text-slate-600">
                <span>Toy Size</span>
                <span>{Math.round(animal.scaleMm * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={animal.scaleMm}
                onChange={(e) => updateAnimalConfig({ scaleMm: Number(e.target.value) })}
                className="w-full accent-[#2B7DE9]"
              />
            </label>
          </div>
        </>
      )}

      {page === 'tag' && (
        <div className="space-y-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold text-slate-600">
              <span>Collar Name Tag (up to 5 letters)</span>
              {animal.propId !== 'collar' && (
                <button
                  type="button"
                  onClick={() => updateAnimalConfig({ propId: 'collar' })}
                  className="text-sky-600 underline"
                >
                  Show Collar
                </button>
              )}
            </div>
            <input
              type="text"
              maxLength={5}
              value={animal.tagText}
              placeholder="MAX"
              onChange={(e) =>
                updateAnimalConfig({
                  tagText: e.target.value.toUpperCase().slice(0, 5),
                  propId: e.target.value.trim() ? 'collar' : animal.propId,
                })
              }
              className="h-9 w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-3 font-display text-sm font-bold uppercase tracking-wider text-slate-900 outline-none focus:border-[#F77F00] focus:bg-white"
            />
          </div>
          <div className="grid grid-cols-5 gap-1">
            {TAG_FONTS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => updateAnimalConfig({ tagFont: f.id })}
                className={`h-7 rounded-lg text-[9.5px] font-extrabold transition ${
                  (animal.tagFont ?? 'rounded') === f.id
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-[10px] font-bold text-sky-900">
            Tip: Switch to <strong>Split-Flat</strong> above to print any animal with zero supports!
          </div>
        </div>
      )}

      {page === 'color' && (
        singleColorPet ? (
          <div className="space-y-2">
            <SwatchRow
              label="Filament Color (1 Nozzle)"
              selectedHex={animal.colors.body}
              onPick={(hex) =>
                updateAnimalConfig({
                  colors: {
                    body: hex.toUpperCase(),
                    head: hex.toUpperCase(),
                    accent: hex.toUpperCase(),
                    tail: hex.toUpperCase(),
                    eyes: hex.toUpperCase(),
                    prop: hex.toUpperCase(),
                  },
                })
              }
            />
            <div className="rounded-lg bg-sky-50 px-2.5 py-1.5 text-[10px] font-bold text-sky-900">
              Single-nozzle preview! To paint 6 colors, switch to <strong>Parts</strong> or{' '}
              <strong>2+ Nozzles</strong> in the top bar.
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-6 gap-1">
              {COLOR_SLOTS.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => setActiveAnimalSlot(slot.id)}
                  className={`flex h-7 items-center justify-center gap-1 rounded-lg text-[9.5px] font-extrabold transition ${
                    activeAnimalSlot === slot.id
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-slate-400"
                    style={{ backgroundColor: animal.colors[slot.id] }}
                  />
                  <span className="truncate">{slot.label}</span>
                </button>
              ))}
            </div>
            <SwatchRow
              label={COLOR_SLOTS.find((s) => s.id === activeAnimalSlot)?.label ?? 'Part'}
              selectedHex={animal.colors[activeAnimalSlot]}
              onPick={(hex) => setAnimalPartColor(activeAnimalSlot, hex)}
            />
          </>
        )
      )}
    </PagedCardShell>
  );
};
