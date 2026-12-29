import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  AnimalColorSlot,
  AnimalConfig,
  AnimalEarId,
  AnimalHeadId,
  AnimalPropId,
  AnimalTailId,
} from '../types/scene';
import { buildVectorGlyphGeometry } from './vectorText';

export interface AnimalColoredPart {
  geometry: THREE.BufferGeometry;
  color: string;
  slot: AnimalColorSlot;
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

function smoothCapsule(r: number, len: number, capSegs = 12, radSegs = 20): THREE.BufferGeometry {
  return norm(new THREE.CapsuleGeometry(r, Math.max(0.01, len), capSegs, radSegs));
}

function smoothSphere(
  rx: number,
  ry: number,
  rz: number,
  segW = 24,
  segH = 18
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, segW, segH);
  g.scale(rx, ry, rz);
  return norm(g);
}

/**
 * Smooth teardrop/egg shape via LatheGeometry — great for vinyl-toy bodies, heads, ears, and noses.
 */
function smoothEgg(rx: number, ry: number, rz: number, taperTop = 0.85, taperBot = 1.0): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 (bottom) -> 1 (top)
    const theta = t * Math.PI;
    const baseR = Math.sin(theta);
    const taper = taperBot * (1 - t) + taperTop * t;
    const y = -Math.cos(theta);
    pts.push(new THREE.Vector2(Math.max(0.002, baseR * taper), y));
  }
  const g = new THREE.LatheGeometry(pts, 24);
  g.scale(rx, ry, rz);
  g.computeVertexNormals();
  return norm(g);
}

function flatBottom(geo: THREE.BufferGeometry, minY: number): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < minY) pos.setY(i, minY);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function makeWingShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(2, 6, 8, 12, 14, 11);
  s.bezierCurveTo(16, 10, 15, 6, 11, 5.5);
  s.bezierCurveTo(13, 3.5, 11.5, 1, 8, 1.5);
  s.bezierCurveTo(9, -1, 6, -2.5, 2.5, -1.5);
  s.quadraticCurveTo(0.8, -1, 0, 0);
  return s;
}

function makeLeafEarGeo(width: number, height: number, thick: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.5, 0);
  s.quadraticCurveTo(-width * 0.58, height * 0.65, 0, height);
  s.quadraticCurveTo(width * 0.58, height * 0.65, width * 0.5, 0);
  s.quadraticCurveTo(0, -width * 0.12, -width * 0.5, 0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: thick,
    bevelEnabled: true,
    bevelThickness: thick * 0.45,
    bevelSize: thick * 0.35,
    bevelSegments: 3,
    curveSegments: 14,
  });
  g.translate(0, 0, -thick / 2);
  g.computeVertexNormals();
  return norm(g);
}

function makeCrownGeo(r: number, h: number): THREE.BufferGeometry {
  const pts: THREE.BufferGeometry[] = [];
  const base = new THREE.CylinderGeometry(r * 1.05, r * 0.92, h * 0.45, 20);
  base.translate(0, h * 0.22, 0);
  pts.push(base);
  const points = 5;
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const cone = new THREE.ConeGeometry(r * 0.34, h * 0.72, 10);
    cone.translate(Math.sin(a) * r * 0.78, h * 0.68, Math.cos(a) * r * 0.78);
    pts.push(cone);
    const orb = new THREE.SphereGeometry(r * 0.15, 10, 8);
    orb.translate(Math.sin(a) * r * 0.78, h * 1.06, Math.cos(a) * r * 0.78);
    pts.push(orb);
  }
  return mergeList(pts) ?? norm(base);
}

function addLeg(
  target: THREE.BufferGeometry[],
  x: number,
  z: number,
  hipY: number,
  radius: number,
  pawLen: number,
  tiltX = 0
) {
  // Smooth leg capsule sloping cleanly from hip to flat paw pad on Y = 0
  const legH = Math.max(4, hipY - radius * 0.5);
  const leg = smoothCapsule(radius, legH, 8, 16);
  leg.rotateX(tiltX);
  leg.translate(x, legH / 2 + radius * 0.72, z);
  target.push(flatBottom(leg, 0));

  // Plump rounded paw pad seated flush on Y = 0
  const paw = smoothSphere(radius * 1.18, radius * 0.68, radius * 1.32, 18, 12);
  paw.translate(x, radius * 0.45, z + pawLen);
  target.push(flatBottom(paw, 0));
}

function addHeadGeometry(
  headId: AnimalHeadId,
  hc: THREE.Vector3,
  headList: THREE.BufferGeometry[],
  accentList: THREE.BufferGeometry[],
  eyesList: THREE.BufferGeometry[],
  headPitch = 0
) {
  const localHead: THREE.BufferGeometry[] = [];
  const localAccent: THREE.BufferGeometry[] = [];
  const localEyes: THREE.BufferGeometry[] = [];

  const putEye = (x: number, y: number, z: number, r = 1.65) => {
    const e = smoothSphere(r, r * 1.08, r * 0.75, 14, 12);
    e.translate(x, y, z);
    localEyes.push(e);
    // Cute tiny eye shine dot carved/raised on accent layer (subtle, stays attached)
    const shine = smoothSphere(r * 0.34, r * 0.34, r * 0.3, 10, 8);
    shine.translate(x + (x > 0 ? -r * 0.25 : r * 0.25), y + r * 0.28, z + r * 0.62);
    localAccent.push(shine);
  };

  const putNose = (y: number, z: number, rx = 1.8, ry = 1.25, rz = 1.25) => {
    const n = smoothSphere(rx, ry, rz, 14, 10);
    n.translate(0, y, z);
    localEyes.push(n);
  };

  const putCheekBlush = (x: number, y: number, z: number, r = 1.9) => {
    const c = smoothSphere(r, r * 0.65, r * 0.65, 12, 10);
    c.translate(x, y, z);
    localAccent.push(c);
  };

  switch (headId) {
    case 'pug_squish': {
      localHead.push(smoothEgg(9.4, 8.6, 8.4, 0.94, 1.05));
      const muzzle = smoothSphere(5.2, 3.6, 3.4, 18, 12);
      muzzle.translate(0, -1.6, 6.2);
      localAccent.push(muzzle);
      putNose(-0.4, 8.8, 1.9, 1.2, 1.15);
      putEye(-4.2, 1.4, 7.2, 1.95);
      putEye(4.2, 1.4, 7.2, 1.95);
      break;
    }
    case 'dog_snout': {
      localHead.push(smoothEgg(8.6, 8.2, 8.8, 0.92, 1.04));
      const snout = smoothCapsule(3.8, 4.4, 10, 18);
      snout.rotateX(Math.PI / 2);
      snout.scale(1.08, 0.85, 1.0);
      snout.translate(0, -1.7, 7.5);
      localHead.push(snout);
      const jaw = smoothSphere(3.4, 2.2, 4.2, 16, 10);
      jaw.translate(0, -3.2, 7.2);
      localAccent.push(jaw);
      putNose(-0.7, 11.1, 1.85, 1.3, 1.2);
      putEye(-3.9, 2.0, 7.2, 1.6);
      putEye(3.9, 2.0, 7.2, 1.6);
      break;
    }
    case 'cat_cute': {
      localHead.push(smoothEgg(9.2, 8.0, 8.0, 0.9, 1.08));
      const muzzleL = smoothSphere(2.4, 1.8, 2.0, 14, 10);
      muzzleL.translate(-1.5, -1.6, 6.8);
      const muzzleR = muzzleL.clone();
      muzzleR.translate(3.0, 0, 0);
      localAccent.push(muzzleL, muzzleR);
      putNose(-0.8, 8.5, 1.2, 0.95, 0.95);
      putEye(-3.8, 1.3, 6.8, 1.75);
      putEye(3.8, 1.3, 6.8, 1.75);
      putCheekBlush(-5.8, -0.9, 5.2, 1.5);
      putCheekBlush(5.8, -0.9, 5.2, 1.5);
      break;
    }
    case 'bunny_cheeks': {
      localHead.push(smoothEgg(9.0, 8.3, 8.2, 0.9, 1.1));
      const cheekL = smoothSphere(3.5, 3.0, 2.8, 14, 10);
      cheekL.translate(-4.6, -1.7, 5.0);
      const cheekR = cheekL.clone();
      cheekR.translate(9.2, 0, 0);
      localAccent.push(cheekL, cheekR);
      putNose(-0.8, 8.2, 1.25, 0.95, 1.0);
      putEye(-3.6, 1.5, 7.0, 1.65);
      putEye(3.6, 1.5, 7.0, 1.65);
      break;
    }
    case 'fox_sleek': {
      localHead.push(smoothEgg(8.9, 7.9, 8.4, 0.88, 1.05));
      const snout = new THREE.ConeGeometry(4.4, 8.0, 18);
      snout.rotateX(Math.PI / 2);
      snout.scale(1.0, 0.72, 1.0);
      snout.translate(0, -1.5, 8.2);
      localHead.push(norm(snout));
      const fluffL = smoothSphere(4.2, 3.0, 3.5, 14, 10);
      fluffL.translate(-4.5, -2.0, 4.4);
      const fluffR = fluffL.clone();
      fluffR.translate(9.0, 0, 0);
      localAccent.push(fluffL, fluffR);
      putNose(-1.1, 12.1, 1.35, 1.0, 1.05);
      putEye(-3.7, 1.7, 7.0, 1.55);
      putEye(3.7, 1.7, 7.0, 1.55);
      break;
    }
    case 'capy_chill': {
      const box = smoothCapsule(6.4, 7.0, 12, 22);
      box.rotateX(Math.PI / 2);
      box.scale(1.08, 0.95, 1.15);
      box.translate(0, 0.2, 2.2);
      localHead.push(box);
      const nosePad = smoothSphere(4.2, 2.8, 2.0, 16, 10);
      nosePad.translate(0, -0.4, 10.6);
      localAccent.push(nosePad);
      // Chill sleepy eyes
      const eyeL = smoothCapsule(0.6, 2.2, 6, 10);
      eyeL.rotateZ(Math.PI / 2);
      eyeL.translate(-4.8, 2.5, 5.2);
      const eyeR = eyeL.clone();
      eyeR.translate(9.6, 0, 0);
      localEyes.push(eyeL, eyeR);
      break;
    }
    case 'bear_round': {
      localHead.push(smoothEgg(9.4, 8.6, 8.5, 0.95, 1.04));
      const snout = smoothSphere(4.0, 3.2, 3.2, 16, 12);
      snout.translate(0, -1.6, 7.0);
      localAccent.push(snout);
      putNose(-0.5, 9.8, 1.65, 1.15, 1.05);
      putEye(-3.7, 1.7, 7.2, 1.55);
      putEye(3.7, 1.7, 7.2, 1.55);
      break;
    }
    case 'dino_trex': {
      const skull = smoothEgg(8.6, 7.6, 9.8, 0.92, 1.02);
      localHead.push(skull);
      const snout = smoothCapsule(5.2, 5.8, 10, 18);
      snout.rotateX(Math.PI / 2);
      snout.scale(1.05, 0.9, 1.0);
      snout.translate(0, -0.5, 8.0);
      localHead.push(snout);
      const bellyJaw = smoothSphere(4.5, 2.4, 5.0, 16, 10);
      bellyJaw.translate(0, -3.4, 7.2);
      localAccent.push(bellyJaw);
      putEye(-4.8, 2.4, 6.2, 1.7);
      putEye(4.8, 2.4, 6.2, 1.7);
      break;
    }
    case 'dino_trike': {
      localHead.push(smoothEgg(8.2, 7.6, 9.0, 0.9, 1.04));
      const beak = new THREE.ConeGeometry(4.6, 6.4, 16);
      beak.rotateX(Math.PI / 2 + 0.15);
      beak.translate(0, -1.2, 8.2);
      localHead.push(norm(beak));
      // Cute 3 horns
      const noseHorn = new THREE.ConeGeometry(1.3, 4.5, 12);
      noseHorn.rotateX(0.35);
      noseHorn.translate(0, 1.4, 9.6);
      const hornL = new THREE.ConeGeometry(1.4, 7.0, 12);
      hornL.rotateX(0.55);
      hornL.rotateZ(0.18);
      hornL.translate(-3.8, 4.6, 5.8);
      const hornR = new THREE.ConeGeometry(1.4, 7.0, 12);
      hornR.rotateX(0.55);
      hornR.rotateZ(-0.18);
      hornR.translate(3.8, 4.6, 5.8);
      localAccent.push(norm(noseHorn), norm(hornL), norm(hornR));
      putEye(-4.8, 1.5, 5.8, 1.55);
      putEye(4.8, 1.5, 5.8, 1.55);
      break;
    }
    case 'unicorn_grace': {
      localHead.push(smoothEgg(7.8, 8.0, 8.8, 0.86, 1.04));
      const snout = smoothCapsule(3.6, 5.0, 10, 18);
      snout.rotateX(Math.PI / 2 + 0.12);
      snout.translate(0, -1.5, 7.6);
      localHead.push(snout);
      const maneTop = smoothSphere(2.4, 4.2, 4.5, 14, 10);
      maneTop.translate(0, 6.5, -1.8);
      localAccent.push(maneTop);
      putEye(-4.1, 1.8, 6.6, 1.6);
      putEye(4.1, 1.8, 6.6, 1.6);
      break;
    }
    case 'dog_round':
    default: {
      // Adorable Corgi / puppy round toy head
      localHead.push(smoothEgg(9.4, 8.4, 8.6, 0.9, 1.06));
      const muzzle = smoothSphere(4.4, 3.3, 4.2, 18, 12);
      muzzle.translate(0, -1.8, 6.6);
      localAccent.push(muzzle);
      const blaze = smoothSphere(2.6, 4.6, 2.2, 14, 10);
      blaze.translate(0, 1.4, 7.4);
      localAccent.push(blaze);
      putNose(-0.7, 10.4, 1.75, 1.2, 1.15);
      putEye(-4.0, 1.6, 7.1, 1.7);
      putEye(4.0, 1.6, 7.1, 1.7);
      putCheekBlush(-5.9, -1.0, 5.2, 1.7);
      putCheekBlush(5.9, -1.0, 5.2, 1.7);
      break;
    }
  }

  const m = new THREE.Matrix4();
  m.makeRotationX(headPitch);
  m.setPosition(hc.x, hc.y, hc.z);
  localHead.forEach((g) => {
    g.applyMatrix4(m);
    headList.push(g);
  });
  localAccent.forEach((g) => {
    g.applyMatrix4(m);
    accentList.push(g);
  });
  localEyes.forEach((g) => {
    g.applyMatrix4(m);
    eyesList.push(g);
  });
}

function addEarsGeometry(
  earId: AnimalEarId,
  hc: THREE.Vector3,
  headList: THREE.BufferGeometry[],
  accentList: THREE.BufferGeometry[]
) {
  if (earId === 'none') return;

  switch (earId) {
    case 'pointy': {
      for (const side of [-1, 1]) {
        const ear = makeLeafEarGeo(6.2, 8.8, 2.2);
        ear.rotateZ(-side * 0.34);
        ear.rotateX(-0.18);
        ear.translate(hc.x + side * 5.8, hc.y + 5.6, hc.z - 0.6);
        headList.push(ear);
        const inner = makeLeafEarGeo(3.4, 5.2, 1.3);
        inner.rotateZ(-side * 0.34);
        inner.rotateX(-0.18);
        inner.translate(hc.x + side * 5.6, hc.y + 5.8, hc.z + 0.5);
        accentList.push(inner);
      }
      break;
    }
    case 'floppy': {
      for (const side of [-1, 1]) {
        const ear = smoothCapsule(2.6, 7.2, 10, 16);
        ear.scale(0.65, 1.0, 1.15);
        ear.rotateZ(side * 0.28);
        ear.rotateX(0.1);
        ear.translate(hc.x + side * 8.6, hc.y - 0.5, hc.z - 0.4);
        accentList.push(ear);
      }
      break;
    }
    case 'round_bear': {
      for (const side of [-1, 1]) {
        const ear = smoothSphere(3.4, 3.4, 2.0, 16, 12);
        ear.translate(hc.x + side * 6.4, hc.y + 6.4, hc.z - 0.8);
        headList.push(ear);
        const inner = smoothSphere(1.9, 1.9, 1.2, 12, 10);
        inner.translate(hc.x + side * 6.4, hc.y + 6.3, hc.z + 0.35);
        accentList.push(inner);
      }
      break;
    }
    case 'bunny_long': {
      for (const side of [-1, 1]) {
        const ear = smoothCapsule(2.4, 12.0, 10, 16);
        ear.scale(0.85, 1.0, 0.55);
        ear.rotateZ(-side * 0.14);
        ear.rotateX(-0.32); // Angled safely back for printability
        ear.translate(hc.x + side * 3.8, hc.y + 11.4, hc.z - 2.6);
        headList.push(ear);
        const inner = smoothCapsule(1.25, 8.2, 8, 12);
        inner.scale(0.85, 1.0, 0.45);
        inner.rotateZ(-side * 0.14);
        inner.rotateX(-0.32);
        inner.translate(hc.x + side * 3.8, hc.y + 11.2, hc.z - 1.6);
        accentList.push(inner);
      }
      break;
    }
    case 'trike_frill': {
      const frillShape = new THREE.Shape();
      frillShape.moveTo(-12, 0);
      frillShape.absarc(0, 0, 12.2, Math.PI, 0, true);
      frillShape.closePath();
      const frill = new THREE.ExtrudeGeometry(frillShape, {
        depth: 2.8,
        bevelEnabled: true,
        bevelThickness: 0.9,
        bevelSize: 0.8,
        bevelSegments: 2,
        curveSegments: 20,
      });
      frill.translate(hc.x, hc.y + 0.8, hc.z - 5.2);
      headList.push(norm(frill));
      // Frill scallops
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (0.2 + (i / 4) * 0.6);
        const bump = smoothSphere(2.0, 2.0, 1.5, 10, 8);
        bump.translate(hc.x + Math.cos(a) * 12.2, hc.y + 0.8 + Math.sin(a) * 12.2, hc.z - 3.8);
        accentList.push(bump);
      }
      break;
    }
    case 'unicorn_horn': {
      // Spiral-tapered unicorn horn + small pony ears
      const horn = new THREE.ConeGeometry(2.1, 10.5, 16);
      horn.rotateX(0.32);
      horn.translate(hc.x, hc.y + 10.5, hc.z + 4.2);
      accentList.push(norm(horn));
      for (const side of [-1, 1]) {
        const ear = makeLeafEarGeo(4.0, 5.8, 1.8);
        ear.rotateZ(-side * 0.25);
        ear.translate(hc.x + side * 4.6, hc.y + 6.0, hc.z - 1.2);
        headList.push(ear);
      }
      break;
    }
  }
}

function addTailGeometry(
  tailId: AnimalTailId,
  backZ: number,
  hipY: number,
  tailList: THREE.BufferGeometry[],
  accentList: THREE.BufferGeometry[]
) {
  if (tailId === 'none') return;

  switch (tailId) {
    case 'nub': {
      const nub = smoothSphere(3.4, 3.2, 3.4, 16, 12);
      nub.translate(0, hipY + 1.8, backZ - 2.0);
      tailList.push(nub);
      break;
    }
    case 'wag': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, hipY + 1.0, backZ + 1.0),
        new THREE.Vector3(0, hipY + 4.5, backZ - 5.5),
        new THREE.Vector3(0, hipY + 10.0, backZ - 9.0),
      ]);
      tailList.push(norm(new THREE.TubeGeometry(curve, 16, 2.3, 12, false)));
      const tip = smoothSphere(2.5, 2.5, 2.5, 12, 10);
      tip.translate(0, hipY + 10.2, backZ - 9.0);
      accentList.push(tip);
      break;
    }
    case 'curly': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, hipY + 1.0, backZ + 0.5),
        new THREE.Vector3(0, hipY + 6.0, backZ - 5.5),
        new THREE.Vector3(0, hipY + 11.2, backZ - 2.5),
        new THREE.Vector3(0, hipY + 9.2, backZ + 1.2),
      ]);
      tailList.push(norm(new THREE.TubeGeometry(curve, 22, 2.2, 12, false)));
      const tip = smoothSphere(2.2, 2.2, 2.2, 12, 10);
      tip.translate(0, hipY + 9.2, backZ + 1.2);
      tailList.push(tip);
      break;
    }
    case 'fluffy': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, hipY + 0.5, backZ + 1.0),
        new THREE.Vector3(0, hipY + 3.0, backZ - 8.5),
        new THREE.Vector3(0, hipY + 8.5, backZ - 14.0),
      ]);
      const body = norm(new THREE.TubeGeometry(curve, 18, 4.2, 14, false));
      tailList.push(flatBottom(body, 0));
      const tip = smoothSphere(4.6, 4.4, 5.2, 14, 12);
      tip.translate(0, hipY + 9.0, backZ - 14.5);
      accentList.push(tip);
      break;
    }
    case 'dino_long':
    case 'dino_spiky': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, Math.max(5, hipY - 0.5), backZ + 2.0),
        new THREE.Vector3(0, 4.8, backZ - 10.0),
        new THREE.Vector3(0, 3.2, backZ - 20.0),
      ]);
      const tailGeo = norm(new THREE.TubeGeometry(curve, 20, 4.2, 14, false));
      tailList.push(flatBottom(tailGeo, 0));
      const tip = new THREE.ConeGeometry(3.8, 7.5, 14);
      tip.rotateX(-Math.PI / 2 - 0.15);
      tip.translate(0, 3.2, backZ - 22.8);
      tailList.push(flatBottom(norm(tip), 0));
      if (tailId === 'dino_spiky') {
        for (let i = 0; i < 3; i++) {
          const sp = new THREE.ConeGeometry(1.9, 5.2, 10);
          sp.rotateX(-0.25);
          sp.translate(0, 7.6 - i * 1.1, backZ - 4.0 - i * 5.6);
          accentList.push(norm(sp));
        }
      }
      break;
    }
  }
}

function addPropGeometry(
  propId: AnimalPropId,
  config: AnimalConfig,
  bodyH: number,
  bodyZLen: number,
  hc: THREE.Vector3,
  propList: THREE.BufferGeometry[],
  accentList: THREE.BufferGeometry[]
) {
  if (propId === 'none') return;

  switch (propId) {
    case 'collar': {
      const ring = new THREE.TorusGeometry(6.8, 1.35, 12, 26);
      ring.rotateX(Math.PI / 2 - 0.35);
      ring.translate(0, bodyH * 0.85, bodyZLen * 0.42);
      propList.push(norm(ring));
      // Medallion tag hanging cleanly against chest
      const tag = new THREE.CylinderGeometry(3.6, 3.6, 1.6, 20);
      tag.rotateX(Math.PI / 2);
      tag.translate(0, bodyH * 0.56, bodyZLen * 0.56 + 1.4);
      accentList.push(norm(tag));
      if (config.tagText.trim().length > 0) {
        const clean = config.tagText.trim().toUpperCase().slice(0, 5);
        const charSize = clean.length <= 2 ? 2.6 : clean.length <= 3 ? 2.1 : 1.6;
        const step = charSize * 0.92;
        const glyphs: THREE.BufferGeometry[] = [];
        for (let i = 0; i < clean.length; i++) {
          const ch = clean[i];
          if (ch === ' ') continue;
          const g = buildVectorGlyphGeometry(ch, charSize, 1.1, config.tagFont ?? 'rounded');
          g.translate((i - (clean.length - 1) / 2) * step, 0, 0);
          glyphs.push(g);
        }
        const textGeo = mergeList(glyphs);
        if (textGeo) {
          textGeo.rotateX(Math.PI / 2);
          textGeo.center();
          textGeo.translate(0, bodyH * 0.56, bodyZLen * 0.56 + 2.35);
          propList.push(norm(textGeo));
        }
      }
      break;
    }
    case 'scarf': {
      const ring = new THREE.TorusGeometry(7.2, 2.1, 14, 28);
      ring.rotateX(Math.PI / 2 - 0.32);
      ring.translate(0, bodyH * 0.84, bodyZLen * 0.42);
      propList.push(norm(ring));
      const flap = smoothCapsule(2.0, 5.5, 8, 14);
      flap.scale(1.1, 1.0, 0.55);
      flap.rotateZ(0.2);
      flap.translate(3.8, bodyH * 0.56, bodyZLen * 0.52 + 1.0);
      propList.push(flap);
      break;
    }
    case 'crown': {
      const crown = makeCrownGeo(4.8, 6.2);
      crown.translate(hc.x, hc.y + 7.2, hc.z + 0.5);
      propList.push(crown);
      break;
    }
    case 'wings': {
      const wingShape = makeWingShape();
      for (const side of [-1, 1]) {
        const w = new THREE.ExtrudeGeometry(wingShape, {
          depth: 2.0,
          bevelEnabled: true,
          bevelThickness: 0.7,
          bevelSize: 0.6,
          bevelSegments: 2,
          curveSegments: 14,
        });
        w.translate(0, 0, -1.0);
        w.rotateY(side === 1 ? -0.35 : Math.PI + 0.35);
        w.rotateZ(side * 0.22);
        w.translate(side * 6.5, bodyH * 0.96, 1.0);
        propList.push(norm(w));
      }
      break;
    }
    case 'spikes': {
      for (let i = 0; i < 4; i++) {
        const z = bodyZLen * 0.22 - i * (bodyZLen * 0.2);
        const sp = new THREE.ConeGeometry(2.1, 5.5, 12);
        sp.rotateX(-0.2);
        sp.translate(0, bodyH + 3.8 - Math.abs(i - 1.5) * 0.6, z);
        propList.push(norm(sp));
      }
      break;
    }
  }
}

/**
 * Exact triangle-accurate plane clipper for X = 0.
 * keepSide: 'left' keeps x <= 0, 'right' keeps x >= 0.
 * Fast, watertight enough for slicers, never throws CSG errors on organic shapes!
 */
function clipGeometryOnX0(geo: THREE.BufferGeometry, keepSide: 'left' | 'right'): THREE.BufferGeometry | null {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.getAttribute('position');
  if (!pos || pos.count < 3) return null;

  const sign = keepSide === 'left' ? -1 : 1; // positive inside value means inside half-space
  const out: number[] = [];

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  };

  const intersectX0 = (a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 => {
    const dx = b.x - a.x;
    const t = Math.abs(dx) < 1e-6 ? 0.5 : -a.x / dx;
    return new THREE.Vector3(0, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  };

  for (let i = 0; i + 2 < pos.count; i += 3) {
    const pts = [
      new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)),
      new THREE.Vector3(pos.getX(i + 1), pos.getY(i + 1), pos.getZ(i + 1)),
      new THREE.Vector3(pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2)),
    ];
    const inside = pts.map((p) => p.x * sign >= -1e-4);
    const inIdx: number[] = [];
    const outIdx: number[] = [];
    inside.forEach((isIn, k) => (isIn ? inIdx.push(k) : outIdx.push(k)));

    if (inIdx.length === 3) {
      pushTri(pts[0], pts[1], pts[2]);
    } else if (inIdx.length === 1) {
      const a = pts[inIdx[0]];
      const b = pts[outIdx[0]];
      const c = pts[outIdx[1]];
      const ab = intersectX0(a, b);
      const ac = intersectX0(a, c);
      // Preserve winding by checking order
      if (inIdx[0] === 1) pushTri(a, ac, ab);
      else pushTri(a, ab, ac);
    } else if (inIdx.length === 2) {
      const a = pts[inIdx[0]];
      const b = pts[inIdx[1]];
      const c = pts[outIdx[0]];
      const ac = intersectX0(a, c);
      const bc = intersectX0(b, c);
      pushTri(a, b, bc);
      pushTri(a, bc, ac);
    }
  }

  if (out.length < 9) return null;
  const res = new THREE.BufferGeometry();
  res.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  res.computeVertexNormals();
  return res;
}

/**
 * Builds the smooth stylized toy animal parts (Option A).
 * Returns merged per-color BufferGeometries ready for Viewport3D AND STL/OBJ/3MF export.
 */
export function buildAnimalColoredParts(config: AnimalConfig): AnimalColoredPart[] {
  const len = THREE.MathUtils.clamp(config.bodyLength, 0.75, 1.55);
  const chonk = THREE.MathUtils.clamp(config.chunkiness, 0.8, 1.35);
  const s = THREE.MathUtils.clamp(config.scaleMm, 0.7, 1.4);

  const bodyR = 8.4 * chonk;
  const torsoLen = 13.5 * len;
  const isSit = config.pose === 'sit';
  const isBow = config.pose === 'bow';

  const bodyList: THREE.BufferGeometry[] = [];
  const headList: THREE.BufferGeometry[] = [];
  const accentList: THREE.BufferGeometry[] = [];
  const tailList: THREE.BufferGeometry[] = [];
  const eyesList: THREE.BufferGeometry[] = [];
  const propList: THREE.BufferGeometry[] = [];

  // Torso orientation & height
  const bodyCenterY = isSit ? bodyR * 1.15 : isBow ? bodyR * 1.2 : bodyR * 1.45;
  const bodyPitch = isSit ? -0.45 : isBow ? 0.28 : 0;

  const torso = smoothCapsule(bodyR, torsoLen, 14, 24);
  torso.rotateX(Math.PI / 2 + bodyPitch);
  torso.translate(0, bodyCenterY, 0);
  bodyList.push(torso);

  // Soft chest/belly accent (gives that molded vinyl-toy two-tone look!)
  const belly = smoothCapsule(bodyR * 0.78, torsoLen * 0.78, 10, 18);
  belly.rotateX(Math.PI / 2 + bodyPitch);
  belly.translate(0, bodyCenterY - bodyR * 0.28, 0.8);
  accentList.push(belly);

  const frontZ = (torsoLen * 0.48) * Math.cos(bodyPitch);
  const backZ = -(torsoLen * 0.48) * Math.cos(bodyPitch);
  const hipY = isSit ? Math.max(4, bodyCenterY - 4.5) : bodyCenterY;

  // 4 sturdy, flat-bottomed paws
  const legR = Math.max(2.6, bodyR * 0.34);
  const legX = bodyR * 0.62;
  if (isSit) {
    // Front legs straight down
    addLeg(bodyList, -legX, frontZ - 1.0, bodyCenterY * 0.9, legR, 1.4);
    addLeg(bodyList, legX, frontZ - 1.0, bodyCenterY * 0.9, legR, 1.4);
    // Chunky tucked hind haunches flat on bed
    for (const side of [-1, 1]) {
      const haunch = smoothSphere(legR * 1.65, legR * 1.7, legR * 1.9, 16, 12);
      haunch.translate(side * (bodyR * 0.78), legR * 1.35, backZ + 2.5);
      bodyList.push(flatBottom(haunch, 0));
      const paw = smoothSphere(legR * 1.15, legR * 0.7, legR * 1.5, 14, 10);
      paw.translate(side * (bodyR * 0.86), legR * 0.45, backZ + 5.6);
      bodyList.push(flatBottom(paw, 0));
    }
  } else {
    const frontHipY = isBow ? bodyCenterY * 0.72 : bodyCenterY * 0.92;
    const backHipY = isBow ? bodyCenterY * 1.12 : bodyCenterY * 0.92;
    addLeg(bodyList, -legX, frontZ - 1.6, frontHipY, legR, isBow ? 2.4 : 1.3, isBow ? -0.35 : 0);
    addLeg(bodyList, legX, frontZ - 1.6, frontHipY, legR, isBow ? 2.4 : 1.3, isBow ? -0.35 : 0);
    addLeg(bodyList, -legX, backZ + 1.6, backHipY, legR, 1.2);
    addLeg(bodyList, legX, backZ + 1.6, backHipY, legR, 1.2);
  }

  // Smooth sloped 45° neck bridge (dramatically lowers chin overhang!)
  const neckY = bodyCenterY + bodyR * 0.62 + (isSit ? 3.5 : 0);
  const neckZ = frontZ + (isSit ? 0.5 : 2.6);
  const neck = smoothCapsule(bodyR * 0.58, 7.2, 10, 18);
  neck.rotateX(0.32);
  neck.translate(0, neckY - 0.5, neckZ - 1.2);
  bodyList.push(neck);

  // Head position
  const headCenter = new THREE.Vector3(
    0,
    neckY + 7.2,
    neckZ + (isBow ? 3.8 : 2.6)
  );
  const headPitch = isBow ? -0.15 : 0;

  addHeadGeometry(config.headId, headCenter, headList, accentList, eyesList, headPitch);
  addEarsGeometry(config.earId, headCenter, headList, accentList);
  addTailGeometry(config.tailId, backZ, hipY, tailList, accentList);
  addPropGeometry(
    config.propId,
    config,
    bodyCenterY + bodyR * 0.68,
    torsoLen,
    headCenter,
    propList,
    accentList
  );

  const slotBuckets: { slot: AnimalColorSlot; geos: THREE.BufferGeometry[] }[] = [
    { slot: 'body', geos: bodyList },
    { slot: 'head', geos: headList },
    { slot: 'accent', geos: accentList },
    { slot: 'tail', geos: tailList },
    { slot: 'eyes', geos: eyesList },
    { slot: 'prop', geos: propList },
  ];

  const built: { slot: AnimalColorSlot; geo: THREE.BufferGeometry }[] = [];
  for (const b of slotBuckets) {
    const merged = mergeList(b.geos);
    if (merged) built.push({ slot: b.slot, geo: merged });
  }

  // Scale whole creature uniformly
  built.forEach((b) => b.geo.scale(s, s, s));

  if (config.printMode === 'split_flat') {
    // Bisect cleanly along X = 0 and lay LEFT and RIGHT halves flat-cut-face down on Y = 0!
    // Compute separation width from overall height so halves sit cleanly side by side.
    let maxY = 10;
    built.forEach((b) => {
      b.geo.computeBoundingBox();
      if (b.geo.boundingBox && b.geo.boundingBox.max.y > maxY) {
        maxY = b.geo.boundingBox.max.y;
      }
    });
    const gap = Math.max(4, maxY * 0.56);

    const splitParts: AnimalColoredPart[] = [];
    for (const b of built) {
      const leftHalf = clipGeometryOnX0(b.geo, 'left');
      const rightHalf = clipGeometryOnX0(b.geo, 'right');
      b.geo.dispose();

      const pieces: THREE.BufferGeometry[] = [];
      if (leftHalf) {
        // Rotate cut face (x = 0, facing +X) down to Y = 0
        leftHalf.rotateZ(-Math.PI / 2);
        leftHalf.translate(-gap, 0, 0);
        pieces.push(norm(leftHalf));
      }
      if (rightHalf) {
        // Rotate cut face (x = 0, facing -X) down to Y = 0
        rightHalf.rotateZ(Math.PI / 2);
        rightHalf.translate(gap, 0, 0);
        pieces.push(norm(rightHalf));
      }

      const combined = mergeList(pieces);
      if (combined) {
        splitParts.push({
          geometry: combined,
          color: config.colors[b.slot],
          slot: b.slot,
        });
      }
    }
    return splitParts;
  }

  // Standing mode: ground entire creature flush at Y = 0
  let globalMinY = Infinity;
  built.forEach((b) => {
    b.geo.computeBoundingBox();
    if (b.geo.boundingBox && b.geo.boundingBox.min.y < globalMinY) {
      globalMinY = b.geo.boundingBox.min.y;
    }
  });
  if (Number.isFinite(globalMinY)) {
    built.forEach((b) => b.geo.translate(0, -globalMinY, 0));
  }

  return built.map((b) => ({
    geometry: b.geo,
    color: config.colors[b.slot],
    slot: b.slot,
  }));
}
