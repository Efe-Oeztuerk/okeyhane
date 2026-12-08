// Bahçe: Innenhof (Avlu) eines türkischen Hauses mit offenem Himmel, Rasen, Steinwegen,
// Pergola mit Weinreben, Obstbäumen, Brunnen, Lichterketten, Gartenlaternen und einem Mangal.
// Alles prozedural; wiederholte Teile als InstancedMesh, Rauch sparsam.

import * as THREE from 'three';
import { GFX } from './graphics.ts';

type Box = { w: number; d: number; h: number };
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** (alt) Rasen mit Steinweg */
function lawnTex(r: Box) {
  const S = 1024;
  return tex(S, Math.round((S * r.d) / r.w), (g) => {
    const W = S,
      H = Math.round((S * r.d) / r.w);
    g.fillStyle = '#5f8a3a';
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) {
      const x = Math.random() * W,
        y = Math.random() * H;
      g.strokeStyle = `hsla(${85 + Math.random() * 25},${40 + Math.random() * 25}%,${22 + Math.random() * 22}%,0.55)`;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (Math.random() - 0.5) * 3, y - 3 - Math.random() * 4);
      g.stroke();
    }
    // Steinplatten
    const px = (x: number) => ((x + r.w / 2) / r.w) * W;
    const pz = (z: number) => ((z + r.d / 2) / r.d) * H;
    const stone = (cx: number, cy: number, s: number) => {
      g.fillStyle = `hsl(35,${12 + Math.random() * 10}%,${62 + Math.random() * 12}%)`;
      g.beginPath();
      const n = 7;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.3;
        const rr = s * (0.75 + Math.random() * 0.3);
        g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(60,50,30,.35)';
      g.lineWidth = 2;
      g.stroke();
    };
    const s = W / r.w; // Pixel pro Meter
    // Weg von der Tür (Süd) zur Mitte
    for (let z = r.d / 2 - 0.3; z > 1.9; z -= 0.42) {
      stone(px(-0.7 + Math.sin(z) * 0.1), pz(z), s * 0.2);
      stone(px(-0.25 + Math.sin(z * 2) * 0.1), pz(z - 0.2), s * 0.18);
    }
    // Ring um die Pergola
    for (let a = 0; a < Math.PI * 2; a += 0.16) stone(px(Math.cos(a) * 2.3), pz(Math.sin(a) * 2.1), s * 0.2);
    // Weg zum Mangal (West)
    for (let x = -2.3; x > -5.0; x -= 0.42) stone(px(x), pz(-0.9 + Math.sin(x * 3) * 0.08), s * 0.19);
    // Erde unter den Beeten
    g.fillStyle = '#5a3f28';
    g.fillRect(0, 0, W, s * 0.55);
    g.fillRect(W - s * 0.55, s * 0.55, s * 0.55, H * 0.38);
  });
}

function stoneWallTex() {
  return tex(
    512,
    512,
    (g) => {
      g.fillStyle = '#b9a17e';
      g.fillRect(0, 0, 512, 512);
      let y = 0;
      while (y < 512) {
        const h = 34 + Math.random() * 26;
        let x = -Math.random() * 60;
        while (x < 512) {
          const w = 60 + Math.random() * 70;
          const l = 58 + Math.random() * 16;
          g.fillStyle = `hsl(${32 + Math.random() * 8},${18 + Math.random() * 12}%,${l}%)`;
          g.beginPath();
          g.roundRect(x + 2, y + 2, w - 4, h - 4, 6);
          g.fill();
          x += w;
        }
        y += h;
      }
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = `rgba(60,45,25,${Math.random() * 0.12})`;
        g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
      }
    },
    [6, 1.6],
  );
}

/** Blatt-Textur (Weinblatt) für Instanzen */
function leafTex() {
  return tex(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.fillStyle = '#4e7d2e';
    g.beginPath();
    g.moveTo(32, 62);
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 1.05 + (i / 10) * Math.PI * 0.9 * 2 * 0.5;
      const r = i % 2 ? 22 : 30;
      g.lineTo(32 + Math.cos(a) * r, 34 + Math.sin(a) * r);
    }
    g.lineTo(32, 62);
    g.fill();
    g.strokeStyle = 'rgba(30,50,15,.6)';
    g.beginPath();
    g.moveTo(32, 60);
    g.lineTo(32, 12);
    g.stroke();
  });
}

export interface BahceWorld {
  group: THREE.Group;
  update(dt: number, t: number): void;
  setMode(mode: 'day' | 'evening' | 'night'): void;
  /** runde Hindernisse zum Laufen */
  obstacles: { x: number; z: number; r: number }[];
}

type TvSpot = { pos: THREE.Vector3; rotY: number; w: number; h: number };

/**
 * Bahçe: offener Garten einer Villa mit Meerblick. Spieltische bleiben an ihren Plätzen.
 * Villa mit Pool im Norden, Kameriye (Gartenlaube) über dem Mitteltisch, Weinlaube über dem Fenstertisch,
 * Tuğla-Mangal mit Schornstein im Westen, Lounge im Osten, Zypressen, Olivenbaum, Lichterketten.
 * Im Süden liegt das Meer (Seaside-Außenwelt).
 */
export function buildBahce(r: Box, z1: number, tvs: TvSpot[], low: boolean): BahceWorld {
  const group = new THREE.Group();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const lc = new THREE.Color();
  const sway: { o: THREE.Object3D; ph: number; amp: number }[] = [];
  const P = GFX.particles;
  const obstacles: { x: number; z: number; r: number }[] = [];

  // ---------------- Rasen (groß) + Steinplatten-Wege
  const grass = tex(
    256,
    256,
    (g) => {
      g.fillStyle = '#5c8a38';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 9000; i++) {
        const x = Math.random() * 256,
          y = Math.random() * 256;
        g.strokeStyle = `hsla(${85 + Math.random() * 28},${38 + Math.random() * 25}%,${24 + Math.random() * 22}%,0.6)`;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (Math.random() - 0.5) * 2, y - 2 - Math.random() * 3);
        g.stroke();
      }
    },
    [26, 22],
  );
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(60, 50), std({ map: grass, roughness: 1 }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, 0.002, z1 - 25);
  lawn.receiveShadow = true;
  group.add(lawn);
  const flag = new THREE.MeshStandardMaterial({ color: '#cfc3ab', roughness: 0.9 });
  const stones = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 7), flag, 140);
  let si = 0;
  const stone = (x: number, z: number, s = 1) => {
    if (si >= 140) return;
    q.setFromEuler(new THREE.Euler(0, Math.random() * 3, 0));
    m4.compose(v.set(x, 0.015, z), q, sc.set(s * (0.85 + Math.random() * 0.3), 1, s * (0.75 + Math.random() * 0.3)));
    stones.setMatrixAt(si, m4);
    stones.setColorAt(si, lc.setHSL(0.09, 0.1 + Math.random() * 0.08, 0.66 + Math.random() * 0.1));
    si++;
  };
  // Weg von der Villa (Nord) über die Laube zum Meer (Süd)
  for (let z = -6.6; z < z1 - 0.4; z += 0.62) if (Math.abs(z) > 2.2) stone(Math.sin(z * 0.7) * 0.25, z);
  // zum Mangal (West) und zur Lounge (Ost)
  for (let x = -2.4; x > -7.6; x -= 0.62) stone(x, 0.9 + Math.sin(x) * 0.15);
  for (let x = 2.4; x < 8.2; x += 0.62) stone(x, -3.6 + Math.sin(x) * 0.15);
  stones.count = si;
  stones.instanceMatrix.needsUpdate = true;
  if (stones.instanceColor) stones.instanceColor.needsUpdate = true;
  group.add(stones);

  // ---------------- Villa im Norden mit Terrasse und Pool
  const white = std({ color: '#f2f0ea', roughness: 0.7 });
  const stoneClad = std({ color: '#8d8478', roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: '#7a9aa8', roughness: 0.1, metalness: 0.35, emissive: '#1c2a30' });
  const frame = std({ color: '#2a2a2a', roughness: 0.5 });
  const villa = new THREE.Group();
  const VZ = -r.d / 2 - 6.5;
  const g0 = new THREE.Mesh(new THREE.BoxGeometry(18, 3.2, 7), stoneClad);
  g0.position.set(0, 1.6, VZ);
  const gl0 = new THREE.Mesh(new THREE.PlaneGeometry(15, 2.7), glass);
  gl0.position.set(0, 1.45, VZ + 3.51);
  villa.add(g0, gl0);
  for (let i = 0; i <= 6; i++) {
    const mul = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.7, 0.08), frame);
    mul.position.set(-7.5 + i * 2.5, 1.45, VZ + 3.53);
    villa.add(mul);
  }
  const g1 = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 8.4), white);
  g1.position.set(-1.5, 4.7, VZ + 0.3);
  const gl1 = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.2), glass);
  gl1.position.set(-1.5, 4.6, VZ + 4.51);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(20, 0.3, 9.2), white);
  slab.position.set(0, 3.25, VZ + 0.6);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(15, 0.3, 9.4), white);
  roof.position.set(-1.5, 6.35, VZ + 0.4);
  villa.add(g1, gl1, slab, roof);
  // Glasgeländer am Balkon
  const railGlass = new THREE.MeshStandardMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.25, roughness: 0.05 });
  const rail = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 0.9), railGlass);
  rail.position.set(0, 3.85, VZ + 5.15);
  villa.add(rail);
  // Holzdeck vor der Villa
  const deckMat = std({ color: '#a07850', roughness: 0.85 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.12, 3.2), deckMat);
  deck.position.set(0, 0.06, VZ + 5.1);
  villa.add(deck);
  group.add(villa);
  // Pool (West der Terrasse)
  const pool = new THREE.Group();
  const coping = std({ color: '#e6e0d4', roughness: 0.8 });
  const PW = 7,
    PD = 3;
  const px = -6.8,
    pz = -r.d / 2 - 1.2;
  for (const [x, z, w, d] of [
    [0, -PD / 2 - 0.2, PW + 0.8, 0.4],
    [0, PD / 2 + 0.2, PW + 0.8, 0.4],
    [-PW / 2 - 0.2, 0, 0.4, PD],
    [PW / 2 + 0.2, 0, 0.4, PD],
  ]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), coping);
    c.position.set(x, 0.05, z);
    pool.add(c);
  }
  const poolTex = tex(256, 128, (g) => {
    g.fillStyle = '#2f9fc8';
    g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(220,250,255,${0.15 + Math.random() * 0.3})`;
      g.lineWidth = 1 + Math.random() * 2;
      g.beginPath();
      const x = Math.random() * 256,
        y = Math.random() * 128;
      g.moveTo(x, y);
      g.bezierCurveTo(x + 10, y - 6, x + 20, y + 6, x + 34, y);
      g.stroke();
    }
  });
  poolTex.wrapS = poolTex.wrapT = THREE.RepeatWrapping;
  const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD), new THREE.MeshStandardMaterial({ map: poolTex, roughness: 0.1, metalness: 0.1, emissive: '#1a6a8a', emissiveIntensity: 0.25 }));
  poolWater.rotation.x = -Math.PI / 2;
  poolWater.position.y = 0.03;
  pool.add(poolWater);
  // zwei Liegen
  const lounger = (x: number, z: number) => {
    const l = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 1.9), std({ color: '#f4f1ea' }));
    b.position.y = 0.3;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.7), std({ color: '#f4f1ea' }));
    back.position.set(0, 0.55, -0.75);
    back.rotation.x = 0.7;
    const towel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.9), std({ color: '#2f6fb0' }));
    towel.position.set(0, 0.37, 0.25);
    l.add(b, back, towel);
    l.position.set(x, 0, z);
    pool.add(l);
  };
  lounger(-PW / 2 + 1, PD / 2 + 1.3);
  lounger(-PW / 2 + 2.1, PD / 2 + 1.3);
  pool.position.set(px, 0, pz);
  group.add(pool);
  obstacles.push({ x: px - 1.5, z: pz, r: 1.8 }, { x: px + 1.5, z: pz, r: 1.8 });

  // ---------------- Kameriye (Gartenlaube) über dem Mitteltisch
  const timber = std({ color: '#7a4a28', roughness: 0.75 });
  const kam = new THREE.Group();
  const KS = 3.8,
    KH = 2.6;
  for (const [x, z] of [
    [-KS / 2, -KS / 2],
    [KS / 2, -KS / 2],
    [-KS / 2, KS / 2],
    [KS / 2, KS / 2],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, KH, 0.14), timber);
    post.position.set(x, KH / 2, z);
    post.castShadow = true;
    kam.add(post);
  }
  // Ringbalken
  for (const [x, z, w, d] of [
    [0, -KS / 2, KS + 0.2, 0.12],
    [0, KS / 2, KS + 0.2, 0.12],
    [-KS / 2, 0, 0.12, KS + 0.2],
    [KS / 2, 0, 0.12, KS + 0.2],
  ]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), timber);
    b.position.set(x, KH, z);
    kam.add(b);
  }
  // Brüstung (halbhohe Holzlatten) an drei Seiten, vorne offen
  for (const side of [0, 1, 2]) {
    const ang = [0, Math.PI / 2, -Math.PI / 2][side];
    const sg = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(KS, 0.06, 0.08), timber);
    top.position.y = 0.85;
    sg.add(top);
    for (let i = 0; i < 13; i++) {
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.03), timber);
      s2.position.set(-KS / 2 + 0.15 + (i * (KS - 0.3)) / 12, 0.42, 0);
      sg.add(s2);
    }
    sg.position.set(Math.sin(ang) * (KS / 2), 0, -Math.cos(ang) * (KS / 2));
    sg.rotation.y = -ang;
    kam.add(sg);
  }
  // Pyramidendach mit Bitumen-Schindeln + Bogenkante
  const shingle = tex(
    256,
    128,
    (g) => {
      g.fillStyle = '#7a2a1c';
      g.fillRect(0, 0, 256, 128);
      for (let y = 0; y < 128; y += 16)
        for (let x = (y / 16) % 2 ? -12 : 0; x < 256; x += 24) {
          g.fillStyle = `hsl(8,${50 + Math.random() * 12}%,${26 + Math.random() * 8}%)`;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 24, y);
          g.lineTo(x + 24, y + 10);
          g.arc(x + 12, y + 10, 12, 0, Math.PI);
          g.fill();
        }
    },
    [3, 3],
  );
  const roofM = new THREE.Mesh(new THREE.ConeGeometry(KS * 0.86, 1.3, 4, 1), std({ map: shingle, roughness: 0.9 }));
  roofM.rotation.y = Math.PI / 4;
  roofM.position.y = KH + 0.68;
  roofM.castShadow = true;
  kam.add(roofM);
  const scallop = new THREE.Mesh(new THREE.CylinderGeometry(KS * 0.86, KS * 0.86, 0.16, 4, 1, true), std({ color: '#5a1e14', side: THREE.DoubleSide }));
  scallop.rotation.y = Math.PI / 4;
  scallop.position.y = KH + 0.02;
  kam.add(scallop);
  group.add(kam);

  // ---------------- Weinlaube über dem Fenstertisch (Ost)
  const pg = new THREE.Group();
  const PGW = 3.6,
    PGD = 3.4,
    PGH = 2.6;
  for (const [x, z] of [
    [-PGW / 2, -PGD / 2],
    [PGW / 2, -PGD / 2],
    [-PGW / 2, PGD / 2],
    [PGW / 2, PGD / 2],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, PGH, 0.12), timber);
    post.position.set(x, PGH / 2, z);
    pg.add(post);
  }
  for (let i = 0; i <= 6; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, PGD + 0.4), timber);
    b.position.set(-PGW / 2 + (i * PGW) / 6, PGH + 0.05, 0);
    pg.add(b);
  }
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 });
  const nLeaves = Math.round((low ? 320 : 700) * Math.min(1.2, P + 0.3));
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.34), leafMat, nLeaves);
  for (let i = 0; i < nLeaves; i++) {
    q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (Math.random() - 0.5) * 0.9, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.6));
    const s = 0.7 + Math.random() * 0.7;
    m4.compose(v.set((Math.random() - 0.5) * (PGW + 0.3), PGH + 0.14 + Math.random() * 0.12, (Math.random() - 0.5) * (PGD + 0.3)), q, sc.set(s, s, s));
    leaves.setMatrixAt(i, m4);
    leaves.setColorAt(i, lc.setHSL(0.24 + Math.random() * 0.06, 0.45 + Math.random() * 0.2, 0.36 + Math.random() * 0.18));
  }
  pg.add(leaves);
  const grapes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 5), std({ color: '#5a2a5a', roughness: 0.35 }), 8 * 12);
  let gi = 0;
  for (let k = 0; k < 8; k++) {
    const cx = (k % 2 ? 1 : -1) * (0.9 + Math.random() * 0.6),
      cz = (Math.random() - 0.5) * PGD * 0.8;
    for (let i = 0; i < 12; i++) {
      const layer = Math.floor(i / 4);
      m4.makeTranslation(cx + (Math.random() - 0.5) * (0.1 - layer * 0.02), PGH - 0.05 - layer * 0.05, cz + (Math.random() - 0.5) * (0.1 - layer * 0.02));
      grapes.setMatrixAt(gi++, m4);
    }
  }
  pg.add(grapes);
  pg.position.set(4.6, 0, -0.9);
  group.add(pg);

  // ---------------- Bäume: Olive, Zitrone, Platane über der Tavla-Ecke, Zypressenreihen
  const bark = std({ color: '#6d5a44', roughness: 1 });
  const tree = (x: number, z: number, crown: string, fruit: string | null, s = 1, wide = 1) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.2 * s, 2.3 * s, 8), bark);
    trunk.position.y = 1.15 * s;
    trunk.castShadow = true;
    t.add(trunk);
    const crownG = new THREE.Group();
    const cm = std({ color: crown, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 7; i++) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry((0.6 + Math.random() * 0.4) * s, 1), cm);
      const a = (i / 7) * Math.PI * 2;
      c.position.set(Math.cos(a) * 0.7 * s * wide, (2.6 + Math.random() * 0.6) * s, Math.sin(a) * 0.7 * s * wide);
      c.castShadow = true;
      crownG.add(c);
    }
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85 * s, 1), cm);
    top.position.y = 3.2 * s;
    crownG.add(top);
    if (fruit) {
      const fr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06 * s, 8, 6), std({ color: fruit, roughness: 0.5 }), 24);
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = (0.85 + Math.random() * 0.5) * s * wide;
        m4.makeTranslation(Math.cos(a) * rr, (2.3 + Math.random() * 1.0) * s, Math.sin(a) * rr);
        fr.setMatrixAt(i, m4);
      }
      crownG.add(fr);
    }
    t.add(crownG);
    sway.push({ o: crownG, ph: Math.random() * 6, amp: 0.022 });
    t.position.set(x, 0, z);
    group.add(t);
    obstacles.push({ x, z, r: 0.45 * s });
  };
  tree(-4.2, 4.6, '#7a8a5a', '#3a3a2a', 1.0, 1.1); // Olive
  tree(-9.5, -3.2, '#3f6e2e', '#f2d23a', 0.95); // Zitrone
  tree(7.6, 3.6, '#4f7a35', null, 1.45, 1.3); // Platane über der Tavla-Ecke
  if (!low) tree(-3.4, z1 - 1.6, '#5a8a3a', null, 0.85);
  // Zypressen (Reihen am Rand)
  const cyp = new THREE.InstancedMesh(new THREE.ConeGeometry(0.55, 5.2, 8), std({ color: '#2f4f28', roughness: 1, flatShading: true }), 20);
  let ci = 0;
  for (const x of [-12.5, 12.5])
    for (let z = -8; z < z1; z += low ? 3.2 : 2.2) {
      if (ci >= 20) break;
      m4.makeTranslation(x + (Math.random() - 0.5) * 0.4, 2.6, z);
      cyp.setMatrixAt(ci++, m4);
    }
  cyp.count = ci;
  group.add(cyp);
  // Hecke + Natursteinmauer am Rand
  const wallM = std({ map: stoneWallTex(), roughness: 1 });
  for (const x of [-13.4, 13.4]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, z1 + 10), wallM);
    w.position.set(x, 0.5, (z1 - 10) / 2);
    group.add(w);
  }

  // ---------------- Blumenbeete
  const blossoms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 5), std({ color: '#ffffff', roughness: 0.6 }), 160);
  const bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 0), std({ color: '#3d6a2c', roughness: 1, flatShading: true }), 40);
  const bc = ['#d6233a', '#f07aa0', '#ffffff', '#9a7ad8', '#f0c23a', '#e0283a'];
  let bi2 = 0;
  const bed = (x0: number, z0: number, x1: number, z2: number, n: number) => {
    for (let i = 0; i < n && bi2 < 40; i++, bi2++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const x = x0 + (x1 - x0) * t,
        z = z0 + (z2 - z0) * t;
      m4.compose(v.set(x, 0.18, z), q.identity(), sc.set(1, 0.8 + Math.random() * 0.4, 1));
      bushes.setMatrixAt(bi2, m4);
      for (let k = 0; k < 4; k++) {
        m4.makeTranslation(x + (Math.random() - 0.5) * 0.35, 0.3 + Math.random() * 0.12, z + (Math.random() - 0.5) * 0.35);
        blossoms.setMatrixAt(bi2 * 4 + k, m4);
        blossoms.setColorAt(bi2 * 4 + k, lc.set(bc[(bi2 + k) % bc.length]));
      }
    }
  };
  bed(-9, -r.d / 2 + 0.6, -2.5, -r.d / 2 + 0.6, 12); // vor der Terrasse
  bed(2.5, -r.d / 2 + 0.6, 9, -r.d / 2 + 0.6, 12);
  bed(-2.4, 2.4, -2.4, 4.6, 5);
  bed(2.4, 2.4, 2.4, 4.6, 5);
  bushes.count = bi2;
  group.add(bushes, blossoms);

  // ---------------- Tuğla-Mangal (gemauerter Grill mit Schornstein) im Westen
  const brickTex = tex(
    256,
    256,
    (g) => {
      g.fillStyle = '#d8cfc0';
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 16)
        for (let x = (y / 16) % 2 ? -16 : 0; x < 256; x += 32) {
          g.fillStyle = `hsl(${10 + Math.random() * 8},${45 + Math.random() * 15}%,${36 + Math.random() * 10}%)`;
          g.fillRect(x + 1.5, y + 1.5, 29, 13);
        }
    },
    [2, 2],
  );
  const brick = std({ map: brickTex, roughness: 0.95 });
  const M = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.8), brick);
  base.position.y = 0.425;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.9), std({ color: '#b8ab98', roughness: 0.8 }));
  counter.position.y = 0.89;
  // Feuerraum: Rück- und Seitenwände, offen nach vorne
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 0.15), brick);
  back.position.set(0, 1.33, -0.33);
  const sL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.8, 0.8), brick);
  sL.position.set(-0.68, 1.33, 0);
  const sR = sL.clone();
  sR.position.x = 0.68;
  const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, 0.6, 4, 1), brick);
  hood.rotation.y = Math.PI / 4;
  hood.scale.set(1, 1, 0.62);
  hood.position.y = 2.03;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.5, 0.42), brick);
  chimney.position.y = 3.05;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.6), std({ color: '#5a4a3a' }));
  cap.position.y = 3.84;
  const steel = std({ color: '#2b2b2d', roughness: 0.5, metalness: 0.6 });
  const tray = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 0.5), steel);
  tray.position.set(0, 0.96, 0.05);
  M.add(base, counter, back, sL, sR, hood, chimney, cap, tray);
  // Holzkohle + Glut
  const coalG = new THREE.DodecahedronGeometry(0.035, 0);
  const coalDark = new THREE.InstancedMesh(coalG, std({ color: '#1c1a18', roughness: 1 }), 70);
  const emberMat = new THREE.MeshStandardMaterial({ color: '#3a1408', emissive: '#ff5a14', emissiveIntensity: 1.4, roughness: 1 });
  const embers = new THREE.InstancedMesh(coalG, emberMat, 36);
  const rnd3 = () => q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0));
  for (let i = 0; i < 70; i++) {
    m4.compose(v.set((Math.random() - 0.5) * 1.05, 1.0 + Math.random() * 0.04, 0.05 + (Math.random() - 0.5) * 0.42), rnd3(), sc.set(1, 1, 1));
    coalDark.setMatrixAt(i, m4);
  }
  for (let i = 0; i < 36; i++) {
    m4.compose(v.set((Math.random() - 0.5) * 1.0, 1.03 + Math.random() * 0.03, 0.05 + (Math.random() - 0.5) * 0.38), rnd3(), sc.set(0.9, 0.9, 0.9));
    embers.setMatrixAt(i, m4);
  }
  M.add(coalDark, embers);
  const grate = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.004, 0.5, 4), std({ color: '#777', metalness: 0.8, roughness: 0.4 }), 22);
  for (let i = 0; i < 22; i++) {
    m4.compose(v.set(-0.55 + (i * 1.1) / 21, 1.15, 0.05), q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), sc.set(1, 1, 1));
    grate.setMatrixAt(i, m4);
  }
  M.add(grate);
  // Adana-/Şiş-Spieße auf dem Rost
  const meat = std({ color: '#6a3018', roughness: 0.8 });
  const pepper = std({ color: '#3f8a2a', roughness: 0.6 });
  const tomato = std({ color: '#c8281e', roughness: 0.4 });
  const skewerM = std({ color: '#c0c0c0', metalness: 0.9, roughness: 0.3 });
  for (let k = 0; k < 6; k++) {
    const sk = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.7, 4), skewerM);
    rod.rotation.x = Math.PI / 2;
    sk.add(rod);
    if (k < 3) {
      // Adana: langes Hackfleisch am Spieß
      const kebab = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.42, 4, 8), meat);
      kebab.rotation.x = Math.PI / 2;
      sk.add(kebab);
    } else
      for (let i = 0; i < 6; i++) {
        const kind = k === 5 ? (i % 2 ? pepper : tomato) : i % 3 === 2 ? pepper : meat;
        const piece = kind === tomato ? new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), kind) : new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.045), kind);
        piece.position.z = -0.2 + i * 0.08;
        sk.add(piece);
      }
    sk.position.set(-0.45 + k * 0.18, 1.18, 0.05);
    M.add(sk);
  }
  // Arbeitsplatte daneben: Brett, Lavaş, Zwiebeln, Tomaten
  const prep = new THREE.Group();
  const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 0.8), brick);
  pBase.position.y = 0.425;
  const pTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.9), std({ color: '#b8ab98', roughness: 0.8 }));
  pTop.position.y = 0.89;
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.32), std({ color: '#b08a5a' }));
  board.position.set(-0.15, 0.945, 0.05);
  const lavas = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 18), std({ color: '#e8c890', roughness: 1 }));
  lavas.position.set(0.28, 0.955, -0.1);
  const onion = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std({ color: '#b8606a' }));
  onion.position.set(-0.05, 0.99, 0.05);
  const tom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), tomato);
  tom.position.set(-0.25, 0.985, 0.08);
  prep.add(pBase, pTop, board, lavas, onion, tom);
  prep.position.x = 1.3;
  M.add(prep);
  M.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  const MX = -r.w / 2 - 1.6,
    MZ = 0.9;
  M.position.set(MX, 0, MZ);
  M.rotation.y = Math.PI / 2;
  group.add(M);
  obstacles.push({ x: MX, z: MZ, r: 0.9 }, { x: MX, z: MZ - 1.3, r: 0.7 });
  let glow: THREE.PointLight | null = null;
  if (GFX.high) {
    glow = new THREE.PointLight('#ff7a2a', 1.0, 3.5, 2);
    glow.position.set(MX + 0.5, 1.3, MZ);
    group.add(glow);
  }
  // Rauch aus dem Schornstein + am Rost (wenige Sprites)
  const smokeTex = tex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });
  const puffs: THREE.Sprite[] = [];
  const nPuffs = GFX.eco ? 0 : Math.round(12 * P);
  for (let i = 0; i < nPuffs; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: '#d8d2c8', transparent: true, opacity: 0, depthWrite: false }));
    s.userData.age = (i / nPuffs) * 5;
    s.userData.top = i % 2 === 0;
    puffs.push(s);
    group.add(s);
  }

  // ---------------- Lounge (Ost) mit Sofa, Sesseln, Couchtisch und Çay
  const lounge = new THREE.Group();
  const rattan = std({ color: '#5a4030', roughness: 0.9 });
  const cush = std({ color: '#eee6d6', roughness: 1 });
  const sofa = (x: number, z: number, ry: number, w: number) => {
    const s = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, 0.85), rattan);
    b.position.y = 0.2;
    const c = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.14, 0.75), cush);
    c.position.y = 0.47;
    const bk = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, 0.18), rattan);
    bk.position.set(0, 0.6, -0.34);
    const bc2 = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.4, 0.14), cush);
    bc2.position.set(0, 0.72, -0.22);
    s.add(b, c, bk, bc2);
    for (let i = 0; i < Math.round(w / 0.7); i++) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.1), std({ color: ['#2f6fb0', '#c8902f', '#a8322a'][i % 3] }));
      pil.position.set(-w / 2 + 0.4 + i * 0.7, 0.72, -0.12);
      pil.rotation.x = -0.25;
      s.add(pil);
    }
    s.position.set(x, 0, z);
    s.rotation.y = ry;
    lounge.add(s);
  };
  sofa(0, -1.0, 0, 2.4);
  sofa(-1.45, 0.2, Math.PI / 2, 1.0);
  sofa(1.45, 0.2, -Math.PI / 2, 1.0);
  const ct = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 0.7), std({ color: '#8a6440', roughness: 0.7 }));
  ct.position.set(0, 0.175, 0.2);
  lounge.add(ct);
  // Çaydanlık + Gläser auf dem Couchtisch
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), std({ color: '#c0c0c4', metalness: 0.85, roughness: 0.25 }));
  kettle.scale.y = 0.85;
  kettle.position.set(-0.25, 0.43, 0.2);
  lounge.add(kettle);
  const teaM = new THREE.MeshStandardMaterial({ color: '#a33c0e', transparent: true, opacity: 0.85, roughness: 0.05 });
  for (let i = 0; i < 3; i++) {
    const gl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.017, 0.08, 10), teaM);
    gl2.position.set(0.1 + i * 0.12, 0.39, 0.25 + (i % 2) * 0.08);
    lounge.add(gl2);
  }
  // Sonnenschirm
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.5, 8, 1, true), std({ color: '#f2efe6', side: THREE.DoubleSide }));
  umb.position.set(1.8, 2.5, -1.2);
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), std({ color: '#8a6440' }));
  umbPole.position.set(1.8, 1.25, -1.2);
  lounge.add(umb, umbPole);
  lounge.position.set(9.0, 0, -4.6);
  group.add(lounge);
  obstacles.push({ x: 9.0, z: -4.6, r: 1.4 });

  // ---------------- Lichterketten (von der Laube zu Pfosten/Bäumen) + Laternen
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffcf6a', emissiveIntensity: 0.3 });
  const chains: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(-KS / 2, KH, -KS / 2), new THREE.Vector3(-9.5, 2.8, -3.2)],
    [new THREE.Vector3(KS / 2, KH, -KS / 2), new THREE.Vector3(4.6 - PGW / 2, PGH, -0.9 - PGD / 2)],
    [new THREE.Vector3(-KS / 2, KH, KS / 2), new THREE.Vector3(-4.2, 2.8, 4.6)],
    [new THREE.Vector3(KS / 2, KH, KS / 2), new THREE.Vector3(7.6, 3.2, 3.6)],
    [new THREE.Vector3(-4.2, 2.8, 4.6), new THREE.Vector3(-2.9, 2.9, z1 - 2.9)],
    [new THREE.Vector3(7.6, 3.2, 3.6), new THREE.Vector3(2.9, 2.9, z1 - 2.9)],
    [new THREE.Vector3(-2.9, 2.9, z1 - 2.9), new THREE.Vector3(2.9, 2.9, z1 - 2.9)],
  ];
  const N = 14;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), bulbMat, chains.length * N);
  let bi = 0;
  const pts: number[] = [];
  for (const [a, b] of chains) {
    let prev: THREE.Vector3 | null = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * 0.45;
      if (prev) pts.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
      prev = p;
      if (i > 0 && bi < chains.length * N) {
        m4.makeTranslation(p.x, p.y - 0.06, p.z);
        bulbs.setMatrixAt(bi++, m4);
      }
    }
  }
  bulbs.count = bi;
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  group.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#2a2420' })), bulbs);
  // Pfosten für die Kette über den Gartentischen
  for (const x of [-2.9, 2.9]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.9, 8), timber);
    p.position.set(x + (x < 0 ? -1.4 : 1.4), 1.45, z1 - 2.9);
    group.add(p);
  }
  const lanternGlass = new THREE.MeshStandardMaterial({ color: '#ffe6b0', emissive: '#ffb84a', emissiveIntensity: 0.2, transparent: true, opacity: 0.9 });
  const iron = std({ color: '#1e1e20', metalness: 0.5, roughness: 0.5 });
  for (const [x, z] of [
    [-0.9, -4],
    [0.9, -4],
    [-0.9, 3.4],
    [0.9, 3.4],
    [-6.2, 1.6],
    [6.4, -3],
  ]) {
    const l = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.9, 8), iron);
    post.position.y = 0.45;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), lanternGlass);
    box.position.y = 1.0;
    const capL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 4), iron);
    capL.position.y = 1.16;
    capL.rotation.y = Math.PI / 4;
    l.add(post, box, capL);
    l.position.set(x, 0, z);
    group.add(l);
  }

  // ---------------- Fernseher im Garten: Holzwand hinter jedem Bildschirm
  const tvWood = std({ color: '#5a3a22', roughness: 0.8 });
  for (const t of tvs) {
    const wall = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.5, t.h + 0.5, 0.08), tvWood);
    panel.position.z = -0.06;
    wall.add(panel);
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, t.pos.y + t.h / 2 + 0.25, 0.1), tvWood);
      post.position.set(sx * (t.w / 2 + 0.2), -(t.pos.y - (t.pos.y + t.h / 2 + 0.25) / 2), -0.1);
      wall.add(post);
    }
    const roofT = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.8, 0.06, 0.45), tvWood);
    roofT.position.set(0, t.h / 2 + 0.28, 0.12);
    wall.add(roofT);
    wall.position.copy(t.pos);
    wall.rotation.y = t.rotY;
    group.add(wall);
  }

  return {
    group,
    obstacles,
    setMode(mode) {
      const lit = mode !== 'day';
      bulbMat.emissiveIntensity = lit ? (mode === 'night' ? 2.4 : 1.5) : 0.3;
      lanternGlass.emissiveIntensity = lit ? (mode === 'night' ? 2.2 : 1.2) : 0.2;
      glass.emissive.set(mode === 'night' ? '#7a5a28' : mode === 'evening' ? '#4a3418' : '#1c2a30');
    },
    update(dt, t) {
      emberMat.emissiveIntensity = 1.2 + Math.sin(t * 3.1) * 0.25 + Math.sin(t * 7.3) * 0.15;
      if (glow) glow.intensity = 0.8 + Math.sin(t * 5.2) * 0.14 + Math.sin(t * 11) * 0.07;
      for (const s of sway) {
        s.o.rotation.z = Math.sin(t * 0.8 + s.ph) * s.amp;
        s.o.rotation.x = Math.sin(t * 0.6 + s.ph * 1.7) * s.amp * 0.6;
      }
      poolTex.offset.x += dt * 0.02;
      poolTex.offset.y += dt * 0.012;
      for (const s of puffs) {
        s.userData.age += dt;
        const k = (s.userData.age % 5) / 5;
        if (s.userData.top) s.position.set(MX + Math.sin(t * 0.4 + s.userData.age) * 0.2 + k * 0.6, 3.9 + k * 2.6, MZ + Math.cos(t * 0.5 + s.userData.age) * 0.2);
        else s.position.set(MX + 0.25 + k * 0.3, 1.25 + k * 0.8, MZ + Math.sin(t + s.userData.age) * 0.15);
        s.scale.setScalar((s.userData.top ? 0.5 : 0.25) + k * (s.userData.top ? 1.6 : 0.8));
        s.material.opacity = Math.sin(k * Math.PI) * (s.userData.top ? 0.28 : 0.18);
      }
    },
  };
}
