// Türkische Details im Kahvehane (prozedural, ohne Downloads):
// Çaydanlık (Doppelkanne), Kupfer-Cezves an einer Messingstange, Baklava auf Kupfertablett, Simit-Ständer,
// Sedir (Wandbank) mit Kilim-Kissen, İznik-Teller an der Wand und Kupferlampen statt grüner Schirme.
// Rotationskörper über LatheGeometry; gleiche Materialien werden geteilt.

import * as THREE from 'three';
import * as D from './decor.ts';
import { pbr, texBox } from './pbr.ts';

const copper = new THREE.MeshStandardMaterial({ color: '#b8653a', metalness: 0.85, roughness: 0.32 });
const brass = new THREE.MeshStandardMaterial({ color: '#c9a04a', metalness: 0.85, roughness: 0.3 });
const steel = new THREE.MeshStandardMaterial({ color: '#c8ccd0', metalness: 0.9, roughness: 0.22 });
const porcelain = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.25 });
const blackWood = new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.6 });

/** Rotationskörper aus (Radius, Höhe)-Paaren */
function lathe(pts: [number, number][], mat: THREE.Material, seg = 24) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
  m.castShadow = true;
  return m;
}

/** Bogen (Henkel) als Röhre */
function handle(pts: [number, number, number][], r: number, mat: THREE.Material) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, 16, r, 6), mat);
}

/** Çaydanlık: große Wasserkanne aus Stahl, darauf die kleine Teekanne aus Porzellan mit Goldrand */
export function caydanlik() {
  const g = new THREE.Group();
  const big = lathe(
    [
      [0, 0],
      [0.11, 0],
      [0.125, 0.02],
      [0.13, 0.1],
      [0.12, 0.16],
      [0.08, 0.19],
      [0.075, 0.2],
    ],
    steel,
  );
  const spout = handle(
    [
      [0.11, 0.06, 0],
      [0.17, 0.11, 0],
      [0.2, 0.17, 0],
    ],
    0.012,
    steel,
  );
  const grip = handle(
    [
      [-0.06, 0.19, 0],
      [-0.02, 0.27, 0],
      [0.06, 0.19, 0],
    ],
    0.008,
    blackWood,
  );
  grip.rotation.y = Math.PI / 2;
  const small = lathe(
    [
      [0, 0],
      [0.06, 0],
      [0.085, 0.04],
      [0.08, 0.09],
      [0.05, 0.11],
      [0.045, 0.12],
    ],
    porcelain,
  );
  small.position.y = 0.2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.004, 6, 24), brass);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.245;
  const lid = lathe(
    [
      [0, 0.03],
      [0.02, 0.028],
      [0.045, 0],
    ],
    porcelain,
  );
  lid.position.y = 0.32;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), brass);
  knob.position.y = 0.355;
  const sSpout = handle(
    [
      [0.07, 0.23, 0],
      [0.11, 0.26, 0],
      [0.13, 0.3, 0],
    ],
    0.008,
    porcelain,
  );
  const sGrip = handle(
    [
      [-0.07, 0.3, 0],
      [-0.12, 0.27, 0],
      [-0.075, 0.23, 0],
    ],
    0.007,
    porcelain,
  );
  g.add(big, spout, grip, small, rim, lid, knob, sSpout, sGrip);
  return g;
}

/** Kupfer-Cezve (türkische Mokkakanne) mit langem Messinggriff; Öffnung oben, Griff zeigt nach +x */
export function cezve(s = 1) {
  const g = new THREE.Group();
  const body = lathe(
    [
      [0, 0],
      [0.045, 0],
      [0.05, 0.03],
      [0.036, 0.07],
      [0.042, 0.09],
    ],
    copper,
    18,
  );
  body.material = copper;
  const inner = lathe(
    [
      [0.034, 0.085],
      [0, 0.085],
    ],
    new THREE.MeshStandardMaterial({ color: '#3a2216', metalness: 0.5, roughness: 0.6 }),
    18,
  );
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.2, 6), brass);
  grip.rotation.z = Math.PI / 2 - 0.5;
  grip.position.set(0.12, 0.12, 0);
  g.add(body, inner, grip);
  g.scale.setScalar(s);
  return g;
}

/** Baklava: runde Kupferplatte mit Rautenstücken und gehackten Pistazien */
export function baklavaTray() {
  const g = new THREE.Group();
  const tray = lathe(
    [
      [0, 0],
      [0.17, 0],
      [0.18, 0.02],
      [0.175, 0.025],
    ],
    copper,
    32,
  );
  g.add(tray);
  const pastry = new THREE.MeshStandardMaterial({ color: '#d39a4a', roughness: 0.45 });
  const pist = new THREE.MeshStandardMaterial({ color: '#6a8a2a', roughness: 0.8 });
  const piece = new THREE.CylinderGeometry(0.035, 0.035, 0.03, 4);
  const dot = new THREE.CylinderGeometry(0.012, 0.012, 0.006, 6);
  const pos: [number, number][] = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.hypot(i, j) <= 2.3) pos.push([i * 0.05 + (j % 2) * 0.025, j * 0.044]);
  const im = new THREE.InstancedMesh(piece, pastry, pos.length);
  const id = new THREE.InstancedMesh(dot, pist, pos.length);
  const m = new THREE.Matrix4();
  pos.forEach(([x, z], k) => {
    m.compose(new THREE.Vector3(x, 0.04, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 4, 0)), new THREE.Vector3(1, 1, 0.75));
    im.setMatrixAt(k, m);
    m.makeTranslation(x, 0.058, z);
    id.setMatrixAt(k, m);
  });
  g.add(im, id);
  return g;
}

/** Simit-Ständer: Holzfuß mit drei Stangen, auf denen Simits stecken */
export function simitStand() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#7a5232', roughness: 0.8 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.06, 16), wood);
  base.position.y = 0.03;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.3, 8), wood);
  pole.position.y = 0.68;
  g.add(base, pole);
  const crust = new THREE.MeshStandardMaterial({ color: '#b86a2a', roughness: 0.75 });
  const sesame = new THREE.MeshStandardMaterial({ color: '#e8d2a0', roughness: 0.9 });
  const ring = new THREE.TorusGeometry(0.066, 0.028, 10, 20);
  const seeds = new THREE.TorusGeometry(0.066, 0.029, 4, 20, Math.PI * 2);
  const n = 18;
  const im = new THREE.InstancedMesh(ring, crust, n);
  const sm = new THREE.InstancedMesh(seeds, sesame, n);
  sm.scale.setScalar(1);
  const m = new THREE.Matrix4();
  for (let k = 0; k < n; k++) {
    const arm = k % 3;
    const a = (arm / 3) * Math.PI * 2;
    const y = 0.78 + Math.floor(k / 3) * 0.075;
    const r = 0.11;
    // auf schrägen Armen gestapelt
    m.compose(
      new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.25, 0, a)),
      new THREE.Vector3(1, 1, 1),
    );
    im.setMatrixAt(k, m);
    sm.setMatrixAt(k, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.004).scale(new THREE.Vector3(1, 1, 0.6))));
  }
  for (let arm = 0; arm < 3; arm++) {
    const a = (arm / 3) * Math.PI * 2;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.5, 6), wood);
    stick.position.set(Math.cos(a) * 0.11, 0.98, Math.sin(a) * 0.11);
    g.add(stick);
  }
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), brass);
  top.position.y = 1.36;
  g.add(im, sm, top);
  g.traverse((o) => (o.castShadow = true));
  return g;
}

/** İznik-Teller (Canvas-Muster: Tulpen und Ranken auf Weiß, kobaltblauer Rand) */
function iznikPlate(seed: number, r = 0.2) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#f4efe4';
  x.fillRect(0, 0, 256, 256);
  x.translate(128, 128);
  const blue = '#1f3f8a',
    red = '#b8262a',
    turq = '#2a9a9a',
    green = '#3a7a4a';
  x.lineWidth = 14;
  x.strokeStyle = blue;
  x.beginPath();
  x.arc(0, 0, 118, 0, Math.PI * 2);
  x.stroke();
  x.lineWidth = 3;
  x.strokeStyle = turq;
  x.beginPath();
  x.arc(0, 0, 100, 0, Math.PI * 2);
  x.stroke();
  const n = 6 + (seed % 3) * 2;
  for (let i = 0; i < n; i++) {
    x.save();
    x.rotate((i / n) * Math.PI * 2);
    // Tulpe
    x.fillStyle = i % 2 ? red : blue;
    x.beginPath();
    x.moveTo(0, -30);
    x.quadraticCurveTo(-16, -55, -8, -78);
    x.lineTo(0, -66);
    x.lineTo(8, -78);
    x.quadraticCurveTo(16, -55, 0, -30);
    x.fill();
    // Blatt
    x.fillStyle = green;
    x.beginPath();
    x.ellipse(14, -50, 5, 14, 0.6, 0, Math.PI * 2);
    x.fill();
    x.restore();
  }
  x.fillStyle = blue;
  x.beginPath();
  x.arc(0, 0, 20, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = turq;
  x.beginPath();
  x.arc(0, 0, 9, 0, Math.PI * 2);
  x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.CylinderGeometry(r, r * 0.8, 0.02, 32);
  const face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 });
  const side = new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.3 });
  const m = new THREE.Mesh(geo, [side, face, side]);
  m.rotation.x = Math.PI / 2;
  // Deckelfläche (Index 1) zeigt nach +y → nach dem Kippen nach +z
  return m;
}

/** Plüsch-Kissen: abgerundeter Kasten */
function cushion(w: number, h: number, d: number, mat: THREE.Material) {
  const geo = new THREE.BoxGeometry(w, h, d, 6, 4, 4);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    // Ecken einziehen, Mitte aufblähen
    const kx = (2 * v.x) / w,
      ky = (2 * v.y) / h,
      kz = (2 * v.z) / d;
    const puff = 1 + 0.12 * (1 - kx * kx) * (1 - kz * kz);
    v.y *= puff * (1 - 0.15 * kx * kx * kz * kz);
    v.x *= 1 - 0.06 * ky * ky;
    v.z *= 1 - 0.06 * ky * ky;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/**
 * Sedir: niedrige Holzbank an der Wand mit Sitzpolster und Rückenkissen aus Kilim.
 * Lokal: Rücken an der Wand bei z = 0, Sitz zeigt nach +z, Länge entlang x.
 */
export function sedir(len: number) {
  const g = new THREE.Group();
  const wood = pbr('old_wood_floor', { tint: '#9a7050' });
  g.add(texBox(len, 0.32, 0.7, 0, 0.16, 0.35, wood, 1));
  g.add(texBox(len + 0.04, 0.04, 0.74, 0, 0.34, 0.35, wood, 1));
  const kil = D.kilim(1);
  kil.wrapS = kil.wrapT = THREE.RepeatWrapping;
  kil.repeat.set(len / 1.2, 0.5);
  const seatMat = new THREE.MeshStandardMaterial({ map: kil, roughness: 0.95 });
  const seat = cushion(len, 0.12, 0.66, seatMat);
  seat.position.set(0, 0.42, 0.36);
  g.add(seat);
  const k2 = D.kilim(2);
  const backMat = new THREE.MeshStandardMaterial({ map: k2, roughness: 0.95 });
  const n = Math.max(2, Math.round(len / 0.75));
  for (let i = 0; i < n; i++) {
    const b = cushion(len / n - 0.04, 0.42, 0.16, backMat);
    b.position.set(-len / 2 + (len / n) * (i + 0.5), 0.7, 0.1);
    b.rotation.x = -0.12;
    g.add(b);
  }
  // runde Polsterrollen an den Enden
  const roll = new THREE.MeshStandardMaterial({ color: '#7a1e1e', roughness: 0.9 });
  for (const sx of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 14), roll);
    r.rotation.x = Math.PI / 2;
    r.position.set(sx * (len / 2 - 0.1), 0.56, 0.36);
    r.castShadow = true;
    g.add(r);
  }
  return g;
}

/** Kupfer-Hängelampe (Ersatz für die grünen Schirme): Glockenschirm mit durchbrochenem Rand */
export function copperShade() {
  const g = new THREE.Group();
  const shade = lathe(
    [
      [0.02, 0.2],
      [0.05, 0.19],
      [0.12, 0.13],
      [0.2, 0.04],
      [0.24, 0],
    ],
    new THREE.MeshStandardMaterial({ color: '#b8653a', metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide }),
    28,
  );
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.236, 0.012, 6, 28), brass);
  band.rotation.x = Math.PI / 2;
  const top = lathe(
    [
      [0, 0.28],
      [0.035, 0.24],
      [0.03, 0.2],
    ],
    brass,
    12,
  );
  g.add(shade, band, top);
  return g;
}

/**
 * Alle Details in den Raum setzen. w/d = Raummaße (Mitte 0,0; Nordwand bei z = -d/2).
 * cat = Kategorien des Klassik-Raums (Themen blenden „portraits“ aus → Sedir/Teller nur im klassischen Stil).
 */
export function addTurkishDetails(scene: THREE.Object3D, w: number, d: number, cat: Record<string, THREE.Object3D[]>) {
  const nz = -d / 2;
  // Theke: Çaydanlık, Baklava
  const cay = caydanlik();
  cay.position.set(3.72, 1.095, nz + 0.6);
  cay.rotation.y = -0.4;
  scene.add(cay);
  const bak = baklavaTray();
  bak.position.set(4.08, 1.095, nz + 0.72);
  scene.add(bak);
  // Cezves an einer Messingstange über der Theke
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 8), brass);
  rail.rotation.z = Math.PI / 2;
  rail.position.set(3.75, 1.55, nz + 0.06);
  scene.add(rail);
  for (let i = 0; i < 4; i++) {
    const c = cezve(0.9 + i * 0.12);
    // hängt am Griff: Kanne unten, Griff schräg nach oben zur Stange
    c.rotation.z = 0.5 + Math.PI / 2;
    c.rotation.y = Math.PI / 2;
    c.position.set(3.37 + i * 0.25, 1.3, nz + 0.1);
    scene.add(c);
  }
  // Simit-Ständer neben der Theke
  const st = simitStand();
  st.position.set(0.85, 0, nz + 0.45);
  scene.add(st);
  // Sedir an der Westwand unter dem Fernseher
  const sd = sedir(2.6);
  sd.position.set(-w / 2, 0, -0.2);
  sd.rotation.y = Math.PI / 2;
  scene.add(sd);
  cat.portraits.push(sd);
  // İznik-Teller an der Nordwand links neben der Fahne
  const plates = new THREE.Group();
  [
    [-5.4, 2.45, 0.22],
    [-4.8, 2.0, 0.17],
    [-6.0, 2.0, 0.17],
    [-5.4, 1.55, 0.14],
  ].forEach(([x, y, r], i) => {
    const p = iznikPlate(i, r);
    p.position.set(x, y, nz + 0.02);
    plates.add(p);
  });
  scene.add(plates);
  cat.portraits.push(plates);
}
