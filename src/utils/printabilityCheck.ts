import * as THREE from 'three';
import { BedPreset, SceneObject } from '../types/scene';
import { buildWorldColoredParts } from './geometryBuilder';

export type SupportLevel = 'none' | 'light' | 'recommended';

export interface SlicerRecipe {
  supportsLabel: string;
  thresholdLabel: string;
  brimLabel: string;
  layerHeightLabel: string;
  infillLabel: string;
  tip: string;
}

export interface PrintabilityReport {
  totalTriangles: number;
  overhangTriangles: number;
  overhangAreaMm2: number;
  totalAreaMm2: number;
  overhangPct: number;
  bedContactAreaMm2: number;
  heightMm: number;
  minY: number;
  isFloating: boolean;
  needsSupports: boolean;
  needsBrim: boolean;
  supportLevel: SupportLevel;
  recipe: SlicerRecipe;
}

const OVERHANG_COS_45 = -0.7071; // normal.y < -cos(45°) means steeper than 45° overhang

function buildSlicerRecipe(
  bed: BedPreset,
  supportLevel: SupportLevel,
  needsBrim: boolean,
  isFloating: boolean,
  hasAnimalStanding: boolean
): SlicerRecipe {
  const isToybox = bed.id === 'toybox_alpha' || bed.id === 'toybox_luna';
  const isPrusa = bed.id === 'prusa_mk4s';

  const supportsLabel =
    supportLevel === 'none'
      ? 'None (Support-Free!)'
      : isToybox
      ? 'Creator Space: Supports ON'
      : isPrusa
      ? 'Organic (Build Plate Only)'
      : supportLevel === 'light'
      ? 'Tree / Organic (Optional)'
      : 'Tree / Organic (Build Plate)';

  const brimLabel = needsBrim ? '4–5 mm Outer Brim' : 'None (Good Grip)';
  const layerHeightLabel = isToybox ? '0.20 mm Standard' : isPrusa ? '0.20 mm STRUCTURAL' : '0.20 mm';
  const infillLabel = isPrusa ? '15% Gyroid' : '15% Grid / Gyroid';

  let tip = 'Looks great! Flat bottom rests cleanly on the build plate.';
  if (isFloating) {
    tip = 'Some parts are floating above the bed — tap Drop to Bed before printing!';
  } else if (supportLevel !== 'none' && hasAnimalStanding) {
    tip = 'Switch to Split-Flat inside Pets & Dinos to print with zero supports!';
  } else if (supportLevel === 'recommended' && isToybox) {
    tip = 'Orange spots hang > 45°. Enable Supports in Toybox or orient flat.';
  } else if (supportLevel === 'recommended' && isPrusa) {
    tip = 'In PrusaSlicer, turn on Organic Supports (For support enforcers / build plate only).';
  } else if (needsBrim) {
    tip = 'Model is tall relative to its footprint — add a 4 mm brim so it stays stuck!';
  }

  return {
    supportsLabel,
    thresholdLabel: '45° overhang rule',
    brimLabel,
    layerHeightLabel,
    infillLabel,
    tip,
  };
}

/**
 * Computes overhang area, bed contact, floating status, and a printer-specific slicer recipe.
 * Also optionally returns a BufferGeometry containing ONLY steep overhang faces for viewport highlighting.
 */
export function analyzePrintability(
  objects: SceneObject[],
  bed: BedPreset,
  includeOverlayGeo = false
): { report: PrintabilityReport; overhangGeometry: THREE.BufferGeometry | null } {
  const parts = objects.flatMap((o) => buildWorldColoredParts(o));
  if (parts.length === 0) {
    return {
      report: {
        totalTriangles: 0,
        overhangTriangles: 0,
        overhangAreaMm2: 0,
        totalAreaMm2: 0,
        overhangPct: 0,
        bedContactAreaMm2: 0,
        heightMm: 0,
        minY: 0,
        isFloating: false,
        needsSupports: false,
        needsBrim: false,
        supportLevel: 'none',
        recipe: buildSlicerRecipe(bed, 'none', false, false, false),
      },
      overhangGeometry: null,
    };
  }

  let totalTriangles = 0;
  let overhangTriangles = 0;
  let overhangAreaMm2 = 0;
  let totalAreaMm2 = 0;
  let bedContactAreaMm2 = 0;
  let minY = Infinity;
  let maxY = -Infinity;

  const overlayPositions: number[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  const cross = new THREE.Vector3();

  for (const part of parts) {
    const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    const pos = geo.getAttribute('position');
    if (!pos) continue;

    for (let i = 0; i + 2 < pos.count; i += 3) {
      a.set(pos.getX(i), pos.getY(i), pos.getZ(i));
      b.set(pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1));
      c.set(pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));

      minY = Math.min(minY, a.y, b.y, c.y);
      maxY = Math.max(maxY, a.y, b.y, c.y);

      ab.subVectors(b, a);
      ac.subVectors(c, a);
      cross.crossVectors(ab, ac);
      const twiceArea = cross.length();
      if (twiceArea < 1e-5) continue;

      const area = twiceArea * 0.5;
      const ny = cross.y / twiceArea;
      const centroidY = (a.y + b.y + c.y) / 3;

      totalTriangles++;
      totalAreaMm2 += area;

      if (centroidY <= 0.35 && ny < -0.5) {
        bedContactAreaMm2 += area;
      } else if (centroidY > 0.6 && ny < OVERHANG_COS_45) {
        overhangTriangles++;
        overhangAreaMm2 += area;
        if (includeOverlayGeo) {
          // Push slightly outward along normal so highlight never Z-fights
          const nx = (cross.x / twiceArea) * 0.08;
          const nyo = ny * 0.08;
          const nz = (cross.z / twiceArea) * 0.08;
          overlayPositions.push(
            a.x + nx,
            a.y + nyo,
            a.z + nz,
            b.x + nx,
            b.y + nyo,
            b.z + nz,
            c.x + nx,
            c.y + nyo,
            c.z + nz
          );
        }
      }
    }

    if (geo !== part.geometry) geo.dispose();
    part.geometry.dispose();
  }

  const safeMinY = Number.isFinite(minY) ? minY : 0;
  const safeMaxY = Number.isFinite(maxY) ? maxY : 0;
  const heightMm = Math.max(0, safeMaxY - safeMinY);
  const overhangPct = totalAreaMm2 > 0 ? Math.min(100, (overhangAreaMm2 / totalAreaMm2) * 100) : 0;
  const isFloating = safeMinY > 0.6;

  let supportLevel: SupportLevel = 'none';
  if (overhangAreaMm2 > 85 || overhangPct > 8.5) supportLevel = 'recommended';
  else if (overhangAreaMm2 > 28 || overhangPct > 4.0) supportLevel = 'light';

  const footprintRadius = Math.sqrt(Math.max(1, bedContactAreaMm2));
  const needsBrim = heightMm > 26 && (bedContactAreaMm2 < 160 || heightMm / footprintRadius > 2.4);

  const hasAnimalStanding = objects.some(
    (o) => o.kind === 'animal' && o.animal.printMode === 'standing'
  );

  let overhangGeometry: THREE.BufferGeometry | null = null;
  if (includeOverlayGeo && overlayPositions.length >= 9) {
    overhangGeometry = new THREE.BufferGeometry();
    overhangGeometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(overlayPositions, 3)
    );
    overhangGeometry.computeVertexNormals();
  }

  return {
    report: {
      totalTriangles,
      overhangTriangles,
      overhangAreaMm2: Math.round(overhangAreaMm2),
      totalAreaMm2: Math.round(totalAreaMm2),
      overhangPct: Number(overhangPct.toFixed(1)),
      bedContactAreaMm2: Math.round(bedContactAreaMm2),
      heightMm: Number(heightMm.toFixed(1)),
      minY: Number(safeMinY.toFixed(2)),
      isFloating,
      needsSupports: supportLevel !== 'none',
      needsBrim,
      supportLevel,
      recipe: buildSlicerRecipe(bed, supportLevel, needsBrim, isFloating, hasAnimalStanding),
    },
    overhangGeometry,
  };
}
