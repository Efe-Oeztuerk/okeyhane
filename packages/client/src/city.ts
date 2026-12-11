// Echte 3D-Außenwelt um das Kahvehane: Straße mit Gehwegen, altes Viertel mit osmanischen
// Fachwerkhäusern (Instanzen), Bäume, Ampel, fahrende Autos, Sonne/Mond mit Sternen.

import * as THREE from 'three';
import { mergeStatic } from './batching.ts';
import { pbr, boxUV } from './pbr.ts';
import { GFX } from './graphics.ts';
import { Crowd } from './people.ts';
import { simitCart, teaCart, Pigeons } from './stalls.ts';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

type Mode = 'day' | 'evening' | 'night';

// gleichbleibender Zufall (jeder Spieler sieht dieselbe Stadt)
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}


const mats = new Map<string, THREE.Material>();
function std(color: string, rough = 0.95) {
  const k = 's' + color + rough;
  let m = mats.get(k);
  if (!m) mats.set(k, (m = new THREE.MeshStandardMaterial({ color, roughness: rough })));
  return m as THREE.MeshStandardMaterial;
}

interface Car {
  g: THREE.Group;
  speed: number;
  lights: THREE.MeshBasicMaterial[];
  /** Index des Modells aus cars.glb */
  model: number;
}

export class City {
  group = new THREE.Group();
  /** Plätze der osmanischen Häuser (werden nach dem Laden als Instanzen gesetzt) */
  private houseSlots: { x: number; y: number; z: number; rot: number; sc: number; tint: string }[] = [];
  /** erleuchtete Fenster (nur abends/nachts sichtbar) */
  private houseWins: THREE.InstancedMesh | null = null;
  /** Straße/Viertel sichtbar (am Meer aus) – gilt auch für Teile, die erst später geladen werden */
  private streetOn = true;
  private houseMesh: THREE.InstancedMesh | null = null;
  private cars: Car[] = [];
  private crowds: Crowd[] = [];
  private pigeons2: Pigeons[] = [];
  private sunDisc: THREE.Mesh;
  private moonDisc: THREE.Mesh;
  private stars: THREE.Points;
  private trafficLights: { red: THREE.MeshBasicMaterial; green: THREE.MeshBasicMaterial }[] = [];
  private mode: Mode = 'day';
  /** Richtung zur Sonne (für das Sonnenlicht) */
  sunDir = new THREE.Vector3(0.3, 0.8, 0.5);
  sunUp = 1;

  /**
   * z1 = Ende des Gartens (Gehweg beginnt), cafeHalfW = halbe Breite des Kahvehane, facadeZ = Vorderwand
   */
  constructor(private z1: number, cafeHalfW: number, facadeZ: number, low = false) {
    // low = Grafik „niedrig“: etwas weniger Häuser in der Ferne und weniger Autos
    const r = rng(7);
    const G = this.group;

    // ---------- Straße, Bordsteine, Gehwege
    const roadZ0 = z1 + 1.8;
    const roadZ1 = z1 + 8.2;
    // Kopfsteinpflaster (Arnavut kaldırımı) statt Asphalt
    const asphalt = new THREE.Mesh(boxUV(new THREE.PlaneGeometry(140, roadZ1 - roadZ0), 2.2), pbr('cobblestone_floor_01', { tint: '#b8b0a4' }));
    asphalt.rotation.x = -Math.PI / 2;
    asphalt.position.set(0, -0.015, (roadZ0 + roadZ1) / 2);
    asphalt.receiveShadow = true;
    G.add(asphalt);
    const walk = std('#b9ad9a', 1);
    const curb = std('#8f8a82', 0.9);
    for (const [za, zb] of [
      [z1, roadZ0],
      [roadZ1, z1 + 10],
    ]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(140, 0.12, zb - za), walk);
      s.position.set(0, 0.04, (za + zb) / 2);
      s.receiveShadow = true;
      G.add(s);
      const c = new THREE.Mesh(new THREE.BoxGeometry(140, 0.16, 0.18), curb);
      c.position.set(0, 0.06, za === z1 ? zb - 0.09 : za + 0.09);
      G.add(c);
    }
    // Zebrastreifen
    const paint = new THREE.MeshBasicMaterial({ color: '#e9e4d4' });
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.6), paint);
      s.rotation.x = -Math.PI / 2;
      s.position.set(-9 + i * 0.9, 0.001, (roadZ0 + roadZ1) / 2);
      G.add(s);
    }
    // Leben auf der Straße nur in Ultra (Handy und schwache PCs bleiben schlank)
    if (GFX.ultra) {
      // Passanten auf beiden Gehwegen (vorn schmal wegen Blumenkästen, hinten breiter)
      for (const [cz, n, seed, lane] of [
        [z1 + 1.15, low ? 4 : 8, 11, 0.7],
        [z1 + 9.1, low ? 5 : 11, 23, 1.2],
      ] as const) {
        const c = new Crowd({ z: cz, x0: -34, x1: 34, n, seed, lane });
        G.add(c.group);
        this.crowds.push(c);
      }
      // Simit- und Teewagen auf dem hinteren Gehweg, Kundschaft davor; Tauben auf dem Pflaster
      const sc = simitCart();
      sc.position.set(-15, 0.1, z1 + 9.3);
      sc.rotation.y = Math.PI;
      const tc = teaCart();
      tc.position.set(13, 0.1, z1 + 9.3);
      tc.rotation.y = Math.PI + 0.1;
      G.add(sc, tc);
      const cust = new Crowd({
        z: z1,
        x0: 0,
        x1: 0,
        n: 4,
        seed: 41,
        spots: [
          [-15.3, z1 + 8.4, 0.3],
          [-13.8, z1 + 8.5, -0.5],
          [12.6, z1 + 8.4, 0.2],
          [14.1, z1 + 8.5, -0.3],
        ],
      });
      G.add(cust.group);
      const pg = new Pigeons(low ? 4 : 9, 4, z1 + 1.2, 20, 1.0, 0.1);
      G.add(pg.group);
      this.pigeons2.push(pg);
    }
    // Boden ringsum (damit nichts „in der Luft“ hängt)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), std('#8a8070', 1));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.04, z1);
    G.add(ground);

    // ---------- Altes Viertel: osmanische Fachwerkhäuser (ein Modell, als Instanzen = wenige Zeichnungen)
    const TINTS = ['#ffffff', '#fff3e0', '#f7e8d2', '#ffece4', '#eef1f2', '#f3ead8'];
    const slot = (x: number, z: number, rot: number, y = 0) => {
      const sc = 4.6 + r() * 0.5;
      this.houseSlots.push({ x, y, z, rot, sc, tint: TINTS[Math.floor(r() * TINTS.length)] });
    };
    // Nachbarn links/rechts, Front etwa bündig mit der vorkragenden Kahvehane-Fassade
    for (const side of [-1, 1]) {
      for (let i = 0; i < (low ? 2 : 3); i++) slot(side * (cafeHalfW + 1.0 + 4.3 + i * 8.6), facadeZ + 0.7 - 3.5, 0);
      // Gehweg vor den Nachbarn (bis zur Straße)
      const s = new THREE.Mesh(new THREE.BoxGeometry(40, 0.12, z1 - facadeZ), walk);
      s.position.set(side * (cafeHalfW + 20.4), 0.04, (z1 + facadeZ) / 2);
      G.add(s);
    }
    // Häuserzeile gegenüber (Front zur Straße = -Z)
    const span = low ? 30 : 42;
    for (let x = -span; x <= span; x += 8.8 + r() * 0.8) slot(x, z1 + 10 + 3.6, Math.PI);
    // Hang dahinter: Stützmauer + zweite Häuserreihe; Häuser hinter dem Kahvehane
    if (!low) {
      const terrace = new THREE.Mesh(new THREE.BoxGeometry(110, 2.6, 16), std('#9b8f7c', 1));
      terrace.position.set(0, 1.3, z1 + 29);
      G.add(terrace);
      for (let x = -40; x <= 40; x += 9.6 + r() * 1.2) if (Math.abs(x + 22) > 7) slot(x, z1 + 25, Math.PI + (r() - 0.5) * 0.2, 2.6);
      for (let x = -30; x <= 30; x += 10 + r() * 2) slot(x, facadeZ - 19 - r() * 3, (r() - 0.5) * 0.3, 1.2);
    }

    // ---------- Bäume + Ampeln + Bänke auf den Gehwegen
    const trunkM = std('#5b3b24');
    const leafM = [std('#4f8a3a'), std('#5e9c42'), std('#3f7a34')];
    const tree = (x: number, z: number, s = 1) => {
      const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 2.4 * s, 8), trunkM);
      tr.position.y = 1.2 * s;
      t.add(tr);
      for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(new THREE.IcosahedronGeometry((0.9 + r() * 0.5) * s, 1), leafM[k % 3]);
        c.position.set((r() - 0.5) * 0.9 * s, (2.6 + r() * 0.9) * s, (r() - 0.5) * 0.9 * s);
        c.castShadow = true;
        t.add(c);
      }
      t.position.set(x, 0.1, z);
      G.add(t);
    };
    for (let x = -46; x <= 46; x += 7.5) if (Math.abs(x) > 4) tree(x + r(), roadZ1 + 0.9, 0.95);
    for (const x of [-12, -19, 12, 19]) tree(x, z1 + 0.9, 0.85);
    // Ampeln am Zebrastreifen
    for (const [x, z, rot] of [
      [-9.8, roadZ0 - 0.4, 0],
      [-2.2, roadZ1 + 0.4, Math.PI],
    ] as const) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3, 8), std('#2b2f3a', 0.5));
      pole.position.y = 1.5;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.25), std('#1d1f24', 0.6));
      box.position.y = 3.2;
      const red = new THREE.MeshBasicMaterial({ color: '#ff3b2f' });
      const green = new THREE.MeshBasicMaterial({ color: '#1f3a24' });
      const l1 = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), red);
      l1.position.set(0, 3.45, 0.13);
      const l2 = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), std('#3a3010'));
      l2.position.set(0, 3.2, 0.13);
      const l3 = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), green);
      l3.position.set(0, 2.95, 0.13);
      g.add(pole, box, l1, l2, l3);
      g.position.set(x, 0.1, z);
      g.rotation.y = rot;
      G.add(g);
      this.trafficLights.push({ red, green });
    }
    for (const x of [-16, 16]) {
      const bench = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.45), std('#7a4e2d'));
      seat.position.y = 0.45;
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 0.05), std('#7a4e2d'));
      back.position.set(0, 0.7, 0.22);
      bench.add(seat, back);
      bench.position.set(x, 0.1, roadZ1 + 1.3);
      bench.rotation.y = Math.PI;
      G.add(bench);
    }

    // ---------- fahrende Autos
    const colors = ['#d23b2f', '#f2c230', '#3b7bd2', '#2e8b57', '#e8e8e8', '#6c3483', '#f39c12'];
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const dir = i % 2 ? -1 : 1;
      const lane = dir > 0 ? roadZ0 + 1.6 : roadZ1 - 1.6;
      const car = this.makeCar(colors[i % colors.length], i === 1 || i === 4);
      car.model = [5, 0, 7, 15, 9, 3, 11, 16, 13, 2][i % 10];
      car.g.position.set(-45 + i * 24 + r() * 6, 0, lane);
      car.g.rotation.y = dir > 0 ? 0 : Math.PI;
      car.speed = (6 + r() * 4) * dir;
      G.add(car.g);
      this.cars.push(car);
    }

    // ---------- Sonne, Mond, Sterne
    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false, transparent: true }));
    const halo = new THREE.Mesh(new THREE.CircleGeometry(11, 32), new THREE.MeshBasicMaterial({ color: '#ffd77a', fog: false, transparent: true, opacity: 0.25, depthWrite: false }));
    halo.position.z = -0.1;
    this.sunDisc.add(halo);
    this.moonDisc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), new THREE.MeshBasicMaterial({ color: '#eef1ff', fog: false }));
    const crater = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), new THREE.MeshBasicMaterial({ color: '#cfd5e8', fog: false }));
    crater.position.set(0.9, 0.7, 0.01);
    const crater2 = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), new THREE.MeshBasicMaterial({ color: '#cfd5e8', fog: false }));
    crater2.position.set(-1, -0.5, 0.01);
    this.moonDisc.add(crater, crater2);
    G.add(this.sunDisc, this.moonDisc);
    const sp: number[] = [];
    for (let i = 0; i < 700; i++) {
      const th = r() * Math.PI * 2;
      const ph = Math.acos(0.15 + r() * 0.85);
      sp.push(Math.sin(ph) * Math.cos(th) * 105, Math.cos(ph) * 105, Math.sin(ph) * Math.sin(th) * 105);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.6, fog: false, transparent: true, opacity: 0 }));
    G.add(this.stars);
    // statische Stadt zu wenigen Meshes zusammenfassen (Sonne/Mond/Sterne/Autos bleiben einzeln)
    const keep = new Set<THREE.Object3D>([this.sunDisc, this.moonDisc, this.stars, ...this.cars.map((c) => c.g)]);
    mergeStatic(G, { bySignature: true, keep: (o) => keep.has(o) });
    this.setMode('day', 13);
    void this.loadCars();
    void this.loadHouses();
  }

  /** echte Auto-Modelle (low poly cars vol 01, ilkhom23) nachladen und die Platzhalter ersetzen */
  private async loadCars() {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    let gltf;
    try {
      gltf = await loader.loadAsync('/models/cars.glb');
    } catch {
      return;
    }
    const models = gltf.scene.children.slice();
    if (!models.length) return;
    for (const car of this.cars) {
      const src = models[car.model % models.length];
      const m = src.clone(true);
      m.position.set(0, 0, 0);
      const wrap = new THREE.Group();
      wrap.add(m);
      // längste waagerechte Seite = Fahrtrichtung (+X), auf 4.6 m Länge bringen, Räder auf den Boden
      let box = new THREE.Box3().setFromObject(wrap);
      let size = box.getSize(new THREE.Vector3());
      // flachste Seite = Höhe → nach oben drehen
      if (size.z < size.y && size.z < size.x) m.rotation.x = -Math.PI / 2;
      else if (size.x < size.y && size.x < size.z) m.rotation.z = Math.PI / 2;
      m.updateMatrixWorld(true);
      box = new THREE.Box3().setFromObject(wrap);
      size = box.getSize(new THREE.Vector3());
      if (size.z > size.x) {
        const r = new THREE.Group();
        wrap.remove(m);
        r.add(m);
        r.rotation.y = Math.PI / 2;
        wrap.add(r);
      }
      if ((window as any).__carFlip) m.rotation.y += Math.PI;
      box = new THREE.Box3().setFromObject(wrap);
      size = box.getSize(new THREE.Vector3());
      const sc = 4.6 / Math.max(size.x, 0.1);
      wrap.scale.setScalar(sc);
      box = new THREE.Box3().setFromObject(wrap);
      const c = box.getCenter(new THREE.Vector3());
      wrap.position.set(-c.x, -box.min.y, -c.z);
      m.traverse((o) => {
        const mm = o as THREE.Mesh;
        if (mm.isMesh) {
          mm.castShadow = true;
          // Metall-Wert aus dem Export macht ohne Umgebungs-Map schwarz
          const mt = (mm.material as THREE.MeshStandardMaterial).clone();
          mt.metalness = 0;
          mt.roughness = 0.5;
          mm.material = mt;
        }
      });
      // Platzhalter-Karosserie ausblenden, Lichter (Scheinwerfer/Rücklichter) bleiben
      car.g.children.forEach((ch) => {
        const mat = (ch as THREE.Mesh).material as THREE.Material | undefined;
        if (!mat || !car.lights.includes(mat as THREE.MeshBasicMaterial)) ch.visible = false;
      });
      car.g.add(wrap);
    }
  }

  /**
   * Osmanisches Fachwerkhaus (Mint, CC0) laden und auf alle Plätze verteilen – eine einzige Zeichnung.
   * Ohne Schattenwurf: sonst würde das Punktlicht über dem Tisch alle Häuser sechsmal mitzeichnen.
   */
  private async loadHouses() {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    let gltf;
    try {
      gltf = await loader.loadAsync('/models/ottoman_house.glb');
    } catch {
      return;
    }
    let src: THREE.Mesh | null = null;
    gltf.scene.traverse((o) => {
      if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh;
    });
    if (!src) return;
    const srcMesh = src as THREE.Mesh;
    srcMesh.updateWorldMatrix(true, false);
    const geo = srcMesh.geometry.clone().applyMatrix4(srcMesh.matrixWorld);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    const mat = (srcMesh.material as THREE.MeshStandardMaterial).clone();
    mat.metalness = 0;
    mat.roughness = 0.9;
    const place = (h: (typeof this.houseSlots)[number]) =>
      new THREE.Matrix4().compose(new THREE.Vector3(h.x, h.y - bb.min.y * h.sc, h.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), h.rot), new THREE.Vector3(h.sc, h.sc, h.sc));
    {
      const list = this.houseSlots;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      const c = new THREE.Color();
      list.forEach((h, i) => {
        im.setMatrixAt(i, place(h));
        im.setColorAt(i, c.set(h.tint));
      });
      // kein Schatten empfangen: bei weichen Schatten (VSM) würden die Häuser sonst in die Schattenkarte gezeichnet
      im.computeBoundingSphere();
      im.visible = this.streetOn;
      this.houseMesh = im;
      this.group.add(im);
    }
    // Fensterlicht: Lage der Läden im Modell (x, y, z) und Größe
    const WIN: [number, number, number, number, number][] = [
      [-0.57, 0.28, 0.54, 0.12, 0.23],
      [-0.4, 0.28, 0.54, 0.12, 0.23],
      [-0.16, 0.28, 0.645, 0.12, 0.23],
      [0.18, 0.28, 0.645, 0.12, 0.23],
      [0.4, 0.28, 0.54, 0.12, 0.23],
      [0.57, 0.28, 0.54, 0.12, 0.23],
      [-0.42, -0.23, 0.445, 0.13, 0.25],
      [-0.24, -0.23, 0.445, 0.13, 0.25],
      [0.23, -0.23, 0.445, 0.13, 0.25],
      [0.42, -0.23, 0.445, 0.13, 0.25],
    ];
    const r = rng(11);
    const mats: THREE.Matrix4[] = [];
    for (const h of this.houseSlots) {
      const base = place(h);
      for (const [x, y, z, w, hh] of WIN) {
        if (r() > 0.4) continue;
        mats.push(base.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z + 0.006), new THREE.Quaternion(), new THREE.Vector3(w, hh, 1))));
      }
    }
    if (mats.length) {
      this.houseWins = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), mats.length);
      const c = new THREE.Color();
      mats.forEach((m, i) => {
        this.houseWins!.setMatrixAt(i, m);
        this.houseWins!.setColorAt(i, c.set(i % 6 === 0 ? '#ffe6b0' : i % 4 === 0 ? '#f5b25e' : '#ffcf7a'));
      });
      this.houseWins.computeBoundingSphere();
      this.houseWins.visible = this.mode !== 'day' && this.streetOn;
      this.group.add(this.houseWins);
    }
  }

  private makeCar(color: string, taxi: boolean): Car {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.3 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.7, 1.7), paint);
    body.position.y = 0.6;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.65, 1.55), paint);
    cabin.position.set(-0.15, 1.25, 0);
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.5, 1.58), std('#9fc3d8', 0.1));
    win.position.set(-0.15, 1.27, 0);
    g.add(body, cabin, win);
    for (const [wx, wz] of [
      [1.15, 0.8],
      [-1.15, 0.8],
      [1.15, -0.8],
      [-1.15, -0.8],
    ]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.25, 14), std('#1b1b1b', 0.9));
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.34, wz);
      g.add(w);
    }
    const lights: THREE.MeshBasicMaterial[] = [];
    for (const lz of [-0.55, 0.55]) {
      const m = new THREE.MeshBasicMaterial({ color: '#fff4c8' });
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), m);
      hl.position.set(1.8, 0.7, lz);
      const tm = new THREE.MeshBasicMaterial({ color: '#7a1010' });
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.25), tm);
      tl.position.set(-1.81, 0.72, lz);
      g.add(hl, tl);
      lights.push(m, tm);
    }
    if (taxi) {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.25), new THREE.MeshBasicMaterial({ color: '#ffef9a' }));
      sign.position.set(-0.15, 1.67, 0);
      g.add(sign);
    }
    g.traverse((o) => ((o as THREE.Mesh).castShadow = true));
    return { g, speed: 7, lights, model: 0 };
  }

  /** Tageszeit setzen; hour = Uhrzeit (0–24) für den Stand von Sonne/Mond */
  setMode(mode: Mode, hour: number) {
    this.mode = mode;
    const night = mode === 'night';
    const eve = mode === 'evening';
    if (this.houseWins) this.houseWins.visible = (night || eve) && this.streetOn;
    for (const car of this.cars) {
      car.lights[0].color.set(night || eve ? '#fff8d0' : '#d8d2bf');
      car.lights[2].color.set(night || eve ? '#fff8d0' : '#d8d2bf');
      car.lights[1].color.set(night || eve ? '#ff2a2a' : '#7a1010');
      car.lights[3].color.set(night || eve ? '#ff2a2a' : '#7a1010');
    }
    this.placeSky(hour);
  }

  /** Sonne zieht von Osten (-X) über den Süden (+Z) nach Westen (+X) */
  private placeSky(hour: number) {
    const R = 100;
    const a = ((hour - 6) / 12) * Math.PI; // 0 = Aufgang, π = Untergang
    const up = Math.sin(a);
    this.sunDir.set(-Math.cos(a), Math.max(-0.2, up) * 0.85 + 0.05, 0.75).normalize();
    this.sunUp = up;
    this.sunDisc.position.copy(this.sunDir).multiplyScalar(R).add(new THREE.Vector3(0, 0, this.z1));
    this.sunDisc.lookAt(0, 0, this.z1);
    this.sunDisc.visible = up > -0.05;
    const sm = this.sunDisc.material as THREE.MeshBasicMaterial;
    sm.color.set(up < 0.3 ? '#ffb064' : '#fff3c4');
    // Mond: gegenüber der Sonne
    const b = (((hour + 6) % 24) / 12) * Math.PI;
    const mup = Math.sin(b);
    const md = new THREE.Vector3(-Math.cos(b), Math.max(0.1, mup) * 0.8 + 0.08, 0.7).normalize();
    this.moonDisc.position.copy(md).multiplyScalar(R * 0.95).add(new THREE.Vector3(0, 0, this.z1));
    this.moonDisc.lookAt(0, 0, this.z1);
    this.moonDisc.visible = this.mode === 'night' || (this.mode === 'evening' && mup > 0);
    (this.stars.material as THREE.PointsMaterial).opacity = this.mode === 'night' ? 0.9 : this.mode === 'evening' ? 0.25 : 0;
    this.stars.position.z = this.z1;
  }

  /** Straße und Häuser ein/aus (Sonne, Mond und Sterne bleiben) – z. B. am Bosporus */
  setStreet(on: boolean) {
    this.streetOn = on;
    for (const ch of this.group.children) if (ch !== this.sunDisc && ch !== this.moonDisc && ch !== this.stars) ch.visible = on && (ch !== this.houseWins || this.mode !== 'day');
  }

  /** Richtung des Mondes (für das Nachtlicht) */
  moonDir() {
    return this.moonDisc.position.clone().sub(new THREE.Vector3(0, 0, this.z1)).normalize();
  }

  private lightT = 0;
  update(dt: number) {
    if (this.streetOn) {
      for (const c of this.crowds) c.update(dt);
      for (const p of this.pigeons2) p.update(dt);
    }
    // Autos fahren, bremsen kurz am Zebrastreifen bei Rot
    const redForCars = Math.floor(this.lightT / 9) % 2 === 1;
    this.lightT += dt;
    for (const car of this.cars) {
      const x = car.g.position.x;
      const atCross = car.speed > 0 ? x > -16 && x < -11.5 : x < -1 && x > -5.5;
      const v = redForCars && atCross ? 0 : car.speed;
      car.g.position.x += v * dt;
      if (car.g.position.x > 50) car.g.position.x = -50;
      if (car.g.position.x < -50) car.g.position.x = 50;
      // Räder drehen
      car.g.children.forEach((ch) => {
        if ((ch as THREE.Mesh).geometry?.type === 'CylinderGeometry') ch.rotation.y -= (v * dt) / 0.34;
      });
    }
    for (const tl of this.trafficLights) {
      tl.red.color.set(redForCars ? '#ff3b2f' : '#3a1210');
      tl.green.color.set(redForCars ? '#1f3a24' : '#3bff6a');
    }
  }
}
