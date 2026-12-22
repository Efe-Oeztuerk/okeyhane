// Welt „Toraman · Belediye altı“: Dorfausschnitt (eigenes Modell des Spielentwicklers, public/models/toraman*.glb).
// Die Spieltische stehen in der Halle im Erdgeschoss des Rathauses (Belediye binası); das ganze Dorf drum herum ist begehbar.
// Ultra lädt das Modell mit Foto-Texturen (toraman.glb), alle anderen Stufen die texturlose Fassung (toraman_lite.glb).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GFX } from './graphics.ts';
import { Crowd } from './people.ts';

type TvSpot = { pos: THREE.Vector3; rotY: number; w: number; h: number };
type Spot = { x: number; z: number; fx: number; fz: number; y: number };

/** Drehung des Dorfmodells: Hallenachse (Rathaus-Erdgeschoss) wird zur Raum-X-Achse (21°) */
const YAW = (21 * Math.PI) / 180;
/** Verschiebung: Halle (Modell u −79,5…−68,5 / v −30…−1,4) → Raum x −4,4…6,6 / z −5,6…23 */
const SHIFT = { x: 75.1, z: 24.4 };
/** Spieltische auf der Pergola-Terrasse vor der Halle (Plätze der Terrassentische des Modells), Reihenfolge wie `SPOTS` in scene.ts */
const TABLES = [
  { x: -7.3, z: 1.5 },
  { x: -7.3, z: -3.0 },
  { x: -7.3, z: 15.0 },
  { x: -7.3, z: 19.5 },
  { x: -7.3, z: 11.6 },
];
/** Terrassenstreifen: dort werden Möbel des Modells an den Tischplätzen entfernt */
const TERRACE = { x0: -9.5, x1: -5.2 };
/** Eingangstür der Halle in der Westfassade (Raum-Koordinaten) */
const DOOR = { x0: -6.5, x1: -3.0, z0: 8.05, z1: 9.5 };
/** Raster der Begehbarkeit (Meter) */
const CELL = 0.5;
/** Meshes, die beim Laufen im Weg stehen (Gebäude, Mauern, Masten, Autos) */
const SOLID = new Set(['Haeuser', 'Moscheen', 'Orte', 'Mauern_Masten', 'Autos', 'Strassenschilder']);

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);

export interface ToramanWorld {
  group: THREE.Group;
  obstacles: { x: number; z: number; r: number }[];
  spots: Spot[];
  /** Fernseher an den Hallenwänden (gleiche Reihenfolge wie die Fernseher der Szene) */
  tvs: { pos: THREE.Vector3; rotY: number }[];
  /** Plätze der Spieltische (Reihenfolge wie `SPOTS`) */
  tables: { x: number; z: number }[];
  /** Nebentische mit Tavla-Spielern (null = weglassen) */
  npcTables: ({ x: number; z: number } | null)[];
  /** begehbares Dorf: Höhe unter den Füßen (null = außerhalb) und Hindernisse */
  walk: { ground(x: number, z: number): number | null; blocked(x: number, z: number): boolean };
  setMode(mode: 'day' | 'evening' | 'night'): void;
  update(dt: number, t: number): void;
}

export function buildToraman(_tvs: TvSpot[], low: boolean): ToramanWorld {
  const group = new THREE.Group();
  const obstacles: { x: number; z: number; r: number }[] = [];
  const spots: Spot[] = [];

  // ---------- Fernland unter dem Dorf + Hügelring (verschwindet im Dunst, kein Weltende)
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400).rotateX(-Math.PI / 2), std({ color: '#8d9363', roughness: 1 }));
  outer.position.y = -3.4;
  group.add(outer);
  {
    const n = low ? 22 : 40;
    const ring = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), std({ color: '#7d8c6c', roughness: 1 }), n);
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      s = new THREE.Vector3(),
      p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + Math.sin(i * 7.3) * 0.08;
      const rad = 480 + ((i * 53) % 7) * 45;
      const ry = 45 + ((i * 31) % 9) * 12;
      s.set(110 + ((i * 17) % 5) * 28, ry, 90 + ((i * 13) % 4) * 25);
      p.set(Math.sin(ang) * rad, -ry * 0.4 - 4, Math.cos(ang) * rad);
      m.compose(p, q, s);
      ring.setMatrixAt(i, m);
    }
    ring.frustumCulled = false;
    group.add(ring);
  }

  // ---------- Hallenlicht (abends/nachts), nur auf stärkeren Geräten
  const lights: THREE.PointLight[] = [];
  let crowd: Crowd | null = null;
  let farLoaded = false;
  // Begehbare Erweiterung ins Fernmodell (nur Ultra): Raster-Rand um den Ausschnitt
  const EXT = 80;
  let gyGrid: Float32Array | null = null;
  let cutBox: THREE.Box3 | null = null;
  let farRoot: THREE.Object3D | null = null;
  let extended = false;
  let tryExtend: () => void = () => {};
  if (!low) {
    for (const [x, z] of [[-7.3, -0.5], [-7.3, 16]]) {
      const pl = new THREE.PointLight('#ffcf8a', 0, 16, 1.6);
      pl.position.set(x, 2.9, z);
      group.add(pl);
      lights.push(pl);
    }
  }

  // ---------- Fernseher an den Wänden der Halle
  const tvLayout = [
    { pos: new THREE.Vector3(-9.1, 2.25, 5.0), rotY: Math.PI / 2 },
    { pos: new THREE.Vector3(-9.1, 2.2, -0.75), rotY: Math.PI / 2 },
    { pos: new THREE.Vector3(-9.1, 2.2, 13.3), rotY: Math.PI / 2 },
    { pos: new THREE.Vector3(-9.1, 2.2, 17.3), rotY: Math.PI / 2 },
  ];
  // Holzwand mit Pfosten hinter jedem Bildschirm (Fernseher stehen frei am Terrassenrand)
  const tvWood = std({ color: '#5a3a22', roughness: 0.8 });
  const tvDims = [[2.0], [1.4], [1.25], [1.25]];
  tvLayout.forEach((l, i) => {
    const tw = tvDims[i][0],
      th = (tw * 9) / 16;
    const wall = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.5, th + 0.5, 0.08), tvWood);
    panel.position.z = -0.06;
    wall.add(panel);
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, l.pos.y + th / 2 + 0.25, 0.1), tvWood);
      post.position.set(sx * (tw / 2 + 0.2), -(l.pos.y - (l.pos.y + th / 2 + 0.25) / 2), -0.1);
      wall.add(post);
    }
    const roofT = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.8, 0.06, 0.45), tvWood);
    roofT.position.set(0, th / 2 + 0.28, 0.12);
    wall.add(roofT);
    wall.position.copy(l.pos);
    wall.rotation.y = l.rotY;
    group.add(wall);
  });


  // ---------- begehbar: Höhe + Hindernisse (füllen sich nach dem Laden)
  let ready = false;
  const gcache = new Map<number, number | null>();
  const groundMeshes: THREE.Mesh[] = [];
  const rcast = new THREE.Raycaster();
  const rayDown = new THREE.Vector3(0, -1, 0);
  const rayO = new THREE.Vector3();
  const rayGround = (x: number, z: number): number | null => {
    const key = Math.round(x * 2) * 100003 + Math.round(z * 2);
    const c = gcache.get(key);
    if (c !== undefined) return c;
    rayO.set(x, 300, z);
    rcast.set(rayO, rayDown);
    const h = rcast.intersectObjects(groundMeshes, false)[0];
    let y: number | null = h ? h.point.y : null;
    if (y === null && gyGrid) {
      const ix = Math.floor((x - gx0) / CELL),
        iz = Math.floor((z - gz0) / CELL);
      if (ix >= 0 && iz >= 0 && ix < gw && iz < gh && gyGrid[iz * gw + ix] > -1e8) y = gyGrid[iz * gw + ix];
    }
    gcache.set(key, y);
    return y;
  };
  // Begehbarkeitsraster (Raum-Koordinaten), 1 = blockiert
  let occ: Uint8Array | null = null;
  let gx0 = 0,
    gz0 = 0,
    gw = 0,
    gh = 0;
  const mark = (x: number, z: number) => {
    const ix = Math.floor((x - gx0) / CELL),
      iz = Math.floor((z - gz0) / CELL);
    if (ix >= 0 && iz >= 0 && ix < gw && iz < gh) occ![iz * gw + ix] = 1;
  };
  const markLine = (ax: number, az: number, bx: number, bz: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * 0.5)));
    for (let i = 0; i <= n; i++) mark(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n);
  };
  const walk = {
    ground(x: number, z: number): number | null {
      return ready ? rayGround(x, z) : 0.02;
    },
    blocked(x: number, z: number): boolean {
      if (!occ) return false;
      const r = 0.28;
      for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
        const ix = Math.floor((x + dx - gx0) / CELL),
          iz = Math.floor((z + dz - gz0) / CELL);
        if (ix < 0 || iz < 0 || ix >= gw || iz >= gh || occ[iz * gw + ix]) return true;
      }
      return false;
    },
  };

  // ---------- das Dorf selbst (async)
  const village = new THREE.Group();
  group.add(village);
  new GLTFLoader().load(
    GFX.high ? '/models/toraman.glb' : '/models/toraman_lite.glb',
    (gltf) => {
      const root = gltf.scene;
      root.updateMatrixWorld(true);
      // robust auf allen Geräten: keine Normal-Maps, nicht metallisch, Wände von beiden Seiten sichtbar
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          const sm = m as THREE.MeshStandardMaterial;
          if (sm.normalMap) sm.normalMap = null;
          sm.side = THREE.DoubleSide;
          if (sm.metalness > 0.5) sm.metalness = 0.3;
          sm.needsUpdate = true;
        }
      });
      const ownerName = (o: THREE.Object3D) => {
        for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name && !/^mesh_|^Scene$|^root$/.test(p.name)) return p.name;
        return '';
      };
      const matName = (o: THREE.Mesh) => ((Array.isArray(o.material) ? o.material[0] : o.material) as THREE.Material).name;
      // Boden: Gelände, Straßen und alle Pflaster-Flächen (auch der Hallenboden)
      const ground: THREE.Mesh[] = [];
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const n = ownerName(o);
        if (n === 'Terrain_Mesh' || n === 'Strassen' || (n === 'Orte' && matName(mesh) === 'Pflaster')) ground.push(mesh);
      });
      village.add(root);
      village.rotation.y = YAW;
      village.position.set(SHIFT.x, 0, SHIFT.z);
      village.updateMatrixWorld(true);
      // Hallenboden = Höhe 0 (Tische und Stühle stehen auf y 0)
      groundMeshes.push(...ground);
      const hit = (() => {
        rcast.set(new THREE.Vector3(1.1, 300, 4), rayDown);
        return rcast.intersectObjects(groundMeshes, false)[0];
      })();
      const H = hit ? hit.point.y : 8.15;
      village.position.y = -H;
      village.updateMatrixWorld(true);
      outer.position.y = -H + 1.5;

      // Terrassenmöbel des Modells an unseren Tischplätzen entfernen (kleine Dreiecke knapp über dem Boden)
      const inHall = (x: number, z: number) => x > TERRACE.x0 && x < TERRACE.x1 && TABLES.some((t) => Math.abs(z - t.z) < 2.3);
      const a = new THREE.Vector3(),
        b = new THREE.Vector3(),
        c = new THREE.Vector3();
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || ownerName(o) !== 'Orte') return;
        const geo = mesh.geometry;
        const pos = geo.attributes.position;
        const index = geo.index;
        if (!index) return;
        const keep: number[] = [];
        for (let i = 0; i < index.count; i += 3) {
          a.fromBufferAttribute(pos, index.getX(i)).applyMatrix4(mesh.matrixWorld);
          b.fromBufferAttribute(pos, index.getX(i + 1)).applyMatrix4(mesh.matrixWorld);
          c.fromBufferAttribute(pos, index.getX(i + 2)).applyMatrix4(mesh.matrixWorld);
          const cy = (a.y + b.y + c.y) / 3;
          const small = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) < 1.3;
          if (small && cy > 0.04 && cy < 1.5 && inHall((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3)) continue;
          keep.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
        }
        if (keep.length !== index.count) {
          geo.setIndex(keep);
          geo.clearGroups();
          geo.computeBoundingSphere();
        }
      });
      gcache.clear();
      ready = true;

      // Begehbarkeit: Gebäude, Mauern, Masten, Autos, Baumstämme
      const bb = new THREE.Box3().setFromObject(root);
      cutBox = bb.clone();
      gx0 = Math.floor(bb.min.x) - 1 - EXT;
      gz0 = Math.floor(bb.min.z) - 1 - EXT;
      gw = Math.ceil((bb.max.x - gx0 + 1 + EXT) / CELL);
      gh = Math.ceil((bb.max.z - gz0 + 1 + EXT) / CELL);
      occ = new Uint8Array(gw * gh);
      // Rand außerhalb des Ausschnitts bleibt gesperrt, bis (Ultra) das Fernmodell geladen ist
      for (let iz = 0; iz < gh; iz++)
        for (let ix = 0; ix < gw; ix++) {
          const x = gx0 + (ix + 0.5) * CELL,
            z = gz0 + (iz + 0.5) * CELL;
          if (x < bb.min.x - 1 || x > bb.max.x + 1 || z < bb.min.z - 1 || z > bb.max.z + 1) occ[iz * gw + ix] = 1;
        }
      const A = new THREE.Vector3(),
        B = new THREE.Vector3(),
        C = new THREE.Vector3(),
        N = new THREE.Vector3(),
        v = new THREE.Vector3();
      // Höhe des begehbaren Bodens je Rasterzelle (Gelände, Straßen, Pflaster, Hallenboden)
      const gyArr = (gyGrid = new Float32Array(gw * gh).fill(-1e9));
      for (const gm of ground) {
        const geo = gm.geometry;
        const pos = geo.attributes.position;
        const index = geo.index;
        if (!index) continue;
        gm.updateMatrixWorld(true);
        for (let i = 0; i < index.count; i += 3) {
          A.fromBufferAttribute(pos, index.getX(i)).applyMatrix4(gm.matrixWorld);
          B.fromBufferAttribute(pos, index.getX(i + 1)).applyMatrix4(gm.matrixWorld);
          C.fromBufferAttribute(pos, index.getX(i + 2)).applyMatrix4(gm.matrixWorld);
          const den = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z);
          if (Math.abs(den) < 1e-6) continue;
          const minx = Math.min(A.x, B.x, C.x),
            maxx = Math.max(A.x, B.x, C.x),
            minz = Math.min(A.z, B.z, C.z),
            maxz = Math.max(A.z, B.z, C.z);
          for (let x = minx; x <= maxx + CELL * 0.5; x += CELL * 0.5)
            for (let z = minz; z <= maxz + CELL * 0.5; z += CELL * 0.5) {
              const l1 = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / den;
              const l2 = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / den;
              const l3 = 1 - l1 - l2;
              if (l1 < -0.05 || l2 < -0.05 || l3 < -0.05) continue;
              const ix = Math.floor((x - gx0) / CELL),
                iz = Math.floor((z - gz0) / CELL);
              if (ix < 0 || iz < 0 || ix >= gw || iz >= gh) continue;
              const y = l1 * A.y + l2 * B.y + l3 * C.y;
              const k = iz * gw + ix;
              if (y > gyArr[k]) gyArr[k] = y;
            }
        }
      }
      const groundAt = (x: number, z: number) => {
        const ix = Math.floor((x - gx0) / CELL),
          iz = Math.floor((z - gz0) / CELL);
        return ix >= 0 && iz >= 0 && ix < gw && iz < gh ? gyArr[iz * gw + ix] : -1e9;
      };
      // Decken/Böden der Halle nicht füllen: sie ist begehbar (Wände bleiben als Umriss)
      const inShell = (x: number, z: number) => x > -9 && x < 6.9 && z > -6.5 && z < 23.5;
      const trees: THREE.Vector3[] = [];
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const nm = ownerName(o);
        const inst = o as THREE.InstancedMesh;
        if (inst.isInstancedMesh) {
          inst.frustumCulled = false;
          if (/Busch/.test(nm)) return;
          const m = new THREE.Matrix4();
          for (let i = 0; i < inst.count; i++) {
            inst.getMatrixAt(i, m);
            trees.push(v.setFromMatrixPosition(m).applyMatrix4(inst.matrixWorld).clone());
          }
          return;
        }
        if (!SOLID.has(nm)) return;
        const fillRoofs = nm === 'Haeuser' || nm === 'Moscheen';
        const geo = mesh.geometry;
        const pos = geo.attributes.position;
        const index = geo.index;
        if (!index) return;
        for (let i = 0; i < index.count; i += 3) {
          A.fromBufferAttribute(pos, index.getX(i)).applyMatrix4(mesh.matrixWorld);
          B.fromBufferAttribute(pos, index.getX(i + 1)).applyMatrix4(mesh.matrixWorld);
          C.fromBufferAttribute(pos, index.getX(i + 2)).applyMatrix4(mesh.matrixWorld);
          N.subVectors(B, A).cross(C.clone().sub(A));
          const len = N.length() || 1;
          const ny = Math.abs(N.y) / len;
          if (ny < 0.5) {
            // nur Flächen, die in Kopfhöhe vom Boden aus im Weg stehen (keine Balkone, Vordächer, Pergola-Balken, Stufen, Bordsteine)
            const g0 = groundAt((A.x + B.x + C.x) / 3, (A.z + B.z + C.z) / 3);
            if (g0 > -1e8 && (Math.min(A.y, B.y, C.y) > g0 + 1.9 || Math.max(A.y, B.y, C.y) < g0 + 0.5)) continue;
            // senkrechte Fläche (Wand, Zaun, Mast): Umriss markieren
            markLine(A.x, A.z, B.x, B.z);
            markLine(B.x, B.z, C.x, C.z);
            markLine(C.x, C.z, A.x, A.z);
          } else if (fillRoofs && !inShell((A.x + B.x + C.x) / 3, (A.z + B.z + C.z) / 3)) {
            // Dach / Boden eines Hauses: Fläche füllen
            const minx = Math.min(A.x, B.x, C.x),
              maxx = Math.max(A.x, B.x, C.x),
              minz = Math.min(A.z, B.z, C.z),
              maxz = Math.max(A.z, B.z, C.z);
            const den = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z);
            if (Math.abs(den) < 1e-6) continue;
            for (let x = minx; x <= maxx + CELL; x += CELL * 0.7)
              for (let z = minz; z <= maxz + CELL; z += CELL * 0.7) {
                const l1 = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / den;
                const l2 = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / den;
                if (l1 >= -0.05 && l2 >= -0.05 && 1 - l1 - l2 >= -0.05) mark(x, z);
              }
          }
        }
      });
      // Haupteingang der Halle (Doppeltür in der Fassade): Durchgang freihalten, auch wenn die offenen Türflügel im Raster stehen
      for (let x = DOOR.x0; x <= DOOR.x1; x += CELL * 0.5) for (let z = DOOR.z0; z <= DOOR.z1; z += CELL * 0.5) {
        const ix = Math.floor((x - gx0) / CELL),
          iz = Math.floor((z - gz0) / CELL);
        if (ix >= 0 && iz >= 0 && ix < gw && iz < gh) occ[iz * gw + ix] = 0;
      }
      // Geländerand: ein sanft abfallender Saum bis zum Fernland, damit das Dorf nicht an einer Kante endet (bei Ultra füllt er die Naht zur Fernkulisse)
      {
        const terr = ground.find((g) => ownerName(g) === 'Terrain_Mesh');
        const geo = terr?.geometry;
        const index = geo?.index;
        if (terr && geo && index) {
          const pos = geo.attributes.position;
          const cnt = new Map<number, number>();
          const key = (p: number, q: number) => (p < q ? p * 4194304 + q : q * 4194304 + p);
          for (let i = 0; i < index.count; i += 3)
            for (let e = 0; e < 3; e++) {
              const k = key(index.getX(i + e), index.getX(i + ((e + 1) % 3)));
              cnt.set(k, (cnt.get(k) ?? 0) + 1);
            }
          const P: number[] = [],
            I: number[] = [];
          const pa = new THREE.Vector3(),
            pb = new THREE.Vector3(),
            pc = new THREE.Vector3();
          let minY = 1e9;
          const L = 110;
          const edges: number[][] = [];
          for (let i = 0; i < index.count; i += 3)
            for (let e = 0; e < 3; e++) {
              const ia = index.getX(i + e),
                ib = index.getX(i + ((e + 1) % 3)),
                ic = index.getX(i + ((e + 2) % 3));
              if (cnt.get(key(ia, ib)) !== 1) continue;
              pa.fromBufferAttribute(pos, ia).applyMatrix4(terr.matrixWorld);
              pb.fromBufferAttribute(pos, ib).applyMatrix4(terr.matrixWorld);
              pc.fromBufferAttribute(pos, ic).applyMatrix4(terr.matrixWorld);
              let ox = -(pb.z - pa.z),
                oz = pb.x - pa.x;
              const ol = Math.hypot(ox, oz) || 1;
              ox /= ol;
              oz /= ol;
              if (ox * (pc.x - pa.x) + oz * (pc.z - pa.z) > 0) {
                ox = -ox;
                oz = -oz;
              }
              minY = Math.min(minY, pa.y, pb.y);
              edges.push([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z, ox, oz]);
            }
          const farY = minY - 14;
          for (const [ax, ay, az, bx, by, bz, ox, oz] of edges) {
            const o = P.length / 3;
            P.push(ax, ay - 0.05, az, bx, by - 0.05, bz, ax + ox * L, farY, az + oz * L, bx + ox * L, farY, bz + oz * L);
            I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3);
          }
          if (edges.length) {
            const sg = new THREE.BufferGeometry();
            sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
            sg.setIndex(I);
            sg.computeVertexNormals();
            const skirt = new THREE.Mesh(sg, std({ color: GFX.ultra ? '#9d9a72' : '#8d9363', roughness: 1, side: THREE.DoubleSide }));
            skirt.frustumCulled = false;
            group.add(skirt);
            outer.position.y = farY;
          }
        }
      }

      // Dorfbewohner: wandern auf den Straßen und vor dem Rathaus (nur ab „hoch“)
      const nPeople = GFX.ultra ? 14 : GFX.high ? 8 : 0;
      if (nPeople) {
        const roads = ground.filter((g) => ownerName(g) === 'Strassen');
        const hubs: [number, number, number][] = [[-7.3, 8.8, 7]];
        const rr = new THREE.Raycaster();
        let seed = 7;
        const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
        for (let k = 0; k < 120 && hubs.length < 6; k++) {
          const x = -10 + (rnd() - 0.5) * 140,
            z = 10 + (rnd() - 0.5) * 140;
          if (hubs.some((h) => Math.hypot(h[0] - x, h[1] - z) < 22)) continue;
          rr.set(new THREE.Vector3(x, 300, z), rayDown);
          if (!rr.intersectObjects(roads, false)[0] || walk.blocked(x, z)) continue;
          hubs.push([x, z, 9]);
        }
        crowd = new Crowd({
          z: 0,
          x0: 0,
          x1: 0,
          n: nPeople,
          seed: 77,
          menOnly: true,
          roam: {
            hubs,
            ground: (x, z) => walk.ground(x, z),
            blocked: (x, z) => walk.blocked(x, z) || TABLES.some((t) => Math.hypot(x - t.x, z - t.z) < 1.7) || (x < -8.6 && x > -9.7 && z > -2 && z < 19),
          },
        });
        group.add(crowd.group);
      }

      for (const t of trees) for (let dx = -0.4; dx <= 0.4; dx += 0.25) for (let dz = -0.4; dz <= 0.4; dz += 0.25) mark(t.x + dx, t.z + dz);
      tryExtend();
    },
    undefined,
    () => {
      /* Modell nicht ladbar: Fernland bleibt */
    },
  );

  // ---------- ganzes Büyük Toraman als Fernkulisse (Ultra): vereinfachtes Gesamtmodell ohne den begehbaren Ausschnitt
  if (GFX.ultra) {
    new GLTFLoader().load(
      '/models/toraman_far_v2.glb',
      (gltf) => {
        const far = gltf.scene;
        far.position.set(-189.5, -1516.40283203125, -45);
        far.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.frustumCulled = (o as THREE.InstancedMesh).isInstancedMesh ? false : true;
          mesh.material = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => {
            const c = (m as THREE.MeshStandardMaterial).clone();
            c.side = THREE.DoubleSide;
            return c;
          });
          if ((mesh.material as THREE.Material[]).length === 1) mesh.material = (mesh.material as THREE.Material[])[0];
        });
        village.add(far);
        farLoaded = true;
        outer.visible = false;
        farRoot = far;
        tryExtend();
      },
      undefined,
      () => {
        /* Fernkulisse nicht ladbar: Saum + Fernland bleiben */
      },
    );
  }

  tryExtend = () => {
    if (extended || !gyGrid || !cutBox || !farRoot || !occ) return;
    extended = true;
    const gy = gyGrid,
      far = farRoot,
      o2 = occ;
    village.updateMatrixWorld(true);
    far.updateMatrixWorld(true);
    const base = gy.slice();
    const own = (o: THREE.Object3D) => {
      for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p.name && !/^mesh_|^Scene$|^root$/.test(p.name)) return p.name;
      return '';
    };
    const mName = (m: THREE.Mesh) => ((Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material).name;
    const A = new THREE.Vector3(),
      B = new THREE.Vector3(),
      C = new THREE.Vector3(),
      N = new THREE.Vector3();
    const cellOf = (x: number, z: number) => {
      const ix = Math.floor((x - gx0) / CELL),
        iz = Math.floor((z - gz0) / CELL);
      return ix >= 0 && iz >= 0 && ix < gw && iz < gh ? iz * gw + ix : -1;
    };
    const farCell = (x: number, z: number) => {
      const k = cellOf(x, z);
      return k >= 0 && base[k] < -1e8;
    };
    const gx1 = gx0 + gw * CELL,
      gz1 = gz0 + gh * CELL;
    // 1) Boden des Fernmodells (Gelände, Straßen, Pflaster) nur dort, wo der Ausschnitt keinen hat
    const gms: THREE.Mesh[] = [];
    far.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (o as THREE.InstancedMesh).isInstancedMesh) return;
      const n = own(o);
      if (n === 'Terrain_Mesh' || n === 'Strassen' || (n === 'Orte' && mName(m) === 'Pflaster')) gms.push(m);
    });
    for (const gm of gms) {
      const pos = gm.geometry.attributes.position,
        index = gm.geometry.index;
      if (!index) continue;
      for (let i = 0; i < index.count; i += 3) {
        A.fromBufferAttribute(pos, index.getX(i)).applyMatrix4(gm.matrixWorld);
        B.fromBufferAttribute(pos, index.getX(i + 1)).applyMatrix4(gm.matrixWorld);
        C.fromBufferAttribute(pos, index.getX(i + 2)).applyMatrix4(gm.matrixWorld);
        const den = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z);
        if (Math.abs(den) < 1e-6) continue;
        const minx = Math.max(gx0, Math.min(A.x, B.x, C.x)),
          maxx = Math.min(gx1 - 0.01, Math.max(A.x, B.x, C.x)),
          minz = Math.max(gz0, Math.min(A.z, B.z, C.z)),
          maxz = Math.min(gz1 - 0.01, Math.max(A.z, B.z, C.z));
        for (let x = minx; x <= maxx + CELL * 0.5; x += CELL * 0.5)
          for (let z = minz; z <= maxz + CELL * 0.5; z += CELL * 0.5) {
            const l1 = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / den;
            const l2 = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / den;
            const l3 = 1 - l1 - l2;
            if (l1 < -0.05 || l2 < -0.05 || l3 < -0.05) continue;
            const k = cellOf(x, z);
            if (k < 0 || base[k] > -1e8) continue;
            const y = l1 * A.y + l2 * B.y + l3 * C.y;
            if (y > gy[k]) gy[k] = y;
          }
      }
    }
    // kleine Lücken (Nahtstreifen zwischen Ausschnitt und Fernmodell) schließen
    for (let pass = 0; pass < 4; pass++) {
      const nx = gy.slice();
      for (let iz = 1; iz < gh - 1; iz++)
        for (let ix = 1; ix < gw - 1; ix++) {
          const k = iz * gw + ix;
          if (gy[k] > -1e8) continue;
          let m = -1e9;
          for (const d of [-1, 1, -gw, gw, -gw - 1, -gw + 1, gw - 1, gw + 1]) if (gy[k + d] > m) m = gy[k + d];
          if (m > -1e8) nx[k] = m;
        }
      gy.set(nx);
    }
    // Rand freigeben, wo es Fernboden gibt
    for (let iz = 0; iz < gh; iz++)
      for (let ix = 0; ix < gw; ix++) {
        const k = iz * gw + ix;
        if (base[k] < -1e8 && gy[k] > -1e8) o2[k] = 0;
      }
    groundMeshes.push(...gms);
    gcache.clear();
    // 2) Häuser, Moscheen, Mauern/Zäune des Fernmodells blockieren (Dächer füllen)
    const mk = (x: number, z: number) => {
      const k = cellOf(x, z);
      if (k >= 0 && base[k] < -1e8) o2[k] = 1;
    };
    const mkLine = (ax: number, az: number, bx: number, bz: number) => {
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / (CELL * 0.5)));
      for (let i = 0; i <= n; i++) mk(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n);
    };
    far.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const inst = o as THREE.InstancedMesh;
      if (inst.isInstancedMesh) {
        const mm = new THREE.Matrix4(),
          p = new THREE.Vector3();
        for (let i = 0; i < inst.count; i++) {
          inst.getMatrixAt(i, mm);
          p.setFromMatrixPosition(mm).applyMatrix4(inst.matrixWorld);
          if (/Laubbaum|Pappel|Tanne/.test(own(o))) for (let dx = -0.4; dx <= 0.4; dx += 0.25) for (let dz = -0.4; dz <= 0.4; dz += 0.25) mk(p.x + dx, p.z + dz);
        }
        return;
      }
      const nm = own(o);
      if (nm !== 'Haeuser' && nm !== 'Moscheen' && nm !== 'Orte') return;
      const fill = nm !== 'Orte';
      const pos = m.geometry.attributes.position,
        index = m.geometry.index;
      if (!index) return;
      for (let i = 0; i < index.count; i += 3) {
        A.fromBufferAttribute(pos, index.getX(i)).applyMatrix4(m.matrixWorld);
        B.fromBufferAttribute(pos, index.getX(i + 1)).applyMatrix4(m.matrixWorld);
        C.fromBufferAttribute(pos, index.getX(i + 2)).applyMatrix4(m.matrixWorld);
        const cx = (A.x + B.x + C.x) / 3,
          cz = (A.z + B.z + C.z) / 3;
        if (!farCell(cx, cz) && !farCell(A.x, A.z)) continue;
        N.subVectors(B, A).cross(C.clone().sub(A));
        const ny = Math.abs(N.y) / (N.length() || 1);
        const k = cellOf(cx, cz);
        const g0 = k >= 0 ? gy[k] : -1e9;
        if (ny < 0.5) {
          if (g0 > -1e8 && (Math.min(A.y, B.y, C.y) > g0 + 1.9 || Math.max(A.y, B.y, C.y) < g0 + 0.5)) continue;
          mkLine(A.x, A.z, B.x, B.z);
          mkLine(B.x, B.z, C.x, C.z);
          mkLine(C.x, C.z, A.x, A.z);
        } else if (fill) {
          const minx = Math.min(A.x, B.x, C.x),
            maxx = Math.max(A.x, B.x, C.x),
            minz = Math.min(A.z, B.z, C.z),
            maxz = Math.max(A.z, B.z, C.z);
          const den = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z);
          if (Math.abs(den) < 1e-6) continue;
          for (let x = minx; x <= maxx + CELL; x += CELL * 0.7)
            for (let z = minz; z <= maxz + CELL; z += CELL * 0.7) {
              const l1 = ((B.z - C.z) * (x - C.x) + (C.x - B.x) * (z - C.z)) / den;
              const l2 = ((C.z - A.z) * (x - C.x) + (A.x - C.x) * (z - C.z)) / den;
              if (l1 >= -0.05 && l2 >= -0.05 && 1 - l1 - l2 >= -0.05) mk(x, z);
            }
        }
      }
    });
  };
  tryExtend();

  return {
    group,
    obstacles,
    spots,
    tvs: tvLayout,
    tables: TABLES,
    npcTables: [null, null, null, null],
    walk,
    setMode(mode) {
      for (const l of lights) l.intensity = mode === 'night' ? 14 : mode === 'evening' ? 8 : 4;
    },
    update(dt) {
      crowd?.update(Math.min(dt, 0.1));
    },
  };
}
