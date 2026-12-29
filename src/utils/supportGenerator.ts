import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BedPreset, SceneObject } from '../types/scene';
import { buildWorldColoredParts } from './geometryBuilder';

export interface SupportPillarPoint {
  id: string;
  x: number;
  y: number; // underside target height in mm (Y-up)
  z: number;
  radius?: number;
  isManual?: boolean;
}

const OVERHANG_COS_45 = -0.7071;
const BREAKAWAY_GAP_MM = 0.25;
const MAX_AUTO_PILLARS = 48;

function norm(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const keep = new Set(['position', 'normal']);
  for (const key of Object.keys(g.attributes)) {
    if (!keep.has(key)) g.deleteAttribute(key);
  }
  return g;
}

/**
 * Generates a single breakaway support pillar resting flush on Y = 0
 * and stopping 0.25 mm below targetY so it snaps off cleanly after printing.
 */
function buildSinglePillar(
  x: number,
  targetY: number,
  z: number,
  shaftR = 1.35
): THREE.BufferGeometry | null {
  const topY = targetY - BREAKAWAY_GAP_MM;
  if (topY < 1.0) return null;

  const parts: THREE.BufferGeometry[] = [];
  const footH = Math.min(0.8, topY * 0.3);
  const tipH = Math.min(1.8, Math.max(0.5, topY * 0.28));
  const shaftH = Math.max(0.2, topY - footH - tipH);

  // Wide flat foot pad for bed adhesion
  const foot = new THREE.CylinderGeometry(shaftR * 1.45, shaftR * 1.85, footH, 12);
  foot.translate(x, footH / 2, z);
  parts.push(norm(foot));

  // Main printable shaft
  if (topY > footH + tipH + 0.1) {
    const shaft = new THREE.CylinderGeometry(shaftR, shaftR, shaftH, 10);
    shaft.translate(x, footH + shaftH / 2, z);
    parts.push(norm(shaft));
  }

  // Tapered breakaway contact cone
  const tipBaseY = Math.max(footH, topY - tipH);
  const actualTipH = Math.max(0.3, topY - tipBaseY);
  const tip = new THREE.CylinderGeometry(0.55, shaftR, actualTipH, 10);
  tip.translate(x, tipBaseY + actualTipH / 2, z);
  parts.push(norm(tip));

  if (parts.length === 1) return parts[0];
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? null;
}

/**
 * Automatically finds overhanging zones (> 45°) and spaces sturdy breakaway pillar
 * support points across an XZ grid.
 */
export function generateAutoSupportPoints(
  objects: SceneObject[],
  bed: BedPreset
): SupportPillarPoint[] {
  const parts = objects.flatMap((o) => buildWorldColoredParts(o));
  if (parts.length === 0) return [];

  const isToybox = bed.id === 'toybox_alpha' || bed.id === 'toybox_luna';
  const cellSize = isToybox ? 6.5 : 8.5;

  // Map XZ cell -> accumulated centroid X/Z and lowest overhang ceiling Y
  const cells = new Map<
    string,
    { sumX: number; sumZ: number; minY: number; count: number; area: number }
  >();

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (const part of parts) {
    const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    const pos = geo.getAttribute('position');
    if (pos) {
      for (let i = 0; i + 2 < pos.count; i += 3) {
        a.set(pos.getX(i), pos.getY(i), pos.getZ(i));
        b.set(pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1));
        c.set(pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));

        ab.subVectors(b, a);
        ac.subVectors(c, a);
        cross.crossVectors(ab, ac);
        const twiceArea = cross.length();
        if (twiceArea < 1e-4) continue;

        const ny = cross.y / twiceArea;
        const cy = (a.y + b.y + c.y) / 3;
        if (cy < 1.8 || ny >= OVERHANG_COS_45) continue;

        const cx = (a.x + b.x + c.x) / 3;
        const cz = (a.z + b.z + c.z) / 3;
        const key = `${Math.round(cx / cellSize)},${Math.round(cz / cellSize)}`;
        const existing = cells.get(key);
        const area = twiceArea * 0.5;
        if (existing) {
          existing.sumX += cx;
          existing.sumZ += cz;
          existing.minY = Math.min(existing.minY, cy);
          existing.count++;
          existing.area += area;
        } else {
          cells.set(key, { sumX: cx, sumZ: cz, minY: cy, count: 1, area });
        }
      }
    }
    if (geo !== part.geometry) geo.dispose();
    part.geometry.dispose();
  }

  return Array.from(cells.entries())
    .filter(([, cell]) => cell.area >= 3.5) // skip microscopic slivers
    .sort(([, u], [, v]) => v.area - u.area)
    .slice(0, MAX_AUTO_PILLARS)
    .map(([key, cell]) => ({
      id: `auto_${key}`,
      x: Number((cell.sumX / cell.count).toFixed(2)),
      y: Number(cell.minY.toFixed(2)),
      z: Number((cell.sumZ / cell.count).toFixed(2)),
      radius: isToybox ? 1.25 : 1.45,
      isManual: false,
    }));
}

export type SupportStyle = 'pillar' | 'tree';

/**
 * Generates a single organic Tree/Branch support curving outward from a sturdy
 * bed-anchored trunk (kept within ~35–40° lean so the branch itself prints cleanly!)
 * up to a tapered breakaway tip 0.25 mm below targetY.
 */
function buildTreeBranch(
  x: number,
  targetY: number,
  z: number,
  shaftR = 1.35
): THREE.BufferGeometry | null {
  const topY = targetY - BREAKAWAY_GAP_MM;
  if (topY < 1.2) return null;

  // Radial direction away from center (0, 0) so trunks anchor outside model footprint
  const dist = Math.hypot(x, z);
  const dx = dist > 0.5 ? x / dist : 1;
  const dz = dist > 0.5 ? z / dist : 0;

  // Keep lean angle safely <= ~36° so the tree branch prints support-free
  const lean = Math.min(7.5, Math.max(1.2, topY * 0.52));
  const baseX = x + dx * lean;
  const baseZ = z + dz * lean;

  const parts: THREE.BufferGeometry[] = [];
  const footH = Math.min(0.9, topY * 0.25);
  const foot = new THREE.CylinderGeometry(shaftR * 1.5, shaftR * 2.1, footH, 12);
  foot.translate(baseX, footH / 2, baseZ);
  parts.push(norm(foot));

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(baseX, footH * 0.6, baseZ),
    new THREE.Vector3(baseX - dx * (lean * 0.28), topY * 0.45, baseZ - dz * (lean * 0.28)),
    new THREE.Vector3(x + dx * (lean * 0.14), topY * 0.82, z + dz * (lean * 0.14)),
    new THREE.Vector3(x, Math.max(footH + 0.2, topY - 0.55), z),
  ]);
  const branch = new THREE.TubeGeometry(curve, 12, Math.max(0.9, shaftR * 0.88), 10, false);
  parts.push(norm(branch));

  // Tapered breakaway contact tip stopping 0.25 mm below overhang
  const tipH = Math.min(1.1, Math.max(0.45, topY * 0.22));
  const tip = new THREE.CylinderGeometry(0.5, Math.max(0.9, shaftR * 0.88), tipH, 10);
  tip.translate(x, topY - tipH / 2, z);
  parts.push(norm(tip));

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged ?? null;
}

/**
 * Merges auto and manual support points into one single BufferGeometry
 * ready for Viewport3D rendering and STL/OBJ/3MF export.
 */
export function buildSupportsGeometry(
  points: SupportPillarPoint[],
  style: SupportStyle = 'pillar'
): THREE.BufferGeometry | null {
  if (points.length === 0) return null;
  const geos: THREE.BufferGeometry[] = [];
  for (const p of points) {
    const g =
      style === 'tree'
        ? buildTreeBranch(p.x, p.y, p.z, p.radius ?? 1.35)
        : buildSinglePillar(p.x, p.y, p.z, p.radius ?? 1.35);
    if (g) geos.push(g);
  }
  if (geos.length === 0) return null;
  if (geos.length === 1) return geos[0];
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  return merged ?? null;
}

export const SUPPORT_COLOR_HEX = '#06B6D4'; // crisp cyan so supports stand out from models & orange 45° warnings
