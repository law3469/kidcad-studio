import { create } from 'zustand';
import {
  AnimalColorSlot,
  AnimalConfig,
  BeadConfig,
  BedPresetId,
  CreatorMode,
  CsgGroupObject,
  FlexiConfig,
  FlexiCreatureId,
  GalleryItem,
  MultiColorMode,
  NozzleLimit,
  PalColorSlot,
  PalConfig,
  PrimitiveType,
  SceneObject,
  SketchData,
  ToyKitId,
  ToyPartKind,
  TransformMode,
  VoxelKind,
  VoxelObject,
} from '../types/scene';
import {
  DEFAULT_PAL_CONFIG,
  PAL_BODIES,
  PAL_FACES,
  PAL_GEARS,
  PAL_HATS,
} from '../catalog/palParts';
import {
  ANIMAL_EARS,
  ANIMAL_HEADS,
  ANIMAL_PROPS,
  ANIMAL_RECIPES,
  ANIMAL_TAILS,
  DEFAULT_ANIMAL_CONFIG,
} from '../catalog/animalParts';
import { DEFAULT_FLEXI_CONFIG, FLEXI_CREATURES } from '../catalog/flexiParts';
import { BED_PRESETS, DEFAULT_SKETCH, FILAMENT_COLORS, VOXEL_SIZE_MM, hexDistance } from '../utils/constants';
import { TOY_KITS } from '../utils/toyKits';
import { sfx } from '../utils/sound';
import * as THREE from 'three';
import {
  CloudSyncState,
  deleteCloudDesign,
  fetchCloudDesigns,
  upsertCloudDesign,
} from '../utils/cloudSync';
import { buildWorldColoredParts } from '../utils/geometryBuilder';
import { SupportPillarPoint, SupportStyle } from '../utils/supportGenerator';

const GALLERY_STORAGE_KEY = 'kidcad_studio_gallery_v1';
const SETTINGS_STORAGE_KEY = 'kidcad_studio_settings_v1';

export type AgeMode = 'little' | 'builder' | 'pro';
export type StudioToggleId = 'bead' | 'pal' | 'animal' | 'flexi' | 'keychain' | 'voxel' | 'shape';

export const ALL_STUDIO_IDS: StudioToggleId[] = [
  'bead',
  'pal',
  'animal',
  'flexi',
  'keychain',
  'voxel',
  'shape',
];

export const AGE_MODE_PRESETS: Record<AgeMode, StudioToggleId[]> = {
  little: ['bead', 'animal', 'keychain', 'flexi'],
  builder: ['bead', 'pal', 'animal', 'flexi', 'keychain', 'voxel'],
  pro: [...ALL_STUDIO_IDS],
};

function loadInitialSettings(): { ageMode: AgeMode; enabledStudios: StudioToggleId[] } {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.enabledStudios) && parsed.enabledStudios.length > 0) {
        return {
          ageMode: (['little', 'builder', 'pro'].includes(parsed.ageMode)
            ? parsed.ageMode
            : 'pro') as AgeMode,
          enabledStudios: parsed.enabledStudios as StudioToggleId[],
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { ageMode: 'pro', enabledStudios: [...ALL_STUDIO_IDS] };
}

function saveSettings(ageMode: AgeMode, enabledStudios: StudioToggleId[]): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ ageMode, enabledStudios }));
  } catch {
    // ignore storage errors
  }
}

export type VoxelTool = 'place' | 'erase' | 'paint';

interface HistorySnapshot {
  objects: SceneObject[];
  sketch: SketchData;
}

function cloneSnapshot(objects: SceneObject[], sketch: SketchData): HistorySnapshot {
  return {
    objects: JSON.parse(JSON.stringify(objects)),
    sketch: JSON.parse(JSON.stringify(sketch)),
  };
}

function loadGalleryFromStorage(): GalleryItem[] {
  try {
    const raw = localStorage.getItem(GALLERY_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as GalleryItem[];
  } catch {
    return [];
  }
}

function saveGalleryToStorage(items: GalleryItem[]) {
  try {
    localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

let idCounter = 1;
export function genId(prefix = 'obj'): string {
  return `${prefix}_${Date.now().toString(36)}_${(idCounter++).toString(36)}`;
}

export function getUsedColorsFromObjects(objects: SceneObject[]): string[] {
  const set = new Set<string>();
  const walk = (item: SceneObject) => {
    if (item.visible === false || item.isHole) return;
    if (item.kind === 'sketch') {
      if (item.sketch.baseColor) set.add(item.sketch.baseColor.toUpperCase());
      if (item.sketch.text.trim() && item.sketch.textColor) {
        set.add(item.sketch.textColor.toUpperCase());
      }
      for (const s of item.sketch.stamps) {
        set.add(s.color.toUpperCase());
      }
      for (const st of item.sketch.strokes) {
        if (!st.isEraser && st.points.length > 0) {
          set.add(st.color.toUpperCase());
        }
      }
    } else if (item.kind === 'bead') {
      if (item.bead.pattern === 'rainbow') {
        const count =
          item.bead.lines && item.bead.lines.length > 0
            ? item.bead.lines.reduce((acc, l) => acc + Array.from(l.trim()).filter((c) => c !== ' ').length, 0)
            : (item.bead.word.trim() || 'A').length;
        ['#E63946', '#F77F00', '#FCBF49', '#2A9D8F', '#2B7DE9', '#7B2CBF']
          .slice(0, Math.max(1, count))
          .forEach((h) => set.add(h));
      } else if (item.bead.pattern === 'alternating') {
        set.add(item.bead.primaryColor.toUpperCase());
        set.add(item.bead.secondaryColor.toUpperCase());
      } else {
        set.add(item.bead.primaryColor.toUpperCase());
      }
      if (item.bead.faceStyle !== 'carved') {
        set.add(item.bead.accentColor.toUpperCase());
      }
      if (item.bead.items) {
        item.bead.items.forEach((b) => {
          if (b.color) set.add(b.color.toUpperCase());
          if (b.accentColor) set.add(b.accentColor.toUpperCase());
        });
      }
    } else if (item.kind === 'pal') {
      Object.values(item.pal.colors).forEach((hex) => {
        if (hex) set.add(hex.toUpperCase());
      });
    } else if (item.kind === 'animal') {
      Object.values(item.animal.colors).forEach((hex) => {
        if (hex) set.add(hex.toUpperCase());
      });
    } else if (item.kind === 'flexi') {
      set.add(item.flexi.bodyColor.toUpperCase());
      if (item.flexi.accentColor) set.add(item.flexi.accentColor.toUpperCase());
    } else if (item.kind === 'csg_group') {
      set.add(item.color.toUpperCase());
    } else {
      set.add(item.color.toUpperCase());
    }
  };
  objects.forEach(walk);
  return Array.from(set);
}

interface PendingNozzlePrompt {
  targetLimit: NozzleLimit;
  usedColors: string[];
}

interface KidCadState {
  mode: CreatorMode;
  voxelSubTab: 'blocks' | 'toys';
  voxelTool: VoxelTool;
  voxelKind: VoxelKind;
  voxelRotSteps: number;
  gravityCheck: boolean;

  bedId: BedPresetId;
  nozzleLimit: NozzleLimit;
  colorMode: MultiColorMode;
  pendingNozzlePrompt: PendingNozzlePrompt | null;
  activeColor: string;

  objects: SceneObject[];
  selectedIds: string[];
  sketch: SketchData;

  transformMode: TransformMode;
  snapGrid: 0 | 1 | 5;

  soundEnabled: boolean;
  cameraResetTrigger: number;
  exportModalOpen: boolean;
  galleryOpen: boolean;
  settingsOpen: boolean;
  ageMode: AgeMode;
  enabledStudios: StudioToggleId[];
  clearConfirmOpen: boolean;
  gallery: GalleryItem[];

  activeProjectId: string | null;
  activeProjectTitle: string;
  cloudSyncState: CloudSyncState;
  lastSavedAt: number | null;
  saveStatus: 'saved' | 'saving' | 'dirty';
  workplaneY: number;
  viewMode: '3d' | '2d';
  sliceHeightMm: number | null;

  toastMessage: string | null;
  pendingAutoDrop: number;
  pendingShrinkToFit: number;
  thumbnailGetter: (() => string) | null;

  past: HistorySnapshot[];
  future: HistorySnapshot[];

  // Actions
  setMode: (mode: CreatorMode) => void;
  setViewMode: (v: '3d' | '2d') => void;
  setSliceHeightMm: (h: number | null) => void;
  setVoxelSubTab: (tab: 'blocks' | 'toys') => void;
  setVoxelTool: (tool: VoxelTool) => void;
  setVoxelKind: (kind: VoxelKind) => void;
  rotateVoxelPreview: () => void;
  setGravityCheck: (enabled: boolean) => void;

  setBedId: (id: BedPresetId) => void;
  setColorMode: (mode: MultiColorMode) => void;
  requestNozzleLimit: (limit: NozzleLimit) => void;
  confirmAutoMergeColors: () => void;
  dismissNozzlePrompt: () => void;
  setActiveColor: (hex: string) => void;

  setTransformMode: (m: TransformMode) => void;
  setSnapGrid: (g: 0 | 1 | 5) => void;
  setWorkplaneY: (y: number) => void;
  toggleSound: () => void;
  triggerCameraReset: () => void;
  setExportModalOpen: (open: boolean) => void;
  setGalleryOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setAgeMode: (mode: AgeMode) => void;
  toggleStudioEnabled: (studioId: StudioToggleId) => void;
  setClearConfirmOpen: (open: boolean) => void;
  showToast: (msg: string) => void;
  setThumbnailGetter: (fn: (() => string) | null) => void;

  // History helpers
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;

  // Scene actions
  selectObject: (id: string | null, additive?: boolean) => void;
  addPrimitive: (type: PrimitiveType, text?: string) => void;
  addImportedObject: (format: 'svg' | 'stl', sourceName: string, meshId: string) => void;
  updateObject: (id: string, patch: Partial<SceneObject>, skipHistory?: boolean) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  mirrorSelected: (axis: 'x' | 'y' | 'z') => void;
  alignSelected: (axis: 'x' | 'y' | 'z', edge: 'min' | 'center' | 'max') => void;
  toggleHoleSelected: () => void;
  groupSelectedCsg: () => void;
  ungroupSelectedCsg: () => void;
  recolorSelected: (hex: string) => void;
  clearBed: () => void;
  requestAutoDrop: () => void;
  requestShrinkToFit: () => void;

  // Voxel actions
  placeVoxel: (gridPos: [number, number, number]) => void;
  removeVoxel: (id: string) => void;
  paintVoxel: (id: string) => void;
  dropFloatingVoxels: () => void;

  // Toy kit actions
  loadToyKit: (kitId: ToyKitId, replaceExisting?: boolean) => void;
  toggleToySocket: (kitId: ToyKitId, socketId: string) => void;
  addAddonPart: (partKind: ToyPartKind, label: string) => void;
  autoMergeCurrentToNozzleLimit: () => void;

  // Sketch actions
  updateSketch: (patch: Partial<SketchData>, skipHistory?: boolean) => void;
  syncSketchToScene: () => void;

  // Bead Studio actions
  beadConfig: BeadConfig;
  updateBeadConfig: (patch: Partial<BeadConfig>, skipHistory?: boolean) => void;
  syncBeadToScene: () => void;

  // Printer Pal Studio actions
  palConfig: PalConfig;
  activePalSlot: PalColorSlot;
  setActivePalSlot: (slot: PalColorSlot) => void;
  updatePalConfig: (patch: Partial<PalConfig>, skipHistory?: boolean) => void;
  setPalPartColor: (slot: PalColorSlot, hex: string) => void;
  randomizePal: () => void;
  syncPalToScene: () => void;

  // Flexi Creature Lab actions
  flexiConfig: FlexiConfig;
  flexiWiggle: boolean;
  updateFlexiConfig: (patch: Partial<FlexiConfig>, skipHistory?: boolean) => void;
  selectFlexiCreature: (creature: FlexiCreatureId) => void;
  toggleFlexiWiggle: () => void;
  syncFlexiToScene: () => void;

  // Printability Check & Breakaway Supports
  showPrintCheck: boolean;
  togglePrintCheck: () => void;
  supportsEnabled: boolean;
  showSupports: boolean;
  supportPlacementMode: boolean;
  includeSupportsInExport: boolean;
  manualSupports: SupportPillarPoint[];
  supportStyle: SupportStyle;
  toggleSupportsEnabled: () => void;
  toggleSupportsVisible: () => void;
  toggleSupportPlacementMode: () => void;
  setSupportStyle: (style: SupportStyle) => void;
  addManualSupport: (x: number, y: number, z: number) => void;
  clearManualSupports: () => void;
  toggleIncludeSupportsInExport: () => void;

  // Animal Studio actions
  animalConfig: AnimalConfig;
  activeAnimalSlot: AnimalColorSlot;
  setActiveAnimalSlot: (slot: AnimalColorSlot) => void;
  updateAnimalConfig: (patch: Partial<AnimalConfig>, skipHistory?: boolean) => void;
  setAnimalPartColor: (slot: AnimalColorSlot, hex: string) => void;
  applyAnimalRecipe: (recipeId: string) => void;
  randomizeAnimal: () => void;
  syncAnimalToScene: () => void;

  // Project / Gallery / Cloud Sync actions
  setProjectTitle: (title: string) => void;
  startNewDesign: (title?: string) => void;
  openStarterKit: (kitId: ToyKitId | 'keychain') => void;
  saveToGallery: (title?: string) => void;
  autoSaveActiveProject: () => Promise<void>;
  syncFromCloud: () => Promise<void>;
  loadFromGallery: (id: string) => void;
  duplicateGalleryItem: (id: string) => void;
  deleteFromGallery: (id: string) => void;
  importDesignJson: (raw: string) => void;

  // Helpers
  getUsedColors: () => string[];
  canUseColor: (hex: string) => boolean;
}

export const useKidCadStore = create<KidCadState>((set, get) => ({
  mode: 'home',
  voxelSubTab: 'blocks',
  voxelTool: 'place',
  voxelKind: 'cube',
  voxelRotSteps: 0,
  gravityCheck: true,

  bedId: 'toybox_luna',
  nozzleLimit: 1,
  colorMode: 'parts',
  pendingNozzlePrompt: null,
  activeColor: FILAMENT_COLORS[3].hex, // Green (great default for gator!)

  objects: [],
  selectedIds: [],
  sketch: DEFAULT_SKETCH,
  beadConfig: {
    word: 'ZOEY',
    shape: 'round',
    faceStyle: 'raised',
    stamp: 'star',
    beadSize: 20,
    thickness: 8,
    holeDiameter: 3.2,
    pattern: 'solid',
    primaryColor: '#E63946',
    secondaryColor: '#2B7DE9',
    accentColor: '#F8F9FA',
  },
  palConfig: JSON.parse(JSON.stringify(DEFAULT_PAL_CONFIG)) as PalConfig,
  activePalSlot: 'body',
  flexiConfig: JSON.parse(JSON.stringify(DEFAULT_FLEXI_CONFIG)) as FlexiConfig,
  flexiWiggle: false,
  showPrintCheck: false,
  supportsEnabled: false,
  showSupports: true,
  supportPlacementMode: false,
  includeSupportsInExport: true,
  manualSupports: [],
  supportStyle: 'pillar',
  animalConfig: JSON.parse(JSON.stringify(DEFAULT_ANIMAL_CONFIG)) as AnimalConfig,
  activeAnimalSlot: 'body',

  transformMode: 'translate',
  snapGrid: 1,

  soundEnabled: false,
  cameraResetTrigger: 0,
  exportModalOpen: false,
  galleryOpen: false,
  settingsOpen: false,
  ...loadInitialSettings(),
  clearConfirmOpen: false,
  gallery: loadGalleryFromStorage(),

  toastMessage: null,
  pendingAutoDrop: 0,
  pendingShrinkToFit: 0,
  thumbnailGetter: null,

  activeProjectId: null,
  activeProjectTitle: 'Untitled Design',
  cloudSyncState: 'checking',
  lastSavedAt: null,
  saveStatus: 'saved',
  workplaneY: 0,
  viewMode: '3d',
  sliceHeightMm: null,

  past: [],
  future: [],

  setMode: (mode) => {
    const s = get();
    if (s.soundEnabled) sfx.click();
    const isSpecialized = (m: CreatorMode) =>
      m === 'sketch' || m === 'bead' || m === 'pal' || m === 'flexi' || m === 'animal';
    const onlyStudioObjects = s.objects.every(
      (o) =>
        o.kind === 'sketch' ||
        o.kind === 'bead' ||
        o.kind === 'pal' ||
        o.kind === 'flexi' ||
        o.kind === 'animal'
    );

    if (isSpecialized(mode) && mode !== s.mode && (s.objects.length === 0 || onlyStudioObjects)) {
      const titleMap: Record<string, string> = {
        sketch: 'My Keychain',
        bead: 'My Letter Beads',
        pal: 'My Printer Pal',
        flexi: `Flexi ${s.flexiConfig.creature[0].toUpperCase()}${s.flexiConfig.creature.slice(1)}`,
        animal: `My ${ANIMAL_RECIPES.find((r) => r.id === s.animalConfig.recipeId)?.name ?? 'Pet'}`,
      };
      set({
        mode,
        selectedIds: [],
        objects: [],
        activeProjectTitle: titleMap[mode] ?? s.activeProjectTitle,
      });
      if (mode === 'sketch') get().syncSketchToScene();
      if (mode === 'bead') get().syncBeadToScene();
      if (mode === 'pal') get().syncPalToScene();
      if (mode === 'flexi') get().syncFlexiToScene();
      if (mode === 'animal') get().syncAnimalToScene();
      return;
    }

    set({ mode, selectedIds: [] });
    if (mode === 'sketch') {
      const hasSketch = get().objects.some((o) => o.kind === 'sketch');
      if (!hasSketch) get().syncSketchToScene();
    } else if (mode === 'bead') {
      const hasBead = get().objects.some((o) => o.kind === 'bead');
      if (!hasBead) get().syncBeadToScene();
    } else if (mode === 'pal') {
      const hasPal = get().objects.some((o) => o.kind === 'pal');
      if (!hasPal) get().syncPalToScene();
    } else if (mode === 'flexi') {
      const hasFlexi = get().objects.some((o) => o.kind === 'flexi');
      if (!hasFlexi) get().syncFlexiToScene();
    } else if (mode === 'animal') {
      const hasAnimal = get().objects.some((o) => o.kind === 'animal');
      if (!hasAnimal) get().syncAnimalToScene();
    }
  },

  setViewMode: (viewMode) => {
    if (get().soundEnabled) sfx.click();
    set({ viewMode });
  },

  setSliceHeightMm: (sliceHeightMm) => {
    set({ sliceHeightMm });
  },

  setVoxelSubTab: (tab) => {
    if (get().soundEnabled) sfx.click();
    set({ voxelSubTab: tab });
  },

  setVoxelTool: (tool) => {
    if (get().soundEnabled) sfx.click();
    set({ voxelTool: tool });
  },

  setVoxelKind: (kind) => {
    if (get().soundEnabled) sfx.click();
    set({ voxelKind: kind });
  },

  rotateVoxelPreview: () => {
    if (get().soundEnabled) sfx.click();
    set((s) => ({ voxelRotSteps: (s.voxelRotSteps + 1) % 4 }));
  },

  setGravityCheck: (enabled) => {
    if (get().soundEnabled) sfx.click();
    set({ gravityCheck: enabled });
  },

  setBedId: (bedId) => {
    const preset = BED_PRESETS.find((b) => b.id === bedId) ?? BED_PRESETS[1];
    if (get().soundEnabled) sfx.click();
    const nextLimit = preset.defaultNozzles;
    const nextColorMode: MultiColorMode = nextLimit > 1 ? 'ams' : 'parts';
    set({ bedId, nozzleLimit: nextLimit, colorMode: nextColorMode });
    get().showToast(
      `${preset.shortName}: ${nextLimit}N (${
        nextLimit > 1 ? 'Multi-Nozzle' : 'Parts / Layers'
      })`
    );
  },

  setColorMode: (colorMode) => {
    if (get().soundEnabled) sfx.click();
    const preset = BED_PRESETS.find((b) => b.id === get().bedId) ?? BED_PRESETS[1];
    if (colorMode === 'single') {
      set({ colorMode });
      get().requestNozzleLimit(preset.defaultNozzles);
    } else if (colorMode === 'ams') {
      set({ colorMode, nozzleLimit: Math.max(get().nozzleLimit, preset.defaultNozzles, 4) as NozzleLimit });
    } else {
      // 'parts' or 'layers' unlocks multi-color printing on single-nozzle printers!
      set({ colorMode });
      get().showToast(
        colorMode === 'parts'
          ? 'Separate Parts mode: each color exports as its own printable STL!'
          : 'Layer Swap mode: swap filament color at layer heights!'
      );
    }
  },

  requestNozzleLimit: (targetLimit) => {
    const used = get().getUsedColors();
    if (used.length > targetLimit) {
      if (get().soundEnabled) sfx.warn();
      set({ pendingNozzlePrompt: { targetLimit, usedColors: used } });
    } else {
      if (get().soundEnabled) sfx.click();
      set({ nozzleLimit: targetLimit, pendingNozzlePrompt: null });
    }
  },

  confirmAutoMergeColors: () => {
    const { pendingNozzlePrompt, objects, sketch } = get();
    if (!pendingNozzlePrompt) return;
    get().pushHistory();

    const { targetLimit, usedColors } = pendingNozzlePrompt;
    // Keep the most frequently used colors up to targetLimit
    const counts = new Map<string, number>();
    const bump = (c: string) => {
      const k = c.toUpperCase();
      counts.set(k, (counts.get(k) ?? 0) + 1);
    };
    objects.forEach((o) => {
      if (o.isHole) return;
      if (o.kind === 'sketch') {
        bump(o.sketch.baseColor);
        if (o.sketch.text.trim()) bump(o.sketch.textColor);
        o.sketch.stamps.forEach((st) => bump(st.color));
        o.sketch.strokes.forEach((sk) => !sk.isEraser && bump(sk.color));
      } else {
        bump(o.color);
      }
    });

    const sorted = [...usedColors].sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0));
    const keep = sorted.slice(0, targetLimit);
    const mapColor = (hex: string): string => {
      const upper = hex.toUpperCase();
      if (keep.includes(upper)) return upper;
      let best = keep[0] ?? FILAMENT_COLORS[0].hex;
      let bestD = Infinity;
      for (const candidate of keep) {
        const d = hexDistance(upper, candidate);
        if (d < bestD) {
          bestD = d;
          best = candidate;
        }
      }
      return best;
    };

    const nextObjects: SceneObject[] = objects.map((o) => {
      if (o.kind === 'sketch') {
        return {
          ...o,
          color: mapColor(o.sketch.baseColor),
          sketch: {
            ...o.sketch,
            baseColor: mapColor(o.sketch.baseColor),
            textColor: mapColor(o.sketch.textColor),
            stamps: o.sketch.stamps.map((st) => ({ ...st, color: mapColor(st.color) })),
            strokes: o.sketch.strokes.map((sk) =>
              sk.isEraser ? sk : { ...sk, color: mapColor(sk.color) }
            ),
          },
        };
      }
      return { ...o, color: mapColor(o.color) };
    });

    const nextSketch: SketchData = {
      ...sketch,
      baseColor: mapColor(sketch.baseColor),
      textColor: mapColor(sketch.textColor),
      stamps: sketch.stamps.map((st) => ({ ...st, color: mapColor(st.color) })),
      strokes: sketch.strokes.map((sk) =>
        sk.isEraser ? sk : { ...sk, color: mapColor(sk.color) }
      ),
    };

    const active = get().activeColor.toUpperCase();
    const nextActive = keep.includes(active) ? active : keep[0] ?? FILAMENT_COLORS[0].hex;

    if (get().soundEnabled) sfx.success();
    set({
      objects: nextObjects,
      sketch: nextSketch,
      nozzleLimit: targetLimit,
      activeColor: nextActive,
      pendingNozzlePrompt: null,
    });
    get().showToast(`Merged extra colors to fit ${targetLimit} nozzle${targetLimit > 1 ? 's' : ''}!`);
  },

  dismissNozzlePrompt: () => set({ pendingNozzlePrompt: null }),

  setActiveColor: (hex) => {
    const upper = hex.toUpperCase();
    if (!get().canUseColor(upper)) {
      if (get().soundEnabled) sfx.warn();
      get().showToast('Nozzle limit reached! Raise nozzle count or recolor a part.');
      return;
    }
    if (get().soundEnabled) sfx.click();
    set({ activeColor: upper });
  },

  setTransformMode: (m) => {
    if (get().soundEnabled) sfx.click();
    set({ transformMode: m });
  },

  setSnapGrid: (g) => {
    if (get().soundEnabled) sfx.click();
    set({ snapGrid: g });
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    set({ soundEnabled: next });
    if (next) sfx.pop();
  },

  triggerCameraReset: () => {
    if (get().soundEnabled) sfx.click();
    set((s) => ({ cameraResetTrigger: s.cameraResetTrigger + 1 }));
  },

  setExportModalOpen: (open) => {
    if (get().soundEnabled) sfx.click();
    set({ exportModalOpen: open });
  },

  setGalleryOpen: (open) => {
    if (get().soundEnabled) sfx.click();
    set({ galleryOpen: open });
  },

  setSettingsOpen: (open) => {
    if (get().soundEnabled) sfx.click();
    set({ settingsOpen: open });
  },

  setAgeMode: (ageMode) => {
    if (get().soundEnabled) sfx.click();
    const enabledStudios = [...AGE_MODE_PRESETS[ageMode]];
    saveSettings(ageMode, enabledStudios);
    const curMode = get().mode;
    const toggleForMode = curMode === 'sketch' ? 'keychain' : curMode;
    set({ ageMode, enabledStudios });
    if (curMode !== 'home' && !enabledStudios.includes(toggleForMode as StudioToggleId)) {
      const fallback = enabledStudios[0];
      get().setMode(fallback === 'keychain' ? 'sketch' : (fallback as CreatorMode));
    }
    const label = ageMode === 'little' ? 'Little (5–7)' : ageMode === 'builder' ? 'Builder (8–10)' : 'Pro / Parent (11+)';
    get().showToast(`Switched to ${label} mode!`);
  },

  toggleStudioEnabled: (studioId) => {
    const cur = get().enabledStudios;
    const exists = cur.includes(studioId);
    if (exists && cur.length <= 1) {
      get().showToast('Keep at least 1 studio enabled!');
      return;
    }
    const next = exists ? cur.filter((id) => id !== studioId) : [...cur, studioId];
    saveSettings(get().ageMode, next);
    if (get().soundEnabled) sfx.click();
    const curMode = get().mode;
    const toggleForMode = curMode === 'sketch' ? 'keychain' : curMode;
    set({ enabledStudios: next });
    if (curMode !== 'home' && !next.includes(toggleForMode as StudioToggleId)) {
      const fallback = next[0];
      get().setMode(fallback === 'keychain' ? 'sketch' : (fallback as CreatorMode));
    }
  },

  setClearConfirmOpen: (open) => set({ clearConfirmOpen: open }),

  showToast: (msg) => {
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) {
        set({ toastMessage: null });
      }
    }, 3200);
  },

  setThumbnailGetter: (fn) => set({ thumbnailGetter: fn }),

  pushHistory: () => {
    const { objects, sketch, past } = get();
    const snap = cloneSnapshot(objects, sketch);
    set({
      past: [...past.slice(-39), snap],
      future: [],
    });
  },

  undo: () => {
    const { past, future, objects, sketch } = get();
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    const current = cloneSnapshot(objects, sketch);
    if (get().soundEnabled) sfx.click();
    set({
      objects: prev.objects,
      sketch: prev.sketch,
      past: past.slice(0, -1),
      future: [current, ...future.slice(0, 39)],
      selectedIds: [],
    });
  },

  redo: () => {
    const { past, future, objects, sketch } = get();
    if (future.length === 0) return;
    const next = future[0];
    const current = cloneSnapshot(objects, sketch);
    if (get().soundEnabled) sfx.click();
    set({
      objects: next.objects,
      sketch: next.sketch,
      past: [...past.slice(-39), current],
      future: future.slice(1),
      selectedIds: [],
    });
  },

  selectObject: (id, additive = false) => {
    if (id === null) {
      set({ selectedIds: [] });
      return;
    }
    if (additive) {
      set((s) => {
        const exists = s.selectedIds.includes(id);
        return {
          selectedIds: exists
            ? s.selectedIds.filter((x) => x !== id)
            : [...s.selectedIds, id],
        };
      });
    } else {
      set({ selectedIds: [id] });
    }
  },

  addPrimitive: (type, text = 'HI!') => {
    get().pushHistory();
    const { activeColor, objects } = get();
    const count = objects.filter((o) => o.kind === 'primitive').length;
    const offsets: [number, number][] = [
      [0, 0],
      [24, 0],
      [-24, 0],
      [0, 24],
      [0, -24],
      [24, 24],
      [-24, 24],
      [24, -24],
      [-24, -24],
    ];
    const [ox, oz] = objects.length === 0 ? [0, 0] : offsets[(count + (objects.some((o) => o.kind !== 'primitive') ? 1 : 0)) % offsets.length];
    const defaultY = type === 'torus' ? 10 : type === 'text' ? 2 : 10;
    const newObj: SceneObject = {
      id: genId('prim'),
      name: type === 'text' ? `Text "${text}"` : type.charAt(0).toUpperCase() + type.slice(1),
      kind: 'primitive',
      primitiveType: type,
      text: type === 'text' ? text : undefined,
      color: activeColor,
      position: [ox, defaultY, oz],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      isHole: false,
    };
    if (get().soundEnabled) sfx.pop();
    set((s) => ({
      objects: [...s.objects, newObj],
      selectedIds: [newObj.id],
      pendingAutoDrop: s.pendingAutoDrop + 1,
    }));
  },

  addImportedObject: (format, sourceName, meshId) => {
    get().pushHistory();
    const { activeColor } = get();
    const cleanLabel = sourceName.replace(/\.(svg|stl)$/i, '').slice(0, 24) || format.toUpperCase();
    const newObj: SceneObject = {
      id: genId(format),
      name: `${cleanLabel} (${format.toUpperCase()})`,
      kind: 'imported',
      meshId,
      sourceFormat: format,
      sourceName,
      color: activeColor,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      isHole: false,
    };
    if (get().soundEnabled) sfx.success();
    set((s) => ({
      objects: [...s.objects, newObj],
      selectedIds: [newObj.id],
      saveStatus: 'dirty',
    }));
    get().showToast(`Imported ${sourceName}!`);
  },

  updateObject: (id, patch, skipHistory = false) => {
    if (!skipHistory) get().pushHistory();
    set((s) => ({
      saveStatus: 'dirty',
      objects: s.objects.map((o) => (o.id === id ? ({ ...o, ...patch } as SceneObject) : o)),
    }));
  },

  deleteSelected: () => {
    const { selectedIds, objects } = get();
    if (selectedIds.length === 0) return;
    get().pushHistory();
    if (get().soundEnabled) sfx.erase();
    set({
      objects: objects.filter((o) => !selectedIds.includes(o.id)),
      selectedIds: [],
      saveStatus: 'dirty',
    });
  },

  setWorkplaneY: (y) => {
    if (get().soundEnabled) sfx.click();
    set({ workplaneY: Math.max(0, Math.min(120, Number(y.toFixed(1)))) });
  },

  mirrorSelected: (axis) => {
    const { selectedIds, objects } = get();
    if (selectedIds.length === 0) return;
    get().pushHistory();
    const idx = axis === 'x' ? 0 : axis === 'y' ? 1 : 2;
    if (get().soundEnabled) sfx.pop();
    set({
      saveStatus: 'dirty',
      objects: objects.map((o) => {
        if (!selectedIds.includes(o.id)) return o;
        const nextScale: [number, number, number] = [...o.scale];
        nextScale[idx] = -nextScale[idx];
        return { ...o, scale: nextScale };
      }),
    });
    get().showToast(`Mirrored across ${axis.toUpperCase()} axis!`);
  },

  alignSelected: (axis, edge) => {
    const { selectedIds, objects } = get();
    if (selectedIds.length === 0) return;
    const targets = objects.filter((o) => selectedIds.includes(o.id));
    if (targets.length === 0) return;

    const boxes = new Map<string, THREE.Box3>();
    const combined = new THREE.Box3();
    for (const obj of targets) {
      const b = new THREE.Box3();
      const parts = buildWorldColoredParts(obj);
      for (const p of parts) {
        p.geometry.computeBoundingBox();
        if (p.geometry.boundingBox) b.union(p.geometry.boundingBox);
        p.geometry.dispose();
      }
      if (!b.isEmpty()) {
        boxes.set(obj.id, b);
        combined.union(b);
      }
    }
    if (combined.isEmpty()) return;

    const getAxisVal = (v: THREE.Vector3) => (axis === 'x' ? v.x : axis === 'y' ? v.y : v.z);
    // Single selected shape aligns to bed center (X/Z=0, Y=0)
    const targetVal =
      targets.length === 1
        ? 0
        : edge === 'min'
        ? getAxisVal(combined.min)
        : edge === 'max'
        ? getAxisVal(combined.max)
        : (getAxisVal(combined.min) + getAxisVal(combined.max)) / 2;

    get().pushHistory();
    if (get().soundEnabled) sfx.snap();
    set({
      saveStatus: 'dirty',
      objects: objects.map((o) => {
        const b = boxes.get(o.id);
        if (!b) return o;
        const cur =
          edge === 'min'
            ? getAxisVal(b.min)
            : edge === 'max'
            ? getAxisVal(b.max)
            : (getAxisVal(b.min) + getAxisVal(b.max)) / 2;
        const delta = targetVal - cur;
        const nextPos: [number, number, number] = [...o.position];
        if (axis === 'x') nextPos[0] += delta;
        else if (axis === 'y') nextPos[1] += delta;
        else nextPos[2] += delta;
        return { ...o, position: nextPos };
      }),
    });
    get().showToast(`Aligned ${axis.toUpperCase()} (${edge})!`);
  },

  duplicateSelected: () => {
    const { selectedIds, objects } = get();
    if (selectedIds.length === 0) return;
    get().pushHistory();
    const clones: SceneObject[] = [];
    for (const id of selectedIds) {
      const orig = objects.find((o) => o.id === id);
      if (!orig) continue;
      const copy: SceneObject = JSON.parse(JSON.stringify(orig));
      copy.id = genId(copy.kind);
      copy.position = [copy.position[0] + 10, copy.position[1], copy.position[2] + 10];
      clones.push(copy);
    }
    if (get().soundEnabled) sfx.pop();
    set({
      objects: [...objects, ...clones],
      selectedIds: clones.map((c) => c.id),
    });
  },

  toggleHoleSelected: () => {
    const { selectedIds, objects } = get();
    if (selectedIds.length === 0) return;
    get().pushHistory();
    if (get().soundEnabled) sfx.click();
    set({
      objects: objects.map((o) =>
        selectedIds.includes(o.id) ? { ...o, isHole: !o.isHole } : o
      ),
    });
  },

  groupSelectedCsg: () => {
    const { selectedIds, objects } = get();
    const picked = objects.filter(
      (o) => selectedIds.includes(o.id) && (o.kind === 'primitive' || o.kind === 'csg_group')
    );
    if (picked.length < 2) {
      get().showToast('Select 2 or more shapes (Shift+Click or list) to merge!');
      return;
    }
    const solids = picked.filter((o) => !o.isHole);
    if (solids.length === 0) {
      get().showToast('At least one shape must be Solid (not Hole) to merge.');
      return;
    }
    get().pushHistory();
    const baseColor = solids[0].color;
    const group: CsgGroupObject = {
      id: genId('csg'),
      name: `Merged Shape (${picked.length})`,
      kind: 'csg_group',
      color: baseColor,
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      isHole: false,
      children: JSON.parse(JSON.stringify(picked)),
    };
    const remaining = objects.filter((o) => !selectedIds.includes(o.id));
    if (get().soundEnabled) sfx.success();
    set({
      objects: [...remaining, group],
      selectedIds: [group.id],
    });
    get().showToast('Merged with real CSG boolean math!');
  },

  ungroupSelectedCsg: () => {
    const { selectedIds, objects } = get();
    const groups = objects.filter(
      (o): o is CsgGroupObject => selectedIds.includes(o.id) && o.kind === 'csg_group'
    );
    if (groups.length === 0) return;
    get().pushHistory();
    const nextObjects: SceneObject[] = [];
    const nextSelected: string[] = [];
    for (const o of objects) {
      if (selectedIds.includes(o.id) && o.kind === 'csg_group') {
        for (const ch of o.children) {
          const restored: SceneObject = JSON.parse(JSON.stringify(ch));
          restored.position = [
            restored.position[0] + o.position[0],
            restored.position[1] + o.position[1],
            restored.position[2] + o.position[2],
          ];
          nextObjects.push(restored);
          nextSelected.push(restored.id);
        }
      } else {
        nextObjects.push(o);
      }
    }
    if (get().soundEnabled) sfx.pop();
    set({ objects: nextObjects, selectedIds: nextSelected });
    get().showToast('Ungrouped back into editable shapes!');
  },

  recolorSelected: (hex) => {
    const upper = hex.toUpperCase();
    const { selectedIds, objects } = get();
    if (selectedIds.length === 0) {
      get().setActiveColor(upper);
      return;
    }
    // Check nozzle limit after simulated recolor
    const simObjects = objects.map((o) =>
      selectedIds.includes(o.id) ? { ...o, color: upper } : o
    );
    const nextUsed = getUsedColorsFromObjects(simObjects);
    if (nextUsed.length > get().nozzleLimit) {
      if (get().soundEnabled) sfx.warn();
      get().showToast('Nozzle limit reached! Raise nozzle count or recolor all parts of a color.');
      return;
    }
    get().pushHistory();
    if (get().soundEnabled) sfx.click();
    set({
      activeColor: upper,
      objects: simObjects,
    });
  },

  clearBed: () => {
    get().pushHistory();
    if (get().soundEnabled) sfx.erase();
    set({
      objects: [],
      selectedIds: [],
      clearConfirmOpen: false,
      sketch: { ...DEFAULT_SKETCH, strokes: [], stamps: [], text: '' },
    });
    get().showToast('Build plate cleared!');
  },

  requestAutoDrop: () => {
    if (get().soundEnabled) sfx.drop();
    set((s) => ({ pendingAutoDrop: s.pendingAutoDrop + 1 }));
  },

  requestShrinkToFit: () => {
    if (get().soundEnabled) sfx.success();
    set((s) => ({ pendingShrinkToFit: s.pendingShrinkToFit + 1 }));
  },

  placeVoxel: (gridPos) => {
    const { objects, voxelKind, voxelRotSteps, activeColor } = get();
    const exists = objects.some(
      (o) =>
        o.kind === 'voxel' &&
        o.gridPos[0] === gridPos[0] &&
        o.gridPos[1] === gridPos[1] &&
        o.gridPos[2] === gridPos[2]
    );
    if (exists) return;

    if (!get().canUseColor(activeColor)) {
      if (get().soundEnabled) sfx.warn();
      get().showToast('Nozzle limit reached! Switch to a higher nozzle count.');
      return;
    }

    get().pushHistory();
    const y = Math.max(0, gridPos[1]);
    const v: VoxelObject = {
      id: genId('vox'),
      name: `${voxelKind.charAt(0).toUpperCase() + voxelKind.slice(1)} Block`,
      kind: 'voxel',
      gridPos: [gridPos[0], y, gridPos[2]],
      voxelKind,
      voxelSize: VOXEL_SIZE_MM,
      rotSteps: voxelRotSteps,
      color: activeColor,
      position: [
        gridPos[0] * VOXEL_SIZE_MM,
        y * VOXEL_SIZE_MM + VOXEL_SIZE_MM / 2,
        gridPos[2] * VOXEL_SIZE_MM,
      ],
      rotation: [0, (voxelRotSteps * Math.PI) / 2, 0],
      scale: [1, 1, 1],
    };
    if (get().soundEnabled) sfx.snap();
    set({ objects: [...objects, v] });
  },

  removeVoxel: (id) => {
    get().pushHistory();
    if (get().soundEnabled) sfx.erase();
    set((s) => ({
      objects: s.objects.filter((o) => o.id !== id),
      selectedIds: s.selectedIds.filter((x) => x !== id),
    }));
  },

  paintVoxel: (id) => {
    const { activeColor, objects } = get();
    const sim = objects.map((o) => (o.id === id ? { ...o, color: activeColor } : o));
    if (getUsedColorsFromObjects(sim).length > get().nozzleLimit) {
      if (get().soundEnabled) sfx.warn();
      get().showToast('Nozzle limit reached! Raise nozzle count to use more colors.');
      return;
    }
    get().pushHistory();
    if (get().soundEnabled) sfx.click();
    set({ objects: sim });
  },

  dropFloatingVoxels: () => {
    const { objects } = get();
    const voxels = objects.filter((o): o is VoxelObject => o.kind === 'voxel');
    if (voxels.length === 0) return;

    // Sort bottom-up and snap each voxel down onto either Y=0 or the highest voxel directly beneath it
    const sorted = [...voxels].sort((a, b) => a.gridPos[1] - b.gridPos[1]);
    const occupied = new Map<string, number>(); // "gx,gz" -> highest occupied gy
    const updates = new Map<string, number>();
    let moved = 0;

    for (const v of sorted) {
      const key = `${v.gridPos[0]},${v.gridPos[2]}`;
      const targetY = occupied.has(key) ? (occupied.get(key)! + 1) : 0;
      if (targetY !== v.gridPos[1]) moved++;
      updates.set(v.id, targetY);
      occupied.set(key, targetY);
    }

    if (moved === 0) {
      get().showToast('No floating blocks found — all solid!');
      return;
    }

    get().pushHistory();
    if (get().soundEnabled) sfx.drop();
    set({
      objects: objects.map((o) => {
        if (o.kind !== 'voxel') return o;
        const newY = updates.get(o.id) ?? o.gridPos[1];
        return {
          ...o,
          gridPos: [o.gridPos[0], newY, o.gridPos[2]],
          position: [
            o.gridPos[0] * o.voxelSize,
            newY * o.voxelSize + o.voxelSize / 2,
            o.gridPos[2] * o.voxelSize,
          ],
        };
      }),
    });
    get().showToast(`Dropped ${moved} floating block${moved > 1 ? 's' : ''} down to the bed!`);
  },

  loadToyKit: (kitId, replaceExisting = true) => {
    const kit = TOY_KITS.find((k) => k.id === kitId);
    if (!kit) return;
    get().pushHistory();

    // Respect current nozzle limit by mapping kit default colors into allowed colors if needed
    const limit = get().nozzleLimit;
    const uniqueDefaults = Array.from(new Set(kit.sockets.map((s) => s.defaultColor.toUpperCase())));
    const allowedColors = uniqueDefaults.slice(0, limit);
    const pickColor = (hex: string) => {
      const u = hex.toUpperCase();
      if (allowedColors.includes(u)) return u;
      let best = allowedColors[0];
      let bestD = Infinity;
      for (const c of allowedColors) {
        const d = hexDistance(u, c);
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      return best;
    };

    const nonToy = replaceExisting ? [] : get().objects.filter((o) => o.kind !== 'toy_part');
    const offsetX = !replaceExisting && nonToy.length > 0 ? 36 : 0;

    const parts: SceneObject[] = kit.sockets.map((sock) => ({
      id: genId('toy'),
      name: `${kit.name} ${sock.label}`,
      kind: 'toy_part',
      kitId: kit.id,
      partKind: sock.partKind,
      socketId: sock.socketId,
      color: pickColor(sock.defaultColor),
      position: [sock.position[0] + offsetX, sock.position[1], sock.position[2]],
      rotation: [...sock.rotation],
      scale: [...sock.scale],
    }));

    if (get().soundEnabled) sfx.success();
    set({
      objects: [...nonToy, ...parts],
      selectedIds: [],
    });
    get().showToast(`Loaded ${kit.name}! Tap any part to recolor or toggle.`);
  },

  autoMergeCurrentToNozzleLimit: () => {
    const used = get().getUsedColors();
    const limit = get().nozzleLimit;
    if (used.length <= limit) return;
    set({ pendingNozzlePrompt: { targetLimit: limit, usedColors: used } });
    get().confirmAutoMergeColors();
  },

  addAddonPart: (partKind, label) => {
    get().pushHistory();
    const { activeColor, objects } = get();
    const addonCount = objects.filter((o) => o.kind === 'toy_part' && o.partKind.startsWith('addon_')).length;
    const xOff = ((addonCount % 4) - 1.5) * 14;
    const newObj: SceneObject = {
      id: genId('addon'),
      name: label,
      kind: 'toy_part',
      kitId: 'gator',
      partKind,
      socketId: `addon_${partKind}_${Date.now()}`,
      color: activeColor,
      position: [xOff, 10, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    };
    if (get().soundEnabled) sfx.pop();
    set((s) => ({
      objects: [...s.objects, newObj],
      selectedIds: [newObj.id],
      mode: 'shape',
      saveStatus: 'dirty',
    }));
    get().showToast(`Added ${label}! Move, scale, or flip it onto your toy!`);
  },

  toggleToySocket: (kitId, socketId) => {
    const kit = TOY_KITS.find((k) => k.id === kitId);
    const sock = kit?.sockets.find((s) => s.socketId === socketId);
    if (!kit || !sock) return;

    const existing = get().objects.find(
      (o) => o.kind === 'toy_part' && o.kitId === kitId && o.socketId === socketId
    );
    get().pushHistory();
    if (existing) {
      if (sock.required) {
        get().showToast(`${sock.label} is the main base part!`);
        return;
      }
      if (get().soundEnabled) sfx.erase();
      set((s) => ({
        objects: s.objects.filter((o) => o.id !== existing.id),
      }));
    } else {
      const color = get().canUseColor(sock.defaultColor) ? sock.defaultColor : get().activeColor;
      const newPart: SceneObject = {
        id: genId('toy'),
        name: `${kit.name} ${sock.label}`,
        kind: 'toy_part',
        kitId,
        partKind: sock.partKind,
        socketId,
        color,
        position: [...sock.position],
        rotation: [...sock.rotation],
        scale: [...sock.scale],
      };
      if (get().soundEnabled) sfx.snap();
      set((s) => ({ objects: [...s.objects, newPart] }));
    }
  },

  updateSketch: (patch, skipHistory = false) => {
    if (!skipHistory) get().pushHistory();
    const nextSketch: SketchData = { ...get().sketch, ...patch };
    set({ sketch: nextSketch });
    get().syncSketchToScene();
  },

  syncSketchToScene: () => {
    const { objects, sketch } = get();
    const existingIdx = objects.findIndex((o) => o.kind === 'sketch');
    const sketchObj: SceneObject = {
      id: existingIdx >= 0 ? objects[existingIdx].id : genId('sketch'),
      name: sketch.text.trim() ? `Badge "${sketch.text.trim()}"` : 'Sketch Creation',
      kind: 'sketch',
      color: sketch.baseColor,
      position: existingIdx >= 0 ? objects[existingIdx].position : [0, 0, 0],
      rotation: existingIdx >= 0 ? objects[existingIdx].rotation : [0, 0, 0],
      scale: existingIdx >= 0 ? objects[existingIdx].scale : [1, 1, 1],
      sketch: JSON.parse(JSON.stringify(sketch)),
    };
    const nextObjects = [...objects];
    if (existingIdx >= 0) {
      nextObjects[existingIdx] = sketchObj;
    } else {
      nextObjects.push(sketchObj);
    }
    set({ objects: nextObjects });
  },

  setProjectTitle: (title) => {
    set({ activeProjectTitle: title, saveStatus: 'dirty' });
  },

  startNewDesign: (title = 'Untitled Design') => {
    const newId = genId('proj');
    if (get().soundEnabled) sfx.pop();
    set({
      activeProjectId: newId,
      activeProjectTitle: title,
      mode: 'shape',
      objects: [],
      selectedIds: [],
      past: [],
      future: [],
      workplaneY: 0,
      saveStatus: 'saved',
    });
  },

  updateBeadConfig: (patch, skipHistory = false) => {
    if (!skipHistory) get().pushHistory();
    const nextBead: BeadConfig = { ...get().beadConfig, ...patch };
    set({ beadConfig: nextBead, saveStatus: 'dirty' });
    get().syncBeadToScene();
  },

  syncBeadToScene: () => {
    const { objects, beadConfig } = get();
    const existingIdx = objects.findIndex((o) => o.kind === 'bead');
    const beadObj: SceneObject = {
      id: existingIdx >= 0 ? objects[existingIdx].id : genId('bead'),
      name: beadConfig.word.trim() ? `Beads "${beadConfig.word.trim().toUpperCase()}"` : 'Custom Beads',
      kind: 'bead',
      color: beadConfig.primaryColor,
      position: existingIdx >= 0 ? objects[existingIdx].position : [0, 0, 0],
      rotation: existingIdx >= 0 ? objects[existingIdx].rotation : [0, 0, 0],
      scale: existingIdx >= 0 ? objects[existingIdx].scale : [1, 1, 1],
      bead: JSON.parse(JSON.stringify(beadConfig)),
    };
    const nextObjects = [...objects];
    if (existingIdx >= 0) nextObjects[existingIdx] = beadObj;
    else nextObjects.push(beadObj);
    set({ objects: nextObjects });
  },

  setActivePalSlot: (slot) => set({ activePalSlot: slot }),

  updatePalConfig: (patch, skipHistory = false) => {
    if (!skipHistory) get().pushHistory();
    const cur = get().palConfig;
    const nextPal: PalConfig = {
      ...cur,
      ...patch,
      colors: patch.colors ? { ...cur.colors, ...patch.colors } : cur.colors,
    };
    set({ palConfig: nextPal, saveStatus: 'dirty' });
    get().syncPalToScene();
  },

  setPalPartColor: (slot, hex) => {
    get().pushHistory();
    const cur = get().palConfig;
    const nextPal: PalConfig = {
      ...cur,
      colors: { ...cur.colors, [slot]: hex.toUpperCase() },
    };
    if (get().soundEnabled) sfx.pop();
    set({ palConfig: nextPal, activePalSlot: slot, saveStatus: 'dirty' });
    get().syncPalToScene();
  },

  randomizePal: () => {
    get().pushHistory();
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const { nozzleLimit, colorMode } = get();
    const corePalette = FILAMENT_COLORS.filter((c) => c.group === 'core').map((c) => c.hex);
    const allPalette = FILAMENT_COLORS.map((c) => c.hex);
    const maxColors =
      colorMode === 'single' || colorMode === 'ams' ? Math.max(1, Math.min(nozzleLimit, 9)) : 4;
    const chosen: string[] = [];
    while (chosen.length < maxColors) {
      const candidate = pick(chosen.length === 0 ? corePalette : allPalette);
      if (!chosen.includes(candidate)) chosen.push(candidate);
    }
    const nextPal: PalConfig = {
      bodyStyle: pick(PAL_BODIES).id,
      faceId: pick(PAL_FACES).id,
      hatId: pick(PAL_HATS).id,
      gearId: pick(PAL_GEARS).id,
      layout: get().palConfig.layout,
      scaleMm: get().palConfig.scaleMm,
      colors: {
        body: pick(chosen),
        head: pick(chosen),
        limbs: pick(chosen),
        face: maxColors === 1 ? chosen[0] : '#212529',
        hat: pick(chosen),
        gear: pick(chosen),
      },
    };
    if (get().soundEnabled) sfx.success();
    set({ palConfig: nextPal, saveStatus: 'dirty' });
    get().syncPalToScene();
    get().showToast('New random Printer Pal!');
  },

  syncPalToScene: () => {
    const { objects, palConfig } = get();
    const existingIdx = objects.findIndex((o) => o.kind === 'pal');
    const palObj: SceneObject = {
      id: existingIdx >= 0 ? objects[existingIdx].id : genId('pal'),
      name: `Printer Pal (${palConfig.bodyStyle})`,
      kind: 'pal',
      color: palConfig.colors.body,
      position: existingIdx >= 0 ? objects[existingIdx].position : [0, 0, 0],
      rotation: existingIdx >= 0 ? objects[existingIdx].rotation : [0, 0, 0],
      scale: existingIdx >= 0 ? objects[existingIdx].scale : [1, 1, 1],
      pal: JSON.parse(JSON.stringify(palConfig)),
    };
    const nextObjects = [...objects];
    if (existingIdx >= 0) nextObjects[existingIdx] = palObj;
    else nextObjects.push(palObj);
    set({ objects: nextObjects });
  },

  setActiveAnimalSlot: (slot) => set({ activeAnimalSlot: slot }),

  updateAnimalConfig: (patch, skipHistory = false) => {
    if (!skipHistory) get().pushHistory();
    const cur = get().animalConfig;
    const nextAnimal: AnimalConfig = {
      ...cur,
      ...patch,
      colors: patch.colors ? { ...cur.colors, ...patch.colors } : cur.colors,
    };
    set({ animalConfig: nextAnimal, saveStatus: 'dirty' });
    get().syncAnimalToScene();
  },

  setAnimalPartColor: (slot, hex) => {
    get().pushHistory();
    const cur = get().animalConfig;
    const nextAnimal: AnimalConfig = {
      ...cur,
      colors: { ...cur.colors, [slot]: hex.toUpperCase() },
    };
    if (get().soundEnabled) sfx.pop();
    set({ animalConfig: nextAnimal, activeAnimalSlot: slot, saveStatus: 'dirty' });
    get().syncAnimalToScene();
  },

  applyAnimalRecipe: (recipeId) => {
    const recipe = ANIMAL_RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    get().pushHistory();
    const cur = get().animalConfig;
    const nextAnimal: AnimalConfig = {
      ...JSON.parse(JSON.stringify(recipe.config)),
      recipeId: recipe.id,
      printMode: cur.printMode,
      scaleMm: cur.scaleMm,
      tagFont: cur.tagFont ?? 'rounded',
    };
    if (get().soundEnabled) sfx.pop();
    set({ animalConfig: nextAnimal, activeProjectTitle: `My ${recipe.name}`, saveStatus: 'dirty' });
    get().syncAnimalToScene();
    get().showToast(`Loaded ${recipe.name}!`);
  },

  randomizeAnimal: () => {
    get().pushHistory();
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const { nozzleLimit, colorMode, animalConfig } = get();
    const corePalette = FILAMENT_COLORS.filter((c) => c.group === 'core').map((c) => c.hex);
    const allPalette = FILAMENT_COLORS.map((c) => c.hex);
    const maxColors =
      colorMode === 'single' || colorMode === 'ams' ? Math.max(1, Math.min(nozzleLimit, 9)) : 4;
    const chosen: string[] = [];
    while (chosen.length < maxColors) {
      const candidate = pick(chosen.length === 0 ? corePalette : allPalette);
      if (!chosen.includes(candidate)) chosen.push(candidate);
    }
    const nextAnimal: AnimalConfig = {
      ...animalConfig,
      recipeId: 'custom',
      headId: pick(ANIMAL_HEADS).id,
      earId: pick(ANIMAL_EARS).id,
      tailId: pick(ANIMAL_TAILS).id,
      propId: pick(ANIMAL_PROPS).id,
      pose: pick(['stand', 'sit', 'bow'] as const),
      bodyLength: Number((0.85 + Math.random() * 0.5).toFixed(2)),
      chunkiness: Number((0.9 + Math.random() * 0.35).toFixed(2)),
      colors: {
        body: pick(chosen),
        head: pick(chosen),
        accent: pick(chosen),
        tail: pick(chosen),
        eyes: maxColors === 1 ? chosen[0] : '#212529',
        prop: pick(chosen),
      },
    };
    if (get().soundEnabled) sfx.success();
    set({ animalConfig: nextAnimal, saveStatus: 'dirty' });
    get().syncAnimalToScene();
    get().showToast('New mix-and-match pet!');
  },

  syncAnimalToScene: () => {
    const { objects, animalConfig } = get();
    const existingIdx = objects.findIndex((o) => o.kind === 'animal');
    const recipe = ANIMAL_RECIPES.find((r) => r.id === animalConfig.recipeId);
    const animalObj: SceneObject = {
      id: existingIdx >= 0 ? objects[existingIdx].id : genId('animal'),
      name: recipe ? `${recipe.name} Pet` : 'Custom Pet',
      kind: 'animal',
      color: animalConfig.colors.body,
      position: existingIdx >= 0 ? objects[existingIdx].position : [0, 0, 0],
      rotation: existingIdx >= 0 ? objects[existingIdx].rotation : [0, 0, 0],
      scale: existingIdx >= 0 ? objects[existingIdx].scale : [1, 1, 1],
      animal: JSON.parse(JSON.stringify(animalConfig)),
    };
    const nextObjects = [...objects];
    if (existingIdx >= 0) nextObjects[existingIdx] = animalObj;
    else nextObjects.push(animalObj);
    set({ objects: nextObjects });
  },

  updateFlexiConfig: (patch, skipHistory = false) => {
    if (!skipHistory) get().pushHistory();
    const nextFlexi: FlexiConfig = { ...get().flexiConfig, ...patch };
    set({ flexiConfig: nextFlexi, saveStatus: 'dirty' });
    get().syncFlexiToScene();
  },

  selectFlexiCreature: (creature) => {
    get().pushHistory();
    const meta = FLEXI_CREATURES.find((c) => c.id === creature) ?? FLEXI_CREATURES[0];
    if (get().soundEnabled) sfx.pop();
    set({
      flexiConfig: JSON.parse(JSON.stringify(meta.preset)) as FlexiConfig,
      activeProjectTitle: `Flexi ${meta.label}`,
      saveStatus: 'dirty',
    });
    get().syncFlexiToScene();
  },

  toggleFlexiWiggle: () => {
    set((s) => ({ flexiWiggle: !s.flexiWiggle }));
  },

  togglePrintCheck: () => {
    if (get().soundEnabled) sfx.click();
    set((s) => ({ showPrintCheck: !s.showPrintCheck }));
  },

  toggleSupportsEnabled: () => {
    if (get().soundEnabled) sfx.pop();
    set((s) => {
      const next = !s.supportsEnabled;
      return {
        supportsEnabled: next,
        showSupports: next ? true : s.showSupports,
        includeSupportsInExport: next ? true : s.includeSupportsInExport,
      };
    });
  },

  toggleSupportsVisible: () => {
    if (get().soundEnabled) sfx.click();
    set((s) => ({ showSupports: !s.showSupports }));
  },

  toggleSupportPlacementMode: () => {
    if (get().soundEnabled) sfx.click();
    set((s) => {
      const next = !s.supportPlacementMode;
      if (next) get().showToast('Tap any overhang on the model to drop a support pillar!');
      return { supportPlacementMode: next, showSupports: true };
    });
  },

  setSupportStyle: (supportStyle) => {
    if (get().soundEnabled) sfx.click();
    set({ supportStyle, showSupports: true });
    get().showToast(
      supportStyle === 'tree' ? 'Tree branch supports active!' : 'Straight pillar supports active!'
    );
  },

  addManualSupport: (x, y, z) => {
    if (y < 1.2) {
      get().showToast('Tap higher up (above 1.2 mm) to add a support pillar.');
      return;
    }
    if (get().soundEnabled) sfx.pop();
    const pillar: SupportPillarPoint = {
      id: genId('sup'),
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      z: Number(z.toFixed(2)),
      radius: 1.35,
      isManual: true,
    };
    set((s) => ({
      manualSupports: [...s.manualSupports, pillar],
      showSupports: true,
      includeSupportsInExport: true,
    }));
  },

  clearManualSupports: () => {
    if (get().soundEnabled) sfx.click();
    set({ manualSupports: [], supportPlacementMode: false });
    get().showToast('Cleared custom supports.');
  },

  toggleIncludeSupportsInExport: () => {
    if (get().soundEnabled) sfx.click();
    set((s) => ({ includeSupportsInExport: !s.includeSupportsInExport }));
  },

  syncFlexiToScene: () => {
    const { objects, flexiConfig } = get();
    const existingIdx = objects.findIndex((o) => o.kind === 'flexi');
    const flexiObj: SceneObject = {
      id: existingIdx >= 0 ? objects[existingIdx].id : genId('flexi'),
      name: `Flexi ${flexiConfig.creature}`,
      kind: 'flexi',
      color: flexiConfig.bodyColor,
      position: existingIdx >= 0 ? objects[existingIdx].position : [0, 0, 0],
      rotation: existingIdx >= 0 ? objects[existingIdx].rotation : [0, 0, 0],
      scale: existingIdx >= 0 ? objects[existingIdx].scale : [1, 1, 1],
      flexi: JSON.parse(JSON.stringify(flexiConfig)),
    };
    const nextObjects = [...objects];
    if (existingIdx >= 0) nextObjects[existingIdx] = flexiObj;
    else nextObjects.push(flexiObj);
    set({ objects: nextObjects });
  },

  openStarterKit: (kitId) => {
    const newId = genId('proj');
    if (kitId === 'gator' || kitId === 'snake') {
      const meta = FLEXI_CREATURES.find((c) => c.id === kitId) ?? FLEXI_CREATURES[0];
      if (get().soundEnabled) sfx.success();
      set({
        activeProjectId: newId,
        activeProjectTitle: `Flexi ${meta.label}`,
        mode: 'flexi',
        flexiConfig: JSON.parse(JSON.stringify(meta.preset)) as FlexiConfig,
        flexiWiggle: true,
        objects: [],
        selectedIds: [],
        past: [],
        future: [],
        workplaneY: 0,
        saveStatus: 'saved',
      });
      get().syncFlexiToScene();
      return;
    }
    if (kitId === 'buddy') {
      if (get().soundEnabled) sfx.success();
      set({
        activeProjectId: newId,
        activeProjectTitle: 'My Printer Pal',
        mode: 'pal',
        objects: [],
        selectedIds: [],
        past: [],
        future: [],
        workplaneY: 0,
        saveStatus: 'saved',
      });
      get().syncPalToScene();
      return;
    }
    if (kitId === 'bead') {
      if (get().soundEnabled) sfx.success();
      set({
        activeProjectId: newId,
        activeProjectTitle: 'My Letter Beads',
        mode: 'bead',
        objects: [],
        selectedIds: [],
        past: [],
        future: [],
        workplaneY: 0,
        saveStatus: 'saved',
      });
      get().syncBeadToScene();
      return;
    }
    if (kitId === 'keychain') {
      if (get().soundEnabled) sfx.success();
      set({
        activeProjectId: newId,
        activeProjectTitle: 'My Keychain',
        mode: 'sketch',
        objects: [],
        selectedIds: [],
        sketch: JSON.parse(JSON.stringify(DEFAULT_SKETCH)),
        past: [],
        future: [],
        workplaneY: 0,
        saveStatus: 'saved',
      });
      get().syncSketchToScene();
      return;
    }
    const kit = TOY_KITS.find((k) => k.id === kitId);
    set({
      activeProjectId: newId,
      activeProjectTitle: kit ? `My ${kit.name}` : 'My Toy',
      mode: 'voxel',
      voxelSubTab: 'toys',
      objects: [],
      selectedIds: [],
      past: [],
      future: [],
      workplaneY: 0,
      saveStatus: 'dirty',
    });
    get().loadToyKit(kitId, true);
  },

  autoSaveActiveProject: async () => {
    const {
      activeProjectId,
      activeProjectTitle,
      bedId,
      nozzleLimit,
      colorMode,
      mode,
      objects,
      sketch,
      gallery,
      thumbnailGetter,
    } = get();
    if (mode === 'home' || objects.length === 0) return;

    const id = activeProjectId ?? genId('proj');
    set({ saveStatus: 'saving', activeProjectId: id });
    const thumbnail = thumbnailGetter ? thumbnailGetter() : '';
    const now = Date.now();
    const existing = gallery.find((g) => g.id === id);

    const item: GalleryItem = {
      id,
      title: activeProjectTitle.trim() || 'Untitled Design',
      savedAt: now,
      thumbnail: thumbnail || existing?.thumbnail || '',
      bedId,
      nozzleLimit,
      colorMode,
      mode,
      objects: JSON.parse(JSON.stringify(objects)),
      sketch: JSON.parse(JSON.stringify(sketch)),
    };

    const next = [item, ...gallery.filter((g) => g.id !== id)].slice(0, 40);
    saveGalleryToStorage(next);
    set({ gallery: next, lastSavedAt: now });

    const synced = await upsertCloudDesign(item);
    set({
      saveStatus: 'saved',
      cloudSyncState: synced ? 'cloud' : get().cloudSyncState === 'checking' ? 'local' : get().cloudSyncState,
    });
  },

  syncFromCloud: async () => {
    const { state, items } = await fetchCloudDesigns();
    if (state === 'cloud') {
      // Merge cloud items with any unsynced local items by id (newest savedAt wins)
      const map = new Map<string, GalleryItem>();
      for (const local of get().gallery) map.set(local.id, local);
      for (const remote of items) {
        const prev = map.get(remote.id);
        if (!prev || remote.savedAt >= prev.savedAt) {
          map.set(remote.id, remote);
        }
      }
      const merged = Array.from(map.values())
        .sort((a, b) => b.savedAt - a.savedAt)
        .slice(0, 50);
      saveGalleryToStorage(merged);
      set({ gallery: merged, cloudSyncState: 'cloud' });
    } else {
      set({ cloudSyncState: 'local' });
    }
  },

  saveToGallery: (title) => {
    const {
      activeProjectId,
      activeProjectTitle,
      thumbnailGetter,
      bedId,
      nozzleLimit,
      colorMode,
      mode,
      objects,
      sketch,
      gallery,
    } = get();
    const id = activeProjectId ?? genId('proj');
    const finalTitle = (title ?? activeProjectTitle).trim() || `Creation ${gallery.length + 1}`;
    const thumbnail = thumbnailGetter ? thumbnailGetter() : '';
    const now = Date.now();
    const item: GalleryItem = {
      id,
      title: finalTitle,
      savedAt: now,
      thumbnail,
      bedId,
      nozzleLimit,
      colorMode,
      mode: mode === 'home' ? 'shape' : mode,
      objects: JSON.parse(JSON.stringify(objects)),
      sketch: JSON.parse(JSON.stringify(sketch)),
    };
    const next = [item, ...gallery.filter((g) => g.id !== id)].slice(0, 40);
    saveGalleryToStorage(next);
    void upsertCloudDesign(item);
    if (get().soundEnabled) sfx.success();
    set({
      gallery: next,
      activeProjectId: id,
      activeProjectTitle: finalTitle,
      lastSavedAt: now,
      saveStatus: 'saved',
    });
    get().showToast(`Saved "${item.title}"!`);
  },

  loadFromGallery: (id) => {
    const item = get().gallery.find((g) => g.id === id);
    if (!item) return;
    get().pushHistory();
    if (get().soundEnabled) sfx.success();
    set({
      activeProjectId: item.id,
      activeProjectTitle: item.title,
      bedId: item.bedId,
      nozzleLimit: item.nozzleLimit,
      colorMode: item.colorMode ?? (item.nozzleLimit > 1 ? 'ams' : 'parts'),
      mode: item.mode === 'home' ? 'shape' : item.mode,
      objects: JSON.parse(JSON.stringify(item.objects)),
      sketch: JSON.parse(JSON.stringify(item.sketch)),
      selectedIds: [],
      galleryOpen: false,
      saveStatus: 'saved',
      lastSavedAt: item.savedAt,
    });
    get().showToast(`Opened "${item.title}"!`);
  },

  duplicateGalleryItem: (id) => {
    const item = get().gallery.find((g) => g.id === id);
    if (!item) return;
    const copy: GalleryItem = {
      ...JSON.parse(JSON.stringify(item)),
      id: genId('proj'),
      title: `${item.title} (Copy)`,
      savedAt: Date.now(),
    };
    const next = [copy, ...get().gallery].slice(0, 40);
    saveGalleryToStorage(next);
    void upsertCloudDesign(copy);
    if (get().soundEnabled) sfx.pop();
    set({ gallery: next });
    get().showToast(`Duplicated "${item.title}"!`);
  },

  deleteFromGallery: (id) => {
    const next = get().gallery.filter((g) => g.id !== id);
    saveGalleryToStorage(next);
    void deleteCloudDesign(id);
    if (get().soundEnabled) sfx.erase();
    set((s) => ({
      gallery: next,
      activeProjectId: s.activeProjectId === id ? null : s.activeProjectId,
    }));
  },

  importDesignJson: (raw) => {
    try {
      const parsed = JSON.parse(raw) as Partial<GalleryItem>;
      if (!parsed || !Array.isArray(parsed.objects)) {
        get().showToast('Invalid .kidcad.json file.');
        return;
      }
      const item: GalleryItem = {
        id: genId('proj'),
        title: parsed.title || 'Imported Design',
        savedAt: Date.now(),
        thumbnail: parsed.thumbnail || '',
        bedId: parsed.bedId || 'toybox_luna',
        nozzleLimit: parsed.nozzleLimit || 1,
        colorMode: parsed.colorMode || 'parts',
        mode: parsed.mode && parsed.mode !== 'home' ? parsed.mode : 'shape',
        objects: parsed.objects as SceneObject[],
        sketch: (parsed.sketch as SketchData) || DEFAULT_SKETCH,
      };
      const next = [item, ...get().gallery].slice(0, 40);
      saveGalleryToStorage(next);
      void upsertCloudDesign(item);
      set({ gallery: next });
      get().loadFromGallery(item.id);
    } catch {
      get().showToast('Could not read design file.');
    }
  },

  getUsedColors: () => {
    const { objects, nozzleLimit, colorMode } = get();
    if (nozzleLimit === 1 && colorMode === 'single' && objects.length > 0) {
      if (objects.every((o) => o.kind === 'animal')) {
        const first = objects[0];
        if (first.kind === 'animal') return [first.animal.colors.body.toUpperCase()];
      }
      if (objects.every((o) => o.kind === 'pal')) {
        const first = objects[0];
        if (first.kind === 'pal') return [first.pal.colors.body.toUpperCase()];
      }
      if (objects.every((o) => o.kind === 'bead')) {
        const first = objects[0];
        if (first.kind === 'bead') return [first.bead.primaryColor.toUpperCase()];
      }
      if (objects.every((o) => o.kind === 'flexi')) {
        const first = objects[0];
        if (first.kind === 'flexi') return [first.flexi.bodyColor.toUpperCase()];
      }
      if (objects.every((o) => o.kind === 'sketch')) {
        const first = objects[0];
        if (first.kind === 'sketch') return [first.sketch.baseColor.toUpperCase()];
      }
    }
    return getUsedColorsFromObjects(objects);
  },

  canUseColor: (hex) => {
    const { colorMode, nozzleLimit } = get();
    if (colorMode === 'parts' || colorMode === 'layers') return true;
    const upper = hex.toUpperCase();
    const used = get().getUsedColors();
    if (used.includes(upper)) return true;
    return used.length < nozzleLimit;
  },
}));
