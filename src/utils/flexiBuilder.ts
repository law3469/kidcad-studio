import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  FlexiAddonId,
  FlexiConfig,
  FlexiHeadId,
  FlexiSidesId,
  FlexiTailId,
} from '../types/scene';

export interface FlexiColoredPart {
  geometry: THREE.BufferGeometry;
  color: string;
}

export interface FlexiSegmentRender {
  index: number;
  zCenter: number;
  bodyGeo: THREE.BufferGeometry;
  accentGeo: THREE.BufferGeometry | null;
  bodyColor: string;
  accentColor: string;
}

const HINGE_Y = 4.2;
const HINGE_OFFSET = 2.6;
const PIN_RADIUS = 1.6;
const LOOP_OUTER = 4.2; // bottom touches Y = 0.00 mm
const LOOP_WIDTH = 3.2;

function norm(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const keep = new Set(['position', 'normal']);
  for (const key of Object.keys(g.attributes)) {
    if (!keep.has(key)) g.deleteAttribute(key);
  }
  return g;
}

function mergeList(geos: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  const valid = geos
    .filter((g) => g && g.getAttribute('position') && g.getAttribute('position').count > 0)
    .map(norm);
  if (valid.length === 0) return null;
  if (valid.length === 1) return valid[0];
  const merged = mergeGeometries(valid, false);
  valid.forEach((g) => g.dispose());
  return merged ?? null;
}

function flatRoundedSlab(w: number, h: number, d: number, r = 1.8): THREE.BufferGeometry {
  const rr = Math.min(r, w * 0.3, d * 0.3);
  const hw = w / 2 - rr;
  const hd = d / 2 - rr;
  const s = new THREE.Shape();
  s.moveTo(-hw, -hd - rr);
  s.lineTo(hw, -hd - rr);
  s.quadraticCurveTo(hw + rr, -hd - rr, hw + rr, -hd);
  s.lineTo(hw + rr, hd);
  s.quadraticCurveTo(hw + rr, hd + rr, hw, hd + rr);
  s.lineTo(-hw, hd + rr);
  s.quadraticCurveTo(-hw - rr, hd + rr, -hw - rr, hd);
  s.lineTo(-hw - rr, -hd);
  s.quadraticCurveTo(-hw - rr, -hd - rr, -hw, -hd - rr);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(1, h - 0.8),
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.3,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return norm(geo);
}

/**
 * Rear hinge loop centered at (0, HINGE_Y, backEdgeZ - HINGE_OFFSET)
 * Exact clearance = clearanceMm (default 0.8mm radial & side).
 */
function makeRearHingeLoop(backEdgeZ: number, clearanceMm: number): THREE.BufferGeometry {
  const innerR = Math.min(LOOP_OUTER - 1.1, PIN_RADIUS + Math.max(0.4, clearanceMm));
  const s = new THREE.Shape();
  s.absarc(0, 0, LOOP_OUTER, 0, Math.PI * 2, false);
  const h = new THREE.Path();
  h.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, { depth: LOOP_WIDTH, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  g.translate(-LOOP_WIDTH / 2, HINGE_Y, backEdgeZ - HINGE_OFFSET);
  const tab = new THREE.BoxGeometry(LOOP_WIDTH, 4.4, 2.4);
  tab.translate(0, 2.2, backEdgeZ - 0.1);
  return mergeList([g, tab])!;
}

/**
 * Front pin + cheek walls centered at (0, HINGE_Y, frontEdgeZ + HINGE_OFFSET)
 */
function makeFrontPinSocket(frontEdgeZ: number, clearanceMm: number): THREE.BufferGeometry[] {
  const sideGap = Math.max(0.4, clearanceMm);
  const cheekHalfW = LOOP_WIDTH / 2 + sideGap + 1.0; // inner face = LOOP_WIDTH/2 + sideGap
  const cheekL = new THREE.BoxGeometry(2.0, 7.6, 5.4);
  cheekL.translate(-cheekHalfW, 3.8, frontEdgeZ + 1.5);
  const cheekR = new THREE.BoxGeometry(2.0, 7.6, 5.4);
  cheekR.translate(cheekHalfW, 3.8, frontEdgeZ + 1.5);
  const pin = new THREE.CylinderGeometry(PIN_RADIUS, PIN_RADIUS, cheekHalfW * 2 + 1.4, 16);
  pin.rotateZ(Math.PI / 2);
  pin.translate(0, HINGE_Y, frontEdgeZ + HINGE_OFFSET);
  return [cheekL, cheekR, pin];
}

function buildHead(headId: FlexiHeadId, len: number, w: number, h: number): { body: THREE.BufferGeometry; accent: THREE.BufferGeometry | null } {
  const bodyParts: THREE.BufferGeometry[] = [];
  const accentParts: THREE.BufferGeometry[] = [];

  if (headId === 'gator') {
    const cranium = flatRoundedSlab(w * 1.08, h * 1.05, len * 0.65, 2.4);
    cranium.translate(0, 0, -len * 0.15);
    const snout = flatRoundedSlab(w * 0.72, h * 0.68, len * 0.65, 2.2);
    snout.translate(0, 0, len * 0.38);
    bodyParts.push(cranium, snout);
    const eyeL = new THREE.SphereGeometry(2.1, 12, 10);
    eyeL.translate(-w * 0.3, h * 0.95, len * 0.02);
    const eyeR = new THREE.SphereGeometry(2.1, 12, 10);
    eyeR.translate(w * 0.3, h * 0.95, len * 0.02);
    accentParts.push(eyeL, eyeR);
  } else if (headId === 'dragon') {
    const skull = flatRoundedSlab(w * 1.05, h * 1.15, len, 2.8);
    const snout = flatRoundedSlab(w * 0.68, h * 0.72, len * 0.52, 1.8);
    snout.translate(0, 0, len * 0.45);
    bodyParts.push(skull, snout);
    const hornL = new THREE.ConeGeometry(2.1, 8.2, 8);
    hornL.rotateX(-0.7);
    hornL.translate(-w * 0.32, h * 1.15, -len * 0.25);
    const hornR = new THREE.ConeGeometry(2.1, 8.2, 8);
    hornR.rotateX(-0.7);
    hornR.translate(w * 0.32, h * 1.15, -len * 0.25);
    accentParts.push(hornL, hornR);
  } else if (headId === 'shark') {
    const base = flatRoundedSlab(w * 1.05, h * 1.12, len * 1.05, 3.6);
    base.translate(0, 0, len * 0.08);
    const nose = new THREE.ConeGeometry(w * 0.48, len * 0.58, 12);
    nose.rotateX(Math.PI / 2);
    nose.scale(1, 0.58, 1);
    nose.translate(0, h * 0.38, len * 0.65);
    bodyParts.push(base, nose);
    const eL = new THREE.SphereGeometry(1.5, 10, 8);
    eL.translate(-w * 0.42, h * 0.6, len * 0.22);
    const eR = new THREE.SphereGeometry(1.5, 10, 8);
    eR.translate(w * 0.42, h * 0.6, len * 0.22);
    accentParts.push(eL, eR);
  } else if (headId === 'bug') {
    const dome = flatRoundedSlab(w * 1.12, h * 1.15, len * 0.92, 4.5);
    bodyParts.push(dome);
    const antL = new THREE.CapsuleGeometry(1.0, 5.5, 4, 8);
    antL.rotateX(0.5);
    antL.rotateZ(0.25);
    antL.translate(-w * 0.25, h * 1.1, len * 0.28);
    const antR = new THREE.CapsuleGeometry(1.0, 5.5, 4, 8);
    antR.rotateX(0.5);
    antR.rotateZ(-0.25);
    antR.translate(w * 0.25, h * 1.1, len * 0.28);
    const eL = new THREE.SphereGeometry(1.9, 10, 8);
    eL.translate(-w * 0.3, h * 0.62, len * 0.42);
    const eR = new THREE.SphereGeometry(1.9, 10, 8);
    eR.translate(w * 0.3, h * 0.62, len * 0.42);
    accentParts.push(antL, antR, eL, eR);
  } else {
    // snake
    const skull = flatRoundedSlab(w * 1.12, h * 0.92, len * 1.0, 3.8);
    bodyParts.push(skull);
    const eL = new THREE.SphereGeometry(1.8, 10, 8);
    eL.translate(-w * 0.35, h * 0.8, len * 0.2);
    const eR = new THREE.SphereGeometry(1.8, 10, 8);
    eR.translate(w * 0.35, h * 0.8, len * 0.2);
    const tongue = new THREE.BoxGeometry(1.6, 0.8, 5.2);
    tongue.translate(0, 1.4, len * 0.62);
    accentParts.push(eL, eR, tongue);
  }

  return {
    body: mergeList(bodyParts)!,
    accent: accentParts.length > 0 ? mergeList(accentParts) : null,
  };
}

function buildTail(tailId: FlexiTailId, len: number, w: number, h: number): { body: THREE.BufferGeometry; accent: THREE.BufferGeometry | null } {
  const bodyParts: THREE.BufferGeometry[] = [];
  const accentParts: THREE.BufferGeometry[] = [];

  if (tailId === 'spiky') {
    const base = flatRoundedSlab(w * 0.82, h * 0.82, len * 0.65, 1.8);
    base.translate(0, 0, len * 0.14);
    const tip = new THREE.ConeGeometry(w * 0.35, len * 0.82, 8);
    tip.rotateX(-Math.PI / 2);
    tip.scale(1, 0.6, 1);
    tip.translate(0, h * 0.28, -len * 0.42);
    bodyParts.push(base, tip);
    const sp = new THREE.ConeGeometry(1.9, 4.2, 4);
    sp.translate(0, h * 0.95, 0);
    accentParts.push(sp);
  } else if (tailId === 'rattle') {
    const r1 = flatRoundedSlab(w * 0.72, h * 0.8, len * 0.42, 2.4);
    r1.translate(0, 0, len * 0.2);
    const r2 = new THREE.SphereGeometry(w * 0.28, 12, 10);
    r2.translate(0, h * 0.36, -len * 0.22);
    const r3 = new THREE.SphereGeometry(w * 0.2, 12, 10);
    r3.translate(0, h * 0.3, -len * 0.46);
    bodyParts.push(r1);
    accentParts.push(r2, r3);
  } else if (tailId === 'spade') {
    const stalk = flatRoundedSlab(w * 0.58, h * 0.72, len * 0.75, 1.4);
    stalk.translate(0, 0, len * 0.08);
    const blade = new THREE.ConeGeometry(w * 0.48, len * 0.62, 4);
    blade.rotateX(-Math.PI / 2);
    blade.scale(1, 0.35, 1);
    blade.translate(0, h * 0.26, -len * 0.46);
    bodyParts.push(stalk);
    accentParts.push(blade);
  } else if (tailId === 'fluke') {
    const stalk = flatRoundedSlab(w * 0.56, h * 0.76, len * 0.72, 1.6);
    stalk.translate(0, 0, len * 0.12);
    const finL = flatRoundedSlab(w * 0.72, h * 0.34, len * 0.48, 1.8);
    finL.rotateY(0.45);
    finL.translate(-w * 0.44, 0, -len * 0.35);
    const finR = flatRoundedSlab(w * 0.72, h * 0.34, len * 0.48, 1.8);
    finR.rotateY(-0.45);
    finR.translate(w * 0.44, 0, -len * 0.35);
    bodyParts.push(stalk);
    accentParts.push(finL, finR);
  } else {
    // round
    const bulb = flatRoundedSlab(w * 0.8, h * 0.85, len * 0.88, 3.8);
    bodyParts.push(bulb);
  }

  return {
    body: mergeList(bodyParts)!,
    accent: accentParts.length > 0 ? mergeList(accentParts) : null,
  };
}

function buildSides(sidesId: FlexiSidesId, w: number): THREE.BufferGeometry | null {
  if (sidesId === 'none') return null;
  const parts: THREE.BufferGeometry[] = [];
  if (sidesId === 'legs') {
    const l = flatRoundedSlab(7.2, 4.2, 5.8, 1.5);
    l.translate(-w / 2 - 2.6, 0, 0);
    const r = flatRoundedSlab(7.2, 4.2, 5.8, 1.5);
    r.translate(w / 2 + 2.6, 0, 0);
    parts.push(l, r);
  } else if (sidesId === 'fins') {
    const l = flatRoundedSlab(9.2, 3.0, 6.2, 1.6);
    l.rotateY(0.45);
    l.translate(-w / 2 - 3.6, 0, 0);
    const r = flatRoundedSlab(9.2, 3.0, 6.2, 1.6);
    r.rotateY(-0.45);
    r.translate(w / 2 + 3.6, 0, 0);
    parts.push(l, r);
  } else if (sidesId === 'wings') {
    const l = flatRoundedSlab(15.5, 3.2, 10.2, 1.8);
    l.rotateY(0.32);
    l.translate(-w / 2 - 6.8, 0, -0.8);
    const r = flatRoundedSlab(15.5, 3.2, 10.2, 1.8);
    r.rotateY(-0.32);
    r.translate(w / 2 + 6.8, 0, -0.8);
    parts.push(l, r);
  } else if (sidesId === 'nubs') {
    const l = new THREE.SphereGeometry(2.4, 10, 8);
    l.scale(1.1, 0.72, 1);
    l.translate(-w / 2 - 1.5, 1.7, 0);
    const r = new THREE.SphereGeometry(2.4, 10, 8);
    r.scale(1.1, 0.72, 1);
    r.translate(w / 2 + 1.5, 1.7, 0);
    parts.push(l, r);
  }
  return mergeList(parts);
}

function buildAddon(addonId: FlexiAddonId, w: number, h: number): THREE.BufferGeometry | null {
  if (addonId === 'none') return null;
  const parts: THREE.BufferGeometry[] = [];
  if (addonId === 'scutes') {
    for (const x of [-w * 0.28, 0, w * 0.28]) {
      const s = new THREE.ConeGeometry(1.7, 3.2, 4);
      s.translate(x, h + 0.9, 0);
      parts.push(s);
    }
  } else if (addonId === 'spikes') {
    const s = new THREE.ConeGeometry(2.3, 5.2, 4);
    s.translate(0, h + 1.8, 0);
    parts.push(s);
  } else if (addonId === 'dorsal') {
    const fin = new THREE.ConeGeometry(3.2, 7.6, 4);
    fin.scale(0.55, 1, 1.3);
    fin.rotateX(-0.25);
    fin.translate(0, h + 2.4, 0);
    parts.push(fin);
  } else if (addonId === 'stripes') {
    const bar = new THREE.BoxGeometry(w * 0.92, 1.3, 3.6);
    bar.translate(0, h - 0.1, 0);
    parts.push(bar);
  } else if (addonId === 'dots') {
    const dL = new THREE.CylinderGeometry(2.1, 2.1, 1.4, 12);
    dL.translate(-w * 0.22, h + 0.1, 0);
    const dR = new THREE.CylinderGeometry(2.1, 2.1, 1.4, 12);
    dR.translate(w * 0.22, h + 0.1, 0);
    parts.push(dL, dR);
  }
  return mergeList(parts);
}

/**
 * Generates individual articulating segments centered around their own local frame,
 * mathematically aligned along Z with exact 0.8mm (or config.clearanceMm) hinge spacing.
 */
export function buildFlexiSegments(
  config: FlexiConfig,
  testPairOnly = false
): FlexiSegmentRender[] {
  const totalLinks = testPairOnly ? 2 : Math.max(3, Math.min(10, Math.round(config.links)));
  const segLen = 11.4;
  const pitch = segLen + HINGE_OFFSET * 2; // 16.6mm exact pin-to-pin pitch
  const clearance = Math.max(0.4, Math.min(1.4, config.clearanceMm || 0.8));

  const out: FlexiSegmentRender[] = [];
  const zOffsetCenter = ((totalLinks - 1) * pitch) / 2;

  for (let i = 0; i < totalLinks; i++) {
    const isHead = !testPairOnly && i === 0;
    const isTail = !testPairOnly && i === totalLinks - 1;
    const taperFactor = Math.max(0.7, Math.min(1.2, config.taper ?? 1.0));
    const taper = isHead
      ? 1.0
      : isTail
      ? Math.max(0.55, 0.72 * taperFactor)
      : Math.max(0.6, (1.0 - (i / Math.max(1, totalLinks - 1)) * 0.28) * taperFactor);
    const w = 16.8 * taper;
    const h = Math.max(7.6, 10.6 * taper);

    const zCenter = zOffsetCenter - i * pitch;
    const bodyParts: THREE.BufferGeometry[] = [];
    const accentParts: THREE.BufferGeometry[] = [];

    if (isHead) {
      const hd = buildHead(config.headId, segLen, w, h);
      bodyParts.push(hd.body);
      if (hd.accent) accentParts.push(hd.accent);
    } else if (isTail) {
      const tl = buildTail(config.tailId, segLen, w, h);
      bodyParts.push(tl.body);
      if (tl.accent) accentParts.push(tl.accent);
    } else {
      bodyParts.push(flatRoundedSlab(w, h, segLen, 2.2));
      const add = buildAddon(config.addonId, w, h);
      if (add) accentParts.push(add);
    }

    // Sides: put front pair on index 1 (or 0 in test), back pair near rear
    const showSides =
      config.sidesId === 'wings'
        ? i === 1
        : config.sidesId === 'fins'
        ? i === 1
        : config.sidesId === 'legs'
        ? i === 1 || i === Math.max(2, totalLinks - 3)
        : config.sidesId === 'nubs'
        ? !isHead && !isTail
        : false;
    if (showSides) {
      const sideGeo = buildSides(config.sidesId, w);
      if (sideGeo) bodyParts.push(sideGeo);
    }

    // Exact print-in-place hinge attachments:
    // Segment i connects forward to segment i-1 via FRONT pin socket,
    // and rearward to segment i+1 via REAR ring loop!
    if (i > 0) {
      bodyParts.push(...makeFrontPinSocket(segLen / 2, clearance));
    }
    if (i < totalLinks - 1) {
      bodyParts.push(makeRearHingeLoop(-segLen / 2, clearance));
    }

    out.push({
      index: i,
      zCenter,
      bodyGeo: mergeList(bodyParts)!,
      accentGeo: accentParts.length > 0 ? mergeList(accentParts) : null,
      bodyColor: config.bodyColor.toUpperCase(),
      accentColor: config.accentColor.toUpperCase(),
    });
  }

  return out;
}

/**
 * Produces flat-on-Y=0 colored geometries for STL/OBJ/3MF export and 2-link Test Print export.
 */
export function buildFlexiColoredParts(
  config: FlexiConfig,
  testPairOnly = false
): FlexiColoredPart[] {
  const segs = buildFlexiSegments(config, testPairOnly);
  const bodyGeos: THREE.BufferGeometry[] = [];
  const accentGeos: THREE.BufferGeometry[] = [];

  for (const seg of segs) {
    const b = seg.bodyGeo.clone();
    b.translate(0, 0, seg.zCenter);
    bodyGeos.push(b);
    seg.bodyGeo.dispose();

    if (seg.accentGeo) {
      const a = seg.accentGeo.clone();
      a.translate(0, 0, seg.zCenter);
      accentGeos.push(a);
      seg.accentGeo.dispose();
    }
  }

  const out: FlexiColoredPart[] = [];
  const mergedBody = mergeList(bodyGeos);
  if (mergedBody) {
    out.push({ geometry: mergedBody, color: config.bodyColor.toUpperCase() });
  }
  const mergedAccent = mergeList(accentGeos);
  if (mergedAccent) {
    out.push({ geometry: mergedAccent, color: config.accentColor.toUpperCase() });
  }
  return out;
}
