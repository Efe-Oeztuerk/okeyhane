// Gegenüberliegendes Bosporus-Ufer in 3D (statt einer flachen Kulisse):
// Hang als gewölbtes Gelände, darauf osmanische Häuser (ein Modell als Instanzen) und schlichte Wohnhäuser
// mit Ziegeldach, Zypressen und Pinien, eine große Moschee mit Minaretten und ein Turm im Wasser.
// Alles weit weg und ohne Schatten; Dunst wird in die Farben eingerechnet (die Szene hat keinen Nebel).
// Zeichenaufrufe: Gelände 1, Häuser 3, Bäume 2, Moschee ~6, Fensterlichter 1.

import * as THREE from 'three';
import { loadModel } from './models.ts';

type Mode = 'day' | 'evening' | 'night';

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** sanftes Rauschen aus Sinuswellen (reicht für einen Hang in der Ferne) */
function noise(x: number, z: number) {
  return Math.sin(x * 0.071 + 1.3) * 0.5 + Math.sin(x * 0.023 - z * 0.05) * 0.8 + Math.sin(x * 0.17 + z * 0.11) * 0.18;
}

const HAZE_DAY = new THREE.Color('#b9cbd8');

export class Shore3D {
  group = new THREE.Group();
  private ground: THREE.MeshLambertMaterial;
  private houseMats: THREE.MeshLambertMaterial[] = [];
  private lights: THREE.Points;
  private lightMat: THREE.PointsMaterial;
  private stoneMat: THREE.MeshLambertMaterial;
  private domeMat: THREE.MeshLambertMaterial;
  private treeMat: THREE.MeshLambertMaterial;
  /** Höhe des Geländes an (Winkel, Abstand) – auch für die Platzierung */
  private heightAt: (x: number, z: number) => number;

  /**
   * Ufer als Bogen um den Punkt (cx, cz): Wasserlinie im Abstand r0, Kamm bei r1, von Winkel -span..span (0 = +Z).
   * y0 = Wasserspiegel.
   */
  constructor(cx: number, cz: number, y0: number, low: boolean, opts: { r0?: number; r1?: number; span?: number } = {}) {
    const r0 = opts.r0 ?? 66,
      r1 = opts.r1 ?? 108,
      span = opts.span ?? 1.05;
    const R = rng(7);
    const ridge = (a: number) => 19 + Math.sin(a * 2.3 + 0.4) * 5 + Math.sin(a * 6.1) * 2.2;
    this.heightAt = (x: number, z: number) => {
      const dx = x - cx,
        dz = z - cz;
      const r = Math.hypot(dx, dz);
      const a = Math.atan2(dx, dz);
      const t = THREE.MathUtils.clamp((r - r0) / (r1 - r0), 0, 1);
      // flacher Uferstreifen, dann ansteigend, oben abgerundet
      const rise = t < 0.06 ? t * 4 : 0.24 + Math.pow((t - 0.06) / 0.94, 0.8) * 0.76;
      return y0 + rise * ridge(a) + noise(x, z) * 1.2 * t;
    };

    // ---------- Gelände (polares Gitter, Scheitelfarben mit Dunst)
    const NA = low ? 48 : 96,
      NR = low ? 10 : 18;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const green = new THREE.Color('#6a8a55'),
      dark = new THREE.Color('#47663f'),
      shoreC = new THREE.Color('#8f8a78'),
      c = new THREE.Color();
    for (let i = 0; i <= NA; i++) {
      const a = -span + (2 * span * i) / NA;
      for (let j = 0; j <= NR; j++) {
        const t = j / NR;
        const r = r0 - 1.5 + t * (r1 - r0 + 1.5);
        const x = cx + Math.sin(a) * r,
          z = cz + Math.cos(a) * r;
        const y = j === 0 ? y0 - 0.6 : this.heightAt(x, z);
        pos.push(x, y, z);
        c.copy(j <= 1 ? shoreC : green).lerp(dark, THREE.MathUtils.clamp(noise(x * 2.1, z * 1.7) * 0.5 + 0.35, 0, 1));
        // weiter weg = mehr Dunst
        c.lerp(HAZE_DAY, 0.25 + t * 0.35);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < NA; i++)
      for (let j = 0; j < NR; j++) {
        const a = i * (NR + 1) + j,
          b = a + NR + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    this.ground = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.group.add(new THREE.Mesh(geo, this.ground));

    // ---------- Plätze für Häuser und Bäume auf dem Hang
    type Spot = { x: number; y: number; z: number; rot: number; t: number };
    const spots: Spot[] = [];
    const treeSpots: Spot[] = [];
    const nHouse = low ? 180 : 400;
    // alles kleiner als echt: der Hang soll weit weg wirken (wie die verkleinerte Brücke)
    const F = 0.42;
    const mosqueA = -0.32,
      towerA = 0.42;
    let guard = 0;
    while (spots.length < nHouse && guard++ < nHouse * 20) {
      const a = -span * 0.97 + R() * span * 1.94;
      // dichter am Ufer, dünner oben
      const t = 0.05 + Math.pow(R(), 1.5) * 0.7;
      if (Math.abs(a - mosqueA) < 0.07 && t < 0.45) continue;
      const r = r0 + t * (r1 - r0);
      const x = cx + Math.sin(a) * r,
        z = cz + Math.cos(a) * r;
      if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 2.1)) continue;
      spots.push({ x, y: this.heightAt(x, z), z, rot: a + Math.PI + (R() - 0.5) * 0.35, t });
    }
    guard = 0;
    while (treeSpots.length < (low ? 160 : 420) && guard++ < 9000) {
      const a = -span + R() * span * 2;
      const t = 0.08 + Math.pow(R(), 0.6) * 0.9;
      const r = r0 + t * (r1 - r0);
      const x = cx + Math.sin(a) * r,
        z = cz + Math.cos(a) * r;
      if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 1.4)) continue;
      treeSpots.push({ x, y: this.heightAt(x, z), z, rot: R() * 6, t });
    }

    // Fassadenfarben (Istanbuler Pastell, Holz)
    const FACADE = ['#f3ede2', '#ead6b8', '#e7c3a8', '#d9b48c', '#f1e2c6', '#e9d9d2', '#cfd8d6', '#b98b62', '#f6f1e8'];
    const tintFor = (s: Spot, out: THREE.Color) => out.set(FACADE[Math.floor(R() * FACADE.length)]).lerp(HAZE_DAY, 0.2 + s.t * 0.35);

    // ---------- schlichte Wohnhäuser (Kasten + Walmdach), die Hälfte der Plätze
    // Fachwerk-Modell (≈5000 Dreiecke) nur in der unteren Reihe und nicht auf schwachen Geräten
    const nOtt = low ? 0 : 70;
    const ottoman = spots.filter((s) => s.t < 0.4).slice(0, nOtt);
    const boxes = spots.filter((s) => !ottoman.includes(s));
    const bodyGeo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const roofGeo = new THREE.ConeGeometry(0.75, 0.6, 4, 1).rotateY(Math.PI / 4).translate(0, 0.3, 0);
    // leichtes Eigenleuchten: Fassaden im Gegenlicht sollen nicht grau absaufen
    const bodyMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#4a4440' });
    const roofMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#2a1a14' });
    this.houseMats.push(bodyMat, roofMat);
    const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, boxes.length);
    const roofs = new THREE.InstancedMesh(roofGeo, roofMat, boxes.length);
    const m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      v = new THREE.Vector3(),
      sc = new THREE.Vector3();
    const Y = new THREE.Vector3(0, 1, 0);
    const winPts: number[] = [];
    boxes.forEach((s, i) => {
      const w = (5.5 + R() * 4) * F,
        d = (5 + R() * 3) * F,
        h = (4.2 + Math.floor(R() * 3) * 2.5) * F;
      q.setFromAxisAngle(Y, s.rot);
      m4.compose(v.set(s.x, s.y - 0.5, s.z), q, sc.set(w, h + 0.5, d));
      bodies.setMatrixAt(i, m4);
      bodies.setColorAt(i, tintFor(s, c));
      m4.compose(v.set(s.x, s.y + h, s.z), q, sc.set(w * 1.12, 2.2 * F, d * 1.12));
      roofs.setMatrixAt(i, m4);
      roofs.setColorAt(i, c.set(R() < 0.8 ? '#a0452a' : '#7e5a48').lerp(HAZE_DAY, 0.15 + s.t * 0.3));
      // Fensterlichter für die Nacht (zur Wasserseite)
      const fx = Math.sin(s.rot),
        fz = Math.cos(s.rot);
      for (let k = 0; k < 3; k++) {
        if (R() < 0.4) continue;
        const along = (R() - 0.5) * w * 0.7;
        winPts.push(s.x + fx * (d / 2 + 0.1) + fz * along, s.y + (1.4 + Math.floor(R() * (h / F / 2.6)) * 2.6) * F, s.z + fz * (d / 2 + 0.1) - fx * along);
      }
    });
    this.group.add(bodies, roofs);

    // ---------- osmanische Fachwerkhäuser (Modell aus dem Viertel, CC0)
    loadModel('ottoman_house').then((g) => {
      let src: THREE.Mesh | null = null;
      g.traverse((o) => {
        if (!src && (o as THREE.Mesh).isMesh) src = o as THREE.Mesh;
      });
      if (!src) return;
      const sm = src as THREE.Mesh;
      sm.updateWorldMatrix(true, false);
      const hg = sm.geometry.clone().applyMatrix4(sm.matrixWorld);
      hg.computeBoundingBox();
      const bb = hg.boundingBox!;
      const om = sm.material as THREE.MeshStandardMaterial;
      const mat = new THREE.MeshLambertMaterial({ map: om.map ?? null, color: '#ffffff' });
      this.houseMats.push(mat);
      const im = new THREE.InstancedMesh(hg, mat, ottoman.length);
      const k = new THREE.Color();
      ottoman.forEach((s, i) => {
        const scl = (4.6 + R() * 0.8) * F;
        m4.compose(v.set(s.x, s.y - bb.min.y * scl - 0.15, s.z), q.setFromAxisAngle(Y, s.rot), sc.set(scl, scl, scl));
        im.setMatrixAt(i, m4);
        im.setColorAt(i, k.set('#ffffff').lerp(HAZE_DAY, 0.15 + s.t * 0.35));
      });
      im.computeBoundingSphere();
      this.group.add(im);
    }).catch(() => {});
    for (const s of ottoman) {
      const fx = Math.sin(s.rot),
        fz = Math.cos(s.rot);
      for (let k = 0; k < 2; k++) if (R() < 0.55) winPts.push(s.x + fx * 3.2 * F + fz * (R() - 0.5) * 4 * F, s.y + (1.6 + R() * 2.8) * F, s.z + fz * 3.2 * F - fx * (R() - 0.5) * 4 * F);
    }

    // ---------- Bäume: Zypressen (schlank) und Pinien (Schirm)
    this.treeMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const cyp = new THREE.ConeGeometry(0.9, 7, 6).translate(0, 3.5, 0);
    const pine = new THREE.SphereGeometry(2.4, 7, 5).scale(1, 0.55, 1).translate(0, 4.2, 0);
    const cyps = treeSpots.filter((_, i) => i % 3 !== 0);
    const pines = treeSpots.filter((_, i) => i % 3 === 0);
    const tc = new THREE.InstancedMesh(cyp, this.treeMat, cyps.length);
    const tp = new THREE.InstancedMesh(pine, this.treeMat, pines.length);
    for (const [im, list] of [
      [tc, cyps],
      [tp, pines],
    ] as [THREE.InstancedMesh, Spot[]][])
      list.forEach((s, i) => {
        const k = (0.75 + R() * 0.6) * F;
        m4.compose(v.set(s.x, s.y - 0.3, s.z), q.setFromAxisAngle(Y, s.rot), sc.set(k, k * (0.85 + R() * 0.4), k));
        im.setMatrixAt(i, m4);
        im.setColorAt(i, c.set(im === tc ? '#2f4a2c' : '#41613a').lerp(HAZE_DAY, 0.2 + s.t * 0.35));
      });
    this.group.add(tc, tp);

    // ---------- große Moschee (Kuppel, Halbkuppeln, vier Minarette)
    this.stoneMat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#e6dfd0').lerp(HAZE_DAY, 0.25) });
    this.domeMat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#8e979e').lerp(HAZE_DAY, 0.25) });
    const mosque = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      mosque.add(m);
      return m;
    };
    add(new THREE.BoxGeometry(16, 9, 16), this.stoneMat, 0, 4.5, 0);
    add(new THREE.CylinderGeometry(6.4, 6.6, 2.2, 24), this.stoneMat, 0, 10, 0);
    add(new THREE.SphereGeometry(6.4, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), this.domeMat, 0, 11, 0);
    add(new THREE.CylinderGeometry(0.15, 0.15, 1.6, 6), this.domeMat, 0, 18.1, 0);
    for (const [dx, dz] of [
      [8, 0],
      [-8, 0],
      [0, 8],
      [0, -8],
    ]) {
      const hd = add(new THREE.SphereGeometry(4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), this.domeMat, dx, 9, dz);
      hd.scale.set(dx ? 0.55 : 1, 0.75, dz ? 0.55 : 1);
    }
    // Ecktürmchen mit kleinen Kuppeln
    for (const [dx, dz] of [
      [6.5, 6.5],
      [-6.5, 6.5],
      [6.5, -6.5],
      [-6.5, -6.5],
    ]) {
      add(new THREE.CylinderGeometry(1.1, 1.1, 1.6, 10), this.stoneMat, dx, 9.8, dz);
      add(new THREE.SphereGeometry(1.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), this.domeMat, dx, 10.6, dz);
    }
    // Vorhof mit Arkaden-Dächern
    add(new THREE.BoxGeometry(16, 4.5, 12), this.stoneMat, 0, 2.25, -14);
    for (let k = -2; k <= 2; k++) add(new THREE.SphereGeometry(1.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), this.domeMat, k * 3.1, 4.5, -19);
    // Minarette mit Balkon (Şerefe) und Spitzhelm
    for (const [dx, dz] of [
      [10.5, 10.5],
      [-10.5, 10.5],
      [10.5, -19.5],
      [-10.5, -19.5],
    ]) {
      add(new THREE.CylinderGeometry(0.75, 0.9, 26, 12), this.stoneMat, dx, 13, dz);
      for (const by of [17, 22]) add(new THREE.CylinderGeometry(1.25, 1.0, 0.6, 12), this.stoneMat, dx, by, dz);
      add(new THREE.ConeGeometry(0.85, 4.5, 12), this.domeMat, dx, 28.2, dz);
    }
    const ma = mosqueA,
      mr = r0 + 0.26 * (r1 - r0);
    const mx = cx + Math.sin(ma) * mr,
      mz = cz + Math.cos(ma) * mr;
    mosque.position.set(mx, this.heightAt(mx, mz) - 0.5, mz);
    mosque.rotation.y = ma + Math.PI;
    mosque.scale.setScalar(0.5);
    this.group.add(mosque);

    // ---------- Turm auf einer kleinen Insel im Wasser
    const tower = new THREE.Group();
    const isle = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.6, 1.4, 16), new THREE.MeshLambertMaterial({ color: new THREE.Color('#b7ab95').lerp(HAZE_DAY, 0.2) }));
    isle.position.y = 0.5;
    const hall = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 4.6), this.stoneMat);
    hall.position.set(0, 2.8, 0.6);
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.35, 9, 8), this.stoneMat);
    tw.position.set(1.2, 5.6, -0.8);
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.2, 8), this.stoneMat);
    lantern.position.set(1.2, 10.7, -0.8);
    const helm = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.6, 8), this.domeMat);
    helm.position.set(1.2, 12.6, -0.8);
    tower.add(isle, hall, tw, lantern, helm);
    const tr = r0 - 9;
    tower.position.set(cx + Math.sin(towerA) * tr, y0, cz + Math.cos(towerA) * tr);
    tower.scale.setScalar(0.55);
    this.group.add(tower);

    // ---------- Fensterlichter (nur abends/nachts sichtbar)
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(winPts, 3));
    this.lightMat = new THREE.PointsMaterial({ color: '#ffd27a', size: 0.45, sizeAttenuation: true, transparent: true, depthWrite: false, fog: false });
    this.lights = new THREE.Points(lg, this.lightMat);
    this.lights.visible = false;
    this.group.add(this.lights);

    // nichts davon wirft oder empfängt Schatten (zu weit weg)
    this.group.traverse((o) => {
      o.castShadow = false;
      o.receiveShadow = false;
    });
  }

  setMode(mode: Mode) {
    const night = mode === 'night',
      eve = mode === 'evening';
    // Licht kommt bei Nacht kaum an: alles dunkler und bläulicher, Fenster leuchten
    const tint = night ? '#4a5670' : eve ? '#f0c8a8' : '#ffffff';
    this.ground.color.set(tint);
    for (const m of this.houseMats) m.color.set(tint);
    this.treeMat.color.set(tint);
    this.stoneMat.emissive.set(night ? '#1a1c22' : '#000000');
    this.houseMats[0]?.emissive.set(night ? '#0e1016' : eve ? '#3a2a22' : '#4a4440');
    this.houseMats[1]?.emissive.set(night ? '#08080a' : '#2a1a14');
    this.lights.visible = night || eve;
    this.lightMat.opacity = night ? 1 : 0.7;
  }
}
