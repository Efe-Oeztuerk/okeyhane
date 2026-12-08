// Statische Teile zusammenfassen: viele kleine Meshes mit gleichem Material → ein Mesh.
// Spart Zeichenaufrufe (wichtig fürs Handy). Materialien bleiben dieselben Objekte,
// Farbwechsel (Tag/Nacht, Ampeln) funktionieren also weiter – nur Position/Sichtbarkeit
// einzelner Teile lässt sich danach nicht mehr ändern.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function sig(m: THREE.Material): string {
  const a = m as any;
  return [
    m.type,
    a.color?.getHexString?.(),
    a.emissive?.getHexString?.(),
    a.emissiveIntensity,
    a.roughness,
    a.metalness,
    a.map?.uuid,
    a.emissiveMap?.uuid,
    m.transparent,
    m.opacity,
    m.side,
    m.depthWrite,
    a.flatShading,
  ].join('|');
}

/** Geometrie auf position/normal/uv vereinheitlichen (nicht indiziert) */
function norm(g: THREE.BufferGeometry, mat: THREE.Matrix4): THREE.BufferGeometry {
  let x = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(x.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') x.deleteAttribute(k);
  if (!x.attributes.normal) x.computeVertexNormals();
  if (!x.attributes.uv) x.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
  x.clearGroups();
  x.applyMatrix4(mat);
  return x;
}

/**
 * Fasst alle Meshes unter root zusammen.
 * keep(o) = true → dieses Objekt samt Kindern bleibt unangetastet (bewegt sich, wird ein-/ausgeblendet …).
 * bySignature = gleich aussehende, aber verschiedene Material-Objekte ebenfalls zusammenlegen.
 * Gibt die Anzahl eingesparter Meshes zurück.
 */
export function mergeStatic(root: THREE.Object3D, opts: { keep?: (o: THREE.Object3D) => boolean; bySignature?: boolean; minCount?: number } = {}): number {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const buckets = new Map<string, { mat: THREE.Material; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[]; cast: boolean; recv: boolean }>();
  const walk = (o: THREE.Object3D) => {
    if (o !== root && (opts.keep?.(o) || o.userData.coal || o.userData.noMerge)) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as any).isInstancedMesh && !(m as any).isSkinnedMesh && !Array.isArray(m.material) && m.visible && !m.morphTargetInfluences) {
      const key = opts.bySignature ? sig(m.material as THREE.Material) : (m.material as THREE.Material).uuid;
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { mat: m.material as THREE.Material, geos: [], meshes: [], cast: false, recv: false }));
      b.meshes.push(m);
      b.cast ||= m.castShadow;
      b.recv ||= m.receiveShadow;
    }
    for (const c of [...o.children]) walk(c);
  };
  walk(root);
  let saved = 0;
  for (const b of buckets.values()) {
    if (b.meshes.length < (opts.minCount ?? 2)) continue;
    const geos = b.meshes.map((m) => norm(m.geometry, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)));
    const merged = mergeGeometries(geos, false);
    geos.forEach((g) => g.dispose());
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, b.mat);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.recv;
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
    for (const m of b.meshes) {
      m.parent?.remove(m);
      m.geometry.dispose();
    }
    saved += b.meshes.length - 1;
  }
  return saved;
}

/** Alle Objekte/Materialien, die ein Besitzer in seinen Feldern hält (bis 3 Ebenen tief) */
export function collectRefs(owner: object) {
  const objs = new Set<THREE.Object3D>();
  const mats = new Set<THREE.Material>();
  const seen = new Set<any>();
  const scan = (v: any, depth: number) => {
    if (!v || typeof v !== 'object' || seen.has(v) || depth > 3) return;
    seen.add(v);
    if ((v as THREE.Object3D).isObject3D) return void objs.add(v);
    if ((v as THREE.Material).isMaterial) return void mats.add(v);
    if (v instanceof Map || v instanceof Set) return v.forEach((x: any) => scan(x, depth + 1));
    if (Array.isArray(v)) return v.forEach((x) => scan(x, depth + 1));
    if (Object.getPrototypeOf(v) === Object.prototype) for (const x of Object.values(v)) scan(x, depth + 1);
  };
  for (const v of Object.values(owner)) scan(v, 0);
  return { objs, mats };
}

/** direkte Mesh-Kinder einer Gruppe zusammenfassen, außer referenzierte */
export function mergeChildren(group: THREE.Object3D, refs: { objs: Set<THREE.Object3D>; mats: Set<THREE.Material> }) {
  return mergeStatic(group, {
    bySignature: true,
    keep: (o) => {
      if (o.parent !== group) return true;
      const m = o as THREE.Mesh;
      if (!m.isMesh || o.children.length || refs.objs.has(o)) return true;
      return refs.mats.has(m.material as THREE.Material);
    },
  });
}

/** jede Gruppe im Baum einzeln zusammenfassen (Gelenke bleiben beweglich) */
export function batchTree(root: THREE.Object3D, owner: object) {
  const refs = collectRefs(owner);
  const groups: THREE.Object3D[] = [];
  root.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh) groups.push(o);
  });
  let n = 0;
  for (const g of groups) n += mergeChildren(g, refs);
  return n;
}
