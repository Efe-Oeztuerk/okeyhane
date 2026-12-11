// Weichere, natürlichere Bäume ohne Downloads: Baumkronen als unregelmäßig gebeulte Kugeln
// (glatt schattiert, unten dunkler, oben sonnig, mit Flecken), Stämme mit Ästen, Zypressen als Spindel.
// Geometrien werden je Form einmal erzeugt und geteilt.

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Pseudo-Rauschen aus Sinuswellen (reicht für Laub, keine Bibliothek nötig) */
function n3(x: number, y: number, z: number, seed: number) {
  return (
    Math.sin(x * 3.1 + seed) * Math.cos(y * 2.7 - seed * 0.7) * 0.5 +
    Math.sin(y * 5.3 + z * 4.1 + seed * 1.3) * 0.3 +
    Math.sin(z * 7.7 - x * 6.1 + seed * 2.1) * 0.2
  );
}

const crownCache = new Map<string, THREE.BufferGeometry>();

/**
 * Laubkugel mit Radius 1 (Mitte im Ursprung): gebeult, mit Scheitelfarben.
 * light/dark = Farbe oben/unten. detail 2 = handytauglich, 3 = fein.
 */
export function crownGeo(light: string, dark: string, seed: number, detail = 3) {
  const key = [light, dark, seed, detail].join('|');
  let g = crownCache.get(key);
  if (g) return g;
  // Ikosaeder ist nicht indiziert: erst Ecken zusammenführen, sonst wird das Laub kantig schattiert
  const ico = new THREE.IcosahedronGeometry(1, detail);
  ico.deleteAttribute('normal');
  ico.deleteAttribute('uv');
  g = mergeVertices(ico);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cl = new THREE.Color(light),
    cd = new THREE.Color(dark),
    c = new THREE.Color(),
    v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    // grobe Beulen (Laubbüschel) + feine Unruhe
    const big = n3(v.x * 1.4, v.y * 1.4, v.z * 1.4, seed);
    const fine = n3(v.x * 4.5, v.y * 4.5, v.z * 4.5, seed + 9);
    const r = 1 + big * 0.22 + fine * 0.07;
    pos.setXYZ(i, v.x * r, v.y * r * 0.92, v.z * r);
    // unten Schatten, oben Licht, Büschel heller als Mulden
    const k = THREE.MathUtils.clamp(0.5 + v.y * 0.4 + big * 0.35 + fine * 0.15, 0, 1);
    c.copy(cd).lerp(cl, k);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  crownCache.set(key, g);
  return g;
}

const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
const barkMat = new THREE.MeshStandardMaterial({ color: '#6a5642', roughness: 1 });

/** Ast/Stamm zwischen zwei Punkten */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) {
  const len = a.distanceTo(b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 7, 1), mat);
  m.position.copy(a).lerp(b, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return m;
}

/**
 * Laubbaum: Stamm mit 3 Ästen, darüber mehrere Laubkugeln. Boden bei y = 0.
 * Gibt die Gruppe und die Krone (zum Wiegen im Wind) zurück.
 */
export function leafTree(opts: { s?: number; wide?: number; light: string; dark: string; seed?: number; detail?: number; bark?: THREE.Material }) {
  const s = opts.s ?? 1,
    wide = opts.wide ?? 1,
    seed = opts.seed ?? 1,
    detail = opts.detail ?? 3;
  const R = (() => {
    let x = Math.floor(seed * 9973) % 2147483647 || 7;
    return () => ((x = (x * 16807) % 2147483647) / 2147483647);
  })();
  const t = new THREE.Group();
  const bark = opts.bark ?? barkMat;
  const top = new THREE.Vector3((R() - 0.5) * 0.2 * s, 2.0 * s, (R() - 0.5) * 0.2 * s);
  t.add(limb(new THREE.Vector3(0, 0, 0), top, 0.2 * s, 0.13 * s, bark));
  const crown = new THREE.Group();
  const blobs: [THREE.Vector3, number][] = [[new THREE.Vector3(0, 3.0 * s, 0), 1.05 * s]];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + R() * 0.8;
    const d = (0.75 + R() * 0.3) * s * wide;
    blobs.push([new THREE.Vector3(Math.cos(a) * d, (2.55 + R() * 0.7) * s, Math.sin(a) * d), (0.62 + R() * 0.3) * s]);
  }
  blobs.forEach(([p, r], i) => {
    // Äste vom Stammende zu den äußeren Büscheln
    if (i > 0 && i % 2 === 1) t.add(limb(top, p.clone().multiplyScalar(0.8).setY(p.y - 0.3 * s), 0.08 * s, 0.04 * s, bark));
    const m = new THREE.Mesh(crownGeo(opts.light, opts.dark, seed * 7 + i, detail), leafMat);
    m.position.copy(p);
    m.scale.set(r * wide, r, r * wide);
    m.rotation.y = R() * 6;
    m.castShadow = true;
    m.receiveShadow = true;
    crown.add(m);
  });
  t.add(crown);
  t.traverse((o) => {
    if ((o as THREE.Mesh).isMesh && o.parent === t) o.castShadow = true;
  });
  return { group: t, crown };
}

let cypGeo: THREE.BufferGeometry | null = null;
/** Zypresse (schlanke Spindel, Höhe 1, Boden bei y = 0) mit Laubrauschen – für InstancedMesh */
export function cypressGeo() {
  if (cypGeo) return cypGeo;
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const y = i / 14;
    // breiteste Stelle im unteren Drittel, spitz nach oben
    const r = Math.sin(Math.pow(y, 0.75) * Math.PI) * (1 - y * 0.55) * 0.13 + (i === 0 ? 0.02 : 0);
    prof.push(new THREE.Vector2(Math.max(r, 0.001), y));
  }
  const g = new THREE.LatheGeometry(prof, 12);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color(),
    a = new THREE.Color('#3d6234'),
    b = new THREE.Color('#1f3a1e');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const k = 1 + n3(x * 30, y * 12, z * 30, 3) * 0.18;
    pos.setXYZ(i, x * k, y, z * k);
    c.copy(b).lerp(a, THREE.MathUtils.clamp(0.35 + y * 0.3 + (k - 1) * 2, 0, 1));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  cypGeo = g;
  return g;
}
export const cypressMat = leafMat;
