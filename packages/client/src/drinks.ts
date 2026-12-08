// Getränke & Snacks für die Beistelltische – sauber modelliert (Drehkörper), eigene Texturen.
// Maße in Metern (die Gruppe wird im Spiel noch × 1,4 skaliert).

import * as THREE from 'three';

const V = (r: number, y: number) => new THREE.Vector2(r, y);
const lathe = (pts: [number, number][], m: THREE.Material, seg = 28) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => V(r, y)), seg), m);

const cache = new Map<string, THREE.Material>();
function mat(key: string, make: () => THREE.Material) {
  let m = cache.get(key);
  if (!m) cache.set(key, (m = make()));
  return m;
}
const glassMat = () => mat('glass', () => new THREE.MeshStandardMaterial({ color: '#eaf6fb', transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide }));
const goldMat = () => mat('gold', () => new THREE.MeshStandardMaterial({ color: '#d9ac4a', metalness: 0.7, roughness: 0.25, emissive: '#3a2600', emissiveIntensity: 0.3 }));
const porcelain = (c = '#f7f4ee') => mat('porc' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.22, metalness: 0 }));
const silver = () => mat('silver', () => new THREE.MeshStandardMaterial({ color: '#d8d8dc', metalness: 0.8, roughness: 0.25 }));

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
/** Kaffee-Oberfläche: dunkel mit hellem Schaumkranz */
const coffeeTop = () =>
  mat('coffeeTop', () => {
    const t = canvasTex(128, (g) => {
      const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
      gr.addColorStop(0, '#5a3a20');
      gr.addColorStop(0.6, '#7a5230');
      gr.addColorStop(0.85, '#b08a5a');
      gr.addColorStop(1, '#c9a47a');
      g.fillStyle = gr;
      g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(230,200,150,${Math.random() * 0.35})`;
        g.beginPath();
        g.arc(Math.random() * 128, Math.random() * 128, Math.random() * 2.2, 0, Math.PI * 2);
        g.fill();
      }
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  });
/** Sahlep: milchig mit Zimtwirbel */
const sahlepTop = () =>
  mat('sahlepTop', () => {
    const t = canvasTex(128, (g) => {
      g.fillStyle = '#f1e6cf';
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = 'rgba(140,85,40,0.75)';
      g.lineWidth = 3;
      g.beginPath();
      for (let a = 0; a < 14; a += 0.2) g.lineTo(64 + Math.cos(a) * a * 3.8, 64 + Math.sin(a) * a * 3.8);
      g.stroke();
      for (let i = 0; i < 120; i++) {
        g.fillStyle = `rgba(140,85,40,${Math.random() * 0.5})`;
        g.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5);
      }
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  });
/** klassische rot-weiße Çay-Untertasse */
const saucerTex = () =>
  mat('saucerRed', () => {
    const t = canvasTex(128, (g) => {
      g.fillStyle = '#f6f2ea';
      g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#c3202a';
      g.lineWidth = 9;
      g.beginPath();
      g.arc(64, 64, 54, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = '#d9ac4a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(64, 64, 46, 0, Math.PI * 2);
      g.stroke();
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.25 });
  });

function saucer(g: THREE.Group, r = 0.055, m: THREE.Material = porcelain()) {
  const s = lathe(
    [
      [0, 0],
      [r * 0.55, 0],
      [r * 0.6, 0.003],
      [r * 0.92, 0.006],
      [r, 0.011],
      [r * 0.97, 0.012],
      [r * 0.6, 0.006],
      [0, 0.005],
    ],
    m,
    32,
  );
  // flache Oberseite mit Muster
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * 0.93, 32), m);
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.0062;
  g.add(s, top);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.985, 0.0012, 6, 40), goldMat());
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.0115;
  g.add(rim);
}

/** İnce belli: tulpenförmiges Teeglas mit Tee */
function teaGlass(g: THREE.Group, liquid: string, y0 = 0.007) {
  const prof: [number, number][] = [
    [0.0, 0],
    [0.019, 0],
    [0.021, 0.004],
    [0.024, 0.018],
    [0.019, 0.04],
    [0.018, 0.048],
    [0.022, 0.07],
    [0.027, 0.088],
    [0.0275, 0.09],
  ];
  const gl = lathe(prof, glassMat(), 28);
  gl.position.y = y0;
  gl.renderOrder = 2;
  // Tee: gleiche Form, etwas kleiner, bis knapp unter den Rand
  const lq = lathe(
    [
      [0, 0.002],
      [0.0175, 0.003],
      [0.021, 0.018],
      [0.0165, 0.04],
      [0.0155, 0.048],
      [0.019, 0.07],
      [0.0225, 0.08],
      [0, 0.08],
    ],
    mat('tea' + liquid, () => new THREE.MeshStandardMaterial({ color: liquid, transparent: true, opacity: 0.9, roughness: 0.1, emissive: liquid, emissiveIntensity: 0.25 })),
    24,
  );
  lq.position.y = y0;
  lq.renderOrder = 1;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0273, 0.0011, 6, 28), goldMat());
  rim.rotation.x = Math.PI / 2;
  rim.position.y = y0 + 0.09;
  g.add(lq, gl, rim);
  // Löffel + zwei Zuckerwürfel auf dem Teller
  const spoon = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.0015, 0.06), silver());
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 6), silver());
  bowl.scale.set(1, 0.3, 1.5);
  bowl.position.z = 0.032;
  spoon.add(handle, bowl);
  spoon.position.set(0.034, 0.008, 0.005);
  spoon.rotation.y = 0.4;
  g.add(spoon);
  const sugarM = mat('sugar', () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }));
  for (const [x, z] of [
    [-0.036, 0.018],
    [-0.03, 0.03],
  ]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.009, 0.011), sugarM);
    c.position.set(x, 0.011, z);
    c.rotation.y = x * 20;
    g.add(c);
  }
}

/** Finjan: Mokkatasse mit Henkel, Goldrand, Schaum */
function finjan(g: THREE.Group) {
  const cup = lathe(
    [
      [0, 0],
      [0.014, 0],
      [0.016, 0.003],
      [0.018, 0.02],
      [0.022, 0.04],
      [0.0225, 0.046],
      [0.0205, 0.046],
      [0.0195, 0.04],
      [0, 0.038],
    ],
    porcelain(),
    32,
  );
  cup.position.y = 0.007;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0222, 0.0215, 0.004, 32, 1, true), goldMat());
  band.position.y = 0.007 + 0.041;
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.0198, 28), coffeeTop());
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.007 + 0.0415;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0022, 8, 16, Math.PI * 1.3), porcelain());
  handle.position.set(0.022, 0.007 + 0.026, 0);
  handle.rotation.z = -Math.PI * 0.65;
  g.add(cup, band, top, handle);
}

/** Lokum (zwei Würfel mit Puderzucker) */
function lokum(g: THREE.Group, x: number, z: number) {
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.004, 20), porcelain());
  plate.position.set(x, 0.009, z);
  g.add(plate);
  const cols = ['#f3a6bd', '#f5e7a8'];
  cols.forEach((c, i) => {
    const m = mat('lok' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, emissive: '#ffffff', emissiveIntensity: 0.08 }));
    const cube = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.012, 0.013), m);
    cube.position.set(x + (i - 0.5) * 0.015, 0.017, z);
    cube.rotation.y = i * 0.5;
    g.add(cube);
  });
}

function waterGlass(g: THREE.Group, x: number, z: number, h = 0.07) {
  const gl = lathe(
    [
      [0, 0],
      [0.017, 0],
      [0.019, h],
      [0.0195, h],
    ],
    glassMat(),
    24,
  );
  gl.position.set(x, 0.006, z);
  gl.renderOrder = 2;
  const w = lathe(
    [
      [0, 0.003],
      [0.0165, 0.003],
      [0.0182, h * 0.78],
      [0, h * 0.78],
    ],
    mat('water', () => new THREE.MeshStandardMaterial({ color: '#cfeaf5', transparent: true, opacity: 0.35, roughness: 0.05 })),
    20,
  );
  w.position.set(x, 0.006, z);
  w.renderOrder = 1;
  g.add(w, gl);
}

/** Sahlep im Keramikbecher mit Zimt */
function sahlep(g: THREE.Group) {
  saucer(g, 0.05, porcelain('#efe7d6'));
  const glaze = mat('sahlepMug', () => new THREE.MeshStandardMaterial({ color: '#8e2f1f', roughness: 0.3 }));
  const mug = lathe(
    [
      [0, 0],
      [0.024, 0],
      [0.026, 0.004],
      [0.029, 0.04],
      [0.031, 0.07],
      [0.029, 0.072],
      [0.027, 0.07],
      [0, 0.066],
    ],
    glaze,
    32,
  );
  mug.position.y = 0.007;
  const top = new THREE.Mesh(new THREE.CircleGeometry(0.027, 28), sahlepTop());
  top.rotation.x = -Math.PI / 2;
  top.position.y = 0.007 + 0.0665;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0035, 8, 16, Math.PI * 1.25), glaze);
  handle.position.set(0.031, 0.007 + 0.036, 0);
  handle.rotation.z = -Math.PI * 0.62;
  g.add(mug, top, handle);
}

export type DrinkKind = 'cay' | 'oralet' | 'kahve' | 'sahlep';

/** sauberes Getränk; null = nicht hier gebaut (Wasser, Dose, Nüsse kommen als Modell) */
/** Adana-Kebap auf Lavaş mit Zwiebel-Sumak-Salat, gegrillter Paprika und Tomate (Teller) */
function adana(g: THREE.Group) {
  const std = (color: string, rough = 0.7) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.07, 0.012, 28), std('#f6f3ec', 0.25));
  plate.position.y = 0.006;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.004, 6, 28), std('#2f5a8a', 0.3));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.012;
  const lavas = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.004, 20), std('#e8c890', 1));
  lavas.position.y = 0.015;
  lavas.scale.set(1, 1, 0.75);
  g.add(plate, rim, lavas);
  // zwei lange Kebab-Spieße (Hackfleisch, leicht gebogen)
  const meat = std('#6a2e16', 0.85);
  for (const dz of [-0.016, 0.016]) {
    const pts = [-0.055, -0.02, 0.02, 0.055].map((x, i) => new THREE.Vector3(x, 0.024 + (i === 1 || i === 2 ? 0.002 : 0), dz + Math.sin(i) * 0.003));
    const k = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.011, 8), meat);
    g.add(k);
  }
  // Zwiebeln mit Sumak und Petersilie
  const onion = new THREE.InstancedMesh(new THREE.TorusGeometry(0.008, 0.0025, 4, 10), std('#c87080', 0.6), 8);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 8; i++) {
    m4.makeRotationX(Math.PI / 2 + (Math.random() - 0.5) * 0.6);
    m4.setPosition(-0.045 + Math.random() * 0.03, 0.02 + Math.random() * 0.004, 0.045 + Math.random() * 0.012);
    onion.setMatrixAt(i, m4);
  }
  const parsley = new THREE.InstancedMesh(new THREE.SphereGeometry(0.004, 4, 3), std('#3f7a2a'), 12);
  for (let i = 0; i < 12; i++) {
    m4.makeTranslation(-0.045 + Math.random() * 0.035, 0.024, 0.04 + Math.random() * 0.02);
    parsley.setMatrixAt(i, m4);
  }
  // gegrillte Spitzpaprika + Tomate
  const pepper = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.05, 4, 8), std('#4a7a2a', 0.4));
  pepper.rotation.z = Math.PI / 2;
  pepper.position.set(0.02, 0.024, -0.045);
  const tomato = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), std('#b8281e', 0.35));
  tomato.scale.y = 0.8;
  tomato.position.set(0.055, 0.028, 0.035);
  g.add(onion, parsley, pepper, tomato);
  return g;
}

export function makeDrink(item: string): THREE.Group | null {
  const g = new THREE.Group();
  switch (item) {
    case 'adana':
      return adana(g);
    case 'cay':
      saucer(g, 0.055, saucerTex());
      teaGlass(g, '#a33c0e');
      return g;
    case 'oralet':
      saucer(g, 0.055, porcelain());
      teaGlass(g, '#e07a1a');
      return g;
    case 'kahve':
      saucer(g, 0.05);
      finjan(g);
      waterGlass(g, -0.065, -0.005, 0.065);
      lokum(g, 0.03, 0.045);
      return g;
    case 'sahlep':
      sahlep(g);
      return g;
  }
  return null;
}
