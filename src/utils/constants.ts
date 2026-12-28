import { BedPreset, FilamentColor, SketchData } from '../types/scene';

export const FILAMENT_COLORS: FilamentColor[] = [
  // Six Primary/Secondary Core Colors
  { hex: '#E63946', name: 'Red', group: 'core' },
  { hex: '#F77F00', name: 'Orange', group: 'core' },
  { hex: '#FCBF49', name: 'Yellow', group: 'core' },
  { hex: '#2A9D8F', name: 'Green', group: 'core' },
  { hex: '#2B7DE9', name: 'Blue', group: 'core' },
  { hex: '#7B2CBF', name: 'Purple', group: 'core' },
  // Neutrals
  { hex: '#F8F9FA', name: 'White', group: 'neutral' },
  { hex: '#7F4F24', name: 'Brown', group: 'neutral' },
  { hex: '#212529', name: 'Black', group: 'neutral' },
];

export const FILAMENT_COLOR_MAP: Record<string, FilamentColor> = Object.fromEntries(
  FILAMENT_COLORS.map((c) => [c.hex.toUpperCase(), c])
);

export const BED_PRESETS: BedPreset[] = [
  {
    id: 'toybox_alpha',
    name: 'Toybox Alpha',
    shortName: 'Alpha',
    width: 70,
    depth: 80,
    height: 90,
    defaultNozzles: 1,
    badge: '70×80×90 mm',
  },
  {
    id: 'toybox_luna',
    name: 'Toybox Luna',
    shortName: 'Luna',
    width: 110,
    depth: 110,
    height: 120,
    defaultNozzles: 1,
    badge: '110×110×120 mm',
  },
  {
    id: 'prusa_mk4s',
    name: 'Prusa MK4S',
    shortName: 'MK4S',
    width: 250,
    depth: 210,
    height: 220,
    defaultNozzles: 1,
    badge: '250×210×220 mm',
  },
  {
    id: 'standard',
    name: 'Standard Printer',
    shortName: 'Standard',
    width: 220,
    depth: 220,
    height: 250,
    defaultNozzles: 4,
    badge: '220×220×250 mm',
  },
];

export const VOXEL_SIZE_MM = 8;

export const DEFAULT_SKETCH: SketchData = {
  canvasSize: 320,
  strokes: [],
  stamps: [
    { id: 'default-star', type: 'star', x: 160, y: 125, size: 78, color: '#FCBF49' },
  ],
  text: 'KIDCAD',
  textColor: '#F8F9FA',
  baseColor: '#2B7DE9',
  baseHeight: 3,
  artHeight: 3,
  hasKeychainLoop: true,
  physicalWidth: 52,
};

export function hexDistance(a: string, b: string): number {
  const parse = (h: string) => {
    const clean = h.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

export function getColorName(hex: string): string {
  return FILAMENT_COLOR_MAP[hex.toUpperCase()]?.name ?? hex;
}
