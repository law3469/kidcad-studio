import * as THREE from 'three';
import { Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
import { BeadConfig, BeadItem, BeadShape, StampType } from '../types/scene';
import {
  ColoredGeometryPart,
  createBlockTextGeometry,
  createStampShapes,
  createStarShape,
  normalizeGeometry,
  safeMerge,
} from './geometryBuilder';
import { buildVectorGlyphGeometry } from './vectorText';

const RAINBOW_HEXES = [
  '#E63946',
  '#F77F00',
  '#FCBF49',
  '#2A9D8F',
  '#2B7DE9',
  '#7B2CBF',
];

const STAMP_SYMBOL_MAP: Record<string, StampType> = {
  '★': 'star',
  '⭐': 'star',
  '♥': 'heart',
  '❤': 'heart',
  '👑': 'crown',
  '⚡': 'bolt',
  '🐾': 'paw',
  '●': 'circle',
  '◆': 'square',
};

function createBeadOutlineShape(shape: BeadShape, radius: number): THREE.Shape {
  switch (shape) {
    case 'round': {
      const s = new THREE.Shape();
      s.absarc(0, 0, radius, 0, Math.PI * 2, false);
      return s;
    }
    case 'cube': {
      const r = radius * 0.92;
      const c = r * 0.28;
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
      return s;
    }
    case 'hex': {
      const s = new THREE.Shape();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const x = Math.cos(a) * radius * 1.02;
        const y = Math.sin(a) * radius * 1.02;
        if (i === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      }
      s.closePath();
      return s;
    }
    case 'star':
      return createStarShape(radius * 1.12, radius * 0.62, 5);
    case 'heart':
      return createStampShapes('heart', radius * 1.05)[0];
  }
}

function pickBeadColor(bead: BeadConfig, idx: number, override?: string): string {
  if (override) return override;
  if (bead.pattern === 'rainbow') {
    return RAINBOW_HEXES[idx % RAINBOW_HEXES.length];
  }
  if (bead.pattern === 'alternating') {
    return idx % 2 === 0 ? bead.primaryColor : bead.secondaryColor;
  }
  return bead.primaryColor;
}

function ensureUv(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!geo.getAttribute('uv')) {
    const count = geo.getAttribute('position').count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  return geo;
}

/**
 * Splits a text line into individual bead items, safely recognizing multi-byte emoji symbols
 * (e.g. '★', '♥', '◯' spacer, '👑', '⚡', '🐾') alongside regular letters/digits.
 */
function parseLineToItems(line: string, rowIdx: number, defaultStamp: StampType): BeadItem[] {
  const chars = Array.from(line.trim()).slice(0, 8);
  return chars
    .filter((ch) => ch !== ' ')
    .map((ch, i) => {
      if (ch === '◯' || ch === '○') {
        return { id: `l${rowIdx}_${i}`, kind: 'blank' };
      }
      const mappedStamp = STAMP_SYMBOL_MAP[ch];
      if (mappedStamp) {
        return { id: `l${rowIdx}_${i}`, kind: 'stamp', stamp: mappedStamp };
      }
      return {
        id: `l${rowIdx}_${i}`,
        kind: 'letter',
        char: ch.toUpperCase(),
        stamp: defaultStamp,
      };
    });
}

/**
 * Resolves the 1–3 centered rows of beads for the build plate.
 * Priority: bead.lines (1–3 lines) -> bead.items[] -> bead.word fallback.
 */
export function resolveBeadRows(bead: BeadConfig): BeadItem[][] {
  if (bead.lines && bead.lines.length > 0) {
    const parsed = bead.lines
      .slice(0, 3)
      .map((line, rIdx) => parseLineToItems(line, rIdx, bead.stamp))
      .filter((row) => row.length > 0);
    if (parsed.length > 0) return parsed;
  }

  if (bead.items && bead.items.length > 0) {
    const rows: BeadItem[][] = [];
    for (let i = 0; i < bead.items.length; i += 4) {
      rows.push(bead.items.slice(i, i + 4));
    }
    return rows;
  }

  const fallback = parseLineToItems(bead.word || 'ZOEY', 0, bead.stamp);
  if (fallback.length === 0) {
    return [[{ id: 'auto_0', kind: 'letter', char: 'A', stamp: bead.stamp }]];
  }
  const rows: BeadItem[][] = [];
  for (let i = 0; i < fallback.length; i += 4) {
    rows.push(fallback.slice(i, i + 4));
  }
  return rows;
}

/**
 * Flattened list helper for legacy callers and count badges.
 */
export function resolveBeadItems(bead: BeadConfig): BeadItem[] {
  return resolveBeadRows(bead).flat();
}

/**
 * Generates flat-bottom, zero-support parametric printable bead set arranged neatly on Y = 0.
 * Supports 1–3 independent rows of text/stamps/spacers, 5 smooth vector fonts, resizable artScale,
 * adjustable reliefMm, pendant vs bracelet pass-through holes, and bed spacingMm.
 */
export function buildBeadColoredParts(bead: BeadConfig): ColoredGeometryPart[] {
  const rowsData = resolveBeadRows(bead);
  const numRows = rowsData.length;
  const r = bead.beadSize / 2;
  const spacing = Math.max(2, Math.min(12, bead.spacingMm ?? 4.5));
  const gap = bead.beadSize + spacing;
  const depth = bead.thickness;
  const holeMode = bead.holeMode ?? 'pendant';
  const fontStyle = bead.fontStyle ?? 'rounded';
  const artScale = Math.max(0.5, Math.min(1.3, bead.artScale ?? 1.0));
  const reliefMm = Math.max(0.6, Math.min(3.0, bead.reliefMm ?? 1.8));
  const holeR = Math.max(
    1.0,
    Math.min(holeMode === 'bracelet' ? depth * 0.34 : r * 0.32, bead.holeDiameter / 2)
  );

  const byColor = new Map<string, THREE.BufferGeometry[]>();
  const push = (color: string, geo: THREE.BufferGeometry) => {
    const k = color.toUpperCase();
    const arr = byColor.get(k) ?? [];
    arr.push(geo);
    byColor.set(k, arr);
  };

  const evaluator = new Evaluator();
  evaluator.useGroups = false;

  let globalIdx = 0;

  for (let row = 0; row < numRows; row++) {
    const rowItems = rowsData[row];
    const inRow = rowItems.length;
    const cz = (row - (numRows - 1) / 2) * gap;

    for (let col = 0; col < inRow; col++) {
      const item = rowItems[col];
      const cx = (col - (inRow - 1) / 2) * gap;

      const beadShape = item.shape ?? bead.shape;
      const beadColor = pickBeadColor(bead, globalIdx, item.color);
      const accentColor = item.accentColor ?? bead.accentColor;
      globalIdx++;

      // Base bead plate
      const shape = createBeadOutlineShape(beadShape, r);
      const holeOffsetY = beadShape === 'heart' ? r * 0.44 : r * 0.62;
      if (holeMode === 'pendant') {
        const holePath = new THREE.Path();
        holePath.absarc(0, holeOffsetY, holeR, 0, Math.PI * 2, true);
        shape.holes.push(holePath);
      }

      let bodyGeo = normalizeGeometry(
        new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: false,
        })
      );
      bodyGeo.rotateX(-Math.PI / 2);

      // Side-to-side horizontal pass-through hole for real friendship bracelets!
      if (holeMode === 'bracelet') {
        try {
          const cyl = new THREE.CylinderGeometry(holeR, holeR, bead.beadSize * 1.5, 16);
          cyl.rotateZ(Math.PI / 2);
          cyl.translate(0, depth / 2, 0);
          const bodyBrush = new Brush(ensureUv(bodyGeo));
          bodyBrush.updateMatrixWorld(true);
          const holeBrush = new Brush(ensureUv(cyl));
          holeBrush.updateMatrixWorld(true);
          const drilled = evaluator.evaluate(bodyBrush, holeBrush, SUBTRACTION);
          bodyGeo.dispose();
          cyl.dispose();
          bodyGeo = normalizeGeometry(drilled.geometry);
        } catch {
          // leave bead solid if CSG fails
        }
      }

      // Center face art directly on the bead when hole is side-to-side, or slightly lower for pendant hole
      const artZ = holeMode === 'bracelet' ? 0 : beadShape === 'heart' ? r * 0.24 : r * 0.18;
      const baseArtFactor =
        beadShape === 'heart'
          ? 0.36
          : beadShape === 'star'
          ? 0.34
          : beadShape === 'cube'
          ? 0.48
          : 0.42;
      const artSize = bead.beadSize * baseArtFactor * artScale;
      const stampRadius =
        (beadShape === 'heart' ? r * 0.3 : beadShape === 'star' ? r * 0.28 : r * 0.36) * artScale;

      if (item.kind === 'blank') {
        bodyGeo.translate(cx, 0, cz);
        push(beadColor, bodyGeo);
        continue;
      }

      const buildGlyph = (ch: string, hDepth: number) =>
        fontStyle === 'pixel'
          ? createBlockTextGeometry(ch, artSize, hDepth)
          : buildVectorGlyphGeometry(ch, artSize, hDepth, fontStyle);

      if (item.kind === 'stamp') {
        bodyGeo.translate(cx, 0, cz);
        push(beadColor, bodyGeo);
        const stampShapes = createStampShapes(item.stamp ?? bead.stamp, stampRadius);
        for (const sh of stampShapes) {
          const stGeo = new THREE.ExtrudeGeometry(sh, { depth: reliefMm, bevelEnabled: false });
          stGeo.rotateX(-Math.PI / 2);
          stGeo.translate(cx, depth - 0.1, cz + artZ);
          push(accentColor, stGeo);
        }
      } else if (bead.faceStyle === 'carved') {
        try {
          const carveDepth = Math.min(depth - 1.5, Math.max(0.6, reliefMm));
          const cutterGeo = buildGlyph(item.char ?? 'A', carveDepth + 0.6);
          cutterGeo.translate(0, depth - carveDepth, artZ);
          const bodyBrush = new Brush(ensureUv(bodyGeo));
          bodyBrush.updateMatrixWorld(true);
          const cutBrush = new Brush(ensureUv(cutterGeo));
          cutBrush.updateMatrixWorld(true);
          const carved = evaluator.evaluate(bodyBrush, cutBrush, SUBTRACTION);
          bodyGeo.dispose();
          cutterGeo.dispose();
          bodyGeo = normalizeGeometry(carved.geometry);
        } catch {
          // fallback cleanly to intact bead body
        }
        bodyGeo.translate(cx, 0, cz);
        push(beadColor, bodyGeo);
      } else {
        bodyGeo.translate(cx, 0, cz);
        push(beadColor, bodyGeo);
        const letterGeo = buildGlyph(item.char ?? 'A', reliefMm);
        letterGeo.translate(cx, depth - 0.1, cz + artZ);
        push(accentColor, letterGeo);
      }
    }
  }

  const parts: ColoredGeometryPart[] = [];
  for (const [color, geos] of byColor.entries()) {
    const merged = safeMerge(geos);
    if (merged) parts.push({ geometry: merged, color });
  }
  return parts;
}
