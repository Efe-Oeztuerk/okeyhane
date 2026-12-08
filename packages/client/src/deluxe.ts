// Deluxe-Kahvehane: Marmorboden, Damast-Tapete, Nussbaum-Vertäfelung, Lichtleisten an der Decke,
// Messing-Pendelleuchten + Kristall-Kronleuchter, Aquarium mit Fischen, Bar mit Marmor und Leuchtregal.
// Alles prozedural (keine Downloads) und sparsam: wenige Lichter, einfache Geometrie.

import * as THREE from 'three';
import { GFX } from './graphics.ts';

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** Marmor-Schachbrett mit feinen Adern */
function marbleFloor() {
  return tex(
    1024,
    1024,
    (g) => {
      const n = 4;
      const s = 1024 / n;
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const light = (x + y) % 2 === 0;
          const gr = g.createLinearGradient(x * s, y * s, (x + 1) * s, (y + 1) * s);
          gr.addColorStop(0, light ? '#efe9de' : '#2a2420');
          gr.addColorStop(1, light ? '#e2dacb' : '#1d1915');
          g.fillStyle = gr;
          g.fillRect(x * s, y * s, s, s);
          // Adern
          for (let v = 0; v < 5; v++) {
            g.strokeStyle = light ? `rgba(150,140,130,${0.18 + Math.random() * 0.2})` : `rgba(200,170,120,${0.12 + Math.random() * 0.15})`;
            g.lineWidth = 0.6 + Math.random() * 1.4;
            g.beginPath();
            let px = x * s + Math.random() * s,
              py = y * s;
            g.moveTo(px, py);
            while (py < (y + 1) * s) {
              px += (Math.random() - 0.5) * 30;
              py += 10 + Math.random() * 18;
              g.lineTo(px, py);
            }
            g.stroke();
          }
          // Messing-Fuge
          g.strokeStyle = 'rgba(176,138,60,0.85)';
          g.lineWidth = 3;
          g.strokeRect(x * s + 1.5, y * s + 1.5, s - 3, s - 3);
        }
    },
    [6.5, 5],
  );
}

/** dunkelgrüne Damast-Tapete mit Goldornament */
function damask() {
  return tex(
    256,
    256,
    (g) => {
      g.fillStyle = '#173328';
      g.fillRect(0, 0, 256, 256);
      const orn = (cx: number, cy: number, sc: number) => {
        g.save();
        g.translate(cx, cy);
        g.scale(sc, sc);
        g.strokeStyle = 'rgba(214,176,96,0.55)';
        g.fillStyle = 'rgba(214,176,96,0.18)';
        g.lineWidth = 2.2;
        for (const m of [1, -1]) {
          g.beginPath();
          g.moveTo(0, -46);
          g.bezierCurveTo(m * 34, -30, m * 30, 6, 0, 46);
          g.stroke();
          g.beginPath();
          g.moveTo(0, -20);
          g.bezierCurveTo(m * 16, -12, m * 14, 8, 0, 20);
          g.fill();
          g.stroke();
          g.beginPath();
          g.arc(m * 22, -6, 6, 0, Math.PI * 2);
          g.stroke();
        }
        g.restore();
      };
      orn(64, 64, 1);
      orn(192, 192, 1);
      orn(192, 64, 0.55);
      orn(64, 192, 0.55);
    },
    [10, 3],
  );
}

/** Nussbaum-Vertäfelung mit Feldern */
function panels() {
  return tex(
    512,
    256,
    (g) => {
      g.fillStyle = '#3b2416';
      g.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 60; i++) {
        g.strokeStyle = `rgba(20,10,4,${0.15 + Math.random() * 0.2})`;
        g.beginPath();
        const y = Math.random() * 256;
        g.moveTo(0, y);
        g.bezierCurveTo(170, y + 6, 340, y - 6, 512, y + 3);
        g.stroke();
      }
      for (const x of [16, 272]) {
        g.strokeStyle = 'rgba(0,0,0,0.45)';
        g.lineWidth = 6;
        g.strokeRect(x, 26, 224, 204);
        g.strokeStyle = 'rgba(200,160,90,0.35)';
        g.lineWidth = 2;
        g.strokeRect(x + 6, 32, 212, 192);
      }
    },
    [6, 1],
  );
}

/** Wasser-Rückwand für das Aquarium */
function waterBack() {
  return tex(256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#5fd0ff');
    gr.addColorStop(0.5, '#1f7fb8');
    gr.addColorStop(1, '#0b3550');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = 'rgba(255,255,255,0.06)';
      g.beginPath();
      const x = Math.random() * 256;
      g.moveTo(x, 0);
      g.lineTo(x + 30, 0);
      g.lineTo(x + 70, 256);
      g.lineTo(x + 20, 256);
      g.fill();
    }
  });
}

/** VIP: dunkle Nussbaum-Boiserie mit hohen Feldern, Goldlinie und osmanischem Ornament in der Mitte */
function boiserie() {
  return tex(
    256,
    512,
    (g) => {
      g.fillStyle = '#23140b';
      g.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 90; i++) {
        g.strokeStyle = `rgba(70,40,20,${0.15 + Math.random() * 0.25})`;
        g.lineWidth = 1 + Math.random() * 2;
        const x = Math.random() * 256;
        g.beginPath();
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 6, 170, x - 6, 340, x + 3, 512);
        g.stroke();
      }
      // Feld mit Schattenkante und Goldlinie
      g.strokeStyle = 'rgba(0,0,0,0.6)';
      g.lineWidth = 10;
      g.strokeRect(22, 30, 212, 452);
      g.strokeStyle = 'rgba(214,170,90,0.55)';
      g.lineWidth = 2;
      g.strokeRect(32, 40, 192, 432);
      // Ornament (Lale/Tulpe) mittig
      g.save();
      g.translate(128, 256);
      g.strokeStyle = 'rgba(214,170,90,0.5)';
      g.fillStyle = 'rgba(214,170,90,0.12)';
      g.lineWidth = 2;
      for (const m of [1, -1]) {
        g.beginPath();
        g.moveTo(0, 40);
        g.bezierCurveTo(m * 30, 10, m * 26, -30, 0, -52);
        g.fill();
        g.stroke();
      }
      g.beginPath();
      g.moveTo(0, 40);
      g.lineTo(0, 70);
      g.stroke();
      g.restore();
    },
    [16, 1],
  );
}

function signDeluxe() {
  return tex(1024, 220, (g) => {
    g.clearRect(0, 0, 1024, 220);
    g.font = 'bold 120px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = '#ffb84a';
    g.shadowBlur = 30;
    g.fillStyle = '#ffe2a0';
    g.fillText('OKEYHANE', 512, 92);
    g.font = 'italic 54px Georgia, serif';
    g.shadowBlur = 18;
    g.fillStyle = '#f2c14e';
    g.fillText('— VIP Salonu —', 512, 180);
  });
}

export interface DeluxeRoom {
  group: THREE.Group;
  floorMat: THREE.Material;
  wallMat: THREE.Material;
  ceilMat: THREE.Material;
  update(dt: number, t: number): void;
}

/**
 * baut die Deluxe-Ausstattung. `lamps` = Positionen der vorhandenen Deckenlichter (die werden weiterbenutzt,
 * hier kommen nur schöne Leuchten an dieselbe Stelle).
 */
export function buildDeluxe(room: { w: number; d: number; h: number }, lamps: [number, number][], low: boolean): DeluxeRoom {
  const { w, d, h } = room;
  const group = new THREE.Group();
  group.name = 'deluxe';
  const brass = new THREE.MeshStandardMaterial({ color: '#c99a3e', metalness: 0.75, roughness: 0.28, emissive: '#2a1a04', emissiveIntensity: 0.3 });
  const walnut = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.45 });
  const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c });

  const floorMat = new THREE.MeshStandardMaterial({ map: marbleFloor(), roughness: 0.16, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({ map: boiserie(), roughness: 0.55 });
  void damask;
  const ceilMat = new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.7 });

  // Vertäfelung + Goldleiste an drei Wänden
  const panelMat = new THREE.MeshStandardMaterial({ map: panels(), roughness: 0.5 });
  const walls: [number, number, number, number][] = [
    [0, -d / 2, 0, w],
    [-w / 2, 0, Math.PI / 2, d],
    [w / 2, 0, -Math.PI / 2, d],
  ];
  for (const [x, z, ry, len] of walls) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.15), panelMat);
    p.position.set(x * 0.998, 0.575, z * 0.998);
    p.rotation.y = ry;
    group.add(p);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), brass);
    rail.position.set(x * 0.994, 1.16, z * 0.994);
    rail.rotation.y = ry;
    group.add(rail);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(len, 0.12, 0.1), walnut);
    crown.position.set(x * 0.992, h - 0.06, z * 0.992);
    crown.rotation.y = ry;
    group.add(crown);
    // indirekte Lichtleiste unter der Decke (leuchtet von selbst, kostet kein Licht)
    const cove = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.03), glow('#ffcf7a'));
    cove.position.set(x * 0.99, h - 0.14, z * 0.99);
    cove.rotation.y = ry;
    group.add(cove);
  }
  // Kassettendecke: dunkle Balken mit Goldkante
  for (let i = -3; i <= 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.12), walnut);
    b.position.set(0, h - 0.05, i * 1.45);
    group.add(b);
  }
  for (let i = -4; i <= 4; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, d), walnut);
    b.position.set(i * 1.5, h - 0.05, 0);
    group.add(b);
  }

  // Leuchten an den vorhandenen Lichtpositionen
  const globeMat = new THREE.MeshStandardMaterial({ color: '#fff2cc', emissive: '#ffcf7a', emissiveIntensity: 1.4, transparent: true, opacity: 0.92, roughness: 0.2 });
  lamps.forEach(([x, z], i) => {
    const px = x + 0.6;
    if (i === 0) {
      // Kristall-Kronleuchter über dem Haupttisch
      const ch = new THREE.Group();
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7), brass);
      rod.position.y = 0.35;
      ch.add(rod);
      for (const [r, y, n] of [
        [0.42, 0, 10],
        [0.26, 0.16, 7],
      ] as [number, number, number][]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.014, 8, 40), brass);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        ch.add(ring);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2;
          const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.04, 10), brass);
          cup.position.set(Math.cos(a) * r, y + 0.03, Math.sin(a) * r);
          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), glow('#fff0c8'));
          bulb.scale.y = 1.5;
          bulb.position.set(Math.cos(a) * r, y + 0.075, Math.sin(a) * r);
          const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.02), new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.1, roughness: 0, transparent: true, opacity: 0.75, emissive: '#c8d8ff', emissiveIntensity: 0.35 }));
          drop.scale.y = 1.8;
          drop.position.set(Math.cos(a) * r, y - 0.07, Math.sin(a) * r);
          ch.add(cup, bulb, drop);
        }
      }
      ch.position.set(px, h - 1.05, z);
      group.add(ch);
    } else {
      // Messing-Pendel mit Opalglas-Kugel
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.9), brass);
      cord.position.set(px, h - 0.45, z);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.07, 16), brass);
      cap.position.set(px, h - 0.93, z);
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), globeMat);
      globe.position.set(px, h - 1.08, z);
      group.add(cord, cap, globe);
    }
  });

  // Neon-Schild über der Bar
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.56), new THREE.MeshBasicMaterial({ map: signDeluxe(), transparent: true }));
  sign.position.set(2.8, 2.72, -d / 2 + 0.03);
  group.add(sign);
  // Bar: Marmorplatte mit Messingkante, Leuchtregal mit Flaschen
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.06, 0.84), new THREE.MeshStandardMaterial({ map: marbleFloor(), roughness: 0.12 }));
  (barTop.material as THREE.MeshStandardMaterial).map!.repeat.set(0.6, 0.25);
  barTop.position.set(2.8, 1.105, -d / 2 + 0.6);
  group.add(barTop);
  const barEdge = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.02, 0.02), brass);
  barEdge.position.set(2.8, 1.08, -d / 2 + 1.02);
  group.add(barEdge);
  const barGlow = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.02, 0.02), glow('#ffb84a'));
  barGlow.position.set(2.8, 0.06, -d / 2 + 0.96);
  group.add(barGlow);
  const shelfGlow = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.015, 0.02), glow('#ffd88a'));
  shelfGlow.position.set(2.8, 1.82, -d / 2 + 0.3);
  group.add(shelfGlow);
  const bottleCols = ['#2f6b3a', '#7a2a1a', '#c08a2a', '#1f3f6b', '#d9d2c0', '#5a1f3a'];
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: bottleCols[i % bottleCols.length], transparent: true, opacity: 0.85, roughness: 0.1, emissive: bottleCols[i % bottleCols.length], emissiveIntensity: 0.25 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 12), mat);
    body.position.y = 0.1;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.09, 10), mat);
    neck.position.y = 0.245;
    g.add(body, neck);
    g.position.set(1.65 + i * 0.21, 2.1, -d / 2 + 0.2);
    group.add(g);
  }
  const shelf2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.04, 0.28), walnut);
  shelf2.position.set(2.8, 2.08, -d / 2 + 0.17);
  group.add(shelf2);

  // ---------------- Aquarium an der Westwand
  const aqu = buildAquarium(low, walnut, brass);
  const aq = aqu.group;
  const AD = aqu.depth;
  aq.position.set(-w / 2 + AD / 2 + 0.06, 0, -1.4);
  aq.rotation.y = Math.PI / 2;
  group.add(aq);

  // Große Palmen in Messingtöpfen
  const palm = (x: number, z: number) => {
    const p = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.5, 20), brass);
    pot.position.y = 0.25;
    p.add(pot);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4a2a', roughness: 0.9 });
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 8), trunkMat);
      seg.position.set(Math.sin(i * 0.3) * 0.03, 0.55 + i * 0.2, 0);
      p.add(seg);
    }
    const leafMat = new THREE.MeshStandardMaterial({ color: '#3f8a45', roughness: 0.7, side: THREE.DoubleSide, emissive: '#0d2a10', emissiveIntensity: 0.3 });
    for (let i = 0; i < 9; i++) {
      const leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2, 6, 1), leafMat);
      const pos = leaf.geometry.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        const x2 = pos.getX(k) + 0.45;
        pos.setY(k, pos.getY(k) * (1 - x2 / 1.0) - x2 * x2 * 0.45);
        pos.setX(k, x2);
      }
      leaf.geometry.computeVertexNormals();
      leaf.rotation.y = (i / 9) * Math.PI * 2;
      leaf.rotation.z = 0.35;
      leaf.position.y = 1.75;
      p.add(leaf);
    }
    p.position.set(x, 0, z);
    group.add(p);
  };
  palm(-w / 2 + 0.5, -d / 2 + 0.5);
  palm(w / 2 - 0.5, -d / 2 + 1.6);

  let t0 = 0;
  return {
    group,
    floorMat,
    wallMat,
    ceilMat,
    update(dt: number, t: number) {
      t0 += dt;
      aqu.update(dt, t);
    },
  };
}

/** Aquarium mit Fischen, Pflanzen und Blasen (Ursprung = Boden vor der Wand, Rückwand bei -z) */
export function buildAquarium(low: boolean, walnut: THREE.Material, brass: THREE.Material, size: [number, number, number] = [2.0, 0.95, 0.48]) {
  const glow = (c: string) => new THREE.MeshBasicMaterial({ color: c });
  const [AW, AH, AD] = size;
  const aq = new THREE.Group();
  const cab = new THREE.Mesh(new THREE.BoxGeometry(AW + 0.1, 0.78, AD + 0.08), walnut);
  cab.position.y = 0.39;
  const cabTrim = new THREE.Mesh(new THREE.BoxGeometry(AW + 0.12, 0.03, AD + 0.1), brass);
  cabTrim.position.y = 0.78;
  aq.add(cab, cabTrim);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(AW, AH), new THREE.MeshBasicMaterial({ map: waterBack() }));
  back.position.set(0, 0.8 + AH / 2, -AD / 2 + 0.01);
  aq.add(back);
  const sand = new THREE.Mesh(new THREE.BoxGeometry(AW, 0.08, AD), new THREE.MeshStandardMaterial({ color: '#d8c49a', roughness: 1 }));
  sand.position.y = 0.84;
  aq.add(sand);
  for (let i = 0; i < 5; i++) {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05 + Math.random() * 0.06), new THREE.MeshStandardMaterial({ color: '#6b6660', roughness: 0.9 }));
    rock.position.set((Math.random() - 0.5) * AW * 0.85, 0.9, (Math.random() - 0.5) * AD * 0.6);
    aq.add(rock);
  }
  const plants: THREE.Mesh[] = [];
  const plantMat = new THREE.MeshStandardMaterial({ color: '#3aa35a', roughness: 0.7, side: THREE.DoubleSide, emissive: '#0a3a18', emissiveIntensity: 0.4 });
  for (let i = 0; i < 9; i++) {
    const hgt = 0.25 + Math.random() * 0.45;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.05, hgt, 1, 4), plantMat);
    pl.geometry.translate(0, hgt / 2, 0);
    pl.position.set((Math.random() - 0.5) * AW * 0.9, 0.86, -AD / 2 + 0.06 + Math.random() * 0.12);
    pl.rotation.y = Math.random() * Math.PI;
    pl.userData.ph = Math.random() * 6;
    aq.add(pl);
    plants.push(pl);
  }
  // Fische
  const fishCols = ['#ff7a1a', '#ffd23a', '#2a8bff', '#ff3a5a', '#f2f2f2', '#7a4bff', '#ff9a1a', '#3ad0c0', '#ff5a1a'];
  const fishes: { g: THREE.Group; sp: number; y: number; z: number; ph: number; dir: number }[] = [];
  fishCols.forEach((c, i) => {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, emissive: c, emissiveIntensity: 0.25 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), m);
    body.scale.set(1.6, 1, 0.55);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 4), m);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.07;
    tail.scale.z = 0.4;
    g.add(body, tail);
    g.scale.setScalar(0.8 + Math.random() * 0.7);
    aq.add(g);
    fishes.push({ g, sp: 0.12 + Math.random() * 0.12, y: 0.95 + Math.random() * 0.7, z: (Math.random() - 0.5) * AD * 0.6, ph: Math.random() * 10, dir: i % 2 ? 1 : -1 });
  });
  // Blasen
  const bubbles: THREE.Mesh[] = [];
  const bubMat = new THREE.MeshBasicMaterial({ color: '#e8f8ff', transparent: true, opacity: 0.6 });
  for (let i = 0; i < (low ? 8 : 18); i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.008 + Math.random() * 0.008, 6, 5), bubMat);
    b.position.set(AW * 0.38 + (Math.random() - 0.5) * 0.05, 0.9 + Math.random() * AH, 0);
    aq.add(b);
    bubbles.push(b);
  }
  // Glas + Wasser + Lichtleiste oben
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(AW, AH, AD),
    new THREE.MeshStandardMaterial({ color: '#9fdcff', transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false }),
  );
  glass.position.y = 0.8 + AH / 2;
  aq.add(glass);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(AW + 0.06, 0.06, AD + 0.04), walnut);
  lid.position.y = 0.8 + AH + 0.03;
  const lidGlow = new THREE.Mesh(new THREE.BoxGeometry(AW - 0.1, 0.01, 0.06), glow('#d8f4ff'));
  lidGlow.position.set(0, 0.8 + AH - 0.01, 0);
  aq.add(lid, lidGlow);
  if (!low && GFX.high) {
    const al = new THREE.PointLight('#5fc8ff', 1.2, 3.2, 2);
    al.position.set(0, 1.4, 0.5);
    aq.add(al);
  }
  return {
    group: aq,
    depth: AD,
    update(dt: number, t: number) {
      for (const f of fishes) {
        const x = Math.sin(t * f.sp + f.ph) * (AW / 2 - 0.12);
        const vx = Math.cos(t * f.sp + f.ph) * f.sp;
        f.g.position.set(x, f.y + Math.sin(t * 0.7 + f.ph) * 0.04, f.z);
        f.g.rotation.y = vx >= 0 ? 0 : Math.PI;
        (f.g.children[1] as THREE.Mesh).rotation.y = Math.sin(t * 8 + f.ph) * 0.4;
      }
      for (const b of bubbles) {
        b.position.y += dt * 0.25;
        if (b.position.y > 0.8 + AH - 0.05) b.position.y = 0.9;
      }
      for (const p of plants) p.rotation.z = Math.sin(t * 0.8 + p.userData.ph) * 0.12;
    },
  };
}

