// Zubehör für realistische Figuren (prozedural): Mützen, Brillen, Schnurrbart/Kinnbart,
// Kette, Uhr, Ohrringe, Zigarre/Zahnstocher. Wird an den Kopf-/Hals-/Handknochen gehängt.

import * as THREE from 'three';
import type { Avatar } from '../../server/src/protocol.ts';

export const REAL_FACIAL: Record<string, string> = {
  none: 'Yok · Ohne',
  stubble: 'Kirli sakal · Stoppeln',
  full: 'Gür sakal · Vollbart',
  goatee: 'Keçi sakal · Kinnbart',
};
export const REAL_MUSTACHE: Record<string, string> = { none: 'Yok · Keiner', classic: 'Klasik', pala: 'Pala · Dick', ince: 'İnce · Schmal' };
export const REAL_HAT: Record<string, string> = { none: 'Yok · Keine', kasket: 'Kasket', takke: 'Takke', bere: 'Bere · Mütze', fes: 'Fes' };
export const REAL_GLASSES: Record<string, string> = { none: 'Yok · Keine', reading: 'Okuma · Lesebrille', round: 'Yuvarlak · Rund', sun: 'Güneş · Sonnenbrille' };
export const REAL_JEWELRY: Record<string, string> = { none: 'Yok · Nichts', chain: 'Altın kolye · Goldkette', watch: 'Saat · Uhr', earrings: 'Küpe · Ohrringe', both: 'Kolye + Saat · Kette + Uhr' };
export const REAL_PROP: Record<string, string> = { none: 'Yok · Nichts', cigar: 'Puro · Zigarre', toothpick: 'Kürdan · Zahnstocher' };
export const REAL_HAND: Record<string, string> = { none: 'Yok · Nichts', tespih: 'Tespih', tespih_kehribar: 'Kehribar tespih · Bernstein-Tespih' };
export const REAL_BUILD: Record<string, string> = { slim: 'İnce · Schlank', normal: 'Normal', strong: 'İri · Kräftig', wide: 'Geniş · Breit' };
export const BUILD_SCALE: Record<string, [number, number]> = { slim: [0.92, 0.94], normal: [1, 1], strong: [1.08, 1.08], wide: [1.16, 1.18] };

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const gold = () => std({ color: '#d8a83a', metalness: 0.85, roughness: 0.3 });

export interface HeadFrame {
  /** Kopfmitte (Gruppenraum, vorne = +Z, oben = +Y) */
  c: THREE.Vector3;
  /** Kopf-Radius */
  r: number;
  /** Halsansatz */
  neck: THREE.Vector3;
}

/** Teile, die am Kopf hängen (in Gruppenkoordinaten, schon positioniert) */
export function headExtras(a: Avatar, f: HeadFrame, hairColor: THREE.Color, fem: boolean): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  const { c, r } = f;
  const hairMat = std({ color: hairColor.clone().multiplyScalar(1.3), roughness: 0.9 });
  const mouth = new THREE.Vector3(c.x, c.y - r * 0.55, c.z + r * 0.93);

  // ---------------- Schnurrbart
  const mu = a.realMustache ?? 'none';
  if (mu !== 'none' && !fem) {
    const thick = mu === 'pala' ? 1.7 : mu === 'ince' ? 0.6 : 1;
    const g = new THREE.Group();
    for (const side of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        const x = side * (0.004 + t * r * (mu === 'pala' ? 0.5 : 0.4));
        const y = r * 0.1 - t * t * r * (mu === 'pala' ? 0.42 : 0.18);
        const z = -t * t * r * 0.22;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, r * 0.07 * thick, 6), hairMat);
      g.add(tube);
    }
    g.position.copy(mouth);
    out.push(g);
  }
  // ---------------- Kinnbart (Ziegenbart)
  if ((a.realFacial ?? (a.realBeard ? 'full' : 'none')) === 'goatee' && !fem) {
    const go = new THREE.Mesh(new THREE.SphereGeometry(r * 0.15, 12, 10), hairMat);
    go.scale.set(0.9, 1.3, 0.55);
    go.position.set(c.x, c.y - r * 0.92, c.z + r * 0.7);
    out.push(go);
  }

  // ---------------- Mütze
  const hat = a.realHat ?? 'none';
  if (hat !== 'none') {
    const g = new THREE.Group();
    if (hat === 'kasket') {
      const m = std({ color: a.realHatColor || '#4a4440', roughness: 0.95 });
      const crown = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m);
      crown.scale.set(1.02, 0.8, 1.12);
      crown.position.set(0, 0, -r * 0.05);
      crown.rotation.x = -0.12;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, r * 0.05, 20, 1, false, -Math.PI / 2, Math.PI), m);
      brim.scale.set(0.8, 1, 0.62);
      brim.position.set(0, -r * 0.02, r * 0.98);
      brim.rotation.x = 0.18;
      const btn = new THREE.Mesh(new THREE.SphereGeometry(r * 0.08, 8, 6), m);
      btn.position.set(0, r * 0.84, -r * 0.02);
      brim.position.set(0, -r * 0.02, r * 1.0);
      g.add(crown, brim, btn);
      g.position.set(c.x, c.y + r * 0.18, c.z);
    } else if (hat === 'takke') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), std({ color: a.realHatColor || '#f2efe6', roughness: 0.95 }));
      g.add(cap);
      g.position.set(c.x, c.y + r * 0.3, c.z - r * 0.08);
      g.rotation.x = -0.2;
    } else if (hat === 'bere') {
      const m = std({ color: a.realHatColor || '#2f3e5c', roughness: 1 });
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m);
      cap.scale.set(1, 0.95, 1.05);
      const fold = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, r * 0.12, 8, 28), m);
      fold.rotation.x = Math.PI / 2;
      fold.scale.set(1, 1.05, 1);
      g.add(cap, fold);
      g.position.set(c.x, c.y + r * 0.2, c.z - r * 0.03);
    } else if (hat === 'fes') {
      const m = std({ color: '#a81c22', roughness: 0.8 });
      const fes = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.9, r * 1.1, 24), m);
      const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.72, 24), m);
      top.rotation.x = -Math.PI / 2;
      top.position.y = r * 0.55;
      const tassel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.03, r * 0.1, r * 0.7, 8), std({ color: '#111' }));
      tassel.position.set(-r * 0.55, r * 0.15, -r * 0.3);
      tassel.rotation.z = -0.25;
      g.add(fes, top, tassel);
      g.position.set(c.x, c.y + r * 0.78, c.z - r * 0.05);
      g.rotation.x = -0.12;
    }
    out.push(g);
  }

  // ---------------- Brille
  const gl = a.realGlasses ?? 'none';
  if (gl !== 'none') {
    const g = new THREE.Group();
    const frameM = std({ color: gl === 'reading' ? '#3a2416' : gl === 'round' ? '#c9a24a' : '#111', metalness: gl === 'round' ? 0.8 : 0.2, roughness: 0.35 });
    const lensR = r * (gl === 'round' ? 0.24 : 0.26);
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(lensR, r * 0.025, 6, 24), frameM);
      ring.scale.y = gl === 'round' ? 1 : 0.78;
      ring.position.set(side * r * 0.33, 0, 0);
      g.add(ring);
      if (gl === 'sun') {
        const lens = new THREE.Mesh(new THREE.CircleGeometry(lensR, 24), std({ color: '#0c0c0c', metalness: 0.6, roughness: 0.1, transparent: true, opacity: 0.88 }));
        lens.scale.y = 0.78;
        lens.position.set(side * r * 0.33, 0, 0.002);
        g.add(lens);
      }
      const temple = new THREE.Mesh(new THREE.BoxGeometry(r * 0.03, r * 0.03, r * 0.95), frameM);
      temple.position.set(side * r * 0.62, r * 0.02, -r * 0.48);
      g.add(temple);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.02, r * 0.02, r * 0.16, 6), frameM);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.y = r * 0.06;
    g.add(bridge);
    g.position.set(c.x, c.y + r * 0.02, c.z + r * 0.97);
    out.push(g);
  }

  // ---------------- Ohrringe
  const jw = a.realJewelry ?? 'none';
  if (jw === 'earrings') {
    for (const side of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.TorusGeometry(r * 0.09, r * 0.018, 6, 16), gold());
      e.position.set(c.x + side * r * 0.86, c.y - r * 0.42, c.z + r * 0.05);
      e.rotation.y = Math.PI / 2;
      out.push(e);
    }
  }

  // ---------------- Zigarre / Zahnstocher im Mundwinkel
  const pr = a.realProp ?? 'none';
  if (pr !== 'none') {
    const cig = pr === 'cigar';
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r * (cig ? 0.06 : 0.012), r * (cig ? 0.065 : 0.012), r * (cig ? 0.75 : 0.5), 8), std({ color: cig ? '#5a3a22' : '#e8d6a8', roughness: 0.9 }));
    body.rotation.x = Math.PI / 2;
    body.position.z = r * (cig ? 0.37 : 0.25);
    g.add(body);
    if (cig) {
      const tip = new THREE.Mesh(new THREE.CircleGeometry(r * 0.06, 10), new THREE.MeshBasicMaterial({ color: '#ff6a1a' }));
      tip.position.z = r * 0.75;
      g.add(tip);
    }
    g.position.set(mouth.x + r * 0.2, mouth.y - r * 0.08, mouth.z - r * 0.05);
    g.rotation.set(0.12, 0.35, 0);
    out.push(g);
  }
  return out;
}

/** Kette am Hals */
export function neckExtras(a: Avatar, f: HeadFrame): THREE.Object3D[] {
  const jw = a.realJewelry ?? 'none';
  if (jw !== 'chain' && jw !== 'both') return [];
  const ch = new THREE.Mesh(new THREE.TorusGeometry(f.r * 0.72, f.r * 0.03, 6, 32), gold());
  ch.rotation.x = Math.PI / 2 - 0.45;
  ch.scale.set(1, 1.15, 1);
  ch.position.set(f.neck.x, f.neck.y - f.r * 0.25, f.neck.z + f.r * 0.12);
  const pend = new THREE.Mesh(new THREE.CylinderGeometry(f.r * 0.09, f.r * 0.09, f.r * 0.03, 12), gold());
  pend.rotation.x = Math.PI / 2;
  pend.position.set(f.neck.x, f.neck.y - f.r * 0.62, f.neck.z + f.r * 0.6);
  return [ch, pend];
}

/** Uhr am linken Handgelenk */
export function wristExtras(a: Avatar, wrist: THREE.Vector3, r: number): THREE.Object3D[] {
  const jw = a.realJewelry ?? 'none';
  if (jw !== 'watch' && jw !== 'both') return [];
  const w = new THREE.Mesh(new THREE.TorusGeometry(r * 0.2, r * 0.06, 6, 20), std({ color: '#c0c0c0', metalness: 0.9, roughness: 0.25 }));
  w.position.copy(wrist);
  w.rotation.y = Math.PI / 2;
  return [w];
}

/** Tespih in der Hand: 33 Perlen als Schlaufe, Imame und Quaste (Ursprung = Hand, hängt nach unten) */
export function handExtras(a: Avatar, hand: THREE.Vector3, r: number): THREE.Object3D[] {
  const k = a.realHand ?? 'none';
  if (k === 'none') return [];
  const amber = k === 'tespih_kehribar';
  const bead = new THREE.MeshStandardMaterial({ color: amber ? '#e08a1e' : '#2a1a12', roughness: amber ? 0.2 : 0.35, metalness: 0.05, emissive: amber ? '#5a2a00' : '#000000', emissiveIntensity: 0.25, transparent: amber, opacity: amber ? 0.92 : 1 });
  const g = new THREE.Group();
  const n = 33;
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(r * 0.055, 8, 6), bead, n);
  const m4 = new THREE.Matrix4();
  // Schlaufe: oben in der Hand, unten tiefer (leicht schräg)
  const H = r * 1.9,
    W = r * 0.55;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    m4.makeTranslation(Math.sin(t) * W, -(1 - Math.cos(t)) * 0.5 * H, Math.sin(t * 2) * r * 0.05);
    beads.setMatrixAt(i, m4);
  }
  g.add(beads);
  const imame = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.03, r * 0.06, r * 0.28, 8), bead);
  imame.position.y = -H - r * 0.14;
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(r * 0.08, r * 0.45, 8), new THREE.MeshStandardMaterial({ color: amber ? '#c9a04a' : '#8a1e1e', roughness: 1 }));
  tassel.position.y = -H - r * 0.5;
  g.add(imame, tassel);
  g.position.copy(hand);
  g.userData.tespih = true;
  return [g];
}
