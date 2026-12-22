// Passanten für alle Außenwelten: kleine Figuren (Instanzen, 5 Zeichnungen für alle zusammen),
// die auf Gehweg oder Promenade hin- und hergehen oder plaudernd stehen.
// Kopftuch, Mütze, Haare, Hautton und Kleidung sind pro Figur gewürfelt (gleiche Welt für alle Spieler).

import * as THREE from 'three';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SKIN = ['#f0c8a0', '#e0ac82', '#c68b62', '#a8704a', '#f4d3b4'];
const HAIR = ['#1b1512', '#2c1f17', '#4a3224', '#6b6b6b', '#1b1512', '#8a6a3a'];
const SCARF = ['#b4403a', '#2f5f86', '#e4d8bd', '#4a7a52', '#7b4a7a', '#2a2a2e', '#c98a3a'];
const SHIRT = ['#e7e2d4', '#355c7d', '#a8433a', '#3f6b4a', '#2b2b30', '#c9a24a', '#8aa0b4', '#6a4a7a', '#d98a5a', '#e9c8c8'];
const PANTS = ['#2a2d36', '#3a3f4e', '#5a4a38', '#6b6f78', '#1d1d22', '#40553a'];

export interface CrowdOpts {
  /** Laufbahn: z-Wert, x von … bis, Anzahl, Zufallssaat */
  z: number;
  x0: number;
  x1: number;
  n: number;
  seed: number;
  /** Streifenbreite in z (jede Figur bekommt eine eigene Spur) */
  lane?: number;
  /** feste Plätze (x, z, Blickrichtung) – für Angler, Plauderer; ersetzt die Laufbahn */
  spots?: [number, number, number][];
  /** nur Männer (Dorf) */
  menOnly?: boolean;
  /** freies Umherlaufen (Dorf): Figuren wandern von Ziel zu Ziel, bleiben stehen und weichen Hindernissen aus */
  roam?: {
    /** Startgebiete (x, z, Radius) */
    hubs: [number, number, number][];
    ground(x: number, z: number): number | null;
    blocked(x: number, z: number): boolean;
  };
}

interface Walker {
  x: number;
  z: number;
  dir: number;
  speed: number;
  ph: number;
  sc: number;
  yaw: number;
  tx?: number;
  tz?: number;
  wait?: number;
  hub?: number;
  y?: number;
}

export class Crowd {
  readonly group = new THREE.Group();
  private walkers: Walker[] = [];
  private torso: THREE.InstancedMesh;
  private head: THREE.InstancedMesh;
  private cap: THREE.InstancedMesh;
  private legs: THREE.InstancedMesh;
  private arms: THREE.InstancedMesh;
  private t = 0;
  private base = new THREE.Matrix4();
  private part = new THREE.Matrix4();
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();

  constructor(private o: CrowdOpts) {
    const r = rng(o.seed);
    const n = o.n;
    const lane = o.lane ?? 1.2;
    for (let i = 0; i < n; i++) {
      if (o.roam) {
        const R = o.roam;
        let x = 0,
          z = 0;
        const hub = Math.floor(r() * R.hubs.length);
        for (let k = 0; k < 40; k++) {
          const hb = R.hubs[hub];
          const ang = r() * 6.28,
            rad = Math.sqrt(r()) * hb[2];
          x = hb[0] + Math.cos(ang) * rad;
          z = hb[1] + Math.sin(ang) * rad;
          if (R.ground(x, z) !== null && !R.blocked(x, z)) break;
        }
        this.walkers.push({ x, z, dir: 1, speed: 0, ph: r() * 6.28, sc: i % 7 === 3 ? 0.68 : 0.93 + r() * 0.14, yaw: r() * 6.28, wait: r() * 4, hub, y: R.ground(x, z) ?? 0 });
        continue;
      }
      const spot = o.spots?.[i];
      if (spot) {
        this.walkers.push({ x: spot[0], z: spot[1], dir: 1, speed: 0, ph: r() * 6.28, sc: 0.95 + r() * 0.08, yaw: spot[2] });
        continue;
      }
      const still = r() < 0.28;
      const dir = r() < 0.5 ? 1 : -1;
      this.walkers.push({
        x: o.x0 + r() * (o.x1 - o.x0),
        z: o.z + (i / Math.max(1, n - 1) - 0.5) * lane + (r() - 0.5) * 0.2,
        dir,
        speed: still ? 0 : 0.7 + r() * 0.7,
        ph: r() * 6.28,
        sc: i % 7 === 3 ? 0.68 : 0.93 + r() * 0.14,
        yaw: still ? r() * 6.28 : 0,
      });
    }
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    const mk = (g: THREE.BufferGeometry, count: number) => {
      const im = new THREE.InstancedMesh(g, mat, count);
      im.frustumCulled = false;
      im.castShadow = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.group.add(im);
      return im;
    };
    // Teile: Drehpunkt jeweils im Ursprung (Hüfte/Schulter), damit Beine und Arme schwingen
    this.torso = mk(new THREE.CapsuleGeometry(0.17, 0.42, 3, 8).translate(0, 1.2, 0), n);
    this.head = mk(new THREE.SphereGeometry(0.105, 10, 8).translate(0, 1.6, 0), n);
    this.cap = mk(new THREE.SphereGeometry(0.118, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.62).translate(0, 1.615, -0.005), n);
    this.legs = mk(new THREE.BoxGeometry(0.12, 0.84, 0.14).translate(0, -0.42, 0), n * 2);
    this.arms = mk(new THREE.BoxGeometry(0.075, 0.56, 0.085).translate(0, -0.28, 0), n * 2);
    const c = new THREE.Color();
    const pick = (a: string[]) => a[Math.floor(r() * a.length)];
    for (let i = 0; i < n; i++) {
      const shirt = pick(SHIRT);
      const woman = !this.o.menOnly && r() < 0.42;
      const old = r() < 0.18;
      const skin = pick(SKIN);
      this.torso.setColorAt(i, c.set(shirt));
      this.head.setColorAt(i, c.set(skin));
      // Frauen oft mit Kopftuch, Männer Haare oder weiße Häkelmütze
      const capCol = woman ? (r() < 0.6 ? pick(SCARF) : pick(HAIR)) : old ? '#d9d4c6' : r() < 0.12 ? '#efece4' : pick(HAIR);
      this.cap.setColorAt(i, c.set(capCol));
      const pants = pick(PANTS);
      this.legs.setColorAt(i * 2, c.set(woman && r() < 0.35 ? shirt : pants));
      this.legs.setColorAt(i * 2 + 1, c.set(pants));
      this.arms.setColorAt(i * 2, c.set(shirt));
      this.arms.setColorAt(i * 2 + 1, c.set(shirt));
    }
    for (const im of [this.torso, this.head, this.cap, this.legs, this.arms]) if (im.instanceColor) im.instanceColor.needsUpdate = true;
    this.update(0);
  }

  private put(im: THREE.InstancedMesh, idx: number, lx: number, ly: number, lz: number, rx: number) {
    this.e.set(rx, 0, 0);
    this.q.setFromEuler(this.e);
    this.v.set(lx, ly, lz);
    this.s.set(1, 1, 1);
    this.part.compose(this.v, this.q, this.s);
    this.m.multiplyMatrices(this.base, this.part);
    im.setMatrixAt(idx, this.m);
  }

  private roam(w: Walker, dt: number) {
    const R = this.o.roam!;
    if (w.wait && w.wait > 0) {
      w.wait -= dt;
      w.speed = 0;
      return;
    }
    if (w.tx === undefined || w.tz === undefined || Math.hypot(w.tx - w.x, w.tz - w.z) < 0.4) {
      if (w.tx !== undefined && Math.random() < 0.7) {
        w.tx = undefined;
        w.wait = 2 + Math.random() * 7;
        w.speed = 0;
        return;
      }
      const hb = R.hubs[w.hub ?? 0];
      for (let k = 0; k < 12; k++) {
        const ang = Math.random() * 6.28,
          rad = 4 + Math.random() * (hb[2] + 8);
        const tx = hb[0] + Math.cos(ang) * rad,
          tz = hb[1] + Math.sin(ang) * rad;
        if (R.ground(tx, tz) === null || R.blocked(tx, tz)) continue;
        // freie Linie? (alle 0,6 m prüfen)
        const d = Math.hypot(tx - w.x, tz - w.z);
        let ok = d > 2;
        for (let s = 0.6; ok && s < d; s += 0.6) {
          const px = w.x + ((tx - w.x) * s) / d,
            pz = w.z + ((tz - w.z) * s) / d;
          if (R.blocked(px, pz) || R.ground(px, pz) === null) ok = false;
        }
        if (ok) {
          w.tx = tx;
          w.tz = tz;
          w.speed = 0.8 + Math.random() * 0.6;
          break;
        }
      }
      if (w.tx === undefined || w.tz === undefined) {
        w.wait = 1.5;
        return;
      }
    }
    const dx = w.tx - w.x,
      dz = w.tz - w.z,
      d = Math.hypot(dx, dz) || 1;
    const nx = w.x + (dx / d) * w.speed * dt,
      nz = w.z + (dz / d) * w.speed * dt;
    if (R.blocked(nx, nz)) {
      w.tx = undefined;
      w.wait = 0.5;
      w.speed = 0;
      return;
    }
    w.x = nx;
    w.z = nz;
    w.yaw = Math.atan2(dx, dz);
    w.y = R.ground(nx, nz) ?? w.y ?? 0;
  }

  update(dt: number) {
    this.t += dt;
    const { x0, x1 } = this.o;
    const t = this.t;
    for (let i = 0; i < this.walkers.length; i++) {
      const w = this.walkers[i];
      if (this.o.roam) this.roam(w, dt);
      else if (w.speed > 0) {
        w.x += w.dir * w.speed * dt;
        if (w.x > x1) w.dir = -1;
        else if (w.x < x0) w.dir = 1;
        w.yaw = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      const moving = w.speed > 0;
      const k = moving ? t * w.speed * 5.2 + w.ph : 0;
      const sw = moving ? Math.sin(k) * 0.55 : 0;
      const bob = moving ? Math.abs(Math.cos(k)) * 0.03 : Math.sin(t * 1.3 + w.ph) * 0.004;
      this.e.set(0, w.yaw, 0);
      this.q.setFromEuler(this.e);
      this.v.set(w.x, bob + (w.y ?? 0), w.z);
      this.s.set(w.sc, w.sc, w.sc);
      this.base.compose(this.v, this.q, this.s);
      this.put(this.torso, i, 0, 0, 0, 0);
      this.put(this.head, i, 0, 0, 0, 0);
      this.put(this.cap, i, 0, 0, 0, 0);
      this.put(this.legs, i * 2, -0.075, 0.84, 0, sw);
      this.put(this.legs, i * 2 + 1, 0.075, 0.84, 0, -sw);
      const idle = moving ? 0 : 0.05;
      this.put(this.arms, i * 2, -0.235, 1.42, 0, -sw * 0.8 + idle);
      this.put(this.arms, i * 2 + 1, 0.235, 1.42, 0, sw * 0.8 + idle);
    }
    for (const im of [this.torso, this.head, this.cap, this.legs, this.arms]) im.instanceMatrix.needsUpdate = true;
  }
}
