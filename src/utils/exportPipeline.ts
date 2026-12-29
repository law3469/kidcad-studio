import * as THREE from 'three';
import JSZip from 'jszip';
import { BedPreset, PrintStats, SceneObject } from '../types/scene';
import { buildWorldColoredParts, safeMerge } from './geometryBuilder';
import { getColorName } from './constants';
import { SUPPORT_COLOR_HEX } from './supportGenerator';

/**
 * Converts a Three.js Y-up geometry to slicer-standard Z-up coordinates:
 * (x, y, z) -> (x, -z, y)
 */
function toZUpGeometry(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.clone();
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}

/**
 * Computes signed triangle volume in mm^3.
 */
function computeGeometryVolumeMm3(geo: THREE.BufferGeometry): number {
  const pos = geo.getAttribute('position');
  if (!pos) return 0;
  let sum = 0;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const cross = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    cross.crossVectors(b, c);
    sum += a.dot(cross) / 6;
  }
  return Math.abs(sum);
}

export function computePrintStats(objects: SceneObject[], bed: BedPreset): PrintStats {
  const box = new THREE.Box3();
  const usedColorsSet = new Set<string>();
  const outOfBoundsIds: string[] = [];
  let volumeMm3 = 0;

  const halfW = bed.width / 2 + 0.25;
  const halfD = bed.depth / 2 + 0.25;
  const maxH = bed.height + 0.25;

  for (const obj of objects) {
    if (obj.visible === false || obj.isHole) continue;
    const parts = buildWorldColoredParts(obj);
    const objBox = new THREE.Box3();
    for (const p of parts) {
      usedColorsSet.add(p.color.toUpperCase());
      p.geometry.computeBoundingBox();
      if (p.geometry.boundingBox) {
        objBox.union(p.geometry.boundingBox);
      }
      volumeMm3 += computeGeometryVolumeMm3(p.geometry);
      p.geometry.dispose();
    }
    if (!objBox.isEmpty()) {
      box.union(objBox);
      if (
        objBox.min.x < -halfW ||
        objBox.max.x > halfW ||
        objBox.min.z < -halfD ||
        objBox.max.z > halfD ||
        objBox.max.y > maxH ||
        objBox.min.y < -0.6
      ) {
        outOfBoundsIds.push(obj.id);
      }
    }
  }

  const size = new THREE.Vector3();
  if (!box.isEmpty()) box.getSize(size);

  const volumeCm3 = volumeMm3 / 1000;
  // Rough Toybox/FDM print time estimate: ~4.5 min per cm^3 + 4 min warmup/first layer
  const hasSplitFlat = objects.some((o) => o.kind === 'animal' && o.animal.printMode === 'split_flat');
  const rawMinutes = volumeCm3 > 0.01 ? Math.max(5, Math.round(4 + volumeCm3 * 4.5)) : 0;
  const estimatedMinutes = hasSplitFlat ? Math.max(5, Math.round(rawMinutes * 0.88)) : rawMinutes;

  return {
    widthMm: Number(size.x.toFixed(1)),
    depthMm: Number(size.z.toFixed(1)),
    heightMm: Number(size.y.toFixed(1)),
    volumeCm3: Number(volumeCm3.toFixed(1)),
    estimatedMinutes,
    colorCount: usedColorsSet.size,
    usedColors: Array.from(usedColorsSet),
    outOfBounds: outOfBoundsIds.length > 0,
    outOfBoundsIds,
  };
}

/**
 * Exports a single merged geometry to Binary STL ArrayBuffer (Z-up, mm).
 */
export function geometryToBinarySTL(geo: THREE.BufferGeometry): ArrayBuffer {
  const zGeo = toZUpGeometry(geo);
  const nonIdx = zGeo.index ? zGeo.toNonIndexed() : zGeo;
  const pos = nonIdx.getAttribute('position');
  const triCount = Math.floor(pos.count / 3);
  const bufferLength = 84 + triCount * 50;
  const buf = new ArrayBuffer(bufferLength);
  const view = new DataView(buf);

  // 80-byte header
  const header = 'KidCAD Studio Binary STL (mm, Z-up)';
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, i < header.length ? header.charCodeAt(i) : 32);
  }
  view.setUint32(80, triCount, true);

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const cb = new THREE.Vector3();
  const ab = new THREE.Vector3();

  let offset = 84;
  for (let i = 0; i < triCount; i++) {
    vA.fromBufferAttribute(pos, i * 3);
    vB.fromBufferAttribute(pos, i * 3 + 1);
    vC.fromBufferAttribute(pos, i * 3 + 2);
    cb.subVectors(vC, vB);
    ab.subVectors(vA, vB);
    cb.cross(ab).normalize();

    view.setFloat32(offset, cb.x, true); offset += 4;
    view.setFloat32(offset, cb.y, true); offset += 4;
    view.setFloat32(offset, cb.z, true); offset += 4;

    view.setFloat32(offset, vA.x, true); offset += 4;
    view.setFloat32(offset, vA.y, true); offset += 4;
    view.setFloat32(offset, vA.z, true); offset += 4;

    view.setFloat32(offset, vB.x, true); offset += 4;
    view.setFloat32(offset, vB.y, true); offset += 4;
    view.setFloat32(offset, vB.z, true); offset += 4;

    view.setFloat32(offset, vC.x, true); offset += 4;
    view.setFloat32(offset, vC.y, true); offset += 4;
    view.setFloat32(offset, vC.z, true); offset += 4;

    view.setUint16(offset, 0, true); offset += 2;
  }

  zGeo.dispose();
  if (nonIdx !== zGeo) nonIdx.dispose();
  return buf;
}

export function exportMergedSTL(
  objects: SceneObject[],
  supportsGeo?: THREE.BufferGeometry | null
): Blob | null {
  const geos: THREE.BufferGeometry[] = [];
  objects.forEach((o) => {
    buildWorldColoredParts(o).forEach((p) => geos.push(p.geometry));
  });
  if (supportsGeo) geos.push(supportsGeo.clone());
  const merged = safeMerge(geos);
  geos.forEach((g) => g.dispose());
  if (!merged) return null;
  const stlBuf = geometryToBinarySTL(merged);
  merged.dispose();
  return new Blob([stlBuf], { type: 'model/stl' });
}

export function exportOBJ(
  objects: SceneObject[],
  supportsGeo?: THREE.BufferGeometry | null
): Blob | null {
  const byColor = new Map<string, THREE.BufferGeometry[]>();
  objects.forEach((o) => {
    buildWorldColoredParts(o).forEach((p) => {
      const k = p.color.toUpperCase();
      const arr = byColor.get(k) ?? [];
      arr.push(p.geometry);
      byColor.set(k, arr);
    });
  });
  if (supportsGeo) {
    const k = SUPPORT_COLOR_HEX.toUpperCase();
    const arr = byColor.get(k) ?? [];
    arr.push(supportsGeo.clone());
    byColor.set(k, arr);
  }

  if (byColor.size === 0) return null;

  let lines: string[] = ['# KidCAD Studio Wavefront OBJ (mm, Z-up)'];
  let vertOffset = 1;

  for (const [color, geos] of byColor.entries()) {
    const merged = safeMerge(geos);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const zGeo = toZUpGeometry(merged);
    merged.dispose();

    const pos = zGeo.getAttribute('position');
    const norm = zGeo.getAttribute('normal');
    const name = `Color_${getColorName(color).replace(/\s+/g, '_')}`;
    lines.push(`o ${name}`);

    for (let i = 0; i < pos.count; i++) {
      lines.push(
        `v ${pos.getX(i).toFixed(4)} ${pos.getY(i).toFixed(4)} ${pos.getZ(i).toFixed(4)}`
      );
    }
    for (let i = 0; i < norm.count; i++) {
      lines.push(
        `vn ${norm.getX(i).toFixed(4)} ${norm.getY(i).toFixed(4)} ${norm.getZ(i).toFixed(4)}`
      );
    }
    for (let i = 0; i < pos.count; i += 3) {
      const a = vertOffset + i;
      const b = vertOffset + i + 1;
      const c = vertOffset + i + 2;
      lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c}`);
    }
    vertOffset += pos.count;
    zGeo.dispose();
  }

  return new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
}

/**
 * Exports a real multi-part, color-preserving 3MF archive using JSZip.
 */
export async function export3MF(
  objects: SceneObject[],
  title = 'KidCAD Model',
  supportsGeo?: THREE.BufferGeometry | null
): Promise<Blob | null> {
  const byColor = new Map<string, THREE.BufferGeometry[]>();
  objects.forEach((o) => {
    buildWorldColoredParts(o).forEach((p) => {
      const k = p.color.toUpperCase();
      const arr = byColor.get(k) ?? [];
      arr.push(p.geometry);
      byColor.set(k, arr);
    });
  });
  if (supportsGeo) {
    const k = SUPPORT_COLOR_HEX.toUpperCase();
    const arr = byColor.get(k) ?? [];
    arr.push(supportsGeo.clone());
    byColor.set(k, arr);
  }

  if (byColor.size === 0) return null;

  const colors = Array.from(byColor.keys());
  const baseMaterialsXml = colors
    .map((hex, i) => `      <base name="${getColorName(hex)}" displaycolor="${hex.toUpperCase()}FF" />`)
    .join('\n');

  const objectsXml: string[] = [];
  const buildItemsXml: string[] = [];

  let objectId = 2; // id=1 reserved for basematerials

  for (let ci = 0; ci < colors.length; ci++) {
    const color = colors[ci];
    const geos = byColor.get(color)!;
    const merged = safeMerge(geos);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const zGeo = toZUpGeometry(merged);
    merged.dispose();

    const pos = zGeo.getAttribute('position');
    const vLines: string[] = [];
    const tLines: string[] = [];

    for (let i = 0; i < pos.count; i++) {
      vLines.push(
        `          <vertex x="${pos.getX(i).toFixed(4)}" y="${pos.getY(i).toFixed(4)}" z="${pos.getZ(i).toFixed(4)}" />`
      );
    }
    for (let i = 0; i < pos.count; i += 3) {
      tLines.push(
        `          <triangle v1="${i}" v2="${i + 1}" v3="${i + 2}" pid="1" p1="${ci}" />`
      );
    }

    objectsXml.push(`    <object id="${objectId}" name="${getColorName(color)}" type="model" pid="1" pindex="${ci}">
      <mesh>
        <vertices>
${vLines.join('\n')}
        </vertices>
        <triangles>
${tLines.join('\n')}
        </triangles>
      </mesh>
    </object>`);
    buildItemsXml.push(`    <item objectid="${objectId}" />`);
    objectId++;
    zGeo.dispose();
  }

  const modelXml = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
  <metadata name="Title">${title.replace(/[<>&"]/g, '')}</metadata>
  <metadata name="Application">KidCAD Studio</metadata>
  <resources>
    <basematerials id="1">
${baseMaterialsXml}
    </basematerials>
${objectsXml.join('\n')}
  </resources>
  <build>
${buildItemsXml.join('\n')}
  </build>
</model>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml" />
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" />
</Relationships>`;

  const zip = new JSZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', relsXml);
  zip.file('3D/3dmodel.model', modelXml);

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

/**
 * Exports separate binary STL files grouped by filament color inside a single ZIP.
 */
export async function exportSTLsByColorZip(objects: SceneObject[], baseName = 'kidcad_model'): Promise<Blob | null> {
  const byColor = new Map<string, THREE.BufferGeometry[]>();
  objects.forEach((o) => {
    buildWorldColoredParts(o).forEach((p) => {
      const k = p.color.toUpperCase();
      const arr = byColor.get(k) ?? [];
      arr.push(p.geometry);
      byColor.set(k, arr);
    });
  });

  if (byColor.size === 0) return null;

  const zip = new JSZip();
  const readme: string[] = [
    'KidCAD Studio — Multi-Color STL Export',
    'Load all STLs into your slicer as a single multi-part object.',
    '',
    'Files:',
  ];

  for (const [color, geos] of byColor.entries()) {
    const merged = safeMerge(geos);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    const buf = geometryToBinarySTL(merged);
    merged.dispose();
    const cname = getColorName(color).toLowerCase().replace(/\s+/g, '_');
    const fname = `${baseName}_${cname}.stl`;
    zip.file(fname, buf);
    readme.push(`- ${fname} (${color})`);
  }

  zip.file('README.txt', readme.join('\n'));
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    a.remove();
  }, 1000);
}
