import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PalBodyStyle, PalColorSlot, PalConfig, PalFaceId, PalGearId, PalHatId } from '../types/scene';

export interface PalColoredPart {
  geometry: THREE.BufferGeometry;
  color: string;
  slot: PalColorSlot;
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

function seatOnY0(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  return geo;
}

function roundedBoxGeo(w: number, h: number, d: number, r = 1.6): THREE.BufferGeometry {
  const rr = Math.min(r, w * 0.25, d * 0.25);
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
    depth: Math.max(0.8, h - rr * 0.6),
    bevelEnabled: true,
    bevelThickness: rr * 0.3,
    bevelSize: rr * 0.25,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return norm(geo);
}

function createStarGeo(outerR: number, innerR: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.center();
  return norm(g);
}

function createHeartGeo(size: number, depth: number): THREE.BufferGeometry {
  const k = size / 12;
  const s = new THREE.Shape();
  s.moveTo(0, -10 * k);
  s.bezierCurveTo(-14 * k, -1 * k, -15 * k, 11 * k, -6 * k, 11 * k);
  s.bezierCurveTo(-2 * k, 11 * k, 0, 7 * k, 0, 5 * k);
  s.bezierCurveTo(0, 7 * k, 2 * k, 11 * k, 6 * k, 11 * k);
  s.bezierCurveTo(15 * k, 11 * k, 14 * k, -1 * k, 0, -10 * k);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.center();
  return norm(g);
}

interface BodyDims {
  bodyW: number;
  bodyH: number;
  bodyD: number;
  headW: number;
  headH: number;
  headD: number;
  legH: number;
  armX: number;
}

function getBodyDims(style: PalBodyStyle): BodyDims {
  switch (style) {
    case 'round':
      return { bodyW: 20, bodyH: 18, bodyD: 18, headW: 20, headH: 18, headD: 18, legH: 7, armX: 11.5 };
    case 'robot':
      return { bodyW: 21, bodyH: 20, bodyD: 15, headW: 19, headH: 16, headD: 15, legH: 8, armX: 12.2 };
    case 'chonk':
      return { bodyW: 25, bodyH: 19, bodyD: 20, headW: 21, headH: 16, headD: 17, legH: 6, armX: 13.8 };
    case 'cube':
    default:
      return { bodyW: 19, bodyH: 18, bodyD: 16, headW: 19, headH: 17, headD: 17, legH: 8, armX: 11.2 };
  }
}

function buildBodyGeo(style: PalBodyStyle, d: BodyDims): THREE.BufferGeometry {
  if (style === 'round') {
    const g = new THREE.SphereGeometry(d.bodyW * 0.52, 22, 16);
    g.scale(1, d.bodyH / d.bodyW, d.bodyD / d.bodyW);
    return norm(g);
  }
  if (style === 'robot') {
    const torso = roundedBoxGeo(d.bodyW, d.bodyH, d.bodyD, 1.4);
    const panel = new THREE.BoxGeometry(10, 6, 1.6);
    panel.translate(0, 2, d.bodyD / 2 + 0.3);
    const btnL = new THREE.CylinderGeometry(1.4, 1.4, 1.4, 12);
    btnL.rotateX(Math.PI / 2);
    btnL.translate(-3, -4, d.bodyD / 2 + 0.5);
    const btnR = new THREE.CylinderGeometry(1.4, 1.4, 1.4, 12);
    btnR.rotateX(Math.PI / 2);
    btnR.translate(3, -4, d.bodyD / 2 + 0.5);
    return mergeList([torso, panel, btnL, btnR]) ?? torso;
  }
  if (style === 'chonk') {
    const belly = new THREE.SphereGeometry(d.bodyW * 0.52, 20, 16);
    belly.scale(1, d.bodyH / d.bodyW, d.bodyD / d.bodyW);
    return norm(belly);
  }
  return roundedBoxGeo(d.bodyW, d.bodyH, d.bodyD, 1.8);
}

function buildHeadGeo(style: PalBodyStyle, d: BodyDims): THREE.BufferGeometry {
  if (style === 'round') {
    const g = new THREE.SphereGeometry(d.headW * 0.5, 22, 16);
    g.scale(1, d.headH / d.headW, d.headD / d.headW);
    return norm(g);
  }
  if (style === 'chonk') {
    return roundedBoxGeo(d.headW, d.headH, d.headD, 3.2);
  }
  return roundedBoxGeo(d.headW, d.headH, d.headD, 2.0);
}

function buildLimbsGeo(d: BodyDims): { legs: THREE.BufferGeometry; arms: THREE.BufferGeometry } {
  const legGeoL = new THREE.CylinderGeometry(3.1, 3.3, d.legH, 14);
  legGeoL.translate(-4.6, d.legH / 2, 0);
  const footL = roundedBoxGeo(6.8, 3.2, 9.2, 1.0);
  footL.translate(-4.6, 1.6, 1.6);

  const legGeoR = new THREE.CylinderGeometry(3.1, 3.3, d.legH, 14);
  legGeoR.translate(4.6, d.legH / 2, 0);
  const footR = roundedBoxGeo(6.8, 3.2, 9.2, 1.0);
  footR.translate(4.6, 1.6, 1.6);

  const armL = new THREE.CapsuleGeometry(2.6, 8.5, 6, 12);
  armL.rotateZ(0.32);
  armL.translate(-d.armX, 0, 0);
  const armR = new THREE.CapsuleGeometry(2.6, 8.5, 6, 12);
  armR.rotateZ(-0.32);
  armR.translate(d.armX, 0, 0);

  return {
    legs: mergeList([legGeoL, footL, legGeoR, footR]) ?? norm(legGeoL),
    arms: mergeList([armL, armR]) ?? norm(armL),
  };
}

function buildFaceGeo(faceId: PalFaceId, frontZ: number): THREE.BufferGeometry | null {
  const parts: THREE.BufferGeometry[] = [];
  const z = frontZ;

  const addEyeDot = (x: number, y: number, r = 1.6) => {
    const e = new THREE.CylinderGeometry(r, r, 1.6, 14);
    e.rotateX(Math.PI / 2);
    e.translate(x, y, z);
    parts.push(e);
  };
  const addSmile = (y = -2.8, w = 5.5) => {
    const s = new THREE.TorusGeometry(w * 0.5, 0.75, 8, 16, Math.PI);
    s.rotateZ(Math.PI);
    s.translate(0, y + 1.0, z);
    parts.push(s);
  };

  switch (faceId) {
    case 'happy':
      addEyeDot(-4.0, 2.0, 1.65);
      addEyeDot(4.0, 2.0, 1.65);
      addSmile(-2.8, 6.2);
      break;
    case 'wink': {
      addEyeDot(-4.0, 2.0, 1.65);
      const wink = new THREE.BoxGeometry(3.8, 1.1, 1.4);
      wink.translate(4.0, 2.0, z);
      parts.push(wink);
      addSmile(-2.8, 6.0);
      break;
    }
    case 'sleepy': {
      const l = new THREE.TorusGeometry(1.9, 0.65, 8, 14, Math.PI);
      l.rotateZ(Math.PI);
      l.translate(-4.0, 2.4, z);
      const r = new THREE.TorusGeometry(1.9, 0.65, 8, 14, Math.PI);
      r.rotateZ(Math.PI);
      r.translate(4.0, 2.4, z);
      const m = new THREE.BoxGeometry(3.6, 1.0, 1.2);
      m.translate(0, -2.5, z);
      parts.push(l, r, m);
      break;
    }
    case 'cool_shades': {
      const lensL = roundedBoxGeo(6.4, 4.0, 1.8, 0.7);
      lensL.translate(-4.1, 2.0, z + 0.3);
      const lensR = roundedBoxGeo(6.4, 4.0, 1.8, 0.7);
      lensR.translate(4.1, 2.0, z + 0.3);
      const bridge = new THREE.BoxGeometry(3.2, 1.2, 1.4);
      bridge.translate(0, 2.6, z + 0.2);
      parts.push(lensL, lensR, bridge);
      addSmile(-3.2, 5.6);
      break;
    }
    case 'star_shades': {
      const sL = createStarGeo(3.2, 1.45, 1.5);
      sL.translate(-4.2, 2.0, z + 0.3);
      const sR = createStarGeo(3.2, 1.45, 1.5);
      sR.translate(4.2, 2.0, z + 0.3);
      parts.push(sL, sR);
      addSmile(-3.2, 5.8);
      break;
    }
    case 'heart_eyes': {
      const hL = createHeartGeo(2.5, 1.5);
      hL.translate(-4.1, 2.0, z + 0.3);
      const hR = createHeartGeo(2.5, 1.5);
      hR.translate(4.1, 2.0, z + 0.3);
      parts.push(hL, hR);
      addSmile(-3.2, 5.8);
      break;
    }
    case 'cyclops': {
      const outer = new THREE.TorusGeometry(3.6, 0.9, 10, 20);
      outer.translate(0, 1.6, z + 0.2);
      const pupil = new THREE.CylinderGeometry(2.0, 2.0, 1.6, 16);
      pupil.rotateX(Math.PI / 2);
      pupil.translate(0, 1.6, z + 0.3);
      parts.push(outer, pupil);
      addSmile(-3.8, 5.4);
      break;
    }
    case 'visor': {
      const v = roundedBoxGeo(14.5, 5.2, 2.2, 1.4);
      v.translate(0, 1.8, z + 0.3);
      parts.push(v);
      break;
    }
    case 'surprised': {
      addEyeDot(-4.0, 2.2, 1.85);
      addEyeDot(4.0, 2.2, 1.85);
      const mouth = new THREE.TorusGeometry(2.0, 0.7, 8, 16);
      mouth.translate(0, -2.8, z + 0.1);
      parts.push(mouth);
      break;
    }
  }
  return mergeList(parts);
}

function buildHatGeo(hatId: PalHatId): THREE.BufferGeometry | null {
  const parts: THREE.BufferGeometry[] = [];
  switch (hatId) {
    case 'none':
      return null;
    case 'crown': {
      const band = new THREE.CylinderGeometry(6.8, 6.2, 3.2, 16);
      band.translate(0, 1.6, 0);
      parts.push(band);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.ConeGeometry(2.1, 5.2, 4);
        spike.translate(Math.cos(a) * 5.2, 4.8, Math.sin(a) * 5.2);
        parts.push(spike);
      }
      break;
    }
    case 'top_hat': {
      const brim = new THREE.CylinderGeometry(9.2, 9.2, 1.6, 20);
      brim.translate(0, 0.8, 0);
      const top = new THREE.CylinderGeometry(6.2, 5.8, 8.8, 20);
      top.translate(0, 5.8, 0);
      parts.push(brim, top);
      break;
    }
    case 'wizard_hat': {
      const brim = new THREE.CylinderGeometry(10.5, 10.5, 1.6, 20);
      brim.translate(0, 0.8, 0);
      const cone = new THREE.ConeGeometry(6.8, 13.0, 18);
      cone.rotateZ(-0.14);
      cone.translate(0.9, 7.6, 0);
      parts.push(brim, cone);
      break;
    }
    case 'beanie': {
      const dome = new THREE.SphereGeometry(8.8, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const cuff = new THREE.TorusGeometry(8.2, 1.6, 10, 20);
      cuff.rotateX(Math.PI / 2);
      cuff.translate(0, 1.0, 0);
      const pom = new THREE.SphereGeometry(2.8, 12, 10);
      pom.translate(0, 9.6, 0);
      parts.push(dome, cuff, pom);
      break;
    }
    case 'mohawk': {
      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.ConeGeometry(2.4, 7.0 - Math.abs(i) * 0.8, 6);
        spike.translate(0, 3.2 - Math.abs(i) * 0.2, i * 3.1);
        parts.push(spike);
      }
      break;
    }
    case 'bunny_ears': {
      const eL = new THREE.CapsuleGeometry(2.3, 9.5, 6, 12);
      eL.rotateZ(0.15);
      eL.translate(-4.6, 6.2, 0);
      const eR = new THREE.CapsuleGeometry(2.3, 9.5, 6, 12);
      eR.rotateZ(-0.15);
      eR.translate(4.6, 6.2, 0);
      parts.push(eL, eR);
      break;
    }
    case 'cat_ears': {
      const eL = new THREE.ConeGeometry(3.8, 7.6, 4);
      eL.rotateY(Math.PI / 4);
      eL.rotateZ(0.2);
      eL.translate(-5.6, 3.4, 0);
      const eR = new THREE.ConeGeometry(3.8, 7.6, 4);
      eR.rotateY(Math.PI / 4);
      eR.rotateZ(-0.2);
      eR.translate(5.6, 3.4, 0);
      parts.push(eL, eR);
      break;
    }
    case 'propeller': {
      const cap = new THREE.SphereGeometry(7.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
      const stem = new THREE.CylinderGeometry(1.0, 1.0, 3.2, 10);
      stem.translate(0, 7.6, 0);
      const blade1 = roundedBoxGeo(16.0, 1.2, 2.8, 0.5);
      blade1.translate(0, 9.2, 0);
      const blade2 = roundedBoxGeo(2.8, 1.2, 16.0, 0.5);
      blade2.translate(0, 9.2, 0);
      parts.push(cap, stem, blade1, blade2);
      break;
    }
    case 'antenna': {
      const stalk = new THREE.CylinderGeometry(0.9, 1.1, 8.5, 10);
      stalk.translate(0, 4.2, 0);
      const orb = new THREE.SphereGeometry(2.7, 14, 12);
      orb.translate(0, 9.6, 0);
      parts.push(stalk, orb);
      break;
    }
  }
  const merged = mergeList(parts);
  return merged ? seatOnY0(merged) : null;
}

function buildGearGeo(gearId: PalGearId): THREE.BufferGeometry | null {
  const parts: THREE.BufferGeometry[] = [];
  switch (gearId) {
    case 'none':
      return null;
    case 'backpack': {
      const pack = roundedBoxGeo(13.5, 13.0, 6.2, 1.4);
      const pocket = roundedBoxGeo(9.5, 5.8, 2.2, 0.8);
      pocket.translate(0, -2.6, -3.4);
      parts.push(pack, pocket);
      break;
    }
    case 'cape': {
      const cape = roundedBoxGeo(18.0, 19.5, 2.2, 0.8);
      cape.rotateX(0.18);
      cape.translate(0, -1.5, -1.5);
      parts.push(cape);
      break;
    }
    case 'wings': {
      const wL = roundedBoxGeo(12.0, 7.2, 2.2, 1.0);
      wL.rotateZ(0.38);
      wL.rotateY(0.28);
      wL.translate(-9.8, 2.0, 0);
      const wR = roundedBoxGeo(12.0, 7.2, 2.2, 1.0);
      wR.rotateZ(-0.38);
      wR.rotateY(-0.28);
      wR.translate(9.8, 2.0, 0);
      parts.push(wL, wR);
      break;
    }
    case 'bow': {
      const knot = new THREE.SphereGeometry(2.2, 12, 10);
      const l = new THREE.ConeGeometry(4.2, 6.4, 12);
      l.rotateZ(-Math.PI / 2);
      l.translate(-4.0, 0, 0);
      const r = new THREE.ConeGeometry(4.2, 6.4, 12);
      r.rotateZ(Math.PI / 2);
      r.translate(4.0, 0, 0);
      parts.push(knot, l, r);
      break;
    }
    case 'shield': {
      const s = roundedBoxGeo(10.5, 13.5, 2.4, 1.4);
      const boss = new THREE.SphereGeometry(2.4, 12, 10);
      boss.scale(1, 1, 0.6);
      boss.translate(0, 0.5, 1.4);
      parts.push(s, boss);
      break;
    }
    case 'wand': {
      const stick = new THREE.CylinderGeometry(0.95, 1.15, 14.5, 10);
      const star = createStarGeo(4.2, 1.9, 2.0);
      star.translate(0, 8.2, 0);
      parts.push(stick, star);
      break;
    }
    case 'tail': {
      const seg1 = new THREE.CapsuleGeometry(2.4, 6.0, 6, 10);
      seg1.rotateX(-1.1);
      seg1.translate(0, 0, -4.0);
      const seg2 = new THREE.SphereGeometry(2.8, 12, 10);
      seg2.translate(0, 1.8, -8.2);
      parts.push(seg1, seg2);
      break;
    }
    case 'jetpack': {
      const tL = new THREE.CylinderGeometry(3.0, 3.0, 13.0, 14);
      tL.translate(-4.2, 0, 0);
      const nL = new THREE.ConeGeometry(2.8, 3.4, 14);
      nL.translate(-4.2, 7.6, 0);
      const tR = new THREE.CylinderGeometry(3.0, 3.0, 13.0, 14);
      tR.translate(4.2, 0, 0);
      const nR = new THREE.ConeGeometry(2.8, 3.4, 14);
      nR.translate(4.2, 7.6, 0);
      const bar = new THREE.BoxGeometry(8.5, 5.0, 3.0);
      bar.translate(0, 1.0, 1.5);
      parts.push(tL, nL, tR, nR, bar);
      break;
    }
  }
  return mergeList(parts);
}

/**
 * Generates colored parts for a Printer Pal / Block Buddy character.
 * - 'display': standing upright pose resting flush on Y = 0.
 * - 'flat': parts separated & seated flat on Y = 0 for support-free printing.
 */
export function buildPalColoredParts(config: PalConfig): PalColoredPart[] {
  const dims = getBodyDims(config.bodyStyle);
  const bodyCenterY = dims.legH + dims.bodyH / 2 - 1.0;
  const headCenterY = bodyCenterY + dims.bodyH / 2 + dims.headH / 2 - 1.4;
  const headTopY = headCenterY + dims.headH / 2 - 1.2;
  const s = Math.max(0.7, Math.min(1.4, config.scaleMm || 1.0));

  const bodyGeo = buildBodyGeo(config.bodyStyle, dims);
  const headGeo = buildHeadGeo(config.bodyStyle, dims);
  const { legs, arms } = buildLimbsGeo(dims);
  const faceGeo = buildFaceGeo(config.faceId, dims.headD / 2 - 0.1);
  const hatGeo = buildHatGeo(config.hatId);
  const gearGeo = buildGearGeo(config.gearId);

  const out: PalColoredPart[] = [];

  if (config.layout === 'flat') {
    // Support-free print bed layout: clear spacing between body, limbs, head+face, hat, and gear on Y = 0
    const bFlat = bodyGeo.clone();
    bFlat.rotateX(-Math.PI / 2);
    seatOnY0(bFlat);
    bFlat.translate(-24, 0, -6);
    out.push({ geometry: bFlat, color: config.colors.body.toUpperCase(), slot: 'body' });

    const lFlat = mergeList([legs.clone(), arms.clone()]);
    if (lFlat) {
      lFlat.rotateX(-Math.PI / 2);
      seatOnY0(lFlat);
      lFlat.translate(-24, 0, 22);
      out.push({ geometry: lFlat, color: config.colors.limbs.toUpperCase(), slot: 'limbs' });
    }

    const hFlat = headGeo.clone();
    hFlat.rotateX(-Math.PI / 2);
    seatOnY0(hFlat);
    hFlat.translate(4, 0, -6);
    out.push({ geometry: hFlat, color: config.colors.head.toUpperCase(), slot: 'head' });

    if (faceGeo) {
      const fFlat = faceGeo.clone();
      fFlat.rotateX(-Math.PI / 2);
      // hFlat spans Y=[0..dims.headD] after seatOnY0; faceGeo was at +headD/2-0.1 in Z -> becomes +Y after rotateX(-PI/2)
      fFlat.translate(4, dims.headD / 2, -6);
      out.push({ geometry: fFlat, color: config.colors.face.toUpperCase(), slot: 'face' });
    }

    if (hatGeo) {
      const hatF = hatGeo.clone();
      seatOnY0(hatF);
      hatF.translate(28, 0, -4);
      out.push({ geometry: hatF, color: config.colors.hat.toUpperCase(), slot: 'hat' });
    }

    if (gearGeo) {
      const gFlat = gearGeo.clone();
      gFlat.rotateX(-Math.PI / 2);
      seatOnY0(gFlat);
      gFlat.translate(28, 0, 20);
      out.push({ geometry: gFlat, color: config.colors.gear.toUpperCase(), slot: 'gear' });
    }
  } else {
    // Standing display pose resting flush on Y = 0
    bodyGeo.translate(0, bodyCenterY, 0);
    out.push({ geometry: bodyGeo, color: config.colors.body.toUpperCase(), slot: 'body' });

    arms.translate(0, bodyCenterY + 1.0, 0);
    const limbsMerged = mergeList([legs, arms]) ?? legs;
    out.push({ geometry: limbsMerged, color: config.colors.limbs.toUpperCase(), slot: 'limbs' });

    headGeo.translate(0, headCenterY, 0);
    out.push({ geometry: headGeo, color: config.colors.head.toUpperCase(), slot: 'head' });

    if (faceGeo) {
      faceGeo.translate(0, headCenterY, 0);
      out.push({ geometry: faceGeo, color: config.colors.face.toUpperCase(), slot: 'face' });
    }

    if (hatGeo) {
      hatGeo.translate(0, headTopY, 0);
      out.push({ geometry: hatGeo, color: config.colors.hat.toUpperCase(), slot: 'hat' });
    }

    if (gearGeo) {
      if (config.gearId === 'shield') {
        gearGeo.rotateY(0.35);
        gearGeo.translate(dims.armX + 2.8, bodyCenterY - 0.5, 4.2);
      } else if (config.gearId === 'wand') {
        gearGeo.rotateZ(-0.3);
        gearGeo.translate(dims.armX + 3.4, bodyCenterY + 3.0, 4.0);
      } else if (config.gearId === 'bow') {
        gearGeo.translate(0, bodyCenterY + dims.bodyH * 0.44, dims.bodyD / 2 + 1.2);
      } else {
        gearGeo.translate(0, bodyCenterY, -dims.bodyD / 2 - 2.6);
      }
      out.push({ geometry: gearGeo, color: config.colors.gear.toUpperCase(), slot: 'gear' });
    }
  }

  // Apply uniform scale & ensure min Y is exactly 0
  let globalMinY = Infinity;
  for (const p of out) {
    if (s !== 1.0) p.geometry.scale(s, s, s);
    p.geometry.computeBoundingBox();
    if (p.geometry.boundingBox && p.geometry.boundingBox.min.y < globalMinY) {
      globalMinY = p.geometry.boundingBox.min.y;
    }
  }
  if (isFinite(globalMinY) && Math.abs(globalMinY) > 0.001) {
    for (const p of out) {
      p.geometry.translate(0, -globalMinY, 0);
    }
  }

  return out;
}
