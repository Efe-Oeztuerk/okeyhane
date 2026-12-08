// Außenwelt am Bosporus (für den Raum „Boğaz Kahvehanesi“):
// Uferpromenade mit Geländer, Meer, Fähre, Fischerboote, Möwen, Brücke und das asiatische Ufer.
// Ersetzt Straße und Häuser der Stadt; Sonne, Mond und Sterne bleiben.

import * as THREE from 'three';

type Mode = 'day' | 'evening' | 'night';
const std = (color: string, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough });

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Wellen-Textur (kachelbar) */
function waveTex() {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = '#2a6f9e';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 256,
        y = Math.random() * 256,
        l = 6 + Math.random() * 22;
      g.strokeStyle = `rgba(${Math.random() > 0.5 ? '210,235,255' : '12,50,90'},${0.12 + Math.random() * 0.25})`;
      g.lineWidth = 1 + Math.random() * 1.5;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + l / 2, y - 2, x + l, y);
      g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(40, 30);
  return t;
}

/** asiatisches Ufer als Kulisse (Hügel, Häuser, Moscheen, nachts mit Lichtern) */
function shoreTex(night: boolean) {
  const W = 2048,
    H = 400;
  return canvasTex(W, H, (g) => {
    g.clearRect(0, 0, W, H);
    const rnd = (() => {
      let s = 11;
      return () => ((s = (s * 16807) % 2147483647) / 2147483647);
    })();
    const base = H - 20;
    // zwei Hügelreihen
    const hill = (amp: number, off: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, H);
      for (let x = 0; x <= W; x += 16) g.lineTo(x, base - off - Math.sin(x / 230 + off) * amp - Math.sin(x / 71) * amp * 0.2);
      g.lineTo(W, H);
      g.fill();
    };
    hill(40, 150, night ? '#1a2430' : '#7d9a86');
    hill(30, 80, night ? '#202a34' : '#6f8a74');
    // Häuser
    for (let i = 0; i < 520; i++) {
      const x = rnd() * W;
      const y = base - 10 - rnd() * 150;
      const w = 7 + rnd() * 12,
        h = 6 + rnd() * 9;
      g.fillStyle = night ? '#2a3038' : ['#efe6d6', '#e8c9a8', '#d9d0c4', '#f2dccb', '#c9a68a'][i % 5];
      g.fillRect(x, y, w, h);
      if (!night) {
        g.fillStyle = '#9a4a32';
        g.fillRect(x - 1, y - 2, w + 2, 2);
      } else if (rnd() < 0.55) {
        g.fillStyle = rnd() < 0.8 ? '#ffd98a' : '#bfe3ff';
        g.fillRect(x + 2, y + 2, 2, 2);
        if (w > 12) g.fillRect(x + w - 4, y + 2, 2, 2);
      }
    }
    // Moscheen mit Minaretten
    const mosque = (x: number, s: number) => {
      const y = base - 70 * s;
      g.fillStyle = night ? '#c8c0a8' : '#e2dbcc';
      g.beginPath();
      g.arc(x, y, 30 * s, Math.PI, 0);
      g.fill();
      g.fillRect(x - 36 * s, y, 72 * s, 40 * s);
      for (const dx of [-52, 52]) {
        g.fillRect(x + dx * s - 3 * s, y - 90 * s, 6 * s, 130 * s);
        g.beginPath();
        g.moveTo(x + dx * s - 5 * s, y - 90 * s);
        g.lineTo(x + dx * s, y - 115 * s);
        g.lineTo(x + dx * s + 5 * s, y - 90 * s);
        g.fill();
      }
    };
    mosque(360, 1);
    mosque(1260, 0.85);
    mosque(1800, 0.7);
    // Kız Kulesi-artiger Turm am Wasser
    g.fillStyle = night ? '#d8c8a0' : '#f0ece2';
    g.fillRect(980, base - 60, 26, 60);
    g.beginPath();
    g.moveTo(976, base - 60);
    g.lineTo(993, base - 92);
    g.lineTo(1010, base - 60);
    g.fill();
    // Uferlinie
    g.fillStyle = night ? '#141a20' : '#5f6f62';
    g.fillRect(0, base, W, 20);
  });
}

/** kleine Strandhäuser (Yalı) links und rechts vom Kahvehane */
function yali(w: number, h: number, d: number, color: string) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color, 0.9));
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.75, 1.6, 4), std('#8a3a26', 0.9));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
  roof.position.y = h + 0.8;
  g.add(body, roof);
  const winM = new THREE.MeshStandardMaterial({ color: '#2a3a48', roughness: 0.2, metalness: 0.3, emissive: '#000000' });
  const shutter = std('#2f5a3e');
  for (let fl = 0; fl < Math.floor(h / 2.8); fl++)
    for (let i = 0; i < Math.floor(w / 1.6); i++) {
      const x = -w / 2 + 0.9 + i * 1.6;
      const y = 1.5 + fl * 2.8;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.2), winM);
      win.position.set(x, y, d / 2 + 0.01);
      const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.25), shutter);
      sl.position.set(x - 0.52, y, d / 2 + 0.01);
      const sr = sl.clone();
      sr.position.x = x + 0.52;
      g.add(win, sl, sr);
    }
  g.userData.win = winM;
  return g;
}

export class Seaside {
  group = new THREE.Group();
  private water: THREE.MeshStandardMaterial;
  private waveMap: THREE.Texture;
  private shore: THREE.MeshBasicMaterial;
  private shoreDay: THREE.Texture;
  private shoreNight: THREE.Texture | null = null;
  private ferry: THREE.Group;
  private boats: THREE.Group[] = [];
  private gulls: THREE.Mesh[] = [];
  private bridgeLights: THREE.MeshBasicMaterial;
  private yaliWins: THREE.MeshStandardMaterial[] = [];
  private ferryLights: THREE.MeshBasicMaterial;
  private t = 0;

  /** z1 = Ende des Gartens, cafeHalfW = halbe Breite des Kahvehane, facadeZ = Vorderwand */
  constructor(private z1: number, cafeHalfW: number, facadeZ: number, low = false, readonly garden = false) {
    const G = this.group;
    // ---------- Boden hinter/neben dem Kahvehane + Promenade
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), std('#bfb5a2', 1));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.04, z1 - 60);
    G.add(ground);
    const promZ0 = z1,
      promZ1 = z1 + 3.6;
    const prom = new THREE.Mesh(
      new THREE.PlaneGeometry(200, promZ1 - promZ0),
      new THREE.MeshStandardMaterial({
        roughness: 0.95,
        map: (() => {
          const t = canvasTex(256, 64, (g) => {
            g.fillStyle = '#d6ccb8';
            g.fillRect(0, 0, 256, 64);
            g.strokeStyle = 'rgba(90,80,64,0.35)';
            for (let x = 0; x <= 256; x += 32) {
              g.beginPath();
              g.moveTo(x, 0);
              g.lineTo(x, 64);
              g.stroke();
            }
            g.beginPath();
            g.moveTo(0, 32);
            g.lineTo(256, 32);
            g.stroke();
          });
          t.wrapS = t.wrapT = THREE.RepeatWrapping;
          t.repeat.set(60, 1);
          return t;
        })(),
      }),
    );
    prom.rotation.x = -Math.PI / 2;
    prom.position.set(0, 0.01, (promZ0 + promZ1) / 2);
    prom.receiveShadow = true;
    G.add(prom);
    // Kaimauer
    const quay = new THREE.Mesh(new THREE.BoxGeometry(200, 1.0, 0.4), std('#a89c86', 1));
    quay.position.set(0, -0.48, promZ1 + 0.2);
    G.add(quay);
    // Geländer (schwarzes Gusseisen)
    const iron = new THREE.MeshStandardMaterial({ color: '#1e2226', roughness: 0.5, metalness: 0.5 });
    const railZ = promZ1 - 0.1;
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.045, 1.0, 8), iron, 81);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i <= 80; i++) {
      m4.makeTranslation(-60 + i * 1.5, 0.5, railZ);
      posts.setMatrixAt(i, m4);
    }
    G.add(posts);
    for (const y of [0.98, 0.55]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 120, 8), iron);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(0, y, railZ);
      G.add(rail);
    }
    // Promenaden-Laternen
    for (const x of [-14, -6.5, 6.5, 14]) {
      const lp = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.2, 8), iron);
      post.position.y = 1.6;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff0c8' }));
      head.position.y = 3.3;
      lp.add(post, head);
      lp.position.set(x, 0, railZ - 0.3);
      G.add(lp);
    }
    // Bänke mit Blick aufs Meer
    for (const x of [-10, -3.2, 3.2, 10]) {
      const b = new THREE.Group();
      const wood = std('#8a5a32');
      for (let k = 0; k < 3; k++) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.12), wood);
        s.position.set(0, 0.45, -0.15 + k * 0.15);
        b.add(s);
      }
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 0.05), wood);
      back.position.set(0, 0.68, -0.25);
      back.rotation.x = -0.15;
      b.add(back);
      for (const lx of [-0.7, 0.7]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.4), iron);
        leg.position.set(lx, 0.22, -0.05);
        b.add(leg);
      }
      b.position.set(x, 0, railZ - 1.1);
      b.rotation.y = 0; // Rücken zum Kahvehane, Blick aufs Meer
      G.add(b);
    }

    // ---------- Meer
    this.waveMap = waveTex();
    this.water = new THREE.MeshStandardMaterial({ color: '#ffffff', map: this.waveMap, roughness: 0.35, metalness: 0, emissive: '#ffffff', emissiveMap: this.waveMap, emissiveIntensity: 0.55 });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 200), this.water);
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(0, -0.7, promZ1 + 100);
    G.add(sea);

    // ---------- gegenüberliegendes Ufer
    this.shoreDay = shoreTex(false);
    this.shore = new THREE.MeshBasicMaterial({ map: this.shoreDay, transparent: true, fog: false });
    // Kulisse muss innerhalb der Himmelskugel (Radius 120) bleiben
    const shore = new THREE.Mesh(new THREE.PlaneGeometry(175, 34), this.shore);
    shore.position.set(0, 17 - 0.7 - 1.2, z1 + 70);
    shore.rotation.y = Math.PI;
    G.add(shore);

    // ---------- Brücke (Hängebrücke)
    const steel = std('#a7adb4', 0.6);
    const bridge = new THREE.Group();
    const deckY = 9;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(260, 0.8, 3), steel);
    deck.position.y = deckY;
    bridge.add(deck);
    const towerX = 55;
    for (const tx of [-towerX, towerX]) {
      for (const dz of [-1.3, 1.3]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 30, 0.9), steel);
        leg.position.set(tx, 15 - 0.7, dz);
        bridge.add(leg);
      }
      for (const yy of [deckY + 2, 27]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 3.4), steel);
        beam.position.set(tx, yy, 0);
        bridge.add(beam);
      }
    }
    const cable = (x0: number, x1: number, y0: number, y1: number, sag: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag, 0));
      }
      return pts;
    };
    const hangers: number[] = [];
    for (const dz of [-1.3, 1.3]) {
      const spans: [number, number, number, number, number][] = [
        [-130, -towerX, deckY + 1, 29, 3],
        [-towerX, towerX, 29, 29, 18],
        [towerX, 130, 29, deckY + 1, 3],
      ];
      for (const sp of spans) {
        const pts = cable(...sp);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.18, 5), steel);
        tube.position.z = dz;
        bridge.add(tube);
        for (const p of pts) if (p.y > deckY + 1.2) hangers.push(p.x, p.y, dz, p.x, deckY + 0.4, dz);
      }
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(hangers, 3));
    bridge.add(new THREE.LineSegments(hg, new THREE.LineBasicMaterial({ color: '#8f959c' })));
    // Lichter am Deck (nachts bunt)
    this.bridgeLights = new THREE.MeshBasicMaterial({ color: '#555' });
    const bl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.35, 6, 4), this.bridgeLights, 52);
    for (let i = 0; i < 52; i++) {
      m4.makeTranslation(-128 + i * 5, deckY - 0.5, 1.6);
      bl.setMatrixAt(i, m4);
    }
    bridge.add(bl);
    bridge.position.set(-12, -0.7, z1 + 60);
    bridge.scale.setScalar(0.68);
    bridge.rotation.y = 0.12;
    G.add(bridge);

    // ---------- Fähre (Vapur)
    this.ferryLights = new THREE.MeshBasicMaterial({ color: '#f4f1ea' });
    this.ferry = this.makeFerry();
    this.ferry.position.set(-60, -0.7, z1 + 34);
    G.add(this.ferry);
    // Fischerboote nah am Ufer
    for (const [x, z, c] of [
      [-8, 7, '#2f6fb0'],
      [11, 9.5, '#c8402a'],
      ...(low ? [] : ([[-22, 13, '#2f8a5a']] as [number, number, string][])),
    ] as [number, number, string][]) {
      const b = this.makeBoat(c);
      b.position.set(x, -0.7, z1 + 3.6 + z);
      b.rotation.y = Math.random() * Math.PI;
      b.userData.ph = Math.random() * 6;
      G.add(b);
      this.boats.push(b);
    }
    // ---------- Möwen
    const gullMat = new THREE.MeshBasicMaterial({ color: '#f6f6f2', side: THREE.DoubleSide });
    for (let i = 0; i < (low ? 3 : 6); i++) {
      const sh = new THREE.Shape();
      sh.moveTo(-0.45, 0.05);
      sh.quadraticCurveTo(-0.22, 0.2, 0, 0);
      sh.quadraticCurveTo(0.22, 0.2, 0.45, 0.05);
      sh.lineTo(0, 0.05);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), gullMat);
      m.userData = { r: 6 + Math.random() * 10, cx: -10 + Math.random() * 20, cz: z1 + 10 + Math.random() * 12, y: 5 + Math.random() * 5, ph: Math.random() * 6, sp: 0.15 + Math.random() * 0.15 };
      G.add(m);
      this.gulls.push(m);
    }

    // ---------- Yalı-Häuser neben dem Kahvehane
    const cols = ['#f2efe6', '#e9d8bf', '#dfe6e2', '#f0d9c8'];
    if (!garden) [-1, 1].forEach((side) => {
      for (let i = 0; i < 2; i++) {
        const w = 7 + i * 1.5,
          h = 6 + ((i + (side > 0 ? 1 : 0)) % 2) * 2.8;
        const y = yali(w, h, 8, cols[(i + (side > 0 ? 2 : 0)) % 4]);
        y.position.set(side * (cafeHalfW + 2.5 + w / 2 + i * 9.5), 0, facadeZ - 4);
        G.add(y);
        this.yaliWins.push(y.userData.win);
      }
    });
  }

  private makeFerry() {
    const g = new THREE.Group();
    const white = std('#f4f1ea', 0.6);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(16, 1.6, 4), white);
    hull.position.y = 0.8;
    const bottom = new THREE.Mesh(new THREE.BoxGeometry(16.1, 0.7, 4.05), std('#1a2a4a'));
    bottom.position.y = 0.2;
    const deck1 = new THREE.Mesh(new THREE.BoxGeometry(12, 1.4, 3.6), white);
    deck1.position.y = 2.3;
    const deck2 = new THREE.Mesh(new THREE.BoxGeometry(7, 1.1, 3.2), white);
    deck2.position.y = 3.55;
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(12.05, 0.5, 3.65), this.ferryLights);
    winBand.position.y = 2.4;
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.8, 12), std('#d8a03a'));
    stack.position.set(0.5, 4.9, 0);
    const stackTop = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.35, 12), std('#111'));
    stackTop.position.set(0.5, 5.9, 0);
    g.add(hull, bottom, deck1, deck2, winBand, stack, stackTop);
    return g;
  }

  private makeBoat(color: string) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 1.2), std(color, 0.7));
    hull.position.y = 0.3;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.12, 1.25), std('#f4f1ea'));
    rim.position.y = 0.62;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.1, 4), std(color, 0.7));
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.scale.set(1, 1, 0.55);
    bow.position.set(2.1, 0.32, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.8), std('#f4f1ea'));
    cabin.position.set(-0.6, 0.95, 0);
    g.add(hull, rim, bow, cabin);
    return g;
  }

  setMode(mode: Mode) {
    const night = mode === 'night';
    const eve = mode === 'evening';
    this.water.color.set(night ? '#3a4a66' : eve ? '#e0c8c0' : '#ffffff');
    this.water.emissiveIntensity = night ? 0.18 : eve ? 0.45 : 0.55;
    this.water.emissive.set(eve ? '#ffd0c0' : '#ffffff');
    if (night && !this.shoreNight) this.shoreNight = shoreTex(true);
    this.shore.map = night ? this.shoreNight : this.shoreDay;
    this.shore.color.set(eve ? '#e8c8b0' : '#ffffff');
    this.shore.needsUpdate = true;
    this.bridgeLights.color.set(night || eve ? '#9fd8ff' : '#7a7f86');
    this.ferryLights.color.set(night || eve ? '#ffe2a0' : '#2a3a48');
    for (const w of this.yaliWins) w.emissive.set(night || eve ? '#6a4a20' : '#000000');
  }

  update(dt: number) {
    this.t += dt;
    const t = this.t;
    this.waveMap.offset.x += dt * 0.004;
    this.waveMap.offset.y += dt * 0.006;
    // Fähre pendelt zwischen Europa und Asien… hier: fährt quer vorbei
    this.ferry.position.x += dt * 3.2;
    if (this.ferry.position.x > 90) this.ferry.position.x = -90;
    this.ferry.position.y = -0.7 + Math.sin(t * 0.8) * 0.05;
    for (const b of this.boats) {
      b.position.y = -0.7 + Math.sin(t * 1.3 + b.userData.ph) * 0.06;
      b.rotation.z = Math.sin(t * 1.1 + b.userData.ph) * 0.04;
    }
    for (const g of this.gulls) {
      const u = g.userData;
      const a = t * u.sp + u.ph;
      g.position.set(u.cx + Math.cos(a) * u.r, u.y + Math.sin(t * 0.7 + u.ph) * 0.4, u.cz + Math.sin(a) * u.r * 0.5);
      g.rotation.y = -a;
      g.scale.y = 0.6 + Math.abs(Math.sin(t * 5 + u.ph)) * 0.7;
    }
  }
}
