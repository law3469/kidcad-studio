import * as THREE from 'three';
import { SceneObject } from '../types/scene';
import { buildWorldColoredParts } from './geometryBuilder';
import { getColorName } from './constants';

export interface NozzleSlot {
  slotIndex: number;
  label: string; // e.g. "T0"
  color: string; // hex
  name: string;
}

export interface LayerSwapStep {
  fromLayer: number;
  toLayer: number;
  startMm: number;
  endMm: number;
  color: string;
  colorName: string;
  slotLabel: string;
  pauseBeforeMm: number | null; // null for first segment
  pauseBeforeLayer: number | null;
}

export interface LayerPlanResult {
  layerHeightMm: number;
  maxHeightMm: number;
  totalLayers: number;
  slots: NozzleSlot[];
  steps: LayerSwapStep[];
  needsManualSwap: boolean;
  pauseHeightsMm: number[];
}

export const DEFAULT_LAYER_HEIGHT_MM = 0.2;

/**
 * Computes Nozzle Slot mapping (T0, T1, ...) and automatic Z-height layer color-swap plan
 * for single-extruder / Toybox printers as well as multi-nozzle AMS printers.
 */
export function computeLayerPlan(
  objects: SceneObject[],
  nozzleLimit: number,
  layerHeightMm = DEFAULT_LAYER_HEIGHT_MM
): LayerPlanResult {
  const bands: { minY: number; maxY: number; color: string }[] = [];
  const colorSet = new Set<string>();
  let maxHeightMm = 0;

  for (const obj of objects) {
    if (obj.visible === false || obj.isHole) continue;
    const parts = buildWorldColoredParts(obj);
    for (const p of parts) {
      p.geometry.computeBoundingBox();
      const bb = p.geometry.boundingBox;
      if (bb) {
        const minY = Math.max(0, bb.min.y);
        const maxY = Math.max(minY + layerHeightMm, bb.max.y);
        bands.push({ minY, maxY, color: p.color.toUpperCase() });
        colorSet.add(p.color.toUpperCase());
        if (maxY > maxHeightMm) maxHeightMm = maxY;
      }
      p.geometry.dispose();
    }
  }

  const uniqueColors = Array.from(colorSet);
  const slots: NozzleSlot[] = uniqueColors.map((hex, i) => ({
    slotIndex: i,
    label: `T${i}`,
    color: hex,
    name: getColorName(hex),
  }));
  const slotByColor = new Map(slots.map((s) => [s.color, s.label]));

  if (bands.length === 0 || maxHeightMm <= 0) {
    return {
      layerHeightMm,
      maxHeightMm: 0,
      totalLayers: 0,
      slots,
      steps: [],
      needsManualSwap: false,
      pauseHeightsMm: [],
    };
  }

  const totalLayers = Math.max(1, Math.ceil(maxHeightMm / layerHeightMm));

  // Sample dominant color per layer (preferring the newest/highest-starting color in that layer)
  const layerColors: string[] = [];
  for (let l = 1; l <= totalLayers; l++) {
    const zMid = (l - 0.5) * layerHeightMm;
    const active = bands.filter((b) => b.minY <= zMid && b.maxY >= zMid);
    if (active.length === 0) {
      layerColors.push(layerColors[layerColors.length - 1] ?? uniqueColors[0]);
      continue;
    }
    // Highest minY wins (raised art/text on top of base plate!)
    active.sort((a, b) => b.minY - a.minY);
    layerColors.push(active[0].color);
  }

  // Collapse consecutive layers of the same color into swap steps
  const steps: LayerSwapStep[] = [];
  let runStart = 1;
  let runColor = layerColors[0];
  for (let l = 2; l <= totalLayers + 1; l++) {
    const cur = l <= totalLayers ? layerColors[l - 1] : null;
    if (cur !== runColor) {
      const startMm = Number(((runStart - 1) * layerHeightMm).toFixed(1));
      const endMm = Number(((l - 1) * layerHeightMm).toFixed(1));
      const isFirst = steps.length === 0;
      steps.push({
        fromLayer: runStart,
        toLayer: l - 1,
        startMm,
        endMm,
        color: runColor,
        colorName: getColorName(runColor),
        slotLabel: slotByColor.get(runColor) ?? 'T0',
        pauseBeforeMm: isFirst ? null : startMm,
        pauseBeforeLayer: isFirst ? null : runStart,
      });
      if (cur !== null) {
        runStart = l;
        runColor = cur;
      }
    }
  }

  const needsManualSwap = uniqueColors.length > nozzleLimit;
  const pauseHeightsMm = steps
    .filter((s) => s.pauseBeforeMm !== null)
    .map((s) => s.pauseBeforeMm!);

  return {
    layerHeightMm,
    maxHeightMm: Number(maxHeightMm.toFixed(1)),
    totalLayers,
    slots,
    steps,
    needsManualSwap,
    pauseHeightsMm,
  };
}
