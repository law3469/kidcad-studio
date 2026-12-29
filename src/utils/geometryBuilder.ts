import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ADDITION, Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
import {
  CsgGroupObject,
  PrimitiveType,
  SceneObject,
  SketchData,
  StampType,
  ToyPartKind,
  VoxelKind,
} from '../types/scene';
import { buildBeadColoredParts } from './beadBuilder';
import { buildPalColoredParts } from './palBuilder';
import { buildAnimalColoredParts } from './animalBuilder';
import { buildFlexiColoredParts } from './flexiBuilder';
import { getImportedGeometry } from './cadImport';

export interface ColoredGeometryPart {
  geometry: THREE.BufferGeometry;
  color: string;
}

/**
 * Ensures geometry is non-indexed with valid position and normal attributes,
 * suitable for merging and CSG / STL / 3MF export.
 */
export function normalizeGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  // Remove UV or extra mismatched attributes before merging
  const keep = new Set(['position', 'normal']);
  for (const key of Object.keys(g.attributes)) {
    if (!keep.has(key)) {
      g.deleteAttribute(key);
    }
  }
  // Ensure UV exists for three-bvh-csg compatibility if needed later
  return g;
}

export function safeMerge(geos: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  const valid = geos
    .filter((g) => g && g.getAttribute('position') && g.getAttribute('position').count > 0)
    .map(normalizeGeometry);
  if (valid.length === 0) return null;
  if (valid.length === 1) return valid[0];
  const merged = mergeGeometries(valid, false);
  valid.forEach((g) => g.dispose());
  return merged ?? null;
}

/**
 * Builds a clean 5-pointed star Shape.
 */
export function createStarShape(outerR = 10, innerR = 4.6, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function createStampShapes(type: StampType, radius: number): THREE.Shape[] {
  switch (type) {
    case 'star':
      return [createStarShape(radius, radius * 0.45, 5)];
    case 'circle': {
      const s = new THREE.Shape();
      s.absarc(0, 0, radius, 0, Math.PI * 2, false);
      return [s];
    }
    case 'square': {
      const r = radius * 0.85;
      const c = r * 0.22;
      const s = new THREE.Shape();
      s.moveTo(-r + c, -r);
      s.lineTo(r - c, -r);
      s.quadraticCurveTo(r, -r, r, -r + c);
      s.lineTo(r, r - c);
      s.quadraticCurveTo(r, r, r - c, r);
      s.lineTo(-r + c, r);
      s.quadraticCurveTo(-r, r, -r, r - c);
      s.lineTo(-r, -r + c);
      s.quadraticCurveTo(-r, -r, -r + c, -r);
      return [s];
    }
    case 'heart': {
      const s = new THREE.Shape();
      const k = radius / 12;
      s.moveTo(0, -10 * k);
      s.bezierCurveTo(-14 * k, -1 * k, -15 * k, 11 * k, -6 * k, 11 * k);
      s.bezierCurveTo(-2 * k, 11 * k, 0, 7 * k, 0, 5 * k);
      s.bezierCurveTo(0, 7 * k, 2 * k, 11 * k, 6 * k, 11 * k);
      s.bezierCurveTo(15 * k, 11 * k, 14 * k, -1 * k, 0, -10 * k);
      return [s];
    }
    case 'crown': {
      const r = radius;
      const s = new THREE.Shape();
      s.moveTo(-r * 0.9, -r * 0.55);
      s.lineTo(-r * 0.95, r * 0.55);
      s.lineTo(-r * 0.4, r * 0.05);
      s.lineTo(0, r * 0.72);
      s.lineTo(r * 0.4, r * 0.05);
      s.lineTo(r * 0.95, r * 0.55);
      s.lineTo(r * 0.9, -r * 0.55);
      s.closePath();
      return [s];
    }
    case 'bolt': {
      const r = radius;
      const s = new THREE.Shape();
      s.moveTo(r * 0.15, r * 0.95);
      s.lineTo(-r * 0.65, r * 0.05);
      s.lineTo(-r * 0.05, r * 0.05);
      s.lineTo(-r * 0.25, -r * 0.95);
      s.lineTo(r * 0.65, r * 0.1);
      s.lineTo(r * 0.05, r * 0.1);
      s.closePath();
      return [s];
    }
    case 'paw': {
      const shapes: THREE.Shape[] = [];
      const pad = new THREE.Shape();
      pad.absellipse(0, -radius * 0.28, radius * 0.52, radius * 0.4, 0, Math.PI * 2, false, 0);
      shapes.push(pad);
      const toes: [number, number, number][] = [
        [-radius * 0.58, radius * 0.22, radius * 0.2],
        [-radius * 0.22, radius * 0.52, radius * 0.22],
        [radius * 0.22, radius * 0.52, radius * 0.22],
        [radius * 0.58, radius * 0.22, radius * 0.2],
      ];
      for (const [tx, ty, tr] of toes) {
        const toe = new THREE.Shape();
        toe.absarc(tx, ty, tr, 0, Math.PI * 2, false);
        shapes.push(toe);
      }
      return shapes;
    }
  }
}

/**
 * Generates simple, bold, 3D-printable blocky geometry for uppercase letters/digits
 * without needing external font JSON fetches (works 100% offline!).
 */
const PIXEL_FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

export function createBlockTextGeometry(
  text: string,
  targetWidthMm: number,
  heightMm: number
): THREE.BufferGeometry {
  const clean = (text || 'HI').toUpperCase().slice(0, 12);
  const rows = 7;
  const colsList = clean.split('').map((ch) => PIXEL_FONT[ch] ?? PIXEL_FONT[' ']);
  const totalCols = colsList.reduce((acc, g, idx) => acc + g[0].length + (idx < colsList.length - 1 ? 1 : 0), 0);
  const cell = Math.max(0.55, targetWidthMm / Math.max(totalCols, 1));
  const overlap = cell * 0.08; // Slight overlap ensures watertight neighbors

  const boxes: THREE.BufferGeometry[] = [];
  let cx = -totalCols * 0.5 * cell;

  for (const glyph of colsList) {
    const w = glyph[0].length;
    for (let r = 0; r < rows; r++) {
      // Merge horizontal runs in each row for fewer triangles!
      let c = 0;
      while (c < w) {
        if (glyph[r][c] === '1') {
          let end = c;
          while (end + 1 < w && glyph[r][end + 1] === '1') end++;
          const runLen = end - c + 1;
          const bw = runLen * cell + overlap;
          const bd = cell + overlap;
          const box = new THREE.BoxGeometry(bw, heightMm, bd);
          const xPos = cx + (c + runLen * 0.5) * cell;
          const zPos = (r - (rows - 1) * 0.5) * cell;
          box.translate(xPos, heightMm * 0.5, zPos);
          boxes.push(box);
          c = end + 1;
        } else {
          c++;
        }
      }
    }
    cx += (w + 1) * cell;
  }

  return safeMerge(boxes) ?? new THREE.BoxGeometry(10, heightMm, 4);
}

/**
 * Builds geometry for a Shape Lab primitive centered cleanly around origin (except text which sits Y>=0).
 */
export function buildPrimitiveGeometry(
  type: PrimitiveType,
  text?: string,
  bevelMm = 0
): THREE.BufferGeometry {
  const bv = Math.max(0, Math.min(3, bevelMm || 0));
  switch (type) {
    case 'box': {
      if (bv <= 0.05) return normalizeGeometry(new THREE.BoxGeometry(20, 20, 20));
      const half = 10 - bv;
      const r = bv * 0.9;
      const s = new THREE.Shape();
      s.moveTo(-half + r, -half);
      s.lineTo(half - r, -half);
      s.quadraticCurveTo(half, -half, half, -half + r);
      s.lineTo(half, half - r);
      s.quadraticCurveTo(half, half, half - r, half);
      s.lineTo(-half + r, half);
      s.quadraticCurveTo(-half, half, -half, half - r);
      s.lineTo(-half, -half + r);
      s.quadraticCurveTo(-half, -half, -half + r, -half);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: Math.max(2, 20 - bv * 2),
        bevelEnabled: true,
        bevelThickness: bv,
        bevelSize: bv,
        bevelSegments: 3,
        curveSegments: 8,
      });
      g.center();
      return normalizeGeometry(g);
    }
    case 'sphere':
      return normalizeGeometry(new THREE.SphereGeometry(10, 28, 20));
    case 'cylinder': {
      if (bv <= 0.05) return normalizeGeometry(new THREE.CylinderGeometry(10, 10, 20, 28));
      const s = new THREE.Shape();
      s.absarc(0, 0, Math.max(2, 10 - bv), 0, Math.PI * 2, false);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: Math.max(2, 20 - bv * 2),
        bevelEnabled: true,
        bevelThickness: bv,
        bevelSize: bv,
        bevelSegments: 3,
        curveSegments: 28,
      });
      g.rotateX(-Math.PI / 2);
      g.center();
      return normalizeGeometry(g);
    }
    case 'cone':
      return normalizeGeometry(new THREE.ConeGeometry(10, 22, 28));
    case 'torus':
      return normalizeGeometry(new THREE.TorusGeometry(9, 3.2, 16, 36));
    case 'pyramid':
      return normalizeGeometry(new THREE.ConeGeometry(12, 20, 4));
    case 'star': {
      const shape = createStarShape(12, 5.4, 5);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 6,
        bevelEnabled: true,
        bevelThickness: Math.max(0.6, bv),
        bevelSize: Math.max(0.5, bv * 0.8),
        bevelSegments: bv > 0.5 ? 3 : 2,
      });
      geo.rotateX(-Math.PI / 2);
      geo.center();
      return normalizeGeometry(geo);
    }
    case 'hinge': {
      // Print-in-place articulating hinge link resting flat on bed
      const base = new THREE.BoxGeometry(10, 8, 12);
      base.translate(0, 4, 0);
      // Front horizontal pin bar held by two cheek walls
      const cheekL = new THREE.BoxGeometry(2, 7.5, 5);
      cheekL.translate(-4, 3.75, 7.5);
      const cheekR = new THREE.BoxGeometry(2, 7.5, 5);
      cheekR.translate(4, 3.75, 7.5);
      const pin = new THREE.CylinderGeometry(1.4, 1.4, 9.6, 14);
      pin.rotateZ(Math.PI / 2);
      pin.translate(0, 4.2, 8.6);
      // Rear interlocking ring loop
      const loopShape = new THREE.Shape();
      loopShape.absarc(0, 0, 4.2, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, 2.2, 0, Math.PI * 2, true);
      loopShape.holes.push(hole);
      const loop = new THREE.ExtrudeGeometry(loopShape, { depth: 3.6, bevelEnabled: false });
      loop.rotateY(Math.PI / 2);
      loop.translate(-1.8, 4.2, -7.8);
      const out = safeMerge([base, cheekL, cheekR, pin, loop])!;
      out.center();
      return out;
    }
    case 'text': {
      const geo = createBlockTextGeometry(text || 'HI!', 34, 6);
      geo.center();
      return normalizeGeometry(geo);
    }
  }
}

/**
 * Builds geometry for a Voxel block centered in a cell of `size` mm.
 */
export function buildVoxelGeometry(kind: VoxelKind, size: number): THREE.BufferGeometry {
  if (kind === 'cube') {
    return normalizeGeometry(new THREE.BoxGeometry(size, size, size));
  }
  if (kind === 'brick') {
    const body = new THREE.BoxGeometry(size, size, size);
    const studs: THREE.BufferGeometry[] = [body];
    const studR = size * 0.16;
    const studH = size * 0.22;
    const off = size * 0.24;
    for (const sx of [-off, off]) {
      for (const sz of [-off, off]) {
        const stud = new THREE.CylinderGeometry(studR, studR, studH, 16);
        stud.translate(sx, size * 0.5 + studH * 0.5 - 0.05, sz);
        studs.push(stud);
      }
    }
    return safeMerge(studs) ?? normalizeGeometry(body);
  }
  // wedge / slope
  const shape = new THREE.Shape();
  shape.moveTo(-size / 2, -size / 2);
  shape.lineTo(size / 2, -size / 2);
  shape.lineTo(-size / 2, size / 2);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -size / 2);
  return normalizeGeometry(geo);
}

/**
 * Parametric print-in-place articulating hinge constants (in mm).
 * Tuned for Toybox Alpha/Luna (0.4mm nozzle, 0.2mm layers) & standard FDM printers:
 * - Horizontal pin radius: 1.6mm (3.2mm dia)
 * - Loop inner hole radius: 2.4mm -> EXACT 0.8mm radial clearance all around
 * - Loop outer radius: 4.2mm centered at Y = 4.2 -> loop bottom rests EXACTLY on Y = 0 (no floating!)
 * - Loop thickness: 3.2mm (X in [-1.6, +1.6])
 * - Cheek inner faces: X = +/- 2.4 -> EXACT 0.8mm side clearance per cheek
 */
const HINGE_Y = 4.2;
const HINGE_OFFSET = 2.6; // joint center distance past body edge

function makeFrontPinSocket(frontEdgeZ: number, halfWidth = 3.4): THREE.BufferGeometry[] {
  // Cheek walls extend from inside the body (frontEdgeZ - 1.2) past the joint center
  const cheekL = new THREE.BoxGeometry(2.0, 7.6, 5.4);
  cheekL.translate(-halfWidth, 3.8, frontEdgeZ + 1.5);
  const cheekR = new THREE.BoxGeometry(2.0, 7.6, 5.4);
  cheekR.translate(halfWidth, 3.8, frontEdgeZ + 1.5);
  // Horizontal pin centered EXACTLY at (0, HINGE_Y, frontEdgeZ + HINGE_OFFSET)
  const pin = new THREE.CylinderGeometry(1.6, 1.6, halfWidth * 2 + 1.6, 16);
  pin.rotateZ(Math.PI / 2);
  pin.translate(0, HINGE_Y, frontEdgeZ + HINGE_OFFSET);
  return [cheekL, cheekR, pin];
}

function makeRearHingeLoop(backEdgeZ: number): THREE.BufferGeometry {
  // Ring loop centered EXACTLY at (0, HINGE_Y, backEdgeZ - HINGE_OFFSET)
  // Bottom of outer ring touches Y = 0.00mm cleanly!
  const s = new THREE.Shape();
  s.absarc(0, 0, 4.2, 0, Math.PI * 2, false);
  const h = new THREE.Path();
  h.absarc(0, 0, 2.4, 0, Math.PI * 2, true);
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: 3.2, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  g.translate(-1.6, HINGE_Y, backEdgeZ - HINGE_OFFSET);
  // Small bridge tab connecting rear loop solidly into body back wall
  const tab = new THREE.BoxGeometry(3.2, 4.4, 2.4);
  tab.translate(0, 2.2, backEdgeZ - 0.1);
  return safeMerge([g, tab])!;
}

function makeGatorScuteRow(yTop: number, zCenter: number, spreadX: number, scale = 1): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [];
  const xs = spreadX > 0 ? [-spreadX, 0, spreadX] : [0];
  for (const x of xs) {
    const spike = new THREE.ConeGeometry((x === 0 ? 2.4 : 1.8) * scale, (x === 0 ? 4.4 : 3.2) * scale, 6);
    spike.translate(x, yTop + (x === 0 ? 1.8 : 1.2) * scale, zCenter);
    parts.push(spike);
  }
  return parts;
}

/**
 * Builds geometry for a modular Toy Assembler part.
 */
export function buildToyPartGeometry(kind: ToyPartKind): THREE.BufferGeometry {
  switch (kind) {
    case 'gator_head': {
      const parts: THREE.BufferGeometry[] = [];
      // Skull occupies Z in [-6.0, +3.0]
      const skull = new THREE.BoxGeometry(14, 7.6, 9);
      skull.translate(0, 3.8, -1.5);
      parts.push(skull);
      // Tapered alligator snout extending forward (+Z)
      const snoutShape = new THREE.Shape();
      snoutShape.moveTo(-6.5, 0);
      snoutShape.lineTo(6.5, 0);
      snoutShape.lineTo(4.6, 13.5);
      snoutShape.quadraticCurveTo(0, 16.2, -4.6, 13.5);
      snoutShape.closePath();
      const snout = new THREE.ExtrudeGeometry(snoutShape, { depth: 5.2, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 2 });
      snout.rotateX(Math.PI / 2);
      snout.translate(0, 5.6, 1.5);
      parts.push(snout);
      for (const sx of [-2.2, 2.2]) {
        const nos = new THREE.SphereGeometry(1.4, 12, 10);
        nos.translate(sx, 5.8, 12.2);
        parts.push(nos);
      }
      for (const sx of [-4.4, 4.4]) {
        const brow = new THREE.BoxGeometry(3.8, 2.8, 4.6);
        brow.translate(sx, 8.2, -0.5);
        const eye = new THREE.SphereGeometry(1.55, 14, 12);
        eye.translate(sx * 1.05, 8.4, 1.8);
        parts.push(brow, eye);
      }
      for (const side of [-1, 1]) {
        for (const tz of [4.2, 7.2, 10.2]) {
          const tooth = new THREE.ConeGeometry(0.9, 2.0, 4);
          tooth.rotateX(Math.PI);
          tooth.translate(side * (5.6 - (tz - 4.2) * 0.14), 2.2, tz);
          parts.push(tooth);
        }
      }
      // Back edge = -6.0 -> loop center = -8.6
      parts.push(makeRearHingeLoop(-6.0));
      return safeMerge(parts)!;
    }
    case 'gator_body_front': {
      // bodyLen = 12.0 -> frontEdge = +6.0 (pin +8.6), backEdge = -6.0 (loop -8.6)
      const parts: THREE.BufferGeometry[] = [];
      const body = new THREE.BoxGeometry(17, 9.2, 12);
      body.translate(0, 4.6, 0);
      parts.push(body);
      const belly = new THREE.BoxGeometry(18.6, 5.2, 10.4);
      belly.translate(0, 2.6, 0);
      parts.push(belly);
      parts.push(...makeGatorScuteRow(9.0, 2.2, 4.5, 1.05));
      parts.push(...makeGatorScuteRow(9.0, -2.5, 4.5, 1.0));
      parts.push(...makeFrontPinSocket(6.0, 3.4));
      parts.push(makeRearHingeLoop(-6.0));
      return safeMerge(parts)!;
    }
    case 'gator_body_mid': {
      // bodyLen = 11.4 -> frontEdge = +5.7 (pin +8.3), backEdge = -5.7 (loop -8.3)
      const parts: THREE.BufferGeometry[] = [];
      const body = new THREE.BoxGeometry(15, 8.6, 11.4);
      body.translate(0, 4.3, 0);
      parts.push(body);
      const belly = new THREE.BoxGeometry(16.4, 4.8, 9.8);
      belly.translate(0, 2.4, 0);
      parts.push(belly);
      parts.push(...makeGatorScuteRow(8.4, 2.0, 4.0, 0.95));
      parts.push(...makeGatorScuteRow(8.4, -2.2, 3.8, 0.9));
      parts.push(...makeFrontPinSocket(5.7, 3.4));
      parts.push(makeRearHingeLoop(-5.7));
      return safeMerge(parts)!;
    }
    case 'gator_tail_1': {
      // bodyLen = 10.4 -> frontEdge = +5.2 (pin +7.8), backEdge = -5.2 (loop -7.8)
      const parts: THREE.BufferGeometry[] = [];
      const body = new THREE.BoxGeometry(12.2, 7.6, 10.4);
      body.translate(0, 3.8, 0);
      parts.push(body);
      parts.push(...makeGatorScuteRow(7.4, 1.8, 0, 1.0));
      parts.push(...makeGatorScuteRow(7.4, -2.0, 0, 0.9));
      parts.push(...makeFrontPinSocket(5.2, 3.4));
      parts.push(makeRearHingeLoop(-5.2));
      return safeMerge(parts)!;
    }
    case 'gator_tail_2': {
      // bodyLen = 9.6 -> frontEdge = +4.8 (pin +7.4), backEdge = -4.8 (loop -7.4)
      const parts: THREE.BufferGeometry[] = [];
      const body = new THREE.BoxGeometry(10.6, 6.8, 9.6);
      body.translate(0, 3.4, 0);
      parts.push(body);
      parts.push(...makeGatorScuteRow(6.6, 0, 0, 0.9));
      parts.push(...makeFrontPinSocket(4.8, 3.4));
      parts.push(makeRearHingeLoop(-4.8));
      return safeMerge(parts)!;
    }
    case 'gator_tail_tip': {
      // bodyLen = 8.0 -> frontEdge = +4.0 (pin +6.6)
      const parts: THREE.BufferGeometry[] = [];
      const pad = new THREE.BoxGeometry(9.6, 5.2, 8.0);
      pad.translate(0, 2.6, 0);
      const tip = new THREE.ConeGeometry(4.4, 11, 6);
      tip.rotateX(-Math.PI / 2);
      tip.translate(0, 2.9, -4.5);
      parts.push(tip, pad);
      parts.push(...makeGatorScuteRow(5.0, 0.8, 0, 0.75));
      parts.push(...makeFrontPinSocket(4.0, 3.4));
      return safeMerge(parts)!;
    }
    case 'gator_leg': {
      // Cute splayed stubby alligator leg resting completely flat on Y=0
      const leg = new THREE.BoxGeometry(7.2, 4.2, 5.8);
      leg.translate(-2.4, 2.1, 0);
      const foot = new THREE.BoxGeometry(4.8, 3.0, 7.6);
      foot.translate(-6.4, 1.5, 1.2);
      const toe1 = new THREE.SphereGeometry(1.4, 10, 8);
      toe1.translate(-8.6, 1.4, -1.2);
      const toe2 = new THREE.SphereGeometry(1.4, 10, 8);
      toe2.translate(-9.0, 1.4, 1.4);
      const toe3 = new THREE.SphereGeometry(1.4, 10, 8);
      toe3.translate(-8.4, 1.4, 3.8);
      return safeMerge([leg, foot, toe1, toe2, toe3])!;
    }
    case 'snake_head': {
      // bodyLen = 12.0 -> backEdge = -6.0 (loop -8.6)
      const parts: THREE.BufferGeometry[] = [];
      const head = new THREE.BoxGeometry(11.5, 7.6, 12);
      head.translate(0, 3.8, 0);
      const snout = new THREE.CylinderGeometry(5.5, 5.8, 7.2, 16);
      snout.translate(0, 3.6, 5.2);
      const eyeL = new THREE.SphereGeometry(1.6, 14, 12);
      eyeL.translate(-4.2, 7.2, 2.5);
      const eyeR = new THREE.SphereGeometry(1.6, 14, 12);
      eyeR.translate(4.2, 7.2, 2.5);
      parts.push(head, snout, eyeL, eyeR, makeRearHingeLoop(-6.0));
      return safeMerge(parts)!;
    }
    case 'snake_seg': {
      // bodyLen = 9.6 -> frontEdge = +4.8 (pin +7.4), backEdge = -4.8 (loop -7.4)
      const parts: THREE.BufferGeometry[] = [];
      const body = new THREE.BoxGeometry(10.6, 7.2, 9.6);
      body.translate(0, 3.6, 0);
      const dome = new THREE.CylinderGeometry(4.6, 5.2, 2.2, 14);
      dome.translate(0, 7.8, 0);
      parts.push(body, dome, ...makeFrontPinSocket(4.8, 3.4), makeRearHingeLoop(-4.8));
      return safeMerge(parts)!;
    }
    case 'snake_tail': {
      // bodyLen = 8.0 -> frontEdge = +4.0 (pin +6.6)
      const parts: THREE.BufferGeometry[] = [];
      const body = new THREE.BoxGeometry(8.6, 5.8, 8.0);
      body.translate(0, 2.9, 0);
      const tip = new THREE.ConeGeometry(3.8, 10, 10);
      tip.rotateX(-Math.PI / 2);
      tip.translate(0, 2.6, -6.2);
      parts.push(body, tip, ...makeFrontPinSocket(4.0, 3.4));
      return safeMerge(parts)!;
    }
    case 'bead_heart': {
      const shapes = createStampShapes('heart', 11.5);
      const hole = new THREE.Path();
      hole.absarc(0, 0, 2.8, 0, Math.PI * 2, true);
      shapes[0].holes.push(hole);
      const g = new THREE.ExtrudeGeometry(shapes[0], { depth: 8, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return normalizeGeometry(g);
    }
    case 'bead_star': {
      const shape = createStarShape(12, 5.8, 5);
      const hole = new THREE.Path();
      hole.absarc(0, 0, 2.8, 0, Math.PI * 2, true);
      shape.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(shape, { depth: 8, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return normalizeGeometry(g);
    }
    case 'bead_round': {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, 10.5, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, 3.0, 0, Math.PI * 2, true);
      shape.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(shape, { depth: 9, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return normalizeGeometry(g);
    }
    case 'bead_hex': {
      const shape = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const x = Math.cos(a) * 11;
        const y = Math.sin(a) * 11;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
      }
      shape.closePath();
      const hole = new THREE.Path();
      hole.absarc(0, 0, 3.0, 0, Math.PI * 2, true);
      shape.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(shape, { depth: 9, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return normalizeGeometry(g);
    }
    case 'addon_crown': {
      const shapes = createStampShapes('crown', 8.5);
      const g = new THREE.ExtrudeGeometry(shapes[0], { depth: 6, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return normalizeGeometry(g);
    }
    case 'addon_tophat': {
      const brim = new THREE.CylinderGeometry(8.2, 8.2, 1.8, 22);
      brim.translate(0, 0.9, 0);
      const top = new THREE.CylinderGeometry(5.5, 5.2, 9.5, 22);
      top.translate(0, 6.2, 0);
      return safeMerge([brim, top])!;
    }
    case 'addon_wings': {
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, 0);
      wingShape.lineTo(14, 6);
      wingShape.lineTo(10, 1);
      wingShape.lineTo(12, -4);
      wingShape.lineTo(4, -5);
      wingShape.lineTo(0, 0);
      const wL = new THREE.ExtrudeGeometry(wingShape, { depth: 2.2, bevelEnabled: false });
      wL.rotateX(-Math.PI / 2);
      wL.translate(1.5, 0, 0);
      const wR = wL.clone();
      wR.scale(-1, 1, 1);
      return safeMerge([wL, wR])!;
    }
    case 'addon_spikes': {
      const parts: THREE.BufferGeometry[] = [];
      for (const z of [-6, 0, 6]) {
        const s = new THREE.ConeGeometry(2.6, 6.2, 6);
        s.translate(0, 3.1, z);
        parts.push(s);
      }
      const rail = new THREE.BoxGeometry(3.2, 1.8, 16);
      rail.translate(0, 0.9, 0);
      parts.push(rail);
      return safeMerge(parts)!;
    }
    case 'addon_bow': {
      const l = new THREE.ConeGeometry(4.2, 7.5, 4);
      l.rotateZ(Math.PI / 2);
      l.translate(-3.8, 3, 0);
      const r = new THREE.ConeGeometry(4.2, 7.5, 4);
      r.rotateZ(-Math.PI / 2);
      r.translate(3.8, 3, 0);
      const c = new THREE.SphereGeometry(2.4, 14, 12);
      c.translate(0, 3, 0);
      return safeMerge([l, r, c])!;
    }
    case 'addon_eyes': {
      const parts: THREE.BufferGeometry[] = [];
      for (const x of [-4.2, 4.2]) {
        const ball = new THREE.SphereGeometry(3.2, 16, 12);
        ball.translate(x, 3.2, 0);
        const pupil = new THREE.CylinderGeometry(1.4, 1.4, 1.6, 14);
        pupil.rotateX(Math.PI / 2);
        pupil.translate(x, 3.2, 2.7);
        parts.push(ball, pupil);
      }
      return safeMerge(parts)!;
    }
    case 'addon_horns': {
      const parts: THREE.BufferGeometry[] = [];
      for (const side of [-1, 1]) {
        const h = new THREE.ConeGeometry(2.6, 9, 10);
        h.rotateZ(side * -0.35);
        h.translate(side * 5.2, 4.2, 0);
        parts.push(h);
      }
      return safeMerge(parts)!;
    }
    case 'addon_charm': {
      const shape = createStarShape(7.5, 3.5, 5);
      const g = new THREE.ExtrudeGeometry(shape, { depth: 4, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return normalizeGeometry(g);
    }
    case 'car_chassis': {
      const main = new THREE.BoxGeometry(20, 8, 38);
      const bumperF = new THREE.BoxGeometry(22, 5, 4);
      bumperF.translate(0, -1.5, 19);
      const bumperB = new THREE.BoxGeometry(22, 5, 4);
      bumperB.translate(0, -1.5, -19);
      return safeMerge([main, bumperF, bumperB])!;
    }
    case 'car_cabin': {
      const s = new THREE.Shape();
      s.moveTo(-10, -4);
      s.lineTo(10, -4);
      s.lineTo(6, 5);
      s.lineTo(-6, 5);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 17, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4, bevelSegments: 2 });
      g.rotateY(Math.PI / 2);
      g.center();
      return normalizeGeometry(g);
    }
    case 'car_wheel': {
      const tire = new THREE.CylinderGeometry(5.5, 5.5, 4.2, 22);
      const hub = new THREE.CylinderGeometry(2.6, 2.6, 4.8, 16);
      return safeMerge([tire, hub])!;
    }
    case 'car_spoiler': {
      const wing = new THREE.BoxGeometry(22, 2.2, 7);
      wing.translate(0, 4, 0);
      const p1 = new THREE.BoxGeometry(2.4, 8, 3.2);
      p1.translate(-6, 0, 0);
      const p2 = new THREE.BoxGeometry(2.4, 8, 3.2);
      p2.translate(6, 0, 0);
      return safeMerge([wing, p1, p2])!;
    }
    case 'buddy_torso':
      return normalizeGeometry(new THREE.BoxGeometry(16, 18, 10));
    case 'buddy_head': {
      const head = new THREE.BoxGeometry(13, 12, 12);
      const eyeL = new THREE.CylinderGeometry(1.4, 1.4, 1.4, 14);
      eyeL.rotateX(Math.PI / 2);
      eyeL.translate(-3, 1.5, 6);
      const eyeR = new THREE.CylinderGeometry(1.4, 1.4, 1.4, 14);
      eyeR.rotateX(Math.PI / 2);
      eyeR.translate(3, 1.5, 6);
      const smile = new THREE.BoxGeometry(5, 1.3, 1.2);
      smile.translate(0, -2.5, 6);
      return safeMerge([head, eyeL, eyeR, smile])!;
    }
    case 'buddy_arm': {
      const arm = new THREE.BoxGeometry(5.5, 14, 5.5);
      const hand = new THREE.SphereGeometry(3.2, 14, 12);
      hand.translate(0, -7, 0);
      return safeMerge([arm, hand])!;
    }
    case 'buddy_leg': {
      const leg = new THREE.BoxGeometry(6.5, 11, 7.5);
      const foot = new THREE.BoxGeometry(7, 3.5, 10);
      foot.translate(0, -4.2, 1.8);
      return safeMerge([leg, foot])!;
    }
    case 'buddy_hat': {
      const brim = new THREE.CylinderGeometry(8.5, 8.5, 2, 22);
      brim.translate(0, -4, 0);
      const cone = new THREE.ConeGeometry(6.2, 12, 22);
      cone.translate(0, 2, 0);
      const pom = new THREE.SphereGeometry(2.2, 12, 10);
      pom.translate(0, 8.5, 0);
      return safeMerge([brim, cone, pom])!;
    }
    case 'rocket_body':
      return normalizeGeometry(new THREE.CylinderGeometry(9.5, 10.5, 40, 28));
    case 'rocket_nose': {
      const nose = new THREE.ConeGeometry(9.5, 18, 28);
      nose.translate(0, 9, 0);
      return normalizeGeometry(nose);
    }
    case 'rocket_fin': {
      const s = new THREE.Shape();
      s.moveTo(-2, -9);
      s.lineTo(9, -9);
      s.lineTo(-2, 9);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 2.6, bevelEnabled: false });
      g.rotateY(Math.PI / 2);
      g.translate(-1.3, 0, 0);
      return normalizeGeometry(g);
    }
    case 'rocket_window':
      return normalizeGeometry(new THREE.CylinderGeometry(4.2, 4.2, 2.2, 20));
  }
}

/**
 * Builds color-separated geometries for Sketch & Stamp creation resting flat on Y = 0.
 */
export function buildSketchColoredParts(sketch: SketchData): ColoredGeometryPart[] {
  const scale = sketch.physicalWidth / sketch.canvasSize;
  const baseW = sketch.physicalWidth;
  const baseD = sketch.physicalWidth;
  const baseH = sketch.baseHeight;
  const artH = sketch.artHeight;

  const byColor = new Map<string, THREE.BufferGeometry[]>();
  const pushPart = (color: string, geo: THREE.BufferGeometry) => {
    const key = color.toUpperCase();
    const list = byColor.get(key) ?? [];
    list.push(geo);
    byColor.set(key, list);
  };

  // Base plate resting on Y = 0 (5 shapes!)
  const hw = baseW / 2;
  const hd = baseD / 2;
  const baseShapeKind = sketch.baseShape ?? 'square';
  let plateShape: THREE.Shape;
  if (baseShapeKind === 'heart') {
    plateShape = createStampShapes('heart', hw * 1.02)[0];
  } else if (baseShapeKind === 'pill') {
    const phd = hd * 0.62;
    const pr = phd;
    plateShape = new THREE.Shape();
    plateShape.moveTo(-hw + pr, -phd);
    plateShape.lineTo(hw - pr, -phd);
    plateShape.absarc(hw - pr, 0, pr, -Math.PI / 2, Math.PI / 2, false);
    plateShape.lineTo(-hw + pr, phd);
    plateShape.absarc(-hw + pr, 0, pr, Math.PI / 2, Math.PI * 1.5, false);
  } else if (baseShapeKind === 'tag') {
    const chamfer = Math.min(10, hw * 0.36);
    plateShape = new THREE.Shape();
    plateShape.moveTo(-hw + chamfer, -hd);
    plateShape.lineTo(hw - chamfer, -hd);
    plateShape.lineTo(hw, -hd + chamfer);
    plateShape.lineTo(hw, hd - chamfer);
    plateShape.lineTo(hw - chamfer, hd);
    plateShape.lineTo(-hw + chamfer, hd);
    plateShape.lineTo(-hw, hd - chamfer);
    plateShape.lineTo(-hw, -hd + chamfer);
    plateShape.closePath();
  } else if (baseShapeKind === 'cloud') {
    plateShape = new THREE.Shape();
    plateShape.absarc(-hw * 0.42, 0, hd * 0.56, Math.PI * 0.5, Math.PI * 1.5, false);
    plateShape.absarc(0, -hd * 0.2, hd * 0.68, Math.PI, 0, false);
    plateShape.absarc(hw * 0.42, 0, hd * 0.56, -Math.PI * 0.5, Math.PI * 0.5, false);
    plateShape.absarc(0, hd * 0.2, hd * 0.68, 0, Math.PI, false);
    plateShape.closePath();
  } else {
    const r = Math.min(8, baseW * 0.16);
    plateShape = new THREE.Shape();
    plateShape.moveTo(-hw + r, -hd);
    plateShape.lineTo(hw - r, -hd);
    plateShape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    plateShape.lineTo(hw, hd - r);
    plateShape.quadraticCurveTo(hw, hd, hw - r, hd);
    plateShape.lineTo(-hw + r, hd);
    plateShape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    plateShape.lineTo(-hw, -hd + r);
    plateShape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  }

  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: baseH,
    bevelEnabled: false,
  });
  plateGeo.rotateX(-Math.PI / 2);
  pushPart(sketch.baseColor, plateGeo);

  // Optional Keychain Loop at top edge (-Z) or left edge (-X)
  if (sketch.hasKeychainLoop) {
    const outerR = Math.max(5, Math.min(9, sketch.loopSizeMm ?? 6.5));
    const innerR = outerR * 0.49;
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const holePath = new THREE.Path();
    holePath.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    ringShape.holes.push(holePath);
    const ringGeo = new THREE.ExtrudeGeometry(ringShape, {
      depth: baseH,
      bevelEnabled: false,
    });
    ringGeo.rotateX(-Math.PI / 2);
    if ((sketch.loopPosition ?? 'top') === 'left') {
      ringGeo.translate(-hw - outerR * 0.45, 0, 0);
    } else {
      ringGeo.translate(0, 0, -hd - outerR * 0.45);
    }
    pushPart(sketch.baseColor, ringGeo);
  }

  // Raised stamps
  for (const st of sketch.stamps) {
    const wx = (st.x - sketch.canvasSize / 2) * scale;
    const wz = (st.y - sketch.canvasSize / 2) * scale;
    const rad = (st.size / 2) * scale;
    const shapes = createStampShapes(st.type, rad);
    for (const sh of shapes) {
      const geo = new THREE.ExtrudeGeometry(sh, {
        depth: artH,
        bevelEnabled: false,
      });
      geo.rotateX(-Math.PI / 2);
      // Mirror Z fix: rotateX(-PI/2) maps +Y shape -> -Z, which puts top of heart/crown toward top (-Z)
      geo.translate(wx, baseH - 0.1, wz);
      pushPart(st.color, geo);
    }
  }

  // Raised freehand strokes (skip eraser strokes visually by simply omitting them from 3D raised extrusion)
  for (const stroke of sketch.strokes) {
    if (stroke.isEraser || stroke.points.length < 2) continue;
    const tubeR = Math.max(0.8, (stroke.width * 0.5) * scale);
    for (let i = 0; i < stroke.points.length - 1; i++) {
      const p1 = stroke.points[i];
      const p2 = stroke.points[i + 1];
      const x1 = (p1.x - sketch.canvasSize / 2) * scale;
      const z1 = (p1.y - sketch.canvasSize / 2) * scale;
      const x2 = (p2.x - sketch.canvasSize / 2) * scale;
      const z2 = (p2.y - sketch.canvasSize / 2) * scale;
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.sqrt(dx * dx + dz * dz);
      if (len > 0.05) {
        const seg = new THREE.BoxGeometry(len, artH, tubeR * 2);
        const angle = -Math.atan2(dz, dx);
        seg.rotateY(angle);
        seg.translate((x1 + x2) / 2, baseH + artH / 2 - 0.1, (z1 + z2) / 2);
        pushPart(stroke.color, seg);
      }
      const cap = new THREE.CylinderGeometry(tubeR, tubeR, artH, 10);
      cap.translate(x2, baseH + artH / 2 - 0.1, z2);
      pushPart(stroke.color, cap);
    }
  }

  // Raised name/text near bottom
  if (sketch.text.trim().length > 0) {
    const textGeo = createBlockTextGeometry(
      sketch.text.trim(),
      Math.min(baseW * 0.82, sketch.text.trim().length * 7.5),
      artH
    );
    textGeo.translate(0, baseH - 0.1, hd * 0.52);
    pushPart(sketch.textColor, textGeo);
  }

  const parts: ColoredGeometryPart[] = [];
  for (const [color, geos] of byColor.entries()) {
    const merged = safeMerge(geos);
    if (merged) {
      parts.push({ geometry: merged, color });
    }
  }
  return parts;
}

/**
 * Evaluates a real CSG boolean group using `three-bvh-csg`.
 */
export function buildCsgGroupGeometry(group: CsgGroupObject): THREE.BufferGeometry {
  const evaluator = new Evaluator();
  evaluator.useGroups = false;

  const solids = group.children.filter((c) => !c.isHole);
  const holes = group.children.filter((c) => c.isHole);
  const ordered = [...solids, ...holes];

  if (ordered.length === 0) {
    return normalizeGeometry(new THREE.BoxGeometry(10, 10, 10));
  }

  const makeBrush = (child: SceneObject): Brush | null => {
    let geo: THREE.BufferGeometry | null = null;
    if (child.kind === 'primitive') {
      geo = buildPrimitiveGeometry(child.primitiveType, child.text, child.bevelMm);
    } else if (child.kind === 'csg_group') {
      geo = buildCsgGroupGeometry(child);
    } else if (child.kind === 'voxel') {
      geo = buildVoxelGeometry(child.voxelKind, child.voxelSize);
    } else if (child.kind === 'toy_part') {
      geo = buildToyPartGeometry(child.partKind);
    }
    if (!geo) return null;

    // Ensure UV attribute exists for three-bvh-csg
    if (!geo.getAttribute('uv')) {
      const count = geo.getAttribute('position').count;
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }

    const brush = new Brush(geo);
    brush.position.set(...child.position);
    brush.rotation.set(...child.rotation);
    brush.scale.set(...child.scale);
    brush.updateMatrixWorld(true);
    return brush;
  };

  try {
    let acc: Brush | null = makeBrush(ordered[0]);
    if (!acc) return normalizeGeometry(new THREE.BoxGeometry(10, 10, 10));

    for (let i = 1; i < ordered.length; i++) {
      const child = ordered[i];
      const next = makeBrush(child);
      if (!next) continue;
      const op = child.isHole ? SUBTRACTION : ADDITION;
      const res: Brush = evaluator.evaluate(acc, next, op);
      acc = res;
    }

    const out = normalizeGeometry(acc.geometry);
    out.computeVertexNormals();
    return out;
  } catch (err) {
    console.warn('CSG fallback merge due to error:', err);
    const fallback: THREE.BufferGeometry[] = [];
    for (const ch of solids) {
      if (ch.kind === 'primitive') {
        const g = buildPrimitiveGeometry(ch.primitiveType, ch.text, ch.bevelMm);
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(...ch.position),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(...ch.rotation)),
          new THREE.Vector3(...ch.scale)
        );
        g.applyMatrix4(m);
        fallback.push(g);
      }
    }
    return safeMerge(fallback) ?? normalizeGeometry(new THREE.BoxGeometry(10, 10, 10));
  }
}

/**
 * Produces world-space colored geometries for any SceneObject (used by export pipeline & bounds check).
 */
export function buildWorldColoredParts(obj: SceneObject): ColoredGeometryPart[] {
  if (obj.visible === false || obj.isHole) return [];

  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(...obj.position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...obj.rotation)),
    new THREE.Vector3(...obj.scale)
  );

  if (obj.kind === 'sketch') {
    const parts = buildSketchColoredParts(obj.sketch);
    return parts.map((p) => {
      const g = p.geometry.clone();
      g.applyMatrix4(matrix);
      return { geometry: g, color: p.color };
    });
  }

  if (obj.kind === 'bead') {
    const parts = buildBeadColoredParts(obj.bead);
    return parts.map((p) => {
      const g = p.geometry.clone();
      g.applyMatrix4(matrix);
      return { geometry: g, color: p.color };
    });
  }

  if (obj.kind === 'pal') {
    const parts = buildPalColoredParts(obj.pal);
    return parts.map((p) => {
      const g = p.geometry.clone();
      g.applyMatrix4(matrix);
      return { geometry: g, color: p.color };
    });
  }

  if (obj.kind === 'animal') {
    const parts = buildAnimalColoredParts(obj.animal);
    return parts.map((p) => {
      const g = p.geometry.clone();
      g.applyMatrix4(matrix);
      return { geometry: g, color: p.color };
    });
  }

  if (obj.kind === 'flexi') {
    const parts = buildFlexiColoredParts(obj.flexi, false);
    return parts.map((p) => {
      const g = p.geometry.clone();
      g.applyMatrix4(matrix);
      return { geometry: g, color: p.color };
    });
  }

  let localGeo: THREE.BufferGeometry;
  if (obj.kind === 'primitive') {
    localGeo = buildPrimitiveGeometry(obj.primitiveType, obj.text, obj.bevelMm);
  } else if (obj.kind === 'imported') {
    const cached = getImportedGeometry(obj.meshId);
    if (!cached) return [];
    localGeo = cached.clone();
  } else if (obj.kind === 'voxel') {
    localGeo = buildVoxelGeometry(obj.voxelKind, obj.voxelSize);
  } else if (obj.kind === 'toy_part') {
    localGeo = buildToyPartGeometry(obj.partKind);
  } else {
    localGeo = buildCsgGroupGeometry(obj);
  }
  localGeo.applyMatrix4(matrix);
  return [{ geometry: localGeo, color: obj.color.toUpperCase() }];
}
