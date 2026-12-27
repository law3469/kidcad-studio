import {
  FlexiAddonId,
  FlexiConfig,
  FlexiCreatureId,
  FlexiHeadId,
  FlexiSidesId,
  FlexiTailId,
} from '../types/scene';

export interface FlexiOption<T extends string> {
  id: T;
  label: string;
  emoji: string;
}

export const FLEXI_CREATURES: (FlexiOption<FlexiCreatureId> & { preset: FlexiConfig })[] = [
  {
    id: 'gator',
    label: 'Gator',
    emoji: '🐊',
    preset: {
      creature: 'gator',
      headId: 'gator',
      tailId: 'spiky',
      sidesId: 'legs',
      addonId: 'scutes',
      links: 6,
      clearanceMm: 0.8,
      bodyColor: '#2A9D8F',
      accentColor: '#FCBF49',
    },
  },
  {
    id: 'snake',
    label: 'Snake',
    emoji: '🐍',
    preset: {
      creature: 'snake',
      headId: 'snake',
      tailId: 'rattle',
      sidesId: 'none',
      addonId: 'stripes',
      links: 8,
      clearanceMm: 0.8,
      bodyColor: '#2A9D8F',
      accentColor: '#E63946',
    },
  },
  {
    id: 'dragon',
    label: 'Dragon',
    emoji: '🐉',
    preset: {
      creature: 'dragon',
      headId: 'dragon',
      tailId: 'spade',
      sidesId: 'wings',
      addonId: 'spikes',
      links: 6,
      clearanceMm: 0.8,
      bodyColor: '#E63946',
      accentColor: '#FCBF49',
    },
  },
  {
    id: 'shark',
    label: 'Shark',
    emoji: '🦈',
    preset: {
      creature: 'shark',
      headId: 'shark',
      tailId: 'fluke',
      sidesId: 'fins',
      addonId: 'dorsal',
      links: 6,
      clearanceMm: 0.8,
      bodyColor: '#2B7DE9',
      accentColor: '#F8F9FA',
    },
  },
  {
    id: 'caterpillar',
    label: 'Bug',
    emoji: '🐛',
    preset: {
      creature: 'caterpillar',
      headId: 'bug',
      tailId: 'round',
      sidesId: 'nubs',
      addonId: 'dots',
      links: 7,
      clearanceMm: 0.8,
      bodyColor: '#2A9D8F',
      accentColor: '#F77F00',
    },
  },
];

export const FLEXI_HEADS: FlexiOption<FlexiHeadId>[] = [
  { id: 'gator', label: 'Gator', emoji: '🐊' },
  { id: 'snake', label: 'Snake', emoji: '🐍' },
  { id: 'dragon', label: 'Dragon', emoji: '🐉' },
  { id: 'shark', label: 'Shark', emoji: '🦈' },
  { id: 'bug', label: 'Bug', emoji: '🐛' },
];

export const FLEXI_TAILS: FlexiOption<FlexiTailId>[] = [
  { id: 'spiky', label: 'Spiky', emoji: '🔺' },
  { id: 'rattle', label: 'Rattle', emoji: '🔔' },
  { id: 'spade', label: 'Spade', emoji: '♠️' },
  { id: 'fluke', label: 'Fin', emoji: '🐋' },
  { id: 'round', label: 'Round', emoji: '⚪' },
];

export const FLEXI_SIDES: FlexiOption<FlexiSidesId>[] = [
  { id: 'none', label: 'None', emoji: '🚫' },
  { id: 'legs', label: 'Legs', emoji: '🦎' },
  { id: 'fins', label: 'Fins', emoji: '🐟' },
  { id: 'wings', label: 'Wings', emoji: '🪽' },
  { id: 'nubs', label: 'Feet', emoji: '🐾' },
];

export const FLEXI_ADDONS: FlexiOption<FlexiAddonId>[] = [
  { id: 'none', label: 'Smooth', emoji: '➖' },
  { id: 'scutes', label: 'Scutes', emoji: '🐊' },
  { id: 'spikes', label: 'Spikes', emoji: '⚡' },
  { id: 'dorsal', label: 'Fin', emoji: '🦈' },
  { id: 'stripes', label: 'Stripes', emoji: '🎨' },
  { id: 'dots', label: 'Dots', emoji: '🟡' },
];

export const DEFAULT_FLEXI_CONFIG: FlexiConfig = FLEXI_CREATURES[0].preset;
