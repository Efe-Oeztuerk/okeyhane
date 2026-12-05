// Aussehen der Okey-Steine (Canvas-Texturen für 3D und HTML-Elemente für die Istaka)

import * as THREE from 'three';
import type { Tile } from '@okeyhane/engine';

export const TILE_COLORS: Record<string, string> = {
  red: '#c62828',
  black: '#1e1e1e',
  yellow: '#d58a00',
  blue: '#1756a9',
};

const cache = new Map<string, THREE.Texture>();

/** kräftigere Farben + dunkler Rand nur für die 3D-Steine auf dem Tisch */
// klar unterscheidbar, auch klein und von weitem: Rot, Schwarz, Gelb-Orange, Blau
const TABLE_INK: Record<string, [string, string]> = {
  red: ['#e8141b', '#4a0000'],
  black: ['#0b0b0b', '#000000'],
  yellow: ['#ffa400', '#6b3c00'],
  blue: ['#0a5cff', '#001a4d'],
};

function drawFace(g: CanvasRenderingContext2D, w: number, h: number, tile: Tile | null) {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#fffdf6');
  grad.addColorStop(1, '#f1e7cf');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#c9b48a';
  g.lineWidth = w * 0.04;
  g.strokeRect(w * 0.02, w * 0.02, w - w * 0.04, h - w * 0.04);
  if (!tile) return;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if (tile.fake) {
    g.fillStyle = '#1f8a3a';
    g.font = `bold ${h * 0.55}px Georgia, serif`;
    g.fillText('★', w / 2, h * 0.48);
    return;
  }
  const [col, dark] = TABLE_INK[tile.color!];
  // große, fette Zahl mit dunklem Rand → auch klein auf dem Tisch gut lesbar
  // sehr große, fette Zahl (breiter bei 10–13), dunkler Rand
  const two = tile.value >= 10;
  g.font = `900 ${h * (two ? 0.5 : 0.6)}px Arial Black, Arial, sans-serif`;
  g.lineJoin = 'round';
  g.lineWidth = w * 0.06;
  g.strokeStyle = dark;
  g.save();
  if (two) {
    g.translate(w / 2, h * 0.4);
    g.scale(0.82, 1);
    g.translate(-w / 2, -h * 0.4);
  }
  g.strokeText(String(tile.value), w / 2, h * 0.4);
  g.fillStyle = col;
  g.fillText(String(tile.value), w / 2, h * 0.4);
  g.restore();
  // breiter Farbbalken unten → Farbe auch von weitem auf einen Blick
  g.fillStyle = col;
  g.beginPath();
  g.roundRect(w * 0.12, h * 0.74, w * 0.76, h * 0.15, h * 0.05);
  g.fill();
}

export function tileTexture(tile: Tile | null): THREE.Texture {
  const key = tile ? (tile.fake ? 'fake' : `${tile.color}-${tile.value}`) : 'blank';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 448;
  drawFace(c.getContext('2d')!, c.width, c.height, tile);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  cache.set(key, tex);
  return tex;
}

// Leistung: 3 statt 6 Zeichenaufrufe pro Stein (alle 4 Seiten zusammen), verdeckte Steine nur 1
const tileGeo = new THREE.BoxGeometry(0.036, 0.05, 0.012);
tileGeo.clearGroups();
tileGeo.addGroup(0, 24, 0);
tileGeo.addGroup(24, 6, 1);
tileGeo.addGroup(30, 6, 2);
const tileGeoDown = new THREE.BoxGeometry(0.036, 0.05, 0.012);
const sideMat = new THREE.MeshStandardMaterial({ color: '#efe3c8', roughness: 0.5 });
const backMat = new THREE.MeshStandardMaterial({ color: '#e6d8b8', roughness: 0.5 });

// gekaufte Stein-Sets: Seiten und Rückseite in anderem Material (Vorderseite bleibt gut lesbar)
let marbleTex: THREE.Texture | null = null;
function marble() {
  if (marbleTex) return marbleTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f1efea';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 9; i++) {
    g.strokeStyle = `rgba(120,120,130,${0.15 + Math.random() * 0.25})`;
    g.lineWidth = 0.6 + Math.random() * 1.6;
    g.beginPath();
    let x = Math.random() * 128,
      y = 0;
    g.moveTo(x, y);
    while (y < 128) {
      x += (Math.random() - 0.5) * 18;
      y += 6 + Math.random() * 10;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  marbleTex = new THREE.CanvasTexture(c);
  marbleTex.colorSpace = THREE.SRGBColorSpace;
  return marbleTex;
}
const skinMats = new Map<string, { side: THREE.Material; back: THREE.Material }>();
export function tileSkinMats(skin?: string | null): { side: THREE.Material; back: THREE.Material } {
  if (!skin) return { side: sideMat, back: backMat };
  let m = skinMats.get(skin);
  if (m) return m;
  const mk = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  if (skin === 'tiles_ebony') m = { side: mk({ color: '#3a2416', roughness: 0.35 }), back: mk({ color: '#2a1a10', roughness: 0.3 }) };
  else if (skin === 'tiles_marble') m = { side: mk({ map: marble(), roughness: 0.25 }), back: mk({ map: marble(), roughness: 0.2 }) };
  else if (skin === 'tiles_gold') m = { side: mk({ color: '#e0b04a', metalness: 0.55, roughness: 0.3, emissive: '#5a3a00', emissiveIntensity: 0.35 }), back: mk({ color: '#d6a43c', metalness: 0.55, roughness: 0.28, emissive: '#5a3a00', emissiveIntensity: 0.35 }) };
  else if (skin === 'tiles_ruby') m = { side: mk({ color: '#a3122e', roughness: 0.22, emissive: '#3a0010', emissiveIntensity: 0.4 }), back: mk({ color: '#8c0f27', roughness: 0.2, emissive: '#3a0010', emissiveIntensity: 0.4 }) };
  else m = { side: sideMat, back: backMat };
  skinMats.set(skin, m);
  return m;
}

/** Ein Stein als 3D-Objekt. Vorderseite +Z. */
export function tileMesh(tile: Tile | null, faceUp = true, skin?: string | null): THREE.Mesh {
  const sk = tileSkinMats(skin);
  // Gesicht leuchtet leicht selbst → im dunklen Café nicht matschig, Farben bleiben kräftig
  if (!faceUp) {
    const d = new THREE.Mesh(tileGeoDown, sk.back);
    d.castShadow = true;
    d.userData.tile = tile;
    return d;
  }
  const map = tileTexture(tile);
  const faceMat = new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.45 });
  const m = new THREE.Mesh(tileGeo, [sk.side, faceMat, sk.back]);
  m.castShadow = true;
  m.userData.tile = tile;
  return m;
}

/** Stein als HTML-Element für die eigene Istaka */
export function tileElement(tile: Tile, okey?: { color: string; value: number }): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'tile';
  el.dataset.id = String(tile.id);
  if (tile.fake) {
    el.innerHTML = `<span class="num fake">★</span>`;
  } else {
    el.innerHTML = `<span class="num" style="color:${TILE_COLORS[tile.color!]}">${tile.value}</span><span class="heart" style="color:${TILE_COLORS[tile.color!]}">♥</span>`;
    if (okey && tile.color === okey.color && tile.value === okey.value) el.classList.add('okey');
  }
  return el;
}
