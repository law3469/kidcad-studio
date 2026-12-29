import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const importedMeshRegistry = new Map<string, THREE.BufferGeometry>();

export function registerImportedGeometry(meshId: string, geo: THREE.BufferGeometry): void {
  const prev = importedMeshRegistry.get(meshId);
  if (prev && prev !== geo) prev.dispose();
  importedMeshRegistry.set(meshId, geo);
}

export function getImportedGeometry(meshId: string): THREE.BufferGeometry | null {
  return importedMeshRegistry.get(meshId) ?? null;
}

function norm(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const keep = new Set(['position', 'normal']);
  for (const key of Object.keys(g.attributes)) {
    if (!keep.has(key)) g.deleteAttribute(key);
  }
  return g;
}

function centerAndGround(geo: THREE.BufferGeometry, targetMaxMm: number, scaleUp = false): THREE.BufferGeometry {
  geo.computeBoundingBox();
  const box = geo.boundingBox;
  if (!box) return geo;

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  if (scaleUp || maxDim > targetMaxMm) {
    const s = targetMaxMm / maxDim;
    geo.scale(s, s, s);
  }

  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.boundingBox.getCenter(center);
    geo.translate(-center.x, -geo.boundingBox.min.y, -center.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Parses an SVG string into clean flat-on-Y=0 extruded 3D geometry ready for CSG & printing.
 */
export function importSvgToGeometry(
  svgText: string,
  maxFootprintMm = 52,
  extrudeDepthMm = 6
): THREE.BufferGeometry | null {
  const loader = new SVGLoader();
  const data = loader.parse(svgText);
  const geos: THREE.BufferGeometry[] = [];

  for (const path of data.paths) {
    const fill = path.userData?.style?.fill;
    if (fill === 'none') continue;
    const shapes = SVGLoader.createShapes(path);
    for (const shape of shapes) {
      const g = new THREE.ExtrudeGeometry(shape, {
        depth: extrudeDepthMm,
        bevelEnabled: true,
        bevelThickness: 0.4,
        bevelSize: 0.35,
        bevelSegments: 2,
        curveSegments: 12,
      });
      geos.push(norm(g));
    }
  }

  if (geos.length === 0) return null;
  const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
  if (geos.length > 1) geos.forEach((g) => g.dispose());
  if (!merged) return null;

  // SVG Y runs downward; invert Y before laying flat on the bed so artwork reads upright
  merged.scale(1, -1, 1);
  merged.rotateX(-Math.PI / 2);

  // Normalize XZ footprint to targetMaxMm while preserving extrude thickness
  merged.computeBoundingBox();
  if (merged.boundingBox) {
    const size = new THREE.Vector3();
    merged.boundingBox.getSize(size);
    const maxXZ = Math.max(size.x, size.z, 0.001);
    const s = maxFootprintMm / maxXZ;
    merged.scale(s, 1, s);
    merged.computeBoundingBox();
    if (merged.boundingBox) {
      const center = new THREE.Vector3();
      merged.boundingBox.getCenter(center);
      merged.translate(-center.x, -merged.boundingBox.min.y, -center.z);
    }
  }

  merged.computeVertexNormals();
  return merged;
}

/**
 * Parses a binary or ASCII STL ArrayBuffer, grounds it on Y = 0, and auto-scales to fit the bed.
 */
export function importStlToGeometry(
  buffer: ArrayBuffer,
  maxDimensionMm = 60
): THREE.BufferGeometry | null {
  const loader = new STLLoader();
  const parsed = loader.parse(buffer);
  if (!parsed || !parsed.getAttribute('position') || parsed.getAttribute('position').count < 3) {
    return null;
  }
  const clean = norm(parsed);
  parsed.dispose();
  // Rotate from slicer Z-up convention to Three.js Y-up
  clean.rotateX(-Math.PI / 2);
  return centerAndGround(clean, maxDimensionMm, false);
}
