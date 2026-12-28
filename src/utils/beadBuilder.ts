import * as THREE from 'three';
import { Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
import { BeadConfig, BeadItem, BeadShape } from '../types/scene';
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
 * Resolves the active list of beads — either the custom multi-bead items[] tray
 * or derived from quick word fill for backward compatibility.
 */
export function resolveBeadItems(bead: BeadConfig): BeadItem[] {
  if (bead.items && bead.items.length > 0) {
    return bead.items;
  }
  const chars = (
    bead.faceStyle === 'stamp'
      ? bead.word.trim()
        ? bead.word.trim().slice(0, 6)
        : '1'
      : (bead.word.trim() || 'A').toUpperCase()
  )
    .slice(0, 12)
    .split('');
  return chars.map((ch, i) => ({
    id: `auto_${i}`,
    kind: bead.faceStyle === 'stamp' ? 'stamp' : 'letter',
    char: ch,
    stamp: bead.stamp,
  }));
}

/**
 * Generates flat-bottom, zero-support parametric printable bead set arranged neatly on Y = 0.
 * v2 supports:
 * - Mixed multi-item bead sets (Letters + Stamps + Blank Spacers with per-bead shape & color)
 * - 5 crisp font styles (rounded, bubble, block, bold, pixel) with zero stair-stepped diagonals
 * - Resizable artScale (0.5–1.3) & adjustable reliefMm (0.6–3.0mm)
 * - Cord hole mode: 'pendant' (top vertical) vs 'bracelet' (horizontal side-to-side pass-through!)
 * - Adjustable bed spacingMm (2–10mm)
 */
export function buildBeadColoredParts(bead: BeadConfig): ColoredGeometryPart[] {
  const items = resolveBeadItems(bead);
  const count = items.length;
  const cols = Math.min(4, Math.max(1, count));
  const rows = Math.ceil(count / cols);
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

  for (let i = 0; i < count; i++) {
    const item = items[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? count - row * cols : cols;
    const cx = (col - (inRow - 1) / 2) * gap;
    const cz = (row - (rows - 1) / 2) * gap;

    const beadShape = item.shape ?? bead.shape;
    const beadColor = pickBeadColor(bead, i, item.color);
    const accentColor = item.accentColor ?? bead.accentColor;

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
      // Real CSG recessed letter pocket on top face!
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
      // Raised embossed letter (+reliefMm) — crisp smooth vector font!
      bodyGeo.translate(cx, 0, cz);
      push(beadColor, bodyGeo);
      const letterGeo = buildGlyph(item.char ?? 'A', reliefMm);
      letterGeo.translate(cx, depth - 0.1, cz + artZ);
      push(accentColor, letterGeo);
    }
  }

  const parts: ColoredGeometryPart[] = [];
  for (const [color, geos] of byColor.entries()) {
    const merged = safeMerge(geos);
    if (merged) parts.push({ geometry: merged, color });
  }
  return parts;
}
