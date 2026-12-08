// Shop-Vorschau: zeigt einen Artikel in einer kleinen 3D-Szene (Steine, Filz, Tavla, Effekt) bzw. als Namensschild (Titel, Rahmen)

import * as THREE from 'three';
import { tileMesh } from './tileArt.ts';
import { feltTexture } from './decor.ts';
import { drawName } from './avatar.ts';
import { titleText } from './shopData.ts';
import { buildRoomTheme } from './rooms.ts';
import { woodFloor } from './decor.ts';

const FELT: Record<string, string> = { felt_blue: '#1d3f6e', felt_red: '#6b1a24', felt_purple: '#46205e', felt_black: '#141414' };
const TAVLA: Record<string, string> = { tavla_walnut: '#5b3a22', tavla_marble: '#e9e6df' };
const FX_COL: Record<string, string> = { fx_slam: '#d9c7a4', fx_sparks: '#ffd35a', fx_fire: '#ff6a1f', fx_gold: '#f2c14e' };

let cur: { stop: () => void } | null = null;

/** Vorschau in `box` zeichnen (alte Vorschau wird beendet) */
export function showPreview(box: HTMLElement, kind: string, item: string | null, name: string, level: number) {
  cur?.stop();
  cur = null;
  box.innerHTML = '';
  if (kind === 'title' || kind === 'frame') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    c.className = 'pv-name';
    drawName(c, name, { level, frame: kind === 'frame' ? item : null, titleText: kind === 'title' && item ? titleText(item) : undefined });
    box.append(c);
    return;
  }
  const W = Math.min(box.clientWidth || 320, 520);
  const H = 170;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(W, H);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  box.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.add(new THREE.AmbientLight('#fff4e0', 1.1));
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(0.4, 1, 0.6);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(35, W / H, 0.01, 10);
  const root = new THREE.Group();
  scene.add(root);
  const tiles = [
    { id: 1, color: 'red', value: 7 },
    { id: 2, color: 'blue', value: 8 },
    { id: 3, color: 'black', value: 9 },
    { id: 4, color: 'yellow', value: 13 },
  ] as any[];
  const parts: { s: THREE.Sprite; v: THREE.Vector3; life: number; p0: THREE.Vector3 }[] = [];
  let spin = true;
  let roomUpd: ((dt: number, t: number) => void) | null = null;

  if (kind === 'room') {
    // Blick in den Raum: Boden, drei Wände, Decke + Ausstattung
    spin = false;
    const R = { w: 13, d: 10, h: 3.4 };
    const lamps: [number, number][] = [
      [0, 0],
      [-3, 2],
      [3, 2.6],
      [-3, -2],
    ];
    let floorM: THREE.Material, wallM: THREE.Material, ceilM: THREE.Material;
    const th = buildRoomTheme(item, R, lamps, [{ x: R.w / 2 - 0.04, z: -1 }, { x: R.w / 2 - 0.04, z: 2.9 }], true);
    if (th) {
      root.add(th.group);
      floorM = th.floorMat ?? new THREE.MeshStandardMaterial({ map: woodFloor(), roughness: 0.85 });
      wallM = th.wallMat ?? new THREE.MeshStandardMaterial({ color: '#e6d6b4', roughness: 0.95 });
      ceilM = th.ceilMat ?? new THREE.MeshStandardMaterial({ color: '#d8c9a8' });
      roomUpd = th.update ?? null;
    } else {
      floorM = new THREE.MeshStandardMaterial({ map: woodFloor(), roughness: 0.85 });
      wallM = new THREE.MeshStandardMaterial({ color: '#e6d6b4', roughness: 0.95 });
      ceilM = new THREE.MeshStandardMaterial({ color: '#d8c9a8' });
    }
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(R.w, R.d), floorM);
    fl.rotation.x = -Math.PI / 2;
    const ce = new THREE.Mesh(new THREE.PlaneGeometry(R.w, R.d), ceilM);
    ce.rotation.x = Math.PI / 2;
    ce.position.y = R.h;
    root.add(fl, ce);
    if (th?.openSky) {
      ce.visible = false;
      scene.background = new THREE.Color('#8fc0e8');
    }
    th?.setMode?.('evening');
    for (const [x, z, ry, len] of [
      [0, -R.d / 2, 0, R.w],
      [-R.w / 2, 0, Math.PI / 2, R.d],
      [R.w / 2, 0, -Math.PI / 2, R.d],
    ] as [number, number, number, number][]) {
      const wl = new THREE.Mesh(new THREE.PlaneGeometry(len, R.h), wallM);
      wl.position.set(x, R.h / 2, z);
      wl.rotation.y = ry;
      root.add(wl);
    }
    for (const [x, z] of lamps) {
      const l = new THREE.PointLight('#ffc988', 2.4, 8, 1.6);
      l.position.set(x + 0.6, R.h - 1.3, z);
      root.add(l);
    }
    cam.fov = 60;
    cam.updateProjectionMatrix();
    cam.position.set(2.5, 1.7, 4.2);
    cam.lookAt(-1.5, 1.3, -3);
  } else if (kind === 'tiles') {
    tiles.forEach((t, i) => {
      const m = tileMesh(t, true, item);
      m.scale.setScalar(2.4);
      m.position.set((i - 1.5) * 0.095, 0, 0);
      root.add(m);
    });
    const back = tileMesh(null, false, item);
    back.scale.setScalar(2.4);
    back.position.set(0.24, 0, -0.02);
    back.rotation.y = Math.PI;
    root.add(back);
    cam.position.set(0, 0.06, 0.42);
    cam.lookAt(0.02, 0, 0);
  } else {
    // kleiner Tisch mit Filz
    const top = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.03, 0.42),
      new THREE.MeshStandardMaterial({ color: kind === 'tavla' ? (item ? TAVLA[item] : '#b98a55') : '#5a3520', roughness: kind === 'tavla' && item === 'tavla_marble' ? 0.25 : 0.6 }),
    );
    top.position.y = -0.016;
    root.add(top);
    if (kind === 'tavla') {
      // Brett mit Steinen
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.012, 0.3), new THREE.MeshStandardMaterial({ color: '#3a2214', roughness: 0.5 }));
      board.position.y = 0.006;
      root.add(board);
      const cg = new THREE.CylinderGeometry(0.017, 0.017, 0.008, 20);
      for (let i = 0; i < 10; i++) {
        const c = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: i % 2 ? '#dcc49a' : '#4e2c18', roughness: 0.4 }));
        c.position.set(-0.18 + Math.floor(i / 2) * 0.09, 0.016, i % 2 ? -0.1 : 0.1);
        root.add(c);
      }
    } else {
      const felt = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.36), new THREE.MeshStandardMaterial({ map: feltTexture(kind === 'felt' && item ? FELT[item] : '#1f5a3a'), roughness: 1 }));
      felt.rotation.x = -Math.PI / 2;
      felt.position.y = 0.0005;
      root.add(felt);
      tiles.slice(0, 3).forEach((t, i) => {
        const m = tileMesh(t, true);
        m.scale.setScalar(1.6);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = (i - 1) * 0.15;
        m.position.set((i - 1) * 0.07, 0.01, 0.04);
        root.add(m);
      });
    }
    cam.position.set(0, 0.36, 0.46);
    cam.lookAt(0, 0, 0);
    if (kind === 'fx') spin = false;
  }

  // Effekt in Schleife abspielen
  const tex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const burst = () => {
    if (kind !== 'fx' || !item) return;
    const n = item === 'fx_gold' ? 45 : 32;
    for (let i = 0; i < n; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: FX_COL[item], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.scale.setScalar(item === 'fx_fire' ? 0.05 + Math.random() * 0.04 : 0.022);
      const p0 = new THREE.Vector3(0, 0.02, 0.02);
      let v: THREE.Vector3;
      if (item === 'fx_gold') {
        p0.set((Math.random() - 0.5) * 0.5, 0.35 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3);
        v = new THREE.Vector3(0, -0.35 - Math.random() * 0.2, 0);
      } else if (item === 'fx_fire') v = new THREE.Vector3((Math.random() - 0.5) * 0.1, 0.18 + Math.random() * 0.25, (Math.random() - 0.5) * 0.1);
      else {
        const a = Math.random() * Math.PI * 2;
        const sp = item === 'fx_slam' ? 0.25 : 0.55;
        v = new THREE.Vector3(Math.cos(a) * sp * Math.random(), 0.25 + Math.random() * 0.45, Math.sin(a) * sp * Math.random());
      }
      s.position.copy(p0);
      scene.add(s);
      parts.push({ s, v, life: 0.8 + Math.random() * 0.6, p0 });
    }
    if (item === 'fx_slam') shake = 0.4;
  };
  let shake = 0;
  let t0 = performance.now();
  let last = t0;
  let nextBurst = t0 + 300;
  let raf = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (spin) root.rotation.y = Math.sin((now - t0) / 1400) * 0.5;
    roomUpd?.(dt, (now - t0) / 1000);
    if (kind === 'room') {
      // langsamer Schwenk durch den Raum
      const a = Math.sin((now - t0) / 4000) * 0.6;
      cam.lookAt(-1.5 + a * 4, 1.3, -3);
    }
    if (now > nextBurst) {
      burst();
      nextBurst = now + 2600;
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (item !== 'fx_fire' && item !== 'fx_gold') p.v.y -= 1.2 * dt;
      p.s.position.addScaledVector(p.v, dt);
      (p.s.material as THREE.SpriteMaterial).opacity = Math.max(0, Math.min(1, p.life * 1.6));
      if (p.life <= 0) {
        scene.remove(p.s);
        p.s.material.dispose();
        parts.splice(i, 1);
      }
    }
    if (shake > 0) {
      shake -= dt;
      root.position.set((Math.random() - 0.5) * 0.012 * shake * 4, 0, (Math.random() - 0.5) * 0.012 * shake * 4);
    } else root.position.set(0, 0, 0);
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  cur = {
    stop: () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement.remove();
    },
  };
}

export function stopPreview() {
  cur?.stop();
  cur = null;
}
