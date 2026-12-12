// Außenwelt am Bosporus (für den Raum „Boğaz Kahvehanesi“):
// Uferpromenade mit Geländer, Meer, Fähre, Fischerboote, Möwen, Brücke und das asiatische Ufer.
// Ersetzt Straße und Häuser der Stadt; Sonne, Mond und Sterne bleiben.

import * as THREE from 'three';
import { Shore3D } from './shore3d.ts';
import { pbr, texBox, hipRoof, boxUV } from './pbr.ts';
import { GFX } from './graphics.ts';
import { Crowd } from './people.ts';
import { simitCart, teaCart, fishingRod, Pigeons } from './stalls.ts';
import { cypressGeo, cypressMat } from './foliage.ts';

type Mode = 'day' | 'evening' | 'night';
const std = (color: string, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough });

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Wellen-Textur (kachelbar) */
function waveTex() {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = '#2a6f9e';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 256,
        y = Math.random() * 256,
        l = 6 + Math.random() * 22;
      g.strokeStyle = `rgba(${Math.random() > 0.5 ? '210,235,255' : '12,50,90'},${0.12 + Math.random() * 0.25})`;
      g.lineWidth = 1 + Math.random() * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + l / 2, y - 2, x + l, y);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(40, 30);
  return t;
}

/** gemeinsames Fenstermaterial der Yalıs (leuchtet abends) */
export const yaliWin = () => new THREE.MeshStandardMaterial({ color: '#25323c', roughness: 0.15, metalness: 0.4, emissive: '#000000' });

/**
 * Yalı (hölzernes Ufer-Herrenhaus): Steinsockel am Wasser, Holzfassade (Bretter), vorkragender Erker (Cumba)
 * im Obergeschoss, weiße Fensterrahmen mit Läden, weiter Dachüberstand und Walmdach mit Tonziegeln.
 * Lokale Koordinaten: Front = +Z, Boden y = 0, Mitte x = 0.
 */
export function yali(w: number, h: number, d: number, tint: string, win: THREE.MeshStandardMaterial) {
  const g = new THREE.Group();
  const stone = pbr('wood_inlaid_stone_wall', { tint: '#d8d0c0' });
  const wood = pbr('weathered_plank_siding', { tint, rough: 0.85 });
  const trim = std('#f1ece2', 0.6);
  const shutterM = std('#3d2a1c', 0.7);
  const base = 1.1;
  g.add(texBox(w, base, d, 0, base / 2, 0, stone, 2));
  g.add(texBox(w, h - base, d, 0, base + (h - base) / 2, 0, wood, 2.2));
  // Gesimse zwischen den Geschossen
  const floors = Math.max(2, Math.round((h - base) / 2.7));
  const fh = (h - base) / floors;
  for (let f = 1; f < floors; f++) g.add(texBox(w + 0.12, 0.12, d + 0.12, 0, base + f * fh, 0, trim, 1));
  // Erker in der Mitte des Obergeschosses
  const cw = Math.min(3.6, w * 0.45);
  const cy = base + (floors - 1) * fh;
  g.add(texBox(cw, fh, 0.7, 0, cy + fh / 2, d / 2 + 0.35, wood, 2.2));
  for (const sx of [-1, 1]) {
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.8), trim);
    k.rotation.x = 0.6;
    k.position.set(sx * (cw / 2 - 0.15), cy - 0.25, d / 2 + 0.3);
    g.add(k);
  }
  // Fenster: hoch und schmal, weißer Rahmen, dunkle Läden
  const winGeo = new THREE.PlaneGeometry(0.62, 1.25);
  const frameGeo = new THREE.PlaneGeometry(0.78, 1.42);
  const shGeo = new THREE.PlaneGeometry(0.3, 1.3);
  const addWin = (x: number, y: number, z: number, shutters: boolean) => {
    const fr = new THREE.Mesh(frameGeo, trim);
    fr.position.set(x, y, z);
    const gl = new THREE.Mesh(winGeo, win);
    gl.position.set(x, y, z + 0.005);
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 1.25), trim);
    bar.position.set(x, y, z + 0.01);
    g.add(fr, gl, bar);
    if (shutters)
      for (const sx of [-1, 1]) {
        const sh = new THREE.Mesh(shGeo, shutterM);
        sh.position.set(x + sx * 0.56, y, z + 0.004);
        g.add(sh);
      }
  };
  for (let f = 0; f < floors; f++) {
    const y = base + f * fh + fh * 0.52;
    const top = f === floors - 1;
    const n = Math.max(2, Math.floor(w / 1.5));
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5);
      if (top && Math.abs(x) < cw / 2 + 0.2) continue;
      addWin(x, y, d / 2 + 0.01, f === 0);
    }
    if (top) for (const x of [-cw / 2 + 0.6, 0, cw / 2 - 0.6]) addWin(x, y, d / 2 + 0.71, false);
  }
  // Tür zur Promenade
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), std('#4a2e1a', 0.6));
  door.position.set(w / 2 - 1.2, base + 1.05 - 0.6, d / 2 + 0.012);
  g.add(door);
  // Traufe + Walmdach mit Ziegeln
  const eave = texBox(w + 1.2, 0.14, d + 1.2, 0, h + 0.07, 0, std('#e8e2d6', 0.8), 1);
  g.add(eave);
  const roof = new THREE.Mesh(hipRoof(-w / 2 - 0.6, w / 2 + 0.6, -d / 2 - 0.6, d / 2 + 0.6, h + 0.14, Math.min(w, d) * 0.3, 1.5), pbr('clay_roof_tiles_02', { side: THREE.DoubleSide }));
  g.add(roof);
  const chimney = texBox(0.5, 1.3, 0.5, w * 0.25, h + Math.min(w, d) * 0.25, -d * 0.15, stone, 1);
  g.add(chimney);
  g.traverse((o) => {
    o.castShadow = true;
    o.receiveShadow = true;
  });
  return g;
}

/** Istanbuler Gusseisen-Laterne (wie im Viertel) */
export function lantern(iron: THREE.Material, glass: THREE.MeshBasicMaterial) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.6, 8), iron);
  base.position.y = 0.3;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 2.7, 8), iron);
  post.position.y = 1.95;
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.14, 0.44, 6), glass);
  lamp.position.y = 3.55;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 6), iron);
  cap.position.y = 3.9;
  const fin = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), iron);
  fin.position.y = 4.05;
  g.add(base, post, lamp, cap, fin);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.46, 0.022), iron);
    bar.position.set(Math.cos(a) * 0.18, 3.55, Math.sin(a) * 0.18);
    g.add(bar);
  }
  return g;
}

export class Seaside {
  group = new THREE.Group();
  private water: THREE.MeshStandardMaterial;
  private waveMap: THREE.Texture;
  private shore3d: Shore3D;
  private ferry: THREE.Group;
  private boats: THREE.Group[] = [];
  private gulls: THREE.Mesh[] = [];
  private crowd: Crowd | null = null;
  private extra: { update(dt: number): void }[] = [];
  private bridgeLights: THREE.MeshBasicMaterial;
  private yaliWins: THREE.MeshStandardMaterial[] = [];
  private lampGlass!: THREE.MeshBasicMaterial;
  private ferryLights: THREE.MeshBasicMaterial;
  private ferryWin!: THREE.MeshStandardMaterial;
  private t = 0;

  /** z1 = Ende des Gartens, cafeHalfW = halbe Breite des Kahvehane, facadeZ = Vorderwand */
  constructor(private z1: number, cafeHalfW: number, facadeZ: number, low = false, readonly garden = false) {
    const G = this.group;
    // ---------- Boden hinter/neben dem Kahvehane + Promenade
    // gepflasterter Platz (statt kahler Fläche) – reicht weit über die Häuserreihe hinaus
    const gGeo = new THREE.PlaneGeometry(700, 90).rotateX(-Math.PI / 2);
    const ground = new THREE.Mesh(boxUV(gGeo, 2.6, new THREE.Vector3(0, 0, z1 - 45)), pbr('cobblestone_floor_01', { tint: '#b9ae9a' }));
    ground.position.set(0, -0.04, z1 - 45);
    G.add(ground);
    // dahinter: Wiese bis zum Hügel
    const meadowMat = new THREE.MeshStandardMaterial({ color: '#8fa874', roughness: 1 });
    if (GFX.ultra) {
      const grassTex = new THREE.TextureLoader().load('/tex/grass_diff.webp');
      grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
      grassTex.colorSpace = THREE.SRGBColorSpace;
      grassTex.repeat.set(900 / 6, 300 / 6);
      grassTex.anisotropy = 4;
      meadowMat.map = grassTex;
      meadowMat.color.set('#c9d4b0');
    }
    const meadow = new THREE.Mesh(new THREE.PlaneGeometry(900, 300).rotateX(-Math.PI / 2), meadowMat);
    meadow.position.set(0, -0.08, z1 - 90 - 150);
    G.add(meadow);
    // Fernland: riesige Fläche unter der Wiese + Hügelring rundum – verschwindet im Dunst (Nebel in scene.ts), kein Weltende
    const outerLand = new THREE.Mesh(new THREE.PlaneGeometry(3400, 1800).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#86a06c', roughness: 1 }));
    outerLand.position.set(0, -0.12, z1 - 900);
    G.add(outerLand);
    {
      const n = low ? 22 : 40;
      const ring = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), std('#788f78', 1), n);
      const rm = new THREE.Matrix4(),
        rq = new THREE.Quaternion(),
        rs = new THREE.Vector3(),
        rp = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + Math.sin(i * 7.3) * 0.08;
        const rad = 520 + ((i * 53) % 7) * 45;
        const ry = 40 + ((i * 31) % 9) * 11;
        rs.set(110 + ((i * 17) % 5) * 28, ry, 90 + ((i * 13) % 4) * 25);
        rp.set(Math.sin(ang) * rad, -ry * 0.4, facadeZ + Math.cos(ang) * rad);
        rm.compose(rp, rq, rs);
        ring.setMatrixAt(i, rm);
      }
      ring.frustumCulled = false;
      G.add(ring);
    }
    const promZ0 = z1,
      promZ1 = z1 + 3.6;
    // Promenade aus Naturstein (Foto-Textur, Kacheln in Welt-Metern)
    const promGeo = new THREE.PlaneGeometry(200, promZ1 - promZ0).rotateX(-Math.PI / 2);
    const prom = new THREE.Mesh(boxUV(promGeo, 2.2, new THREE.Vector3(0, 0, (promZ0 + promZ1) / 2)), pbr('cobblestone_floor_01', { tint: '#e4dccb' }));
    prom.position.set(0, 0.01, (promZ0 + promZ1) / 2);
    prom.receiveShadow = true;
    G.add(prom);
    // Kaimauer
    const quay = texBox(200, 1.0, 0.4, 0, -0.48, promZ1 + 0.2, pbr('wood_inlaid_stone_wall', { tint: '#cfc6b4' }), 1.6);
    G.add(quay);
    // Geländer (schwarzes Gusseisen)
    const iron = new THREE.MeshStandardMaterial({ color: '#1e2226', roughness: 0.5, metalness: 0.5 });
    const railZ = promZ1 - 0.1;
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.045, 1.0, 8), iron, 81);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i <= 80; i++) {
      m4.makeTranslation(-60 + i * 1.5, 0.5, railZ);
      posts.setMatrixAt(i, m4);
    }
    G.add(posts);
    for (const y of [0.98, 0.55]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 120, 8), iron);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, y, railZ);
      G.add(rail);
    }
    // Promenaden-Laternen (Gusseisen)
    this.lampGlass = new THREE.MeshBasicMaterial({ color: '#e9dfc6' });
    for (const x of [-14, -6.5, 6.5, 14]) {
      const lp = lantern(iron, this.lampGlass);
      lp.position.set(x, 0, railZ - 0.3);
      G.add(lp);
    }
    // Bänke mit Blick aufs Meer: Holzlatten auf geschwungenen Gusseisen-Wangen
    const slat = pbr('weathered_planks', { tint: '#c89a6a' });
    for (const x of [-10, -3.2, 3.2, 10]) {
      const b = new THREE.Group();
      for (let k = 0; k < 4; k++) b.add(texBox(1.7, 0.04, 0.09, 0, 0.45, -0.2 + k * 0.11, slat, 1));
      for (let k = 0; k < 3; k++) {
        const s2 = texBox(1.7, 0.09, 0.035, 0, 0.6 + k * 0.12, -0.27 - k * 0.025, slat, 1);
        s2.rotation.x = -0.2;
        b.add(s2);
      }
      for (const lx of [-0.72, 0.72]) {
        const side = new THREE.Shape();
        side.moveTo(0.18, 0);
        side.quadraticCurveTo(0.1, 0.25, 0.14, 0.43);
        side.lineTo(-0.27, 0.43);
        side.quadraticCurveTo(-0.33, 0.7, -0.34, 0.9);
        side.lineTo(-0.3, 0.9);
        side.quadraticCurveTo(-0.27, 0.6, -0.2, 0.4);
        side.quadraticCurveTo(-0.24, 0.2, -0.28, 0);
        side.lineTo(-0.22, 0);
        side.quadraticCurveTo(-0.16, 0.2, 0, 0.38);
        side.quadraticCurveTo(0.06, 0.2, 0.12, 0);
        const sg = new THREE.ExtrudeGeometry(side, { depth: 0.04, bevelEnabled: false }).rotateY(Math.PI / 2);
        const leg = new THREE.Mesh(sg, iron);
        leg.position.set(lx - 0.02, 0, 0);
        b.add(leg);
      }
      b.position.set(x, 0, railZ - 1.1);
      b.traverse((o) => (o.castShadow = true));
      G.add(b);
    }

    // ---------- Meer
    this.waveMap = waveTex();
    this.water = new THREE.MeshStandardMaterial({ color: '#ffffff', map: this.waveMap, roughness: 0.35, metalness: 0, emissive: '#ffffff', emissiveMap: this.waveMap, emissiveIntensity: 0.55 });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), this.water);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -0.7, promZ1 + 100);
    G.add(sea);
    // Meer bis zum Horizont (Dunst verschluckt den Rand)
    const farSea = new THREE.Mesh(new THREE.PlaneGeometry(3400, 1800).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f6f98', roughness: 0.4 }));
    farSea.position.set(0, -0.74, promZ1 + 900);
    G.add(farSea);

    // ---------- gegenüberliegendes Ufer: 3D-Hang mit Häusern, Moschee, Bäumen
    this.shore3d = new Shore3D(0, z1, -0.7, low, { r0: 64, r1: 100, span: 0.95 });
    G.add(this.shore3d.group);

    // ---------- Brücke (Hängebrücke)
    const steel = std('#a7adb4', 0.6);
    const bridge = new THREE.Group();
    const deckY = 9;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(260, 0.8, 3), steel);
    deck.position.y = deckY;
    bridge.add(deck);
    const towerX = 55;
    for (const tx of [-towerX, towerX]) {
      for (const dz of [-1.3, 1.3]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 30, 0.9), steel);
        leg.position.set(tx, 15 - 0.7, dz);
        bridge.add(leg);
      }
      for (const yy of [deckY + 2, 27]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 3.4), steel);
        beam.position.set(tx, yy, 0);
        bridge.add(beam);
      }
    }
    const cable = (x0: number, x1: number, y0: number, y1: number, sag: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag, 0));
      }
      return pts;
    };
    const hangers: number[] = [];
    for (const dz of [-1.3, 1.3]) {
      const spans: [number, number, number, number, number][] = [
        [-130, -towerX, deckY + 1, 29, 3],
        [-towerX, towerX, 29, 29, 18],
        [towerX, 130, 29, deckY + 1, 3],
      ];
      for (const sp of spans) {
        const pts = cable(...sp);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.18, 5), steel);
        tube.position.z = dz;
        bridge.add(tube);
        for (const p of pts) if (p.y > deckY + 1.2) hangers.push(p.x, p.y, dz, p.x, deckY + 0.4, dz);
      }
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(hangers, 3));
    bridge.add(new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: '#8f959c' })));
    // Lichter am Deck (nachts bunt)
    this.bridgeLights = new THREE.MeshBasicMaterial({ color: '#555' });
    const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 6, 4), this.bridgeLights, 52);
    for (let i = 0; i < 52; i++) {
      m4.makeTranslation(-128 + i * 5, deckY - 0.5, 1.6);
      bl.setMatrixAt(i, m4);
    }
    bridge.add(bl);
    bridge.position.set(-12, -0.7, z1 + 60);
    bridge.scale.setScalar(0.68);
    bridge.rotation.y = 0.12;
    G.add(bridge);

    // ---------- Fähre (Vapur)
    this.ferryLights = new THREE.MeshBasicMaterial({ color: '#f4f1ea' });
    this.ferry = this.makeFerry();
    this.ferry.position.set(-60, -0.7, z1 + 34);
    G.add(this.ferry);
    // Fischerboote nah am Ufer
    for (const [x, z, c] of [
      [-8, 7, '#2f6fb0'],
      [11, 9.5, '#c8402a'],
      ...(low ? [] : ([[-22, 13, '#2f8a5a']] as [number, number, string][])),
    ] as [number, number, string][]) {
      const b = this.makeBoat(c);
      b.position.set(x, -0.7, z1 + 3.6 + z);
      b.rotation.y = Math.random() * Math.PI;
      b.userData.ph = Math.random() * 6;
      G.add(b);
      this.boats.push(b);
    }
    if (GFX.ultra) {
      // ---------- Spaziergänger auf der Promenade
      this.crowd = new Crowd({ z: z1 + 1.3, x0: -26, x1: 26, n: low ? 5 : 12, seed: 31, lane: 0.9 });
      G.add(this.crowd.group);
      // Angler am Geländer (mit Rute), Simit- und Teewagen mit Kundschaft, Tauben auf dem Pflaster
      const fishX = low ? [-10.5, 8.5] : [-10.5, -1, 8.5, 17];
      const fishers = new Crowd({ z: railZ, x0: 0, x1: 0, n: fishX.length, seed: 5, spots: fishX.map((x) => [x, railZ - 0.3, 0] as [number, number, number]) });
      G.add(fishers.group);
      for (const x of fishX) {
        const rod = fishingRod();
        rod.position.set(x + 0.2, 0, railZ - 0.3);
        G.add(rod);
      }
      const sc = simitCart();
      sc.position.set(-18.5, 0, z1 + 1.4);
      sc.rotation.y = 0.2;
      const tc = teaCart();
      tc.position.set(19.5, 0, z1 + 1.4);
      tc.rotation.y = -0.2;
      G.add(sc, tc);
      const buyers = new Crowd({
        z: z1,
        x0: 0,
        x1: 0,
        n: 5,
        seed: 17,
        spots: [
          [-17.3, z1 + 2.5, Math.PI + 0.3],
          [-19.6, z1 + 2.6, Math.PI - 0.4],
          [20.6, z1 + 2.5, Math.PI - 0.2],
          [18.4, z1 + 2.6, Math.PI + 0.5],
          [19.2, z1 + 3.0, Math.PI],
        ],
      });
      G.add(buyers.group);
      const pig = new Pigeons(low ? 5 : 11, -5, z1 + 1.6, 22, 1.6, 0.02);
      G.add(pig.group);
      this.extra.push(pig);
    }
    // ---------- Möwen
    const gullMat = new THREE.MeshBasicMaterial({ color: '#f6f6f2', side: THREE.DoubleSide });
    for (let i = 0; i < (low ? 3 : 6); i++) {
      const sh = new THREE.Shape();
      sh.moveTo(-0.45, 0.05);
      sh.quadraticCurveTo(-0.22, 0.2, 0, 0);
      sh.quadraticCurveTo(0.22, 0.2, 0.45, 0.05);
      sh.lineTo(0, 0.05);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), gullMat);
      m.userData = { r: 6 + Math.random() * 10, cx: -10 + Math.random() * 20, cz: z1 + 10 + Math.random() * 12, y: 5 + Math.random() * 5, ph: Math.random() * 6, sp: 0.15 + Math.random() * 0.15 };
      G.add(m);
      this.gulls.push(m);
    }

    // ---------- Yalı-Häuser neben dem Kahvehane (Holz in Ochsenblut, Creme, Taubenblau, Ocker)
    const cols = ['#b4563f', '#efe2c8', '#b9c6c9', '#d9b07a'];
    const win = yaliWin();
    this.yaliWins.push(win);
    if (!garden) {
      const hs = [7.5, 6.8, 8.2, 7.0, 9.0, 7.4, 8.0];
      const hh = [6.4, 9.1, 6.8, 8.6, 6.4, 9.1, 7.2];
      [-1, 1].forEach((side) => {
        let x = side * (cafeHalfW + 2.2);
        const n = low ? 3 : 7;
        for (let i = 0; i < n; i++) {
          const w = hs[(i + (side > 0 ? 3 : 0)) % hs.length],
            h = hh[(i + (side > 0 ? 2 : 0)) % hh.length];
          const y = yali(w, h, 8, cols[(i + (side > 0 ? 2 : 0)) % 4], win);
          x += side * (w / 2);
          y.position.set(x, 0, facadeZ - 4 - (i % 2) * 0.8);
          x += side * (w / 2 + 1.2 + (i % 3) * 0.5);
          G.add(y);
        }
      });
      // Zypressen und Pinien zwischen und hinter den Häusern, dazu ein bewaldeter Hügelkamm
      const cyp = new THREE.InstancedMesh(cypressGeo(), cypressMat, low ? 24 : 70);
      const m4 = new THREE.Matrix4(),
        q = new THREE.Quaternion(),
        sc = new THREE.Vector3(),
        ps = new THREE.Vector3();
      for (let i = 0; i < cyp.count; i++) {
        const sd = i % 2 ? 1 : -1;
        const ax = cafeHalfW + 6 + Math.random() * (low ? 40 : 90);
        const sk = 4 + Math.random() * 4;
        ps.set(sd * ax, 0, facadeZ - 9 - Math.random() * 14);
        sc.set(sk * 0.32, sk, sk * 0.32);
        m4.compose(ps, q, sc);
        cyp.setMatrixAt(i, m4);
      }
      G.add(cyp);
      const hillMat = std('#6f8560', 1);
      for (const [hx, hz, rx, ry, rz] of [
        [-95, facadeZ - 40, 70, 26, 40],
        [95, facadeZ - 40, 70, 24, 40],
        [0, facadeZ - 75, 160, 30, 34],
        [-190, facadeZ - 20, 90, 34, 70],
        [190, facadeZ - 20, 90, 32, 70],
      ] as const) {
        const hill = new THREE.Mesh(new THREE.SphereGeometry(1, low ? 14 : 28, low ? 8 : 14), hillMat);
        hill.scale.set(rx, ry, rz);
        hill.position.set(hx, -ry * 0.35, hz);
        G.add(hill);
      }
    }
  }

  /** Istanbuler Stadtfähre: doppelendiger Rumpf, zwei Decks mit Fensterreihen, Schornstein */
  private makeFerry() {
    const g = new THREE.Group();
    const white = std('#f1eee6', 0.55);
    const L = 18,
      B = 4.6;
    // Rumpf von oben: an beiden Enden spitz zulaufend
    const top = new THREE.Shape();
    top.moveTo(-L / 2, 0);
    top.bezierCurveTo(-L / 2 + 1.2, B / 2, -L / 2 + 3, B / 2, -L / 2 + 4, B / 2);
    top.lineTo(L / 2 - 4, B / 2);
    top.bezierCurveTo(L / 2 - 3, B / 2, L / 2 - 1.2, B / 2, L / 2, 0);
    top.bezierCurveTo(L / 2 - 1.2, -B / 2, L / 2 - 3, -B / 2, L / 2 - 4, -B / 2);
    top.lineTo(-L / 2 + 4, -B / 2);
    top.bezierCurveTo(-L / 2 + 3, -B / 2, -L / 2 + 1.2, -B / 2, -L / 2, 0);
    const hullGeo = (h: number, scale: number) => new THREE.ExtrudeGeometry(top, { depth: h, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2).scale(scale, 1, scale);
    const keel = new THREE.Mesh(hullGeo(0.9, 1), std('#1c2b47', 0.6));
    keel.position.y = -0.3;
    const hull = new THREE.Mesh(hullGeo(1.0, 1.01), white);
    hull.position.y = 0.6;
    // Deckaufbauten mit Fensterband (Textur: Fensterreihe)
    const winTex = (() => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 64;
      const x = c.getContext('2d')!;
      x.fillStyle = '#f1eee6';
      x.fillRect(0, 0, 512, 64);
      x.fillStyle = '#26323e';
      for (let i = 0; i < 24; i++) x.fillRect(6 + i * 21, 16, 15, 30);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    this.ferryWin = new THREE.MeshStandardMaterial({ map: winTex, roughness: 0.5, emissive: '#000000', emissiveMap: winTex });
    const cabin = (w: number, h: number, d: number, y: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [this.ferryWin, this.ferryWin, white, white, this.ferryWin, this.ferryWin]);
      m.position.y = y;
      g.add(m);
    };
    cabin(13, 1.5, 3.9, 2.35);
    cabin(9, 1.3, 3.5, 3.75);
    // Dächer mit Überstand
    for (const [w, d, y] of [
      [14, 4.3, 3.12],
      [10, 3.9, 4.45],
    ]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), white);
      r.position.y = y;
      g.add(r);
    }
    // Reling am Hauptdeck
    const rail = std('#d9d5cc', 0.5);
    for (const z of [-2.2, 2.2]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(12, 0.05, 0.05), rail);
      r.position.set(0, 2.5, z);
      g.add(r);
    }
    // Brücke (Steuerhaus) und Schornstein: cremegelb mit schwarzer Kappe
    const wheel = new THREE.Mesh(new THREE.BoxGeometry(2, 0.9, 2.6), [this.ferryWin, this.ferryWin, white, white, this.ferryWin, this.ferryWin]);
    wheel.position.set(0, 4.95, 0);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.58, 2.1, 14), std('#e2b55a', 0.5));
    stack.position.set(2.4, 5.5, 0);
    const stackTop = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.45, 14), std('#141414', 0.6));
    stackTop.position.set(2.4, 6.75, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.4, 6), rail);
    mast.position.set(-2.2, 5.8, 0);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.45), new THREE.MeshStandardMaterial({ color: '#d0202a', side: THREE.DoubleSide }));
    flag.position.set(-2.55, 6.75, 0);
    g.add(keel, hull, wheel, stack, stackTop, mast, flag);
    g.add(this.makeLights());
    return g;
  }

  /** kleine Positionslampen der Fähre (abends hell) */
  private makeLights() {
    const lg = new THREE.Group();
    for (const [x, y] of [
      [-6, 2.35],
      [-2, 2.35],
      [2, 2.35],
      [6, 2.35],
      [0, 5.6],
    ]) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), this.ferryLights);
      b.position.set(x, y + 0.85, 2.25);
      lg.add(b);
    }
    return lg;
  }

  /** Fischerboot (Kayık): spitzer Holzrumpf mit hellem Rand, kleines Steuerhaus */
  private makeBoat(color: string) {
    const g = new THREE.Group();
    const L = 4.2,
      B = 1.5;
    const top = new THREE.Shape();
    top.moveTo(-L / 2, -B / 2 + 0.15);
    top.quadraticCurveTo(-L / 2 - 0.1, 0, -L / 2, B / 2 - 0.15);
    top.lineTo(L / 2 - 1.4, B / 2);
    top.quadraticCurveTo(L / 2 - 0.3, B / 2 - 0.1, L / 2, 0);
    top.quadraticCurveTo(L / 2 - 0.3, -B / 2 + 0.1, L / 2 - 1.4, -B / 2);
    top.lineTo(-L / 2, -B / 2 + 0.15);
    const geo = (h: number) => new THREE.ExtrudeGeometry(top, { depth: h, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 8 }).rotateX(-Math.PI / 2);
    const hull = new THREE.Mesh(geo(0.55), std(color, 0.6));
    hull.position.y = 0.05;
    const rim = new THREE.Mesh(geo(0.08), std('#efe8d8', 0.6));
    rim.position.y = 0.62;
    rim.scale.set(1.01, 1, 1.03);
    const floor = new THREE.Mesh(new THREE.BoxGeometry(L - 1.2, 0.05, B - 0.3), pbr('weathered_planks', { tint: '#b88a5a' }));
    floor.position.set(-0.2, 0.5, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 0.9), std('#efe8d8', 0.7));
    cabin.position.set(-0.9, 0.9, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 1.05), std(color, 0.6));
    roof.position.set(-0.9, 1.3, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.6, 6), std('#6b4a2e', 0.8));
    mast.position.set(0.6, 1.3, 0);
    g.add(hull, rim, floor, cabin, roof, mast);
    return g;
  }

  setMode(mode: Mode) {
    const night = mode === 'night';
    const eve = mode === 'evening';
    this.water.color.set(night ? '#3a4a66' : eve ? '#e0c8c0' : '#ffffff');
    this.water.emissiveIntensity = night ? 0.18 : eve ? 0.45 : 0.55;
    this.water.emissive.set(eve ? '#ffd0c0' : '#ffffff');
    this.shore3d.setMode(mode);
    this.bridgeLights.color.set(night || eve ? '#9fd8ff' : '#7a7f86');
    this.ferryLights.color.set(night || eve ? '#ffe2a0' : '#d9d5cc');
    this.ferryWin.emissive.set(night || eve ? '#8a6a30' : '#000000');
    this.lampGlass.color.set(night || eve ? '#ffdc96' : '#e9dfc6');
    for (const w of this.yaliWins) w.emissive.set(night || eve ? '#7a5424' : '#000000');
  }

  update(dt: number) {
    this.t += dt;
    const t = this.t;
    this.crowd?.update(dt);
    for (const x of this.extra) x.update(dt);
    this.waveMap.offset.x += dt * 0.004;
    this.waveMap.offset.y += dt * 0.006;
    // Fähre pendelt zwischen Europa und Asien… hier: fährt quer vorbei
    this.ferry.position.x += dt * 3.2;
    if (this.ferry.position.x > 90) this.ferry.position.x = -90;
    this.ferry.position.y = -0.7 + Math.sin(t * 0.8) * 0.05;
    for (const b of this.boats) {
      b.position.y = -0.7 + Math.sin(t * 1.3 + b.userData.ph) * 0.06;
      b.rotation.z = Math.sin(t * 1.1 + b.userData.ph) * 0.04;
    }
    for (const g of this.gulls) {
      const u = g.userData;
      const a = t * u.sp + u.ph;
      g.position.set(u.cx + Math.cos(a) * u.r, u.y + Math.sin(t * 0.7 + u.ph) * 0.4, u.cz + Math.sin(a) * u.r * 0.5);
      g.rotation.y = -a;
      g.scale.y = 0.6 + Math.abs(Math.sin(t * 5 + u.ph)) * 0.7;
    }
  }
}
