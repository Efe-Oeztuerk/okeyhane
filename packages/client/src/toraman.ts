// Welt „Toraman · Belediye altı“: Dorfausschnitt (eigenes Modell des Spielentwicklers, public/models/toraman*.glb).
// Die Spieltische stehen auf einem gepflasterten Platz unterhalb des Rathauses (Belediye).
// Ultra lädt das Modell mit Foto-Texturen (toraman.glb), alle anderen Stufen die texturlose Fassung (toraman_lite.glb).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GFX } from './graphics.ts';
import { pbr, boxUV } from './pbr.ts';

type TvSpot = { pos: THREE.Vector3; rotY: number; w: number; h: number };
type Spot = { x: number; z: number; fx: number; fz: number; y: number };

/** Mittelpunkt des Spielplatzes im Dorfmodell: Platz zwischen Rathaus (Belediye, im Westen), Moschee (Norden) und Markt */
const CEN = { x: -82.5, z: -49.3 };
/** das Modell wird um 90° gedreht, damit das Rathaus hinter den Tischen (Norden) steht */
const YAW = 1.976;
/** Platz in Raum-Koordinaten */
const PAD = { x0: -14, x1: 14, z0: -6.667, z1: 10.667 };
/** Breite des Übergangs vom Platz ins Gelände */
const RING = 6;
/** Raster der Begehbarkeit (Meter) */
const CELL = 0.5;
/** Meshes, aus denen der Platzbereich freigeräumt wird (Häuser, Zäune, Autos, Schilder …) */
const CLEAR = new Set(['Haeuser', 'Moscheen', 'Orte', 'Mauern_Masten', 'Autos', 'Tafeln', 'Strassenschilder', 'Hausnummern', 'Laubbaum_A', 'Laubbaum_B', 'Laubbaum_C', 'Tanne', 'Busch', 'Weide']);
/** Meshes, die beim Laufen im Weg stehen (Gebäude, Mauern, Masten, Autos) */
const SOLID = new Set(['Haeuser', 'Moscheen', 'Orte', 'Mauern_Masten', 'Autos', 'Strassenschilder']);

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);

export interface ToramanWorld {
  group: THREE.Group;
  obstacles: { x: number; z: number; r: number }[];
  spots: Spot[];
  /** begehbares Dorf: Höhe unter den Füßen (null = außerhalb) und Hindernisse */
  walk: { ground(x: number, z: number): number | null; blocked(x: number, z: number): boolean };
  setMode(mode: 'day' | 'evening' | 'night'): void;
  update(dt: number, t: number): void;
}

const smooth = (t: number) => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};

export function buildToraman(tvs: TvSpot[], low: boolean): ToramanWorld {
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

  // ---------- Platz: gepflasterte Fläche (der Übergang ins Gelände entsteht nach dem Laden)
  const w = PAD.x1 - PAD.x0,
    d = PAD.z1 - PAD.z0,
    cx = (PAD.x0 + PAD.x1) / 2,
    cz = (PAD.z0 + PAD.z1) / 2;
  const topGeo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(boxUV(topGeo, 2.4, new THREE.Vector3(cx, 0, cz)), pbr('cobblestone_floor_01', { tint: '#d9d0bf' }));
  top.position.set(cx, 0.02, cz);
  top.receiveShadow = true;
  group.add(top);

  // ---------- Laternen (Mast + Glas), abends/nachts hell
  const iron = std({ color: '#26282b', metalness: 0.5, roughness: 0.5 });
  const glass = new THREE.MeshStandardMaterial({ color: '#ffe6b0', emissive: '#ffb84a', emissiveIntensity: 0.2, transparent: true, opacity: 0.92 });
  const lampPts: [number, number][] = [
    [-13, -7],
    [13, -7],
    [-13, 9.4],
    [13, 9.4],
    [0, -7],
    [0, 9.6],
  ];
  const lights: THREE.PointLight[] = [];
  for (const [x, z] of lampPts) {
    const l = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.2, 8), iron);
    post.position.y = 1.6;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.3), glass);
    lamp.position.y = 3.35;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 4), iron);
    cap.position.y = 3.66;
    cap.rotation.y = Math.PI / 4;
    l.add(post, lamp, cap);
    l.position.set(x, 0, z);
    group.add(l);
    obstacles.push({ x, z, r: 0.3 });
  }
  if (!low) {
    for (const [x, z] of [[-9, 2], [9, 2]]) {
      const pl = new THREE.PointLight('#ffcf8a', 0, 26, 1.6);
      pl.position.set(x, 3.4, z);
      group.add(pl);
      lights.push(pl);
    }
  }

  // ---------- Holzbänke am Westrand: Chill-Plätze (nur sitzen, kein Okey)
  const wood = std({ color: '#7a5230', roughness: 0.85 });
  const bench = (x: number, z: number) => {
    const b = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.7), wood);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 1.7), wood);
    back.position.set(-0.22, 0.72, 0);
    back.rotation.z = 0.12;
    for (const sz of [-0.7, 0.7]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.06), iron);
      leg.position.set(0, 0.22, sz);
      b.add(leg);
    }
    b.add(seat, back);
    b.position.set(x, 0, z);
    group.add(b);
    obstacles.push({ x, z, r: 0.95 });
    spots.push({ x: x + 0.02, z: z - 0.42, fx: 1, fz: 0, y: 0.47 }, { x: x + 0.02, z: z + 0.42, fx: 1, fz: 0, y: 0.47 });
  };
  bench(-12.3, -1.2);
  bench(-12.3, 2.4);

  // ---------- Fernseher: Holzwand mit Pfosten hinter jedem Bildschirm
  const tvWood = std({ color: '#5a3a22', roughness: 0.8 });
  for (const t of tvs) {
    const wall = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.5, t.h + 0.5, 0.08), tvWood);
    panel.position.z = -0.06;
    wall.add(panel);
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, t.pos.y + t.h / 2 + 0.25, 0.1), tvWood);
      post.position.set(sx * (t.w / 2 + 0.2), -(t.pos.y - (t.pos.y + t.h / 2 + 0.25) / 2), -0.1);
      wall.add(post);
    }
    const roofT = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.8, 0.06, 0.45), tvWood);
    roofT.position.set(0, t.h / 2 + 0.28, 0.12);
    wall.add(roofT);
    wall.position.copy(t.pos);
    wall.rotation.y = t.rotY;
    group.add(wall);
  }

  // ---------- begehbar: Höhe + Hindernisse (füllen sich nach dem Laden)
  const rx0 = PAD.x0 - RING,
    rx1 = PAD.x1 + RING,
    rz0 = PAD.z0 - RING,
    rz1 = PAD.z1 + RING;
  const NX = Math.round((rx1 - rx0) / (RING / 6)),
    NZ = Math.round((rz1 - rz0) / (RING / 6));
  const sx = (rx1 - rx0) / NX,
    sz = (rz1 - rz0) / NZ;
  const vy = new Float32Array((NX + 1) * (NZ + 1));
  let ready = false;
  const gcache = new Map<number, number | null>();
  const groundMeshes: THREE.Mesh[] = [];
  const rcast = new THREE.Raycaster();
  const rayDown = new THREE.Vector3(0, -1, 0);
  const rayO = new THREE.Vector3();
  const inPad = (x: number, z: number) => x >= PAD.x0 && x <= PAD.x1 && z >= PAD.z0 && z <= PAD.z1;
  const rayGround = (x: number, z: number): number | null => {
    const key = Math.round(x * 2) * 100003 + Math.round(z * 2);
    const c = gcache.get(key);
    if (c !== undefined) return c;
    rayO.set(x, 300, z);
    rcast.set(rayO, rayDown);
    const h = rcast.intersectObjects(groundMeshes, false)[0];
    const y = h ? h.point.y : null;
    gcache.set(key, y);
    return y;
  };
  const ringY = (x: number, z: number) => {
    const fx = Math.max(0, Math.min(NX - 1e-6, (x - rx0) / sx)),
      fz = Math.max(0, Math.min(NZ - 1e-6, (z - rz0) / sz));
    const ix = Math.floor(fx),
      iz = Math.floor(fz),
      ax = fx - ix,
      az = fz - iz;
    const i = iz * (NX + 1) + ix;
    return (vy[i] * (1 - ax) + vy[i + 1] * ax) * (1 - az) + (vy[i + NX + 1] * (1 - ax) + vy[i + NX + 2] * ax) * az;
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
      if (inPad(x, z)) return 0.02;
      if (!ready) return null;
      if (x > rx0 && x < rx1 && z > rz0 && z < rz1) return ringY(x, z);
      return rayGround(x, z);
    },
    blocked(x: number, z: number): boolean {
      if (!occ || inPad(x, z)) return false;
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
      // robust auf allen Geräten: keine Normal-Maps, nicht metallisch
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
      // Mittlere Hanghöhe im Platzbereich → Platz liegt auf Höhe 0
      const rc = new THREE.Raycaster();
      const ground: THREE.Object3D[] = [];
      root.traverse((o) => {
        const n = ownerName(o);
        if ((n === 'Terrain_Mesh' || n === 'Strassen') && (o as THREE.Mesh).isMesh) ground.push(o);
      });
      // Verschiebung so, dass CEN (Modell) in der Platzmitte (Raum) liegt
      const pxz = {
        x: -(CEN.x * Math.cos(YAW) + CEN.z * Math.sin(YAW)),
        z: (PAD.z0 + PAD.z1) / 2 - (-CEN.x * Math.sin(YAW) + CEN.z * Math.cos(YAW)),
      };
      let sum = 0,
        cnt = 0;
      for (let x = PAD.x0; x <= PAD.x1; x += 3)
        for (let z = PAD.z0; z <= PAD.z1; z += 3) {
          // Raum-Punkt → Modell-Punkt (Umkehrung von Drehung + Verschiebung)
          const qx = x - pxz.x,
            qz = z - pxz.z;
          rc.set(new THREE.Vector3(qx * Math.cos(YAW) - qz * Math.sin(YAW), 300, qx * Math.sin(YAW) + qz * Math.cos(YAW)), new THREE.Vector3(0, -1, 0));
          const h = rc.intersectObjects(ground, false)[0];
          if (h) {
            sum += h.point.y;
            cnt++;
          }
        }
      const H = cnt ? sum / cnt : 5;
      village.add(root);
      village.rotation.y = YAW;
      village.position.set(pxz.x, -H, pxz.z);
      village.updateMatrixWorld(true);
      outer.position.y = -H + 1.5;
      for (const g of ground) groundMeshes.push(g as THREE.Mesh);

      // Gelände-Höhen rund um den Platz (Raum-Koordinaten) vor dem Freiräumen messen
      const tr = new Float32Array((NX + 1) * (NZ + 1));
      for (let j = 0; j <= NZ; j++)
        for (let i = 0; i <= NX; i++) {
          rayO.set(rx0 + i * sx, 300, rz0 + j * sz);
          rcast.set(rayO, rayDown);
          const h = rcast.intersectObjects(groundMeshes, false)[0];
          tr[j * (NX + 1) + i] = h ? h.point.y : 0;
        }
      // Übergang: am Platz 0, außen = Gelände
      for (let j = 0; j <= NZ; j++)
        for (let i = 0; i <= NX; i++) {
          const x = rx0 + i * sx,
            z = rz0 + j * sz;
          const dd = Math.hypot(Math.max(0, PAD.x0 - x, x - PAD.x1), Math.max(0, PAD.z0 - z, z - PAD.z1));
          const k = smooth(dd / RING);
          vy[j * (NX + 1) + i] = k * (tr[j * (NX + 1) + i] + 0.06) + (1 - k) * 0.02;
        }
      {
        const pos: number[] = [],
          col: number[] = [],
          idx: number[] = [];
        const c0 = new THREE.Color('#8d8f5c');
        for (let j = 0; j <= NZ; j++)
          for (let i = 0; i <= NX; i++) {
            pos.push(rx0 + i * sx, vy[j * (NX + 1) + i], rz0 + j * sz);
            const v = 0.92 + 0.08 * Math.sin(i * 1.7 + j * 2.3);
            col.push(c0.r * v, c0.g * v, c0.b * v);
          }
        for (let j = 0; j < NZ; j++)
          for (let i = 0; i < NX; i++) {
            const xa = rx0 + i * sx,
              za = rz0 + j * sz;
            if (xa >= PAD.x0 - 1e-3 && xa + sx <= PAD.x1 + 1e-3 && za >= PAD.z0 - 1e-3 && za + sz <= PAD.z1 + 1e-3) continue;
            const a = j * (NX + 1) + i;
            idx.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2);
          }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        const rm = new THREE.Mesh(g, std({ vertexColors: true, roughness: 1 }));
        rm.receiveShadow = true;
        group.add(rm);
      }

      // Platzbereich freiräumen: Häuser/Zäune/Bäume sowie Gelände unter dem Übergang
      const clearBox = (pad: number, north = pad) => {
        const x0 = PAD.x0 - pad,
          x1 = PAD.x1 + pad,
          z0 = PAD.z0 - north,
          z1 = PAD.z1 + pad;
        return (x: number, z: number) => x > x0 && x < x1 && z > z0 && z < z1;
      };
      const inBuild = clearBox(4, 0.2);
      const inGround = clearBox(RING - 2, 0.2);
      const v = new THREE.Vector3();
      const strip = (mesh: THREE.Mesh, inside: (x: number, z: number) => boolean) => {
        const geo = mesh.geometry;
        const pos = geo.attributes.position;
        const index = geo.index;
        if (!index) return;
        const keep: number[] = [];
        const a = new THREE.Vector3(),
          b = new THREE.Vector3(),
          c = new THREE.Vector3();
        for (let i = 0; i < index.count; i += 3) {
          a.fromBufferAttribute(pos, index.getX(i)).applyMatrix4(mesh.matrixWorld);
          b.fromBufferAttribute(pos, index.getX(i + 1)).applyMatrix4(mesh.matrixWorld);
          c.fromBufferAttribute(pos, index.getX(i + 2)).applyMatrix4(mesh.matrixWorld);
          if (inside((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3)) continue;
          keep.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
        }
        if (keep.length !== index.count) {
          geo.setIndex(keep);
          geo.clearGroups();
          geo.computeBoundingSphere();
        }
      };
      const trees: THREE.Vector3[] = [];
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const nm = ownerName(o);
        const inst = o as THREE.InstancedMesh;
        if (inst.isInstancedMesh) {
          const m = new THREE.Matrix4(),
            zero = new THREE.Matrix4().makeScale(0, 0, 0);
          for (let i = 0; i < inst.count; i++) {
            inst.getMatrixAt(i, m);
            v.setFromMatrixPosition(m).applyMatrix4(inst.matrixWorld);
            if (inBuild(v.x, v.z)) inst.setMatrixAt(i, zero);
            else if (!/Busch/.test(nm)) trees.push(v.clone());
          }
          inst.instanceMatrix.needsUpdate = true;
          inst.frustumCulled = false;
          return;
        }
        if (CLEAR.has(nm)) strip(mesh, inBuild);
        else if (nm === 'Terrain_Mesh' || nm === 'Strassen') strip(mesh, inGround);
      });
      gcache.clear();
      ready = true;

      // Begehbarkeit: Gebäude, Mauern, Masten, Autos, Baumstämme
      const bb = new THREE.Box3().setFromObject(root);
      gx0 = Math.floor(bb.min.x) - 1;
      gz0 = Math.floor(bb.min.z) - 1;
      gw = Math.ceil((bb.max.x - gx0 + 1) / CELL);
      gh = Math.ceil((bb.max.z - gz0 + 1) / CELL);
      occ = new Uint8Array(gw * gh);
      const A = new THREE.Vector3(),
        B = new THREE.Vector3(),
        C = new THREE.Vector3(),
        N = new THREE.Vector3();
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh || (o as THREE.InstancedMesh).isInstancedMesh) return;
        const nm = ownerName(o);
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
            // senkrechte Fläche (Wand, Zaun, Mast): Umriss markieren
            markLine(A.x, A.z, B.x, B.z);
            markLine(B.x, B.z, C.x, C.z);
            markLine(C.x, C.z, A.x, A.z);
          } else if (fillRoofs) {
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
      for (const t of trees) for (let dx = -0.4; dx <= 0.4; dx += 0.25) for (let dz = -0.4; dz <= 0.4; dz += 0.25) mark(t.x + dx, t.z + dz);
    },
    undefined,
    () => {
      /* Modell nicht ladbar: Platz bleibt, Außenwelt ist Fernland */
    },
  );

  return {
    group,
    obstacles,
    spots,
    walk,
    setMode(mode) {
      const lit = mode !== 'day';
      glass.emissiveIntensity = lit ? (mode === 'night' ? 2.2 : 1.2) : 0.2;
      for (const l of lights) l.intensity = mode === 'night' ? 14 : mode === 'evening' ? 7 : 0;
    },
    update() {},
  };
}
