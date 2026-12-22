// Kahvehane-Räume (Shop): Eski, Gece, Modern, Boğaz – plus Deluxe (deluxe.ts).
// Jeder Raum ersetzt Boden/Wände/Decke und bringt eigene Ausstattung mit.
// Prozedural gebaut (keine Downloads), sparsam: höchstens ein zusätzliches Licht.

import { buildToraman } from './toraman.ts';
import * as THREE from 'three';
import { buildDeluxe, buildAquarium } from './deluxe.ts';
import { woodFloor } from './decor.ts';
import { buildBahce } from './bahce.ts';

export interface RoomTheme {
  group: THREE.Group;
  floorMat?: THREE.Material;
  wallMat?: THREE.Material;
  ceilMat?: THREE.Material;
  /** Teile des klassischen Raums, die ausgeblendet werden (beams, bands, portraits, lamps, fan, sign, windows) */
  hide: string[];
  giantTv?: boolean;
  flagWest?: boolean;
  lampColor?: string;
  /** Faktor für die Deckenlichter */
  lampMul?: number;
  /** Tageszeit erzwingen (z. B. Gece = immer Nacht) */
  forceMode?: 'day' | 'evening' | 'night';
  /** Regen draußen */
  rain?: boolean;
  /** Außenwelt: 'sea' = Bosporus-Ufer statt Straße */
  outside?: 'sea' | 'village';
  /** Außenwelt ohne Gebäude: Kahvehane (Wände, Theke, Vorgarten) wird ausgeblendet */
  outdoor?: boolean;
  /** Chill-Plätze (Sofas, Liegen): sitzen ohne Okey-Tisch; f = Blickrichtung, y = Sitzhöhe */
  spots?: { x: number; z: number; fx: number; fz: number; y: number }[];
  /** freies Laufen im Gelände (Dorf): Boden-Höhe (null = außerhalb) und Gebäude/Zäune */
  /** eigene Plätze der Fernseher (Reihenfolge wie in der Szene) */
  tvs?: { pos: THREE.Vector3; rotY: number }[];
  /** eigene Plätze der Spieltische (Reihenfolge wie `SPOTS`) */
  tables?: { x: number; z: number }[];
  /** Plätze der vier Nebentische (null = weglassen) */
  npcTables?: ({ x: number; z: number } | null)[];
  walk?: { ground(x: number, z: number): number | null; blocked(x: number, z: number): boolean };
  /** zusätzliche Hindernisse beim Laufen */
  obstacles?: { x: number; z: number; r: number }[];
  /** offener Himmel (keine Decke) */
  openSky?: boolean;
  /** Möbel passend zur Welt (Farben für Tische und Stühle) */
  furniture?: { table: string; chair: string; seat: string; seatRough?: number };
  /** Tageszeit-Wechsel (Lichterketten usw.) */
  setMode?(mode: 'day' | 'evening' | 'night'): void;
  update?(dt: number, t: number): void;
}

type Box = { w: number; d: number; h: number };

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c });
const noise = (g: CanvasRenderingContext2D, w: number, h: number, n: number, col: () => string, size = 2) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = col();
    g.fillRect(Math.random() * w, Math.random() * h, size * Math.random() + 0.5, size * Math.random() + 0.5);
  }
};
/** Wände der drei Innenseiten (Nord, West, Ost) */
const WALLS = (r: Box): [number, number, number, number][] => [
  [0, -r.d / 2, 0, r.w],
  [-r.w / 2, 0, Math.PI / 2, r.d],
  [r.w / 2, 0, -Math.PI / 2, r.d],
];
function along(group: THREE.Group, r: Box, make: (len: number) => THREE.Object3D, y: number, inset = 0.995, skip?: (i: number) => boolean) {
  WALLS(r).forEach(([x, z, ry, len], i) => {
    if (skip?.(i)) return;
    const o = make(len);
    o.position.set(x * inset, y, z * inset);
    o.rotation.y = ry;
    group.add(o);
  });
}
function frame(img: THREE.Texture, w: number, h: number, frameCol = '#3b2416') {
  const g = new THREE.Group();
  const f = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.03), std({ color: frameCol, roughness: 0.5 }));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std({ map: img, roughness: 0.8 }));
  p.position.z = 0.017;
  g.add(f, p);
  return g;
}

// =============================================================== Eski Kahvehane
function oldPlanks() {
  return tex(
    512,
    512,
    (g) => {
      const n = 8;
      for (let i = 0; i < n; i++) {
        const l = 30 + Math.random() * 18;
        g.fillStyle = `hsl(25,40%,${l * 0.55}%)`;
        g.fillRect(0, (i * 512) / n, 512, 512 / n);
        for (let k = 0; k < 40; k++) {
          g.strokeStyle = `rgba(20,10,4,${0.1 + Math.random() * 0.2})`;
          g.beginPath();
          const y = (i * 512) / n + Math.random() * (512 / n);
          g.moveTo(0, y);
          g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + 2);
          g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,0.5)';
        g.fillRect(0, (i * 512) / n, 512, 2);
        g.fillRect(((i * 137) % 400) + 40, (i * 512) / n, 2, 512 / n);
      }
      // Kratzer + abgelaufene Stellen
      noise(g, 512, 512, 900, () => `rgba(255,230,190,${Math.random() * 0.08})`, 3);
      for (let i = 0; i < 6; i++) {
        const gr = g.createRadialGradient(Math.random() * 512, Math.random() * 512, 5, Math.random() * 512, Math.random() * 512, 160);
        gr.addColorStop(0, 'rgba(200,170,120,0.12)');
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 512, 512);
      }
    },
    [4, 3],
  );
}
function agedPlaster() {
  return tex(
    512,
    512,
    (g) => {
      g.fillStyle = '#d8c191';
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 14; i++) {
        const x = Math.random() * 512,
          y = Math.random() * 512;
        const gr = g.createRadialGradient(x, y, 2, x, y, 40 + Math.random() * 120);
        gr.addColorStop(0, `rgba(120,85,40,${0.08 + Math.random() * 0.12})`);
        gr.addColorStop(1, 'rgba(120,85,40,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 512, 512);
      }
      // Wasserflecken nach unten
      for (let i = 0; i < 5; i++) {
        const x = Math.random() * 512;
        const gr = g.createLinearGradient(0, 0, 0, 512);
        gr.addColorStop(0, 'rgba(110,80,40,0.18)');
        gr.addColorStop(1, 'rgba(110,80,40,0)');
        g.fillStyle = gr;
        g.fillRect(x, 0, 10 + Math.random() * 30, 200 + Math.random() * 250);
      }
      noise(g, 512, 512, 4000, () => `rgba(80,55,25,${Math.random() * 0.1})`);
    },
    [6, 2],
  );
}
function chalkboard() {
  return tex(512, 384, (g) => {
    g.fillStyle = '#1e2a22';
    g.fillRect(0, 0, 512, 384);
    noise(g, 512, 384, 2500, () => `rgba(255,255,255,${Math.random() * 0.05})`);
    g.fillStyle = 'rgba(245,240,225,0.92)';
    g.font = 'bold 46px "Comic Sans MS", cursive';
    g.textAlign = 'center';
    g.fillText('— MENÜ —', 256, 60);
    g.font = '36px "Comic Sans MS", cursive';
    g.textAlign = 'left';
    const rows: [string, string][] = [
      ['Çay', '10 ₺'],
      ['Türk Kahvesi', '40 ₺'],
      ['Oralet', '15 ₺'],
      ['Sahlep', '45 ₺'],
      ['Kuruyemiş', '30 ₺'],
    ];
    rows.forEach(([a, b], i) => {
      g.fillText(a, 50, 120 + i * 50);
      g.textAlign = 'right';
      g.fillText(b, 462, 120 + i * 50);
      g.textAlign = 'left';
    });
  });
}
function sepia(i: number) {
  return tex(256, 320, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 320);
    gr.addColorStop(0, '#c9ad7a');
    gr.addColorStop(1, '#8a6a3e');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = 'rgba(60,40,20,0.75)';
    if (i === 0) {
      // Galata-Turm
      g.fillRect(110, 90, 36, 170);
      g.beginPath();
      g.moveTo(102, 92);
      g.lineTo(128, 40);
      g.lineTo(154, 92);
      g.fill();
      g.fillRect(0, 250, 256, 70);
    } else {
      // Fähre auf dem Wasser
      g.fillRect(0, 210, 256, 110);
      g.fillStyle = 'rgba(40,25,10,0.8)';
      g.fillRect(60, 170, 140, 40);
      g.fillRect(110, 140, 18, 30);
    }
    noise(g, 256, 320, 2500, () => `rgba(40,25,10,${Math.random() * 0.15})`);
    g.strokeStyle = 'rgba(250,240,220,0.9)';
    g.lineWidth = 10;
    g.strokeRect(5, 5, 246, 310);
  });
}

function buildEski(r: Box, low: boolean): RoomTheme {
  const group = new THREE.Group();
  const iron = std({ color: '#2a2724', roughness: 0.55, metalness: 0.5 });
  // Kohleofen (Soba) mit glühendem Fenster und Rohr zur Wand
  const soba = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.8, 24), iron);
  body.position.y = 0.55;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24), iron);
  top.position.y = 0.97;
  for (let i = 0; i < 4; i++) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.16), iron);
    const a = (i / 4) * Math.PI * 2 + 0.6;
    leg.position.set(Math.cos(a) * 0.22, 0.08, Math.sin(a) * 0.22);
    soba.add(leg);
  }
  const fireMat = new THREE.MeshBasicMaterial({ color: '#ff7a1a' });
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.14), fireMat);
  fire.position.set(0, 0.45, 0.29);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.75), iron);
  pipe.position.y = 1.85;
  const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62), iron);
  elbow.rotation.z = Math.PI / 2;
  elbow.position.set(-0.31, 2.72, 0);
  // Çaydanlık auf dem Ofen
  const kettle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), std({ color: '#b9b9b9', metalness: 0.8, roughness: 0.3 }));
  kettle.scale.y = 0.85;
  kettle.position.y = 1.06;
  soba.add(body, top, fire, pipe, elbow, kettle);
  soba.position.set(-r.w / 2 + 0.62, 0, 3.6);
  group.add(soba);
  let fireLight: THREE.PointLight | null = null;
  if (!low) {
    fireLight = new THREE.PointLight('#ff8a3a', 0.9, 3, 2);
    fireLight.position.set(-r.w / 2 + 0.62, 0.5, 3.9);
    group.add(fireLight);
  }
  // Kreidetafel mit Preisen
  const board = frame(chalkboard(), 1.1, 0.82, '#5a3a22');
  board.position.set(5.45, 2.0, -r.d / 2 + 0.03);
  group.add(board);
  // alte Fotos (sepia) an der Ostwand
  [0, 1].forEach((i) => {
    const f = frame(sepia(i), 0.42, 0.52, '#2a1a10');
    f.position.set(r.w / 2 - 0.03, 2.05, 0.6 + i * 0.65);
    f.rotation.y = -Math.PI / 2;
    group.add(f);
  });
  // Röhrenradio auf der Theke
  const radio = new THREE.Group();
  const rb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.18), std({ color: '#6b3e1e', roughness: 0.35 }));
  const grill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.16),
    std({
      map: tex(64, 64, (g) => {
        g.fillStyle = '#c9b48a';
        g.fillRect(0, 0, 64, 64);
        g.strokeStyle = '#6b5232';
        for (let x = 4; x < 64; x += 6) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x, 64);
          g.stroke();
        }
      }),
    }),
  );
  grill.position.set(-0.07, 0.02, 0.091);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.045, 20), std({ color: '#f0e2b8', emissive: '#ffb84a', emissiveIntensity: 0.5 }));
  dial.position.set(0.12, 0.03, 0.091);
  radio.add(rb, grill, dial);
  radio.position.set(1.55, 1.24, -r.d / 2 + 0.55);
  group.add(radio);
  // Garderobe mit Schiebermützen an der Tür
  const rack = new THREE.Group();
  const wood = std({ color: '#4a2e1a', roughness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.8), wood);
  pole.position.y = 0.9;
  rack.add(pole);
  ['#3a3a3a', '#5a4a3a', '#2a2a3a'].forEach((c, i) => {
    const a = (i / 3) * Math.PI * 2;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std({ color: c, roughness: 0.9 }));
    cap.scale.set(1, 0.45, 1.15);
    cap.position.set(Math.cos(a) * 0.14, 1.62, Math.sin(a) * 0.14);
    cap.rotation.z = Math.cos(a) * 0.5;
    rack.add(cap);
  });
  rack.position.set(r.w / 2 - 0.6, 0, r.d / 2 - 0.9);
  group.add(rack);
  let ph = 0;
  return {
    group,
    floorMat: std({ map: oldPlanks(), roughness: 0.9 }),
    wallMat: std({ map: agedPlaster(), roughness: 0.95 }),
    ceilMat: std({ color: '#b8a582', roughness: 0.95 }),
    hide: [],
    lampColor: '#ffb86a',
    lampMul: 0.92,
    furniture: { table: '#4a2e1a', chair: '#5a3a22', seat: '#7a5a3a' },
    update(dt) {
      ph += dt;
      const f = 0.75 + Math.sin(ph * 9) * 0.12 + Math.sin(ph * 23) * 0.08;
      fireMat.color.setRGB(1, 0.42 * f + 0.1, 0.08);
      if (fireLight) fireLight.intensity = 0.7 + f * 0.4;
    },
  };
}

// =============================================================== Gece Kahvehanesi
function velvet() {
  return tex(
    256,
    256,
    (g) => {
      g.fillStyle = '#3a1218';
      g.fillRect(0, 0, 256, 256);
      noise(g, 256, 256, 5000, () => `rgba(${Math.random() > 0.5 ? '90,30,36' : '20,6,8'},${Math.random() * 0.35})`, 1.5);
      g.strokeStyle = 'rgba(200,150,80,0.25)';
      g.lineWidth = 2;
      for (let x = 0; x <= 256; x += 64) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, 256);
        g.stroke();
      }
    },
    [12, 2],
  );
}
function rainTex() {
  const t = tex(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 256,
        y = Math.random() * 256,
        l = 8 + Math.random() * 26;
      g.strokeStyle = `rgba(200,220,255,${0.15 + Math.random() * 0.3})`;
      g.lineWidth = 0.8 + Math.random();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 1.5, y + l);
      g.stroke();
    }
    // Tropfen am Glas
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(220,235,255,${0.2 + Math.random() * 0.3})`;
      g.beginPath();
      g.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.5, 0, Math.PI * 2);
      g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** türkische Mosaiklampe (buntes Glas) */
function mosaicLamp(cols: string[]) {
  const g = new THREE.Group();
  const brass = std({ color: '#b88a3a', metalness: 0.7, roughness: 0.3 });
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.8), brass);
  chain.position.y = 0.45;
  g.add(chain);
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const m = new THREE.MeshBasicMaterial({ color: cols[i % cols.length] });
    const seg = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 8, a, (Math.PI * 2) / n - 0.04, 0.35, Math.PI - 0.7), m);
    g.add(seg);
  }
  const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.06, 12), brass);
  capT.position.y = 0.15;
  const capB = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.1, 12), brass);
  capB.rotation.x = Math.PI;
  capB.position.y = -0.17;
  g.add(capT, capB);
  return g;
}

function buildGece(r: Box, lamps: [number, number][], windows: { x: number; z: number }[], low: boolean): RoomTheme {
  const group = new THREE.Group();
  // Mosaiklampen an den Lichtpunkten
  const sets = [
    ['#ff5a1a', '#ffd23a', '#2a8bff', '#ff2a6a', '#3ad08a'],
    ['#ff8a1a', '#c81a3a', '#ffd23a', '#7a3aff'],
    ['#2ad0ff', '#ff5a1a', '#ffe08a', '#1a8a5a'],
  ];
  lamps.forEach(([x, z], i) => {
    const l = mosaicLamp(sets[i % sets.length]);
    l.position.set(x + 0.6, r.h - 1.15, z);
    group.add(l);
  });
  // Regen an den Fenstern
  const rt = rainTex();
  const rainMat = new THREE.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false });
  for (const w of windows) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), rainMat);
    p.position.set(w.x - 0.012, 1.9, w.z);
    p.rotation.y = -Math.PI / 2;
    group.add(p);
  }
  // Kerzen-Gläser auf den Fensterbänken
  const candleMat = new THREE.MeshBasicMaterial({ color: '#ffb44a' });
  for (const w of windows)
    for (const dz of [-0.35, 0.35]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12), std({ color: '#ffffff', transparent: true, opacity: 0.4 }));
      c.position.set(w.x - 0.14, 1.15, w.z + dz);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), candleMat);
      f.scale.y = 1.8;
      f.position.set(w.x - 0.14, 1.2, w.z + dz);
      group.add(c, f);
    }
  // Leuchtschrift
  const neon = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 0.5),
    new THREE.MeshBasicMaterial({
      transparent: true,
      map: tex(1024, 200, (g) => {
        g.font = 'italic bold 120px Georgia, serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.shadowColor = '#ff6a3a';
        g.shadowBlur = 30;
        g.fillStyle = '#ffd0a0';
        g.fillText('Gece Kahvesi', 512, 104);
      }),
    }),
  );
  neon.position.set(2.8, 2.72, -r.d / 2 + 0.03);
  group.add(neon);
  // Blitz
  let flash = 0;
  let next = 8 + Math.random() * 12;
  const bolt = new THREE.PointLight('#c8d8ff', 0, 30);
  bolt.position.set(r.w / 2 + 2, 3, 0);
  group.add(bolt);
  let tt = 0;
  return {
    group,
    wallMat: std({ map: velvet(), roughness: 0.85 }),
    floorMat: std({ map: woodFloor(), color: '#7a6250', roughness: 0.6 }),
    ceilMat: std({ color: '#1e1412', roughness: 0.9 }),
    hide: ['bands', 'portraits', 'lamps', 'sign', 'fan'],
    lampColor: '#ff9f4a',
    lampMul: 0.62,
    furniture: { table: '#3a2418', chair: '#3a2418', seat: '#7a1e2a', seatRough: 0.6 },
    forceMode: 'night',
    rain: true,
    update(dt) {
      tt += dt;
      rt.offset.y += dt * 0.9;
      if (tt > next) {
        flash = 0.35;
        next = tt + 10 + Math.random() * 18;
      }
      if (flash > 0) {
        flash -= dt;
        bolt.intensity = low ? 0 : Math.max(0, flash) * 40 * (Math.sin(flash * 60) > 0 ? 1 : 0.3);
      } else bolt.intensity = 0;
    },
  };
}

// =============================================================== Modern Kahvehane
function concrete() {
  return tex(
    512,
    512,
    (g) => {
      g.fillStyle = '#8d8a86';
      g.fillRect(0, 0, 512, 512);
      noise(g, 512, 512, 9000, () => `rgba(${Math.random() > 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.06})`, 2);
      for (let i = 0; i < 12; i++) {
        const x = Math.random() * 512,
          y = Math.random() * 512;
        const gr = g.createRadialGradient(x, y, 5, x, y, 120);
        gr.addColorStop(0, 'rgba(60,58,55,0.12)');
        gr.addColorStop(1, 'rgba(60,58,55,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, 512, 512);
      }
      // Schalungslöcher
      g.fillStyle = 'rgba(40,40,40,0.5)';
      for (const [x, y] of [
        [64, 64],
        [320, 64],
        [64, 320],
        [320, 320],
      ]) {
        g.beginPath();
        g.arc(x, y, 5, 0, Math.PI * 2);
        g.fill();
      }
    },
    [5, 1.4],
  );
}
function herringbone() {
  return tex(
    512,
    512,
    (g) => {
      g.fillStyle = '#2a1c14';
      g.fillRect(0, 0, 512, 512);
      const L = 128,
        W = 32;
      for (let row = -2; row < 18; row++)
        for (let col = -2; col < 10; col++) {
          const x = col * 64 + row * 0,
            y = row * 32;
          const l = 18 + Math.random() * 10;
          g.save();
          g.translate(x + (row % 2 ? 32 : 0), y);
          g.rotate(((row + col) % 2 ? 1 : -1) * Math.PI * 0.25);
          g.fillStyle = `hsl(24,35%,${l}%)`;
          g.fillRect(0, 0, L, W);
          g.strokeStyle = 'rgba(0,0,0,0.5)';
          g.strokeRect(0, 0, L, W);
          g.restore();
        }
    },
    [6, 5],
  );
}
function buildModern(r: Box, lamps: [number, number][]): RoomTheme {
  const group = new THREE.Group();
  const oak = std({ color: '#3a281c', roughness: 0.5 });
  // Lamellenwand hinter dem Riesenbildschirm
  for (let i = 0; i < 46; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, r.h - 0.2, 0.05), oak);
    s.position.set(-4.4 + i * 0.13, r.h / 2, -r.d / 2 + 0.04);
    group.add(s);
  }
  // LED-Linien an der Decke
  for (const z of [-2.6, 0, 2.6]) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(r.w - 1, 0.02, 0.04), glow('#fff2dc'));
    led.position.set(0, r.h - 0.02, z);
    group.add(led);
  }
  // indirekte Leiste am Boden
  along(group, r, (len) => new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.02), glow('#ffcf8a')), 0.05, 0.993);
  // Designer-Pendel (schwarze Zylinder mit Leuchtring)
  const black = std({ color: '#111', roughness: 0.4, metalness: 0.4 });
  for (const [x, z] of lamps) {
    const g = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.0), black);
    cord.position.y = 0.5;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 24, 1, true), black);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.01, 8, 30), glow('#ffe2b0'));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.16;
    g.add(cord, shade, ring);
    g.position.set(x + 0.6, r.h - 1.15, z);
    group.add(g);
  }
  // Neonschrift
  const neon = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 0.6),
    new THREE.MeshBasicMaterial({
      transparent: true,
      map: tex(1024, 240, (g) => {
        g.font = 'italic 130px "Brush Script MT", cursive';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.shadowColor = '#ff3ab8';
        g.shadowBlur = 34;
        g.fillStyle = '#ffd6f2';
        g.fillText('okeyhane', 512, 118);
        g.shadowColor = '#3ae8ff';
        g.strokeStyle = '#9ff4ff';
        g.lineWidth = 3;
        g.strokeRect(60, 30, 904, 180);
      }),
    }),
  );
  neon.position.set(2.8, 2.6, -r.d / 2 + 0.05);
  group.add(neon);
  // Bogenhanf-Pflanzen in Betontöpfen
  const plant = (x: number, z: number) => {
    const p = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), std({ color: '#6e6b67', roughness: 0.9 }));
    pot.position.y = 0.25;
    p.add(pot);
    const leaf = std({ color: '#3f7a45', roughness: 0.6, side: THREE.DoubleSide, emissive: '#0e2a10', emissiveIntensity: 0.3 });
    for (let i = 0; i < 9; i++) {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.7 + Math.random() * 0.4), leaf);
      b.position.set((Math.random() - 0.5) * 0.25, 0.85, (Math.random() - 0.5) * 0.25);
      b.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI, (Math.random() - 0.5) * 0.3);
      p.add(b);
    }
    p.position.set(x, 0, z);
    group.add(p);
  };
  plant(-r.w / 2 + 0.4, -r.d / 2 + 0.4);
  plant(r.w / 2 - 0.4, -r.d / 2 + 1.5);
  plant(-r.w / 2 + 0.4, 3.9);
  return {
    group,
    floorMat: std({ map: herringbone(), roughness: 0.35 }),
    wallMat: std({ map: concrete(), roughness: 0.95 }),
    ceilMat: std({ color: '#151515', roughness: 0.8 }),
    hide: ['beams', 'bands', 'portraits', 'lamps', 'fan', 'sign'],
    giantTv: true,
    flagWest: true,
    lampColor: '#ffe6c4',
    lampMul: 1,
    furniture: { table: '#1e1e1e', chair: '#3a281c', seat: '#6b6b6b' },
  };
}

// =============================================================== Boğaz Kahvehanesi
function izmikTiles() {
  return tex(
    256,
    128,
    (g) => {
      g.fillStyle = '#f6f3ec';
      g.fillRect(0, 0, 256, 128);
      for (let x = 0; x < 256; x += 64) {
        g.strokeStyle = '#1f4f9a';
        g.lineWidth = 3;
        g.strokeRect(x + 2, 2, 60, 124);
        g.fillStyle = '#1f4f9a';
        // Tulpe
        g.beginPath();
        g.ellipse(x + 32, 50, 10, 18, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#c8302a';
        g.beginPath();
        g.ellipse(x + 32, 46, 5, 9, 0, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#2a7a5a';
        g.beginPath();
        g.moveTo(x + 32, 68);
        g.lineTo(x + 32, 112);
        g.moveTo(x + 32, 90);
        g.quadraticCurveTo(x + 14, 80, x + 12, 96);
        g.moveTo(x + 32, 96);
        g.quadraticCurveTo(x + 50, 86, x + 52, 102);
        g.stroke();
      }
    },
    [20, 1],
  );
}
function bosphorus() {
  const W = 2048,
    H = 600;
  return tex(W, H, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, H * 0.55);
    sky.addColorStop(0, '#6fb4e8');
    sky.addColorStop(1, '#d8ecf6');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    // Wolken
    for (let i = 0; i < 14; i++) {
      g.fillStyle = 'rgba(255,255,255,0.7)';
      const x = Math.random() * W,
        y = 40 + Math.random() * 120;
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.ellipse(x + k * 26, y + Math.sin(k) * 8, 40, 16, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    // asiatische Seite: Hügel mit Häusern und Moscheen
    const horizon = H * 0.56;
    g.fillStyle = '#6f8a74';
    g.beginPath();
    g.moveTo(0, horizon);
    for (let x = 0; x <= W; x += 40) g.lineTo(x, horizon - 50 - Math.sin(x / 260) * 30 - Math.sin(x / 90) * 8);
    g.lineTo(W, horizon);
    g.fill();
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * W;
      const y = horizon - Math.random() * 60;
      g.fillStyle = ['#efe6d6', '#e8c9a8', '#d9d0c4', '#c9a68a'][i % 4];
      g.fillRect(x, y, 6 + Math.random() * 8, 5 + Math.random() * 6);
      g.fillStyle = '#9a4a32';
      g.fillRect(x, y - 2, 8, 2);
    }
    const mosque = (x: number, s: number) => {
      g.fillStyle = '#d8d2c6';
      g.beginPath();
      g.arc(x, horizon - 58 * s, 26 * s, Math.PI, 0);
      g.fill();
      g.fillRect(x - 30 * s, horizon - 58 * s, 60 * s, 30 * s);
      for (const dx of [-44, 44]) {
        g.fillRect(x + dx * s - 3 * s, horizon - 140 * s, 6 * s, 110 * s);
        g.beginPath();
        g.moveTo(x + dx * s - 4 * s, horizon - 140 * s);
        g.lineTo(x + dx * s, horizon - 160 * s);
        g.lineTo(x + dx * s + 4 * s, horizon - 140 * s);
        g.fill();
      }
    };
    mosque(420, 1);
    mosque(1500, 0.8);
    // Brücke
    g.strokeStyle = '#8a8a8a';
    g.fillStyle = '#9a9a9a';
    const bx0 = 760,
      bx1 = 1260,
      deck = horizon - 70;
    for (const x of [bx0, bx1]) g.fillRect(x - 6, deck - 120, 12, 190);
    g.fillRect(bx0 - 260, deck, bx1 - bx0 + 520, 8);
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(bx0 - 260, deck);
    g.quadraticCurveTo((bx0 + bx1) / 2 - 250, deck + 10, bx0, deck - 118);
    g.quadraticCurveTo((bx0 + bx1) / 2, deck + 40, bx1, deck - 118);
    g.quadraticCurveTo((bx0 + bx1) / 2 + 250, deck + 10, bx1 + 260, deck);
    g.stroke();
    g.lineWidth = 1;
    for (let x = bx0 - 240; x < bx1 + 260; x += 18) {
      g.beginPath();
      g.moveTo(x, deck);
      g.lineTo(x, deck - 20 - Math.abs(Math.sin(((x - bx0) / (bx1 - bx0)) * Math.PI)) * 0);
      g.stroke();
    }
    // Meer
    const sea = g.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, '#2a6a9a');
    sea.addColorStop(1, '#174a72');
    g.fillStyle = sea;
    g.fillRect(0, horizon, W, H - horizon);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`;
      const y = horizon + Math.random() * (H - horizon);
      g.fillRect(Math.random() * W, y, 6 + Math.random() * 16 * ((y - horizon) / (H - horizon) + 0.3), 1.5);
    }
  });
}
function buildBogaz(r: Box, lamps: [number, number][]): RoomTheme {
  const group = new THREE.Group();
  // große Panoramafenster an der Ostwand
  const PW = 8.4,
    PH = 1.75,
    y0 = 1.15;
  const pano = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: bosphorus() }));
  pano.position.set(r.w / 2 - 0.1, y0 + PH / 2, 0.2);
  pano.rotation.y = -Math.PI / 2;
  group.add(pano);
  const white = std({ color: '#f4f1ea', roughness: 0.5 });
  for (let k = 0; k <= 6; k++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, PH + 0.1, 0.08), white);
    m.position.set(r.w / 2 - 0.12, y0 + PH / 2, 0.2 - PW / 2 + (k * PW) / 6);
    group.add(m);
  }
  for (const yy of [y0, y0 + PH]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, PW + 0.1), white);
    m.position.set(r.w / 2 - 0.12, yy, 0.2);
    group.add(m);
  }
  // Fähre und Möwen fahren/fliegen vor dem Bild
  const ferry = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.42), std({ color: '#f4f1ea' }));
  const hullB = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.025, 0.44), std({ color: '#1a2a4a' }));
  hullB.position.y = -0.04;
  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.021, 0.07, 0.05), std({ color: '#d8a03a' }));
  stack.position.set(0, 0.07, 0.05);
  ferry.add(hull, hullB, stack);
  ferry.position.set(r.w / 2 - 0.115, y0 + 0.3, 0);
  group.add(ferry);
  const gullMat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
  const gulls: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const sh = new THREE.Shape();
    sh.moveTo(-0.05, 0);
    sh.quadraticCurveTo(-0.025, 0.02, 0, 0);
    sh.quadraticCurveTo(0.025, 0.02, 0.05, 0);
    sh.lineTo(0, 0.006);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), gullMat);
    m.rotation.y = -Math.PI / 2;
    m.position.set(r.w / 2 - 0.12, y0 + 1.3 + Math.random() * 0.3, -3 + i * 1.6);
    m.userData.ph = Math.random() * 6;
    group.add(m);
    gulls.push(m);
  }
  // İznik-Fliesenband statt der alten Kacheln
  const izMat = std({ map: izmikTiles(), roughness: 0.4 });
  along(group, r, (len) => new THREE.Mesh(new THREE.PlaneGeometry(len, 0.9), izMat), 0.6, 0.997);
  along(group, r, (len) => new THREE.Mesh(new THREE.BoxGeometry(len, 0.04, 0.04), std({ color: '#1f4f9a' })), 1.07, 0.995);
  // Rettungsring + Nazar-Mobile
  const buoy = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.07, 12, 32),
    std({
      map: tex(256, 32, (g) => {
        for (let i = 0; i < 8; i++) {
          g.fillStyle = i % 2 ? '#ffffff' : '#d0302a';
          g.fillRect(i * 32, 0, 32, 32);
        }
      }),
    }),
  );
  buoy.position.set(-r.w / 2 + 0.08, 2.1, -1.2);
  buoy.rotation.y = Math.PI / 2;
  group.add(buoy);
  const nazar = new THREE.Group();
  const blue = std({ color: '#1a4ab8', roughness: 0.1, emissive: '#0a1a50', emissiveIntensity: 0.3 });
  for (let i = 0; i < 5; i++) {
    const n = new THREE.Group();
    const d1 = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), blue);
    const d2 = new THREE.Mesh(new THREE.CircleGeometry(0.04, 20), std({ color: '#ffffff' }));
    const d3 = new THREE.Mesh(new THREE.CircleGeometry(0.025, 20), std({ color: '#5ac8ff' }));
    const d4 = new THREE.Mesh(new THREE.CircleGeometry(0.012, 16), std({ color: '#111' }));
    d2.position.z = 0.001;
    d3.position.z = 0.002;
    d4.position.z = 0.003;
    n.add(d1, d2, d3, d4);
    n.position.set(0, -i * 0.15, 0);
    nazar.add(n);
  }
  nazar.position.set(0.0, r.h - 0.4, 4.2);
  group.add(nazar);
  // Aquarium an der Westwand (weißer Schrank, Messingkante)
  const aqu = buildAquarium(false, std({ color: '#f2efe6', roughness: 0.5 }), std({ color: '#c99a3e', metalness: 0.7, roughness: 0.3 }), [1.7, 0.8, 0.44]);
  aqu.group.position.set(-r.w / 2 + 0.22 + 0.06, 0, -3.0);
  aqu.group.rotation.y = Math.PI / 2;
  group.add(aqu.group);
  // weiße Emaille-Pendel (wie in Fischerlokalen)
  const enamel = std({ color: '#f4f4f0', roughness: 0.3 });
  for (const [x, z] of lamps) {
    const g = new THREE.Group();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.0), std({ color: '#222' }));
    cord.position.y = 0.5;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 28, 1, true), enamel);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.008, 6, 28), std({ color: '#1f4f9a' }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.08;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), glow('#fff4d8'));
    bulb.position.y = -0.07;
    g.add(cord, shade, rim, bulb);
    g.position.set(x + 0.6, r.h - 1.15, z);
    group.add(g);
  }
  let tt = 0;
  return {
    group,
    wallMat: std({ color: '#f2efe6', roughness: 0.9 }),
    floorMat: std({ map: woodFloor(), color: '#e8d2b8', roughness: 0.7 }),
    ceilMat: std({ color: '#e9e4d8', roughness: 0.9 }),
    hide: ['bands', 'portraits', 'lamps', 'fan', 'windows'],
    outside: 'sea',
    furniture: { table: '#6a3f24', chair: '#f2efe6', seat: '#2f4f7a' },
    lampColor: '#ffe8c4',
    lampMul: 1.05,
    update(dt, t) {
      aqu.update(dt, t);
      tt += dt;
      const span = PW - 0.6;
      ferry.position.z = 0.2 - span / 2 + (((tt * 0.06) % 1) * span);
      for (const g of gulls) {
        g.position.z += dt * 0.25;
        if (g.position.z > 0.2 + PW / 2 - 0.2) g.position.z = 0.2 - PW / 2 + 0.2;
        g.position.y += Math.sin(tt * 1.5 + g.userData.ph) * dt * 0.05;
        g.scale.y = 0.6 + Math.abs(Math.sin(tt * 6 + g.userData.ph)) * 0.8;
      }
    },
  };
}

// =============================================================== Auswahl
export const ROOM_IDS = ['room_eski', 'room_gece', 'room_modern', 'room_bogaz', 'room_bahce', 'room_deluxe', 'room_toraman'] as const;

export function buildRoomTheme(
  id: string,
  r: Box,
  lamps: [number, number][],
  windows: { x: number; z: number }[],
  low: boolean,
  ext: { z1: number; tvs: { pos: THREE.Vector3; rotY: number; w: number; h: number }[] } = { z1: r.d / 2 + 5.6, tvs: [] },
): RoomTheme | null {
  switch (id) {
    case 'room_eski':
      return buildEski(r, low);
    case 'room_gece':
      return buildGece(r, lamps, windows, low);
    case 'room_modern':
      return buildModern(r, lamps);
    case 'room_bogaz':
      return buildBogaz(r, lamps);
    case 'room_toraman': {
      const b = buildToraman(ext.tvs, low);
      return {
        group: b.group,
        hide: [],
        outdoor: true,
        openSky: true,
        outside: 'village',
        obstacles: b.obstacles,
        spots: b.spots,
        tvs: b.tvs,
        tables: b.tables,
        npcTables: b.npcTables,
        walk: b.walk,
        lampColor: '#ffd9a0',
        lampMul: 0.4,
        furniture: { table: '#8a6440', chair: '#4a5a3a', seat: '#c9a46a' },
        update: b.update,
        setMode: b.setMode,
      };
    }
    case 'room_bahce': {
      const b = buildBahce(r, ext.z1, ext.tvs, low);
      return {
        group: b.group,
        hide: [],
        outdoor: true,
        openSky: true,
        outside: 'sea',
        obstacles: b.obstacles,
        spots: b.spots,
        lampColor: '#ffd9a0',
        lampMul: 0.4,
        furniture: { table: '#9a7048', chair: '#4a6a42', seat: '#c9a46a' },
        update: b.update,
        setMode: b.setMode,
      };
    }
    case 'room_deluxe': {
      const d = buildDeluxe(r, lamps, low);
      return {
        group: d.group,
        floorMat: d.floorMat,
        wallMat: d.wallMat,
        ceilMat: d.ceilMat,
        hide: ['beams', 'bands', 'portraits', 'lamps', 'fan', 'sign'],
        giantTv: true,
        flagWest: true,
        furniture: { table: '#2a1810', chair: '#2a1810', seat: '#5a1e1e', seatRough: 0.42 },
        lampColor: '#ffc988',
        lampMul: 1,
        update: d.update,
      };
    }
  }
  return null;
}
