// Welt „Toraman · Belediye altı“: Dorfausschnitt (eigenes Modell des Spielentwicklers, public/models/toraman*.glb).
// Die Spieltische stehen auf einem gepflasterten Platz unterhalb des Rathauses (Belediye).
// Ultra lädt das Modell mit Foto-Texturen (toraman.glb), alle anderen Stufen die texturlose Fassung (toraman_lite.glb).

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GFX } from './graphics.ts';
import { pbr, boxUV } from './pbr.ts';

type TvSpot = { pos: THREE.Vector3; rotY: number; w: number; h: number };
type Spot = { x: number; z: number; fx: number; fz: number; y: number };

/** Raum-Koordinaten = Modell-Koordinaten + OFF (Platz südlich des Rathauses) */
const OFF = { x: 61.5, z: 5 };
/** Platz in Raum-Koordinaten */
const PAD = { x0: -14, x1: 14, z0: -8, z1: 10.5 };
/** Meshes, aus denen der Platzbereich freigeräumt wird (Häuser, Zäune, Autos, Schilder …) */
const CLEAR = new Set(['Haeuser', 'Moscheen', 'Orte', 'Mauern_Masten', 'Autos', 'Tafeln', 'Strassenschilder', 'Hausnummern']);

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);

export interface ToramanWorld {
  group: THREE.Group;
  obstacles: { x: number; z: number; r: number }[];
  spots: Spot[];
  setMode(mode: 'day' | 'evening' | 'night'): void;
  update(dt: number, t: number): void;
}

export function buildToraman(tvs: TvSpot[], low: boolean): ToramanWorld {
  const group = new THREE.Group();
  const obstacles: { x: number; z: number; r: number }[] = [];
  const spots: Spot[] = [];

  // ---------- Fernland unter dem Dorf + Hügelring (verschwindet im Dunst, kein Weltende)
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(3400, 3400).rotateX(-Math.PI / 2), std({ color: '#8d9363', roughness: 1 }));
  outer.position.y = -4.2;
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

  // ---------- Platz: gepflasterte Fläche mit Böschung (Hang wird ausgeglichen)
  const w = PAD.x1 - PAD.x0,
    d = PAD.z1 - PAD.z0,
    cx = (PAD.x0 + PAD.x1) / 2,
    cz = (PAD.z0 + PAD.z1) / 2;
  const topGeo = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(boxUV(topGeo, 2.4, new THREE.Vector3(cx, 0, cz)), pbr('cobblestone_floor_01', { tint: '#d9d0bf' }));
  top.position.set(cx, 0.02, cz);
  top.receiveShadow = true;
  group.add(top);
  // Pyramidenstumpf: oben Platzgröße, unten 5 m weiter außen, 6 m tief
  {
    const g = new THREE.BufferGeometry();
    const hw = w / 2,
      hd = d / 2,
      ow = hw + 6,
      od = hd + 6,
      yb = -6;
    const v = [
      [-hw, 0.02, -hd], [hw, 0.02, -hd], [hw, 0.02, hd], [-hw, 0.02, hd],
      [-ow, yb, -od], [ow, yb, -od], [ow, yb, od], [-ow, yb, od],
    ];
    const idx = [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const skirt = new THREE.Mesh(g, std({ color: '#7f9159', roughness: 1, side: THREE.DoubleSide }));
    skirt.position.set(cx, 0, cz);
    group.add(skirt);
  }
  // niedrige Natursteinmauer um den Platz
  const wallMat = std({ color: '#cbbfa8', roughness: 0.95 });
  const wallBox = (x: number, z: number, lx: number, lz: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(lx, 0.55, lz), wallMat);
    b.position.set(x, 0.3, z);
    b.castShadow = b.receiveShadow = true;
    group.add(b);
  };
  wallBox(cx, PAD.z1 - 0.25, w, 0.4);
  wallBox(cx, PAD.z0 + 0.25, w, 0.4);
  wallBox(PAD.x0 + 0.25, cz, 0.4, d);
  wallBox(PAD.x1 - 0.25, cz, 0.4, d);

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

  // ---------- das Dorf selbst (async)
  const village = new THREE.Group();
  group.add(village);
  new GLTFLoader().load(
    GFX.ultra ? '/models/toraman.glb' : '/models/toraman_lite.glb',
    (gltf) => {
      const root = gltf.scene;
      root.updateMatrixWorld(true);
      // Platzbereich in Modell-Koordinaten
      const bx0 = PAD.x0 - OFF.x - 1.5,
        bx1 = PAD.x1 - OFF.x + 1.5,
        bz0 = PAD.z0 - OFF.z - 1.5,
        bz1 = PAD.z1 - OFF.z + 1.5;
      const inBox = (x: number, z: number) => x > bx0 && x < bx1 && z > bz0 && z < bz1;
      // Höhe des Hangs im Platzbereich (höchster Punkt von Gelände/Straße)
      const rc = new THREE.Raycaster();
      const ground: THREE.Object3D[] = [];
      root.traverse((o) => {
        if (o.name === 'Terrain_Mesh' || o.name === 'Strassen') ground.push(o);
      });
      let H = -1e9;
      for (let x = bx0; x <= bx1; x += 2.5)
        for (let z = bz0; z <= bz1; z += 2.5) {
          rc.set(new THREE.Vector3(x, 300, z), new THREE.Vector3(0, -1, 0));
          const h = rc.intersectObjects(ground, true)[0];
          if (h) H = Math.max(H, h.point.y);
        }
      if (H < -1e8) H = 5;
      const v = new THREE.Vector3();
      root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        const inst = o as THREE.InstancedMesh;
        if (inst.isInstancedMesh) {
          // Bäume im Platzbereich ausblenden
          const m = new THREE.Matrix4(),
            zero = new THREE.Matrix4().makeScale(0, 0, 0);
          for (let i = 0; i < inst.count; i++) {
            inst.getMatrixAt(i, m);
            v.setFromMatrixPosition(m).applyMatrix4(inst.matrixWorld);
            if (inBox(v.x, v.z)) inst.setMatrixAt(i, zero);
          }
          inst.instanceMatrix.needsUpdate = true;
          inst.frustumCulled = false;
          return;
        }
        let nm = o.name;
        for (let p: THREE.Object3D | null = o; p && !CLEAR.has(nm); p = p.parent) nm = p.name;
        if (!CLEAR.has(nm)) return;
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
          if (inBox((a.x + b.x + c.x) / 3, (a.z + b.z + c.z) / 3)) continue;
          keep.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
        }
        if (keep.length !== index.count) {
          geo.setIndex(keep);
          geo.clearGroups();
          // Material-Gruppen bleiben beim Neuaufbau nicht erhalten → nur einfache Meshes sind betroffen
        }
      });
      village.add(root);
      village.position.set(OFF.x, -H, OFF.z);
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
    setMode(mode) {
      const lit = mode !== 'day';
      glass.emissiveIntensity = lit ? (mode === 'night' ? 2.2 : 1.2) : 0.2;
      for (const l of lights) l.intensity = mode === 'night' ? 14 : mode === 'evening' ? 7 : 0;
    },
    update() {},
  };
}
