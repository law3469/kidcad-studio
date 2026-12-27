import { PalBodyStyle, PalConfig, PalFaceId, PalGearId, PalHatId } from '../types/scene';

export interface PalPartMeta<T extends string> {
  id: T;
  label: string;
  emoji: string;
}

export const PAL_BODIES: PalPartMeta<PalBodyStyle>[] = [
  { id: 'cube', label: 'Cube', emoji: '🟦' },
  { id: 'round', label: 'Round', emoji: '⚪' },
  { id: 'robot', label: 'Robot', emoji: '🤖' },
  { id: 'chonk', label: 'Chonk', emoji: '🧸' },
];

export const PAL_FACES: PalPartMeta<PalFaceId>[] = [
  { id: 'happy', label: 'Happy', emoji: '😊' },
  { id: 'wink', label: 'Wink', emoji: '😉' },
  { id: 'sleepy', label: 'Sleepy', emoji: '😴' },
  { id: 'cool_shades', label: 'Shades', emoji: '😎' },
  { id: 'star_shades', label: 'Star', emoji: '🤩' },
  { id: 'heart_eyes', label: 'Hearts', emoji: '😍' },
  { id: 'cyclops', label: 'Cyclops', emoji: '👁️' },
  { id: 'visor', label: 'Visor', emoji: '🥽' },
  { id: 'surprised', label: 'Oops', emoji: '😮' },
];

export const PAL_HATS: PalPartMeta<PalHatId>[] = [
  { id: 'none', label: 'None', emoji: '🚫' },
  { id: 'crown', label: 'Crown', emoji: '👑' },
  { id: 'top_hat', label: 'Top Hat', emoji: '🎩' },
  { id: 'wizard_hat', label: 'Wizard', emoji: '🧙' },
  { id: 'beanie', label: 'Beanie', emoji: '🧶' },
  { id: 'mohawk', label: 'Mohawk', emoji: '🤘' },
  { id: 'bunny_ears', label: 'Bunny', emoji: '🐰' },
  { id: 'cat_ears', label: 'Cat', emoji: '🐱' },
  { id: 'propeller', label: 'Rotor', emoji: '🚁' },
  { id: 'antenna', label: 'Antenna', emoji: '📡' },
];

export const PAL_GEARS: PalPartMeta<PalGearId>[] = [
  { id: 'none', label: 'None', emoji: '🚫' },
  { id: 'backpack', label: 'Pack', emoji: '🎒' },
  { id: 'cape', label: 'Cape', emoji: '🦸' },
  { id: 'wings', label: 'Wings', emoji: '🪽' },
  { id: 'bow', label: 'Bow', emoji: '🎀' },
  { id: 'shield', label: 'Shield', emoji: '🛡️' },
  { id: 'wand', label: 'Wand', emoji: '🪄' },
  { id: 'tail', label: 'Tail', emoji: '🦎' },
  { id: 'jetpack', label: 'Jetpack', emoji: '🚀' },
];

export const PAL_TOTAL_PART_COUNT =
  PAL_BODIES.length + PAL_FACES.length + PAL_HATS.length + PAL_GEARS.length; // 32 selectable parts

export const DEFAULT_PAL_CONFIG: PalConfig = {
  bodyStyle: 'robot',
  faceId: 'happy',
  hatId: 'crown',
  gearId: 'backpack',
  layout: 'display',
  scaleMm: 1.0,
  colors: {
    body: '#2B7DE9',
    head: '#F8F9FA',
    limbs: '#F77F00',
    face: '#212529',
    hat: '#FCBF49',
    gear: '#E63946',
  },
};

export const PAL_PRESET_CHARACTERS: { name: string; emoji: string; config: PalConfig }[] = [
  {
    name: 'King Bot',
    emoji: '👑',
    config: DEFAULT_PAL_CONFIG,
  },
  {
    name: 'Astro Pal',
    emoji: '🚀',
    config: {
      bodyStyle: 'round',
      faceId: 'visor',
      hatId: 'antenna',
      gearId: 'jetpack',
      layout: 'display',
      scaleMm: 1.0,
      colors: {
        body: '#F8F9FA',
        head: '#F8F9FA',
        limbs: '#2B7DE9',
        face: '#212529',
        hat: '#E63946',
        gear: '#F77F00',
      },
    },
  },
  {
    name: 'Sleepy Bunny',
    emoji: '🐰',
    config: {
      bodyStyle: 'chonk',
      faceId: 'sleepy',
      hatId: 'bunny_ears',
      gearId: 'bow',
      layout: 'display',
      scaleMm: 1.0,
      colors: {
        body: '#7B2CBF',
        head: '#F8F9FA',
        limbs: '#FCBF49',
        face: '#212529',
        hat: '#F8F9FA',
        gear: '#E63946',
      },
    },
  },
  {
    name: 'Wizard Cat',
    emoji: '🧙',
    config: {
      bodyStyle: 'cube',
      faceId: 'star_shades',
      hatId: 'wizard_hat',
      gearId: 'wand',
      layout: 'display',
      scaleMm: 1.0,
      colors: {
        body: '#2A9D8F',
        head: '#2A9D8F',
        limbs: '#7F4F24',
        face: '#212529',
        hat: '#7B2CBF',
        gear: '#FCBF49',
      },
    },
  },
];
