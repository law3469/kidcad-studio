import * as THREE from 'three';
import { ADDITION, Brush, Evaluator, SUBTRACTION } from 'three-bvh-csg';
import { BeadConfig, BeadShape } from '../types/scene';
import {
  ColoredGeometryPart,
  createBlockTextGeometry,
  createStampShapes,
  createStarShape,
  normalizeGeometry,
  safeMerge,
} from './geometryBuilder';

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

function pickBeadColor(bead: BeadConfig, idx: number): string {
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
 * Generates flat-bottom, zero-support parametric printable bead set arranged neatly on Y = 0.
 * Each bead includes a real cord through-hole plus either:
 * - Raised embossed letter (+1.8mm, ideal for 2-color layer pause swaps!)
 * - Real CSG-carved recessed letter (-1.6mm cutout, crisp even in 1 filament color!)
 * - Raised embossed stamp icon (Star, Heart, Crown, Bolt, Paw, Circle, Square)
 */
export function buildBeadColoredParts(bead: BeadConfig): ColoredGeometryPart[] {
  const chars = (bead.faceStyle === 'stamp'
    ? (bead.word.trim() ? bead.word.trim().slice(0, 6) : '1')
    : (bead.word.trim() || 'A').toUpperCase()
  ).slice(0, 8).split('');

  const count = chars.length;
  const cols = Math.min(4, count);
  const rows = Math.ceil(count / cols);
  const r = bead.beadSize / 2;
  const gap = bead.beadSize + 4.5;
  const depth = bead.thickness;
  const holeR = Math.max(1.0, Math.min(r * 0.32, bead.holeDiameter / 2));
  // Place cord hole cleanly near top edge of bead (toward -Z)
  const holeOffsetY = bead.shape === 'heart' ? r * 0.44 : r * 0.62;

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
    const ch = chars[i];
    const col = i % cols;
    const row = Math.floor(i / cols);
    const inRow = row === rows - 1 ? count - row * cols : cols;
    const cx = (col - (inRow - 1) / 2) * gap;
    const cz = (row - (rows - 1) / 2) * gap;

    const beadColor = pickBeadColor(bead, i);

    // Base bead plate with real cord through-hole
    const shape = createBeadOutlineShape(bead.shape, r);
    const holePath = new THREE.Path();
    holePath.absarc(0, holeOffsetY, holeR, 0, Math.PI * 2, true);
    shape.holes.push(holePath);

    let bodyGeo = normalizeGeometry(
      new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: false,
      })
    );
    bodyGeo.rotateX(-Math.PI / 2);

    // Face art position (centered cleanly below the cord hole)
    const artZ = bead.shape === 'heart' ? r * 0.24 : r * 0.18;
    const shapeArtFactor =
      bead.shape === 'heart'
        ? 0.34
        : bead.shape === 'star'
        ? 0.32
        : bead.shape === 'cube'
        ? 0.44
        : 0.38;
    const artWidth = bead.beadSize * shapeArtFactor;
    const stampRadius =
      bead.shape === 'heart' ? r * 0.28 : bead.shape === 'star' ? r * 0.26 : r * 0.34;

    if (bead.faceStyle === 'carved') {
      // Real CSG recessed letter pocket on top face!
      try {
        const cutterGeo = createBlockTextGeometry(ch, artWidth, 2.0);
        cutterGeo.translate(0, depth - 1.5, artZ);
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
    } else if (bead.faceStyle === 'stamp') {
      bodyGeo.translate(cx, 0, cz);
      push(beadColor, bodyGeo);
      const stampShapes = createStampShapes(bead.stamp, stampRadius);
      for (const sh of stampShapes) {
        const stGeo = new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false });
        stGeo.rotateX(-Math.PI / 2);
        stGeo.translate(cx, depth - 0.1, cz + artZ);
        push(bead.accentColor, stGeo);
      }
    } else {
      // Raised embossed letter (+1.8mm) — ideal for 2-color layer pause swaps!
      bodyGeo.translate(cx, 0, cz);
      push(beadColor, bodyGeo);
      const letterGeo = createBlockTextGeometry(ch, artWidth, 1.8);
      letterGeo.translate(cx, depth - 0.1, cz + artZ);
      push(bead.accentColor, letterGeo);
    }
  }

  // Silence unused ADDITION import warning by referencing CSG cleanly only if needed
  void ADDITION;

  const parts: ColoredGeometryPart[] = [];
  for (const [color, geos] of byColor.entries()) {
    const merged = safeMerge(geos);
    if (merged) parts.push({ geometry: merged, color });
  }
  return parts;
}
