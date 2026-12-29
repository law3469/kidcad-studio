export type CreatorMode = 'home' | 'sketch' | 'voxel' | 'shape' | 'bead' | 'pal' | 'flexi' | 'animal';
export type VoxelSubTab = 'blocks' | 'toys';
export type TransformMode = 'translate' | 'rotate' | 'scale';
export type NozzleLimit = 1 | 2 | 3 | 4 | 9;
export type MultiColorMode = 'single' | 'parts' | 'layers' | 'ams';
export type BedPresetId = 'toybox_alpha' | 'toybox_luna' | 'prusa_mk4s' | 'standard';

export interface BedPreset {
  id: BedPresetId;
  name: string;
  shortName: string;
  width: number; // X mm
  depth: number; // Z mm in Three.js (Y in slicer)
  height: number; // Y mm in Three.js (Z in slicer)
  defaultNozzles: NozzleLimit;
  badge: string;
}

export interface FilamentColor {
  hex: string;
  name: string;
  group: 'core' | 'neutral';
}

export type PrimitiveType =
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'pyramid'
  | 'star'
  | 'hinge'
  | 'text';

export type VoxelKind = 'cube' | 'wedge' | 'brick';

export type StampType = 'star' | 'heart' | 'crown' | 'bolt' | 'paw' | 'circle' | 'square';

export interface SketchStroke {
  id: string;
  points: { x: number; y: number }[];
  width: number; // px on 2D canvas
  color: string;
  isEraser?: boolean;
}

export interface SketchStamp {
  id: string;
  type: StampType;
  x: number;
  y: number;
  size: number;
  color: string;
}

export interface SketchData {
  canvasSize: number;
  strokes: SketchStroke[];
  stamps: SketchStamp[];
  text: string;
  textColor: string;
  baseColor: string;
  baseHeight: number; // mm (2–6)
  artHeight: number; // mm (2–8)
  hasKeychainLoop: boolean;
  physicalWidth: number; // mm target width on print bed
  // v2 upgrades (optional for backward compatibility)
  baseShape?: 'square' | 'pill' | 'heart' | 'tag' | 'cloud';
  loopPosition?: 'top' | 'left';
  loopSizeMm?: number; // 5–9 mm outer radius
  fontStyle?: BeadFontStyle;
}

export type ToyKitId = 'gator' | 'snake' | 'bead' | 'car' | 'buddy' | 'rocket';

export type ToyPartKind =
  | 'gator_head'
  | 'gator_body_front'
  | 'gator_body_mid'
  | 'gator_tail_1'
  | 'gator_tail_2'
  | 'gator_tail_tip'
  | 'gator_leg'
  | 'snake_head'
  | 'snake_seg'
  | 'snake_tail'
  | 'bead_heart'
  | 'bead_star'
  | 'bead_round'
  | 'bead_hex'
  | 'addon_crown'
  | 'addon_tophat'
  | 'addon_wings'
  | 'addon_spikes'
  | 'addon_bow'
  | 'addon_eyes'
  | 'addon_horns'
  | 'addon_charm'
  | 'car_chassis'
  | 'car_wheel'
  | 'car_cabin'
  | 'car_spoiler'
  | 'buddy_torso'
  | 'buddy_head'
  | 'buddy_arm'
  | 'buddy_leg'
  | 'buddy_hat'
  | 'rocket_body'
  | 'rocket_nose'
  | 'rocket_fin'
  | 'rocket_window';

export interface BaseSceneObject {
  id: string;
  name: string;
  color: string; // Hex from FILAMENT_COLORS
  position: [number, number, number]; // mm in Three.js Y-up
  rotation: [number, number, number]; // radians
  scale: [number, number, number];
  isHole?: boolean;
  visible?: boolean;
}

export interface PrimitiveObject extends BaseSceneObject {
  kind: 'primitive';
  primitiveType: PrimitiveType;
  text?: string;
  bevelMm?: number; // 0–3 mm rounded edge bevel
}

export interface VoxelObject extends BaseSceneObject {
  kind: 'voxel';
  gridPos: [number, number, number]; // integer grid coords (gx, gy, gz)
  voxelKind: VoxelKind;
  voxelSize: number; // mm
  rotSteps: number; // 0..3 (90 deg Y steps)
}

export interface ToyPartObject extends BaseSceneObject {
  kind: 'toy_part';
  kitId: ToyKitId;
  partKind: ToyPartKind;
  socketId: string;
}

export interface CsgGroupObject extends BaseSceneObject {
  kind: 'csg_group';
  children: SceneObject[];
}

export type BeadShape = 'round' | 'cube' | 'heart' | 'star' | 'hex';
export type BeadFaceStyle = 'raised' | 'carved' | 'stamp';
export type BeadPattern = 'solid' | 'alternating' | 'rainbow';
export type BeadFontStyle = 'rounded' | 'bubble' | 'block' | 'bold' | 'pixel';
export type BeadHoleMode = 'pendant' | 'bracelet';
export type BeadItemKind = 'letter' | 'stamp' | 'blank';

export interface BeadItem {
  id: string;
  kind: BeadItemKind;
  char?: string;
  stamp?: StampType;
  shape?: BeadShape;
  color?: string;
  accentColor?: string;
}

export interface BeadConfig {
  word: string; // 1–8 chars (quick word fill)
  shape: BeadShape;
  faceStyle: BeadFaceStyle;
  stamp: StampType;
  beadSize: number; // 14–28 mm
  thickness: number; // 6–14 mm
  holeDiameter: number; // 2–5 mm
  pattern: BeadPattern;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  // v2 upgrades (optional for backward compatibility with saved designs)
  lines?: string[]; // 1–3 rows of text/stamps (e.g. ['ZOEY', 'ROCKS', '★'])
  items?: BeadItem[];
  fontStyle?: BeadFontStyle;
  artScale?: number; // 0.5–1.3
  reliefMm?: number; // 0.6–3.0 mm
  holeMode?: BeadHoleMode; // 'pendant' (top) | 'bracelet' (side-to-side pass-through)
  spacingMm?: number; // 2–10 mm bed gap
}

export interface BeadObject extends BaseSceneObject {
  kind: 'bead';
  bead: BeadConfig;
}

export type PalBodyStyle = 'cube' | 'round' | 'robot' | 'chonk';
export type PalFaceId =
  | 'happy'
  | 'wink'
  | 'sleepy'
  | 'cool_shades'
  | 'star_shades'
  | 'heart_eyes'
  | 'cyclops'
  | 'visor'
  | 'surprised';
export type PalHatId =
  | 'none'
  | 'crown'
  | 'top_hat'
  | 'wizard_hat'
  | 'beanie'
  | 'mohawk'
  | 'bunny_ears'
  | 'cat_ears'
  | 'propeller'
  | 'antenna';
export type PalGearId =
  | 'none'
  | 'backpack'
  | 'cape'
  | 'wings'
  | 'bow'
  | 'shield'
  | 'wand'
  | 'tail'
  | 'jetpack';
export type PalLayoutMode = 'display' | 'flat';
export type PalColorSlot = 'body' | 'head' | 'limbs' | 'face' | 'hat' | 'gear';

export interface PalConfig {
  bodyStyle: PalBodyStyle;
  faceId: PalFaceId;
  hatId: PalHatId;
  gearId: PalGearId;
  layout: PalLayoutMode;
  scaleMm: number; // multiplier 0.7–1.4
  snapGapMm?: number; // 0.2–0.8mm snap-fit peg tolerance
  colors: Record<PalColorSlot, string>;
}

export interface PalObject extends BaseSceneObject {
  kind: 'pal';
  pal: PalConfig;
}

export type FlexiCreatureId = 'gator' | 'snake' | 'dragon' | 'shark' | 'caterpillar';
export type FlexiHeadId = 'gator' | 'snake' | 'dragon' | 'shark' | 'bug';
export type FlexiTailId = 'spiky' | 'rattle' | 'spade' | 'fluke' | 'round';
export type FlexiSidesId = 'none' | 'legs' | 'fins' | 'wings' | 'nubs';
export type FlexiAddonId = 'none' | 'scutes' | 'spikes' | 'dorsal' | 'stripes' | 'dots';

export interface FlexiConfig {
  creature: FlexiCreatureId;
  headId: FlexiHeadId;
  tailId: FlexiTailId;
  sidesId: FlexiSidesId;
  addonId: FlexiAddonId;
  links: number; // 3–10 total segments (head + body links + tail)
  clearanceMm: number; // default 0.8mm radial & side
  taper?: number; // 0.7–1.2 body width/height taper multiplier
  bodyColor: string;
  accentColor: string;
}

export interface FlexiObject extends BaseSceneObject {
  kind: 'flexi';
  flexi: FlexiConfig;
}

export interface SketchObject extends BaseSceneObject {
  kind: 'sketch';
  sketch: SketchData;
}

export type AnimalCategoryId = 'pets' | 'wild' | 'magic';
export type AnimalPoseId = 'stand' | 'sit' | 'bow';
export type AnimalPrintMode = 'standing' | 'split_flat';
export type AnimalHeadId =
  | 'dog_round'
  | 'dog_snout'
  | 'pug_squish'
  | 'cat_cute'
  | 'bunny_cheeks'
  | 'fox_sleek'
  | 'capy_chill'
  | 'bear_round'
  | 'dino_trex'
  | 'dino_trike'
  | 'unicorn_grace';
export type AnimalEarId =
  | 'none'
  | 'pointy'
  | 'floppy'
  | 'round_bear'
  | 'bunny_long'
  | 'trike_frill'
  | 'unicorn_horn';
export type AnimalTailId =
  | 'none'
  | 'wag'
  | 'curly'
  | 'fluffy'
  | 'nub'
  | 'dino_long'
  | 'dino_spiky';
export type AnimalPropId = 'none' | 'collar' | 'crown' | 'wings' | 'scarf' | 'spikes';
export type AnimalColorSlot = 'body' | 'head' | 'accent' | 'tail' | 'eyes' | 'prop';

export interface AnimalConfig {
  recipeId: string;
  headId: AnimalHeadId;
  earId: AnimalEarId;
  tailId: AnimalTailId;
  propId: AnimalPropId;
  pose: AnimalPoseId;
  printMode: AnimalPrintMode;
  bodyLength: number; // 0.75–1.55 (e.g., dachshund vs pug)
  chunkiness: number; // 0.8–1.35
  scaleMm: number; // 0.7–1.4
  tagText: string; // Optional short name on collar tag
  tagFont?: BeadFontStyle;
  colors: Record<AnimalColorSlot, string>;
}

export interface AnimalObject extends BaseSceneObject {
  kind: 'animal';
  animal: AnimalConfig;
}

export interface ImportedMeshObject extends BaseSceneObject {
  kind: 'imported';
  meshId: string;
  sourceFormat: 'svg' | 'stl';
  sourceName: string;
}

export type SceneObject =
  | PrimitiveObject
  | VoxelObject
  | ToyPartObject
  | CsgGroupObject
  | SketchObject
  | BeadObject
  | PalObject
  | FlexiObject
  | AnimalObject
  | ImportedMeshObject;

export interface GalleryItem {
  id: string;
  title: string;
  savedAt: number;
  thumbnail: string; // data URL
  bedId: BedPresetId;
  nozzleLimit: NozzleLimit;
  colorMode?: MultiColorMode;
  mode: CreatorMode;
  objects: SceneObject[];
  sketch: SketchData;
}

export interface PrintStats {
  widthMm: number;
  depthMm: number;
  heightMm: number;
  volumeCm3: number;
  estimatedMinutes: number;
  colorCount: number;
  usedColors: string[];
  outOfBounds: boolean;
  outOfBoundsIds: string[];
}
