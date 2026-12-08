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

/** Rasen mit Steinweg (Kreuz zur Tür + Ring um die Pergola) */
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

export interface BahceRoom {
  group: THREE.Group;
  floorMat: THREE.Material;
  wallMat: THREE.Material;
  update(dt: number, t: number): void;
  setMode(mode: 'day' | 'evening' | 'night'): void;
}

export function buildBahce(r: Box, low: boolean): BahceRoom {
  const group = new THREE.Group();
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const sway: { o: THREE.Object3D; ph: number; amp: number }[] = [];
  const P = GFX.particles;

  // ---------------- Pergola mit Weinreben über dem Mitteltisch
  const timber = std({ color: '#7a5434', roughness: 0.85 });
  const pergola = new THREE.Group();
  const PW = 4.4,
    PD = 4.0,
    PH = 2.75;
  for (const [x, z] of [
    [-PW / 2, -PD / 2],
    [PW / 2, -PD / 2],
    [-PW / 2, PD / 2],
    [PW / 2, PD / 2],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, PH, 0.14), timber);
    post.position.set(x, PH / 2, z);
    post.castShadow = true;
    pergola.add(post);
  }
  for (const z of [-PD / 2, PD / 2]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.5, 0.16, 0.12), timber);
    b.position.set(0, PH, z);
    pergola.add(b);
  }
  for (let i = 0; i <= 8; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, PD + 0.5), timber);
    b.position.set(-PW / 2 + (i * PW) / 8, PH + 0.12, 0);
    pergola.add(b);
  }
  group.add(pergola);
  // Blätter (Instanzen) auf der Pergola und an der Nordwand
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8, color: '#ffffff' });
  const leafGeo = new THREE.PlaneGeometry(0.34, 0.34);
  const nLeaves = Math.round((low ? 520 : 1100) * Math.min(1.2, P + 0.3));
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, nLeaves);
  const lc = new THREE.Color();
  let li = 0;
  const addLeaf = (x: number, y: number, z: number, facing: 'up' | 'wall-n' | 'wall-e' | 'wall-w') => {
    if (li >= nLeaves) return;
    const e = new THREE.Euler();
    if (facing === 'up') e.set(-Math.PI / 2 + (Math.random() - 0.5) * 0.9, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.6);
    else if (facing === 'wall-n') e.set((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, Math.random() * Math.PI * 2);
    else e.set((Math.random() - 0.5) * 0.6, facing === 'wall-e' ? -Math.PI / 2 : Math.PI / 2, Math.random() * Math.PI * 2);
    q.setFromEuler(e);
    const s = 0.7 + Math.random() * 0.7;
    m4.compose(v.set(x, y, z), q, sc.set(s, s, s));
    leaves.setMatrixAt(li, m4);
    leaves.setColorAt(li, lc.setHSL(0.24 + Math.random() * 0.06, 0.45 + Math.random() * 0.2, 0.38 + Math.random() * 0.18));
    li++;
  };
  for (let i = 0; i < nLeaves * 0.55; i++) addLeaf((Math.random() - 0.5) * (PW + 0.4), PH + 0.2 + Math.random() * 0.12, (Math.random() - 0.5) * (PD + 0.4), 'up');
  // Efeu an der Nordwand (zwischen Theke und Ecken) und Ostwand
  for (let i = 0; i < nLeaves * 0.25; i++) {
    const x = -r.w / 2 + 0.4 + Math.random() * 4.2;
    const y = 0.6 + Math.random() * Math.random() * 2.6;
    addLeaf(x, y, -r.d / 2 + 0.05, 'wall-n');
  }
  for (let i = 0; li < nLeaves; i++) addLeaf(r.w / 2 - 0.05, 0.5 + Math.random() * Math.random() * 2.7, -r.d / 2 + 0.6 + Math.random() * 3.2, 'wall-e');
  leaves.count = li;
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  group.add(leaves);
  // Trauben unter der Pergola
  const grapeMat = std({ color: '#5a2a5a', roughness: 0.35 });
  const nG = low ? 8 : 16;
  const grapes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 5), grapeMat, nG * 14);
  let gi = 0;
  for (let k = 0; k < nG; k++) {
    const cx = (Math.random() - 0.5) * PW * 0.9,
      cz = (Math.random() - 0.5) * PD * 0.9;
    // nicht direkt über dem Tisch hängen
    if (Math.abs(cx) < 0.9 && Math.abs(cz) < 0.9) continue;
    for (let i = 0; i < 14; i++) {
      const layer = Math.floor(i / 4);
      m4.makeTranslation(cx + (Math.random() - 0.5) * (0.1 - layer * 0.02), PH - 0.05 - layer * 0.05, cz + (Math.random() - 0.5) * (0.1 - layer * 0.02));
      grapes.setMatrixAt(gi++, m4);
    }
  }
  grapes.count = gi;
  group.add(grapes);

  // ---------------- Obstbäume (Feige NW, Zitrone NO)
  const bark = std({ color: '#6d5a44', roughness: 1 });
  const tree = (x: number, z: number, crown: string, fruit: string | null, s = 1) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.17 * s, 2.2 * s, 8), bark);
    trunk.position.y = 1.1 * s;
    trunk.castShadow = true;
    t.add(trunk);
    for (const [bx, bz, br] of [
      [0.35, 0.1, -0.6],
      [-0.3, -0.15, 0.7],
    ]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * s, 0.07 * s, 1.0 * s, 6), bark);
      b.position.set(bx * s, 2.0 * s, bz * s);
      b.rotation.z = br;
      t.add(b);
    }
    const crownG = new THREE.Group();
    const cm = std({ color: crown, roughness: 0.9, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry((0.55 + Math.random() * 0.35) * s, 1), cm);
      const a = (i / 6) * Math.PI * 2;
      c.position.set(Math.cos(a) * 0.55 * s, (2.6 + Math.random() * 0.6) * s, Math.sin(a) * 0.55 * s);
      c.castShadow = true;
      crownG.add(c);
    }
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75 * s, 1), cm);
    top.position.y = 3.15 * s;
    crownG.add(top);
    if (fruit) {
      const fm = std({ color: fruit, roughness: 0.5 });
      const fr = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06 * s, 8, 6), fm, 22);
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * Math.PI * 2;
        const rr = (0.75 + Math.random() * 0.45) * s;
        m4.makeTranslation(Math.cos(a) * rr, (2.3 + Math.random() * 1.0) * s, Math.sin(a) * rr);
        fr.setMatrixAt(i, m4);
      }
      crownG.add(fr);
    }
    t.add(crownG);
    sway.push({ o: crownG, ph: Math.random() * 6, amp: 0.025 });
    t.position.set(x, 0, z);
    group.add(t);
  };
  tree(-r.w / 2 + 1.0, -r.d / 2 + 1.0, '#4f7a35', '#6a3a5a', 1.05);
  tree(r.w / 2 - 1.1, -r.d / 2 + 2.6, '#3f6e2e', '#f2d23a', 0.95);
  if (!low) tree(-r.w / 2 + 0.9, r.d / 2 - 1.2, '#5a8a3a', null, 0.8);

  // ---------------- Blumenbeete (Nordwand links) mit Rosen und Lavendel
  const bedEdge = std({ color: '#a8977c', roughness: 1 });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.5), bedEdge);
  bed.position.set(-r.w / 2 + 2.6, 0.09, -r.d / 2 + 0.3);
  group.add(bed);
  const soil = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.02, 0.42), std({ color: '#4a3020' }));
  soil.position.set(bed.position.x, 0.18, bed.position.z);
  group.add(soil);
  const blossoms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 5), std({ color: '#ffffff', roughness: 0.6 }), 90);
  const bushes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.16, 0), std({ color: '#3d6a2c', roughness: 1, flatShading: true }), 18);
  const bc = ['#d6233a', '#f07aa0', '#ffffff', '#9a7ad8', '#f0c23a'];
  for (let i = 0; i < 18; i++) {
    const x = bed.position.x - 2 + (i / 17) * 4;
    m4.compose(v.set(x, 0.3, bed.position.z + (Math.random() - 0.5) * 0.15), q.identity(), sc.set(1, 0.8 + Math.random() * 0.4, 1));
    bushes.setMatrixAt(i, m4);
    for (let k = 0; k < 5; k++) {
      m4.makeTranslation(x + (Math.random() - 0.5) * 0.25, 0.38 + Math.random() * 0.12, bed.position.z + (Math.random() - 0.5) * 0.25);
      blossoms.setMatrixAt(i * 5 + k, m4);
      blossoms.setColorAt(i * 5 + k, lc.set(bc[(i + k) % bc.length]));
    }
  }
  group.add(bushes, blossoms);
  // Saksı-Blumen (Tontöpfe mit Geranien) an der Südwand
  const terracotta = std({ color: '#b5603a', roughness: 0.9 });
  const potG = new THREE.CylinderGeometry(0.16, 0.12, 0.26, 10);
  const pots = new THREE.InstancedMesh(potG, terracotta, 8);
  const ger = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.17, 0), std({ color: '#3f6b32', flatShading: true }), 8);
  const gb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 5), std({ color: '#e0283a' }), 32);
  for (let i = 0; i < 8; i++) {
    const x = (i < 4 ? -r.w / 2 + 1.6 + i * 0.5 : 1.0 + (i - 4) * 0.5);
    const z = r.d / 2 - 0.35;
    m4.makeTranslation(x, 0.13, z);
    pots.setMatrixAt(i, m4);
    m4.makeTranslation(x, 0.36, z);
    ger.setMatrixAt(i, m4);
    for (let k = 0; k < 4; k++) {
      m4.makeTranslation(x + (Math.random() - 0.5) * 0.2, 0.46 + Math.random() * 0.06, z + (Math.random() - 0.5) * 0.2);
      gb.setMatrixAt(i * 4 + k, m4);
    }
  }
  group.add(pots, ger, gb);

  // ---------------- Brunnen (Südwest)
  const fountain = new THREE.Group();
  const stoneM = std({ color: '#cfc4b0', roughness: 0.8 });
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.82, 0.45, 8, 1, true), stoneM);
  basin.position.y = 0.225;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 6, 8), stoneM);
  rim.rotation.x = Math.PI / 2;
  rim.rotation.z = Math.PI / 8;
  rim.position.y = 0.45;
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.78, 8), stoneM);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.y = 0.05;
  const waterTex = tex(128, 128, (g) => {
    g.fillStyle = '#3c7a94';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(210,240,255,${0.15 + Math.random() * 0.25})`;
      g.beginPath();
      g.arc(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 20, 0, Math.PI * 2);
      g.stroke();
    }
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.72, 8), new THREE.MeshStandardMaterial({ map: waterTex, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.9 }));
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.36;
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.8, 8), stoneM);
  column.position.y = 0.6;
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), stoneM);
  bowl.position.y = 1.05;
  const jetMat = new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.22, depthWrite: false });
  const jets: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.016, 0.42, 5, 1, true), jetMat);
    jet.position.set(Math.cos(a) * 0.3, 0.86, Math.sin(a) * 0.3);
    jet.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
    jets.push(jet);
    fountain.add(jet);
  }
  fountain.add(basin, rim, bottom, water, column, bowl);
  fountain.position.set(-r.w / 2 + 1.6, 0, r.d / 2 - 2.0);
  group.add(fountain);

  // ---------------- Sitzgruppe: Bank mit Minder-Kissen (Ostwand, Süd)
  const cushionCols = ['#a8322a', '#c8902f', '#2f5a6a', '#7a2a4a'];
  const benchG = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.6), timber);
  seat.position.y = 0.42;
  benchG.add(seat);
  for (const x of [-1.1, 0, 1.1]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.5), timber);
    l.position.set(x, 0.21, 0);
    benchG.add(l);
  }
  cushionCols.forEach((c, i) => {
    const cu = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.55), std({ color: c, roughness: 1 }));
    cu.position.set(-0.9 + i * 0.6, 0.51, 0);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.14), std({ color: c, roughness: 1 }));
    back.position.set(-0.9 + i * 0.6, 0.75, -0.24);
    back.rotation.x = -0.15;
    benchG.add(cu, back);
  });
  benchG.position.set(r.w / 2 - 0.4, 0, r.d / 2 - 1.3);
  benchG.rotation.y = -Math.PI / 2;
  group.add(benchG);

  // ---------------- Mangal (Westwand, Mitte)
  const mangal = new THREE.Group();
  const steel = std({ color: '#2b2b2d', roughness: 0.5, metalness: 0.6 });
  const MW = 1.0,
    MD = 0.36;
  const tray = new THREE.Mesh(new THREE.BoxGeometry(MW, 0.04, MD), steel);
  tray.position.y = 0.72;
  mangal.add(tray);
  for (const [sx, sz, lw, ld] of [
    [0, MD / 2, MW, 0.02],
    [0, -MD / 2, MW, 0.02],
    [MW / 2, 0, 0.02, MD],
    [-MW / 2, 0, 0.02, MD],
  ]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.2, ld), steel);
    side.position.set(sx, 0.82, sz);
    mangal.add(side);
  }
  for (const [lx, lz] of [
    [-MW / 2 + 0.04, -MD / 2 + 0.03],
    [MW / 2 - 0.04, -MD / 2 + 0.03],
    [-MW / 2 + 0.04, MD / 2 - 0.03],
    [MW / 2 - 0.04, MD / 2 - 0.03],
  ]) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.72, 6), steel);
    l.position.set(lx, 0.36, lz);
    mangal.add(l);
  }
  // Holzkohle: dunkle Stücke + glühende Stücke
  const coalG = new THREE.DodecahedronGeometry(0.035, 0);
  const coalDark = new THREE.InstancedMesh(coalG, std({ color: '#1c1a18', roughness: 1 }), 70);
  const emberMat = new THREE.MeshStandardMaterial({ color: '#3a1408', emissive: '#ff5a14', emissiveIntensity: 1.4, roughness: 1 });
  const embers = new THREE.InstancedMesh(coalG, emberMat, 36);
  for (let i = 0; i < 70; i++) {
    m4.compose(v.set((Math.random() - 0.5) * (MW - 0.08), 0.77 + Math.random() * 0.04, (Math.random() - 0.5) * (MD - 0.06)), q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0)), sc.set(1, 1, 1));
    coalDark.setMatrixAt(i, m4);
  }
  for (let i = 0; i < 36; i++) {
    m4.compose(v.set((Math.random() - 0.5) * (MW - 0.12), 0.8 + Math.random() * 0.03, (Math.random() - 0.5) * (MD - 0.08)), q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0)), sc.set(0.9, 0.9, 0.9));
    embers.setMatrixAt(i, m4);
  }
  mangal.add(coalDark, embers);
  // Rost
  const grate = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.004, MD, 4), std({ color: '#777', metalness: 0.8, roughness: 0.4 }), 20);
  for (let i = 0; i < 20; i++) {
    m4.compose(v.set(-MW / 2 + 0.03 + (i * (MW - 0.06)) / 19, 0.92, 0), q.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), sc.set(1, 1, 1));
    grate.setMatrixAt(i, m4);
  }
  mangal.add(grate);
  // Şiş-Spieße mit Fleisch, Paprika, Tomate
  const meat = std({ color: '#6a3018', roughness: 0.8 });
  const pepper = std({ color: '#3f8a2a', roughness: 0.6 });
  const tomato = std({ color: '#c8281e', roughness: 0.4 });
  const skewerM = std({ color: '#c0c0c0', metalness: 0.9, roughness: 0.3 });
  for (let k = 0; k < 5; k++) {
    const sk = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.62, 4), skewerM);
    rod.rotation.x = Math.PI / 2;
    sk.add(rod);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.08), std({ color: '#3a2414' }));
    handle.position.z = 0.33;
    sk.add(handle);
    for (let i = 0; i < 6; i++) {
      const z = -0.2 + i * 0.08;
      const kind = k === 2 ? (i % 2 ? pepper : tomato) : i % 3 === 2 ? pepper : meat;
      const piece = kind === tomato ? new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), kind) : new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.045), kind);
      piece.position.z = z;
      piece.rotation.z = Math.random();
      sk.add(piece);
    }
    sk.position.set(-MW / 2 + 0.15 + k * 0.17, 0.95, 0.05);
    mangal.add(sk);
  }
  // Grillzange + Fächer (Yelpaze) auf dem Rand
  const tongs = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.01, 0.36), skewerM);
  tongs.position.set(MW / 2 + 0.06, 0.9, 0.05);
  tongs.rotation.y = 0.2;
  const fan = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12, 0, Math.PI), std({ color: '#c8902f', side: THREE.DoubleSide }));
  fan.position.set(MW / 2 + 0.15, 0.78, -0.15);
  fan.rotation.set(-1.2, 0.4, 0);
  mangal.add(tongs, fan);
  // Beistelltisch mit Lavaş, Tomaten, Zwiebeln
  const side = new THREE.Group();
  const stop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.5), timber);
  stop.position.y = 0.7;
  side.add(stop);
  for (const [lx, lz] of [
    [-0.25, -0.2],
    [0.25, -0.2],
    [-0.25, 0.2],
    [0.25, 0.2],
  ]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.7, 0.04), timber);
    l.position.set(lx, 0.35, lz);
    side.add(l);
  }
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.02, 20), std({ color: '#f4f1ea', roughness: 0.3 }));
  plate.position.set(-0.1, 0.73, 0);
  const lavas = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16), std({ color: '#e8c890', roughness: 1 }));
  lavas.position.set(-0.1, 0.755, 0);
  const onion = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std({ color: '#b8606a' }));
  onion.position.set(0.17, 0.77, 0.1);
  const tom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), tomato);
  tom.position.set(0.18, 0.765, -0.06);
  side.add(plate, lavas, onion, tom);
  side.position.set(0, 0, 0.75);
  mangal.add(side);
  mangal.position.set(-r.w / 2 + 0.55, 0, -0.9);
  mangal.rotation.y = Math.PI / 2;
  mangal.traverse((o) => ((o as THREE.Mesh).castShadow = true));
  group.add(mangal);
  // Glut-Licht (nur ab Stufe „hoch“)
  let glow: THREE.PointLight | null = null;
  if (GFX.high) {
    glow = new THREE.PointLight('#ff7a2a', 0.8, 3.2, 2);
    glow.position.set(-r.w / 2 + 0.7, 1.05, -0.9);
    group.add(glow);
  }
  // Rauch: wenige Sprites im Kreislauf
  const smokeTex = tex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    gr.addColorStop(0, 'rgba(255,255,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  });
  const puffs: THREE.Sprite[] = [];
  const nPuffs = GFX.eco ? 0 : Math.round(10 * P);
  for (let i = 0; i < nPuffs; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: '#dcd6cc', transparent: true, opacity: 0, depthWrite: false }));
    s.userData.age = (i / nPuffs) * 4;
    puffs.push(s);
    group.add(s);
  }
  const smokeOrigin = new THREE.Vector3(-r.w / 2 + 0.6, 1.0, -0.9);

  // ---------------- Lichterketten (Zickzack über den Hof) + Gartenlaternen
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffcf6a', emissiveIntensity: 0.3 });
  const wire = new THREE.LineBasicMaterial({ color: '#2a2420' });
  const chains: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(-r.w / 2, 3.1, -2.6), new THREE.Vector3(r.w / 2, 3.1, -1.2)],
    [new THREE.Vector3(-r.w / 2, 3.1, 1.0), new THREE.Vector3(r.w / 2, 3.1, 2.6)],
    [new THREE.Vector3(-r.w / 2, 3.1, 3.8), new THREE.Vector3(r.w / 2, 3.1, 4.2)],
    [new THREE.Vector3(-3.5, 3.2, -r.d / 2), new THREE.Vector3(-2.5, 3.2, r.d / 2)],
    [new THREE.Vector3(3.2, 3.2, -r.d / 2), new THREE.Vector3(2.4, 3.2, r.d / 2)],
  ];
  const nb = chains.length * 16;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), bulbMat, nb);
  let bi = 0;
  const pts: number[] = [];
  for (const [a, b] of chains) {
    const N = 16;
    let prev: THREE.Vector3 | null = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = a.clone().lerp(b, t);
      p.y -= Math.sin(t * Math.PI) * 0.55;
      if (prev) pts.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
      prev = p;
      if (i > 0 && i < N + 1 && bi < nb) {
        m4.makeTranslation(p.x, p.y - 0.06, p.z);
        bulbs.setMatrixAt(bi++, m4);
      }
    }
  }
  bulbs.count = bi;
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  group.add(new THREE.LineSegments(wg, wire), bulbs);
  // Laternen an den Wegecken
  const lanternGlass = new THREE.MeshStandardMaterial({ color: '#ffe6b0', emissive: '#ffb84a', emissiveIntensity: 0.2, transparent: true, opacity: 0.9 });
  const iron = std({ color: '#1e1e20', metalness: 0.5, roughness: 0.5 });
  for (const [x, z] of [
    [-1.6, 3.4],
    [0.4, 3.4],
    [-2.6, -2.4],
    [2.6, -2.4],
  ]) {
    const l = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 1.1, 8), iron);
    post.position.y = 0.55;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), lanternGlass);
    box.position.y = 1.2;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 4), iron);
    cap.position.y = 1.36;
    cap.rotation.y = Math.PI / 4;
    l.add(post, box, cap);
    l.position.set(x, 0, z);
    group.add(l);
  }

  // ---------------- Teekanne auf dem kleinen Holzkohleofen (Semaver-Ecke an der Bank)
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), std({ color: '#c0c0c4', metalness: 0.85, roughness: 0.25 }));
  kettle.scale.y = 0.85;
  kettle.position.set(r.w / 2 - 0.45, 0.62, r.d / 2 - 2.75);
  group.add(kettle);

  let t0 = 0;
  return {
    group,
    floorMat: std({ map: lawnTex(r), roughness: 1 }),
    wallMat: std({ map: stoneWallTex(), roughness: 0.95 }),
    setMode(mode) {
      const lit = mode !== 'day';
      bulbMat.emissiveIntensity = lit ? (mode === 'night' ? 2.4 : 1.5) : 0.3;
      lanternGlass.emissiveIntensity = lit ? (mode === 'night' ? 2.2 : 1.2) : 0.2;
    },
    update(dt, t) {
      t0 += dt;
      // Glut pulsiert
      emberMat.emissiveIntensity = 1.2 + Math.sin(t * 3.1) * 0.25 + Math.sin(t * 7.3) * 0.15;
      if (glow) glow.intensity = 0.65 + Math.sin(t * 5.2) * 0.12 + Math.sin(t * 11) * 0.06;
      // Wind in den Kronen
      for (const s of sway) {
        s.o.rotation.z = Math.sin(t * 0.8 + s.ph) * s.amp;
        s.o.rotation.x = Math.sin(t * 0.6 + s.ph * 1.7) * s.amp * 0.6;
      }
      // Wasser
      waterTex.offset.x += dt * 0.03;
      waterTex.offset.y += dt * 0.02;
      for (let i = 0; i < jets.length; i++) jets[i].scale.y = 0.92 + Math.sin(t * 6 + i) * 0.08;
      // Rauch steigt, wird größer und blasser
      for (const s of puffs) {
        s.userData.age += dt;
        const a = s.userData.age % 4;
        const k = a / 4;
        s.position.set(smokeOrigin.x + Math.sin(t * 0.7 + s.userData.age) * 0.15 + k * 0.4, smokeOrigin.y + k * 1.8, smokeOrigin.z + Math.cos(t * 0.5 + s.userData.age) * 0.12);
        s.scale.setScalar(0.25 + k * 0.9);
        s.material.opacity = Math.sin(k * Math.PI) * 0.22;
      }
      void t0;
    },
  };
}

/**
 * Außenwelt für die Bahçe: ruhiges Wohnviertel (Mahalle) statt Hochhäusern und Verkehr –
 * zweistöckige Häuser mit Ziegeldächern, Gasse mit Kopfsteinpflaster, Bäume, Minarett in der Ferne.
 * Alles in wenigen Meshes (zusammengefasst).
 */
export function buildMahalle(z1: number, cafeHalfW: number, facadeZ: number, low: boolean) {
  const G = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), std({ color: '#7d8a5c', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.04, z1 - 20);
  G.add(ground);
  // Gasse vor dem Haus
  const lane = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 6),
    std({
      roughness: 1,
      map: (() => {
        const t = tex(256, 64, (g) => {
          g.fillStyle = '#9a8f7e';
          g.fillRect(0, 0, 256, 64);
          for (let y = 0; y < 64; y += 10)
            for (let x = (y / 10) % 2 ? 0 : 8; x < 256; x += 16) {
              g.fillStyle = `hsl(32,${8 + Math.random() * 8}%,${48 + Math.random() * 14}%)`;
              g.beginPath();
              g.roundRect(x + 1, y + 1, 14, 8, 3);
              g.fill();
            }
        });
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(40, 2);
        return t;
      })(),
    }),
  );
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(0, 0.005, z1 + 3);
  G.add(lane);
  // Fenster-Textur für die Häuser
  const facade = (col: string) =>
    tex(256, 256, (g) => {
      g.fillStyle = col;
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
        g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      }
      for (const y of [40, 150])
        for (const x of [36, 150]) {
          g.fillStyle = '#3a4a58';
          g.fillRect(x, y, 70, 80);
          g.fillStyle = '#f4efe4';
          g.fillRect(x - 6, y - 6, 82, 6);
          g.fillRect(x + 33, y, 4, 80);
          g.fillStyle = '#4a6a42';
          g.fillRect(x - 18, y, 14, 80);
          g.fillRect(x + 74, y, 14, 80);
        }
    });
  const cols = ['#efe3cf', '#e8c9a8', '#dfe6e2', '#f0d9c8', '#e4d2a8', '#d8b8a0'];
  const mats = cols.map((c) => std({ map: facade(c), roughness: 0.95 }));
  const roofMat = std({ color: '#a8482e', roughness: 0.9, flatShading: true });
  const house = (x: number, z: number, w: number, d: number, h: number, i: number, ry = 0) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats[i % mats.length]);
    body.position.y = h / 2;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.3, 1.8, 4, 1), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    roof.position.y = h + 0.9;
    // Erker (Cumba) bei jedem zweiten Haus
    g.add(body, roof);
    if (i % 2 === 0) {
      const cumba = new THREE.Mesh(new THREE.BoxGeometry(w * 0.45, h * 0.32, 0.8), mats[(i + 2) % mats.length]);
      cumba.position.set(0, h * 0.68, d / 2 + 0.4);
      g.add(cumba);
    }
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    G.add(g);
  };
  let i = 0;
  // Nachbarhäuser links/rechts vom Kahvehane
  for (const s of [-1, 1]) {
    house(s * (cafeHalfW + 4.2), facadeZ - 5, 7, 9, 6.2, i++);
    house(s * (cafeHalfW + 11.5), facadeZ - 4, 7, 8, 5.4, i++);
    if (!low) house(s * (cafeHalfW + 18.5), facadeZ - 4.5, 6.5, 8, 6.6, i++);
  }
  // hinter dem Hof (Norden)
  for (let k = -2; k <= 2; k++) house(k * 8.5, facadeZ - 18, 7, 8, 5.8 + (k % 2) * 1.2, i++);
  // gegenüber der Gasse (Süden)
  for (let k = -3; k <= 3; k++) if (low ? k % 2 === 0 : true) house(k * 8 + 2, z1 + 10, 7, 7, 5.6 + ((k + 3) % 3) * 0.9, i++, Math.PI);
  // Bäume
  const trunkM = std({ color: '#6d5a44' });
  const leafM = std({ color: '#4f7a35', flatShading: true });
  for (const [x, z, s] of [
    [-12, z1 + 5.5, 1.2],
    [9, z1 + 5.8, 1.0],
    [20, z1 + 6, 1.1],
    [-24, z1 + 6, 1.3],
    [-15, facadeZ - 12, 1.4],
    [15, facadeZ - 12, 1.3],
  ] as [number, number, number][]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * s, 0.25 * s, 3 * s, 6), trunkM);
    t.position.set(x, 1.5 * s, z);
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 * s, 1), leafM);
    c.position.set(x, 3.6 * s, z);
    G.add(t, c);
  }
  // Moschee in der Ferne
  const stoneM = std({ color: '#d8d0c2', roughness: 1 });
  const mosque = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), stoneM);
  dome.position.y = 10;
  const base = new THREE.Mesh(new THREE.BoxGeometry(12, 10, 12), stoneM);
  base.position.y = 5;
  const min = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 26, 10), stoneM);
  min.position.set(9, 13, 0);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3.5, 10), std({ color: '#6b7a8a' }));
  cap.position.set(9, 27.7, 0);
  mosque.add(dome, base, min, cap);
  mosque.position.set(-30, 0, facadeZ - 55);
  G.add(mosque);
  return G;
}
