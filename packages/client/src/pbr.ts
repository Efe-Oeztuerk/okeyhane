// Echte Oberflächen aus Foto-Texturen (Poly Haven, CC0) – sparsam:
// jede Textur nur einmal geladen (WebP, Farbe max. 1024, Normal 512), Normal-Maps nur ab Grafik „mittel“.
// Kacheln werden über Welt-Meter gelegt (boxUV), damit nichts verzerrt und Nachbarteile nahtlos passen.

import * as THREE from 'three';
import { GFX } from './graphics.ts';

const loader = new THREE.TextureLoader();
const texCache = new Map<string, THREE.Texture>();
const matCache = new Map<string, THREE.MeshStandardMaterial>();

function tex(file: string, srgb: boolean) {
  let t = texCache.get(file);
  if (!t) {
    t = loader.load(`/tex/${file}.webp`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = GFX.low ? 2 : 4;
    texCache.set(file, t);
  }
  return t;
}

/** Name der Poly-Haven-Textur (ohne _diff/_nor) */
export type PbrName =
  | 'wood_inlaid_stone_wall'
  | 'worn_plaster_wall'
  | 'yellow_plaster_02'
  | 'clay_roof_tiles_02'
  | 'weathered_planks'
  | 'old_wood_floor'
  | 'cobblestone_floor_01'
  | 'weathered_plank_siding';

/** Texturen, für die es (noch) keine Normal-Map im Repo gibt */
const NO_NORMAL = new Set<PbrName>([]);

/**
 * Material mit Foto-Textur. Die Textur wiederholt sich alle `meters` Meter (bei boxUV-Geometrie).
 * tint = Farbe, mit der die Textur multipliziert wird (z. B. Putz etwas wärmer).
 */
export function pbr(name: PbrName, opts: { tint?: string; rough?: number; normal?: number; emissive?: string; side?: THREE.Side } = {}) {
  const key = [name, opts.tint, opts.rough, opts.normal, opts.emissive, opts.side].join('|');
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      map: tex(`${name}_diff`, true),
      color: opts.tint ?? '#ffffff',
      roughness: opts.rough ?? 0.92,
      metalness: 0,
      side: opts.side ?? THREE.FrontSide,
    });
    if (!GFX.low && !NO_NORMAL.has(name)) {
      m.normalMap = tex(`${name}_nor`, false);
      const n = opts.normal ?? 1;
      m.normalScale.set(n, n);
    }
    if (opts.emissive) {
      m.emissive.set(opts.emissive);
      m.emissiveIntensity = 1;
    }
    matCache.set(key, m);
  }
  return m;
}

/**
 * UVs einer Geometrie nach Welt-Metern setzen (Würfel-Projektion je Dreiecksnormale).
 * `offset` = Lage der Geometrie in der Welt, damit Nachbarteile nahtlos weiterlaufen.
 * Eine Kachel = `meters` Meter.
 */
export function boxUV(geo: THREE.BufferGeometry, meters: number, offset = new THREE.Vector3()) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  if (!g.attributes.normal) g.computeVertexNormals();
  const nor = g.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).add(offset);
    const nx = Math.abs(nor.getX(i)),
      ny = Math.abs(nor.getY(i)),
      nz = Math.abs(nor.getZ(i));
    let u: number, v: number;
    if (ny >= nx && ny >= nz) {
      u = p.x;
      v = p.z;
    } else if (nx >= nz) {
      u = -p.z * Math.sign(nor.getX(i) || 1);
      v = p.y;
    } else {
      u = p.x * Math.sign(nor.getZ(i) || 1);
      v = p.y;
    }
    uv[i * 2] = u / meters;
    uv[i * 2 + 1] = v / meters;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Quader mit Welt-UVs an Position (x,y,z) – Mitte */
export function texBox(w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material | THREE.Material[], meters: number) {
  const geo = boxUV(new THREE.BoxGeometry(w, h, d), meters, new THREE.Vector3(x, y, z));
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

/**
 * Walmdach (vier Schrägen) über einem Rechteck, mit Ziegel-UVs entlang der Neigung.
 * x0..x1 / z0..z1 = Traufkante, y = Traufhöhe, rise = Firsthöhe darüber.
 */
export function hipRoof(x0: number, x1: number, z0: number, z1: number, y: number, rise: number, meters: number) {
  const w = x1 - x0,
    d = z1 - z0;
  const inset = Math.min(w, d) / 2;
  const cz = (z0 + z1) / 2,
    cx = (x0 + x1) / 2;
  // First entlang der längeren Seite
  const alongX = w >= d;
  const r0 = alongX ? new THREE.Vector3(x0 + inset, y + rise, cz) : new THREE.Vector3(cx, y + rise, z0 + inset);
  const r1 = alongX ? new THREE.Vector3(x1 - inset, y + rise, cz) : new THREE.Vector3(cx, y + rise, z1 - inset);
  const A = new THREE.Vector3(x0, y, z1),
    B = new THREE.Vector3(x1, y, z1),
    C = new THREE.Vector3(x1, y, z0),
    Dd = new THREE.Vector3(x0, y, z0);
  const pos: number[] = [];
  const uv: number[] = [];
  const slope = Math.hypot(inset, rise);
  // Dreieck mit UV: u entlang der Traufe, v die Schräge hinauf
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, eaveA: THREE.Vector3, eaveDir: THREE.Vector3) => {
    for (const q of [a, b, c]) {
      pos.push(q.x, q.y, q.z);
      const rel = q.clone().sub(eaveA);
      const u = rel.dot(eaveDir);
      const v = ((q.y - y) / rise) * slope;
      uv.push(u / meters, v / meters);
    }
  };
  const ex = new THREE.Vector3(1, 0, 0),
    ez = new THREE.Vector3(0, 0, 1);
  if (alongX) {
    // vorne (+z): A B r1 r0
    tri(A, B, r1, A, ex);
    tri(A, r1, r0, A, ex);
    // hinten (-z): C D r0 r1
    tri(C, Dd, r0, C, ex.clone().negate());
    tri(C, r0, r1, C, ex.clone().negate());
    // Seiten
    tri(B, C, r1, B, ez.clone().negate());
    tri(Dd, A, r0, Dd, ez);
  } else {
    tri(A, B, r1, A, ex);
    tri(C, Dd, r0, C, ex.clone().negate());
    tri(B, C, r0, B, ez.clone().negate());
    tri(B, r0, r1, B, ez.clone().negate());
    tri(Dd, A, r1, Dd, ez);
    tri(Dd, r1, r0, Dd, ez);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
