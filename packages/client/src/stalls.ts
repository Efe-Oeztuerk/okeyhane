// Straßenhändler und Kleintiere für die Außenwelten: Simit-Wagen, Tee-Wagen, Angelruten, Tauben.

import * as THREE from 'three';

const std = (color: string, rough = 0.8, metal = 0) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });

/** Simit-Wagen: roter Karren mit Glasvitrine, Rädern und gestreiftem Schirm. Blickt zur +z-Seite. */
export function simitCart() {
  const g = new THREE.Group();
  const red = std('#a8322b', 0.6);
  const wood = std('#7a5230', 0.8);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 0.8), red);
  body.position.y = 0.95;
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.75), wood);
  base.position.y = 0.66;
  // Vitrine (Glasrahmen) mit Simit-Kränzen
  const glassMat = new THREE.MeshStandardMaterial({ color: '#cfe4ea', roughness: 0.1, transparent: true, opacity: 0.28 });
  const vit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.74), glassMat);
  vit.position.y = 1.47;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.78), red);
  frame.position.y = 1.74;
  g.add(body, base, vit, frame);
  const simit = std('#c98a3a', 0.9);
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 12), simit);
    r.position.set(-0.55 + i * 0.22, 1.28 + (i % 2) * 0.01, 0.1);
    r.rotation.x = Math.PI / 2.4;
    g.add(r);
    const r2 = r.clone();
    r2.position.set(-0.55 + i * 0.22, 1.5, -0.1);
    g.add(r2);
  }
  for (const x of [-0.55, 0.55]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 14), std('#2b2b2b', 0.7));
    w.rotation.x = Math.PI / 2;
    w.position.set(x, 0.34, 0.42);
    g.add(w);
    const w2 = w.clone();
    w2.position.z = -0.42;
    g.add(w2);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), std('#999', 0.5, 0.5));
  pole.position.set(0.6, 2.2, -0.3);
  const umb = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.38, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#efe6d0', roughness: 0.9, side: THREE.DoubleSide }));
  umb.position.set(0.3, 2.62, -0.3);
  g.add(pole, umb);
  g.traverse((o) => (o.castShadow = true));
  return g;
}

/** Tee-Wagen: dunkelblauer Karren mit Kupfer-Samowar und Gläsern. */
export function teaCart() {
  const g = new THREE.Group();
  const blue = std('#26436b', 0.6);
  const cu = std('#b8683a', 0.35, 0.7);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.7), blue);
  body.position.y = 0.85;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.8), std('#d9cdb4', 0.8));
  top.position.y = 1.25;
  const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.55, 12), cu);
  urn.position.set(-0.3, 1.55, 0);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), cu);
  lid.position.set(-0.3, 1.83, 0);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.28, 10), std('#2e2e32', 0.4, 0.6));
  pot.position.set(0.15, 1.42, 0);
  g.add(body, top, urn, lid, pot);
  const glass = new THREE.MeshStandardMaterial({ color: '#b5382a', roughness: 0.2, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 5; i++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.025, 0.08, 8), glass);
    t.position.set(0.3 + (i % 3) * 0.1, 1.31, -0.15 + Math.floor(i / 3) * 0.2);
    g.add(t);
  }
  for (const x of [-0.45, 0.45]) {
    for (const z of [-0.38, 0.38]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 12), std('#222', 0.7));
      w.rotation.x = Math.PI / 2;
      w.position.set(x, 0.26, z);
      g.add(w);
    }
  }
  g.traverse((o) => (o.castShadow = true));
  return g;
}

/** Angelrute: schräg übers Wasser, dünne Schnur. Rückgabe zeigt zur +z-Seite. */
export function fishingRod() {
  const g = new THREE.Group();
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 2.6, 5), std('#3a2a1a', 0.6));
  rod.position.set(0, 1.6, 1.1);
  rod.rotation.x = Math.PI / 2 - 0.55;
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 3.2, 3), new THREE.MeshBasicMaterial({ color: '#d8d8d8' }));
  line.position.set(0, 0.9, 2.55);
  line.rotation.x = 0.12;
  g.add(rod, line);
  return g;
}

/** Tauben: kleine graue Körper, die auf dem Boden hin- und herpicken. */
export class Pigeons {
  readonly group = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private head: THREE.InstancedMesh;
  private data: { x: number; z: number; yaw: number; ph: number; sp: number }[] = [];
  private t = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3(1, 1, 1);

  constructor(n: number, cx: number, cz: number, spreadX: number, spreadZ: number, y = 0.02) {
    let seed = 91;
    const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1, 0.75, 1.5).translate(0, 0.12, 0), mat, n);
    this.head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 5).translate(0, 0.2, 0.14), mat, n);
    const c = new THREE.Color();
    const cols = ['#7b7f88', '#8a8e96', '#5e626b', '#a49f98', '#6d6a72'];
    for (let i = 0; i < n; i++) {
      this.data.push({ x: cx + (r() - 0.5) * spreadX, z: cz + (r() - 0.5) * spreadZ, yaw: r() * 6.28, ph: r() * 6.28, sp: 0.4 + r() * 0.6 });
      this.mesh.setColorAt(i, c.set(cols[i % cols.length]));
      this.head.setColorAt(i, c.set('#4a4d58'));
    }
    this.group.position.y = y;
    this.group.add(this.mesh, this.head);
    this.group.traverse((o) => ((o as THREE.Mesh).frustumCulled = false));
    this.update(0);
  }

  update(dt: number) {
    this.t += dt;
    for (let i = 0; i < this.data.length; i++) {
      const d = this.data[i];
      // gelegentlich ein paar Schritte, sonst picken (Kopf nickt)
      const k = Math.sin(this.t * 0.35 * d.sp + d.ph);
      if (k > 0.55) {
        d.x += Math.sin(d.yaw) * dt * 0.25;
        d.z += Math.cos(d.yaw) * dt * 0.25;
      } else if (k < -0.9) d.yaw += dt * 2;
      const peck = k < 0.55 ? Math.max(0, Math.sin(this.t * 9 * d.sp + d.ph)) * 0.45 : 0;
      this.e.set(peck, d.yaw, 0);
      this.q.setFromEuler(this.e);
      this.v.set(d.x, 0, d.z);
      this.m.compose(this.v, this.q, this.s);
      this.mesh.setMatrixAt(i, this.m);
      this.head.setMatrixAt(i, this.m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.head.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    if (this.head.instanceColor) this.head.instanceColor.needsUpdate = true;
  }
}
