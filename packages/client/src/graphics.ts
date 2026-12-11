// Adaptive Grafik: Stufe aus Einstellung oder automatisch (Gerät + gemessene FPS).
//   ultra  – starker PC (dedizierte GPU): weiche Schatten 2048, bis 2× Auflösung
//   high   – PC/Laptop/Apple M: Schatten 1024, bis 1.5×
//   medium – integrierte Grafik, iPad: keine Schatten, 1.25×, weniger Umgebung
//   low    – Handy: 1×, stark reduziert
//   eco    – sehr schwach / heißes Handy: 0.85×, 30 fps, minimal

import { settings, isTouch } from './settings.ts';

export type Tier = 'ultra' | 'high' | 'medium' | 'low' | 'eco';
export const TIER_ORDER: Tier[] = ['ultra', 'high', 'medium', 'low', 'eco'];

/** GPU-Name, soweit der Browser ihn verrät */
export function gpuName(): string {
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return 'none';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return String(name || '');
  } catch {
    return '';
  }
}

/** Stufe nur aus den Geräteangaben (ohne Messung) */
export function detectTier(): Tier {
  const g = gpuName().toLowerCase();
  const mem = (navigator as any).deviceMemory as number | undefined;
  const cores = navigator.hardwareConcurrency || 4;
  if (!g || g === 'none' || /swiftshader|llvmpipe|software|microsoft basic/.test(g)) return 'low';
  if (isTouch) {
    const minSide = Math.min(screen.width, screen.height);
    const tablet = minSide >= 700;
    if ((mem && mem <= 2) || cores <= 2) return 'eco';
    // iPad / große Tablets mit starkem Chip: mittel; Handys: niedrig
    if (tablet && (/apple/.test(g) || (mem ?? 4) >= 4)) return 'medium';
    return 'low';
  }
  if ((mem && mem <= 4) || cores <= 2) return 'medium';
  // dedizierte Grafik
  if (/rtx|gtx [1-9]|geforce [1-9]|radeon rx|radeon pro|arc a[3-9]/.test(g)) return 'ultra';
  // Apple-Chips: Pro/Max/Ultra → ultra, sonst high
  if (/apple m[1-9] (pro|max|ultra)/.test(g)) return 'ultra';
  if (/apple/.test(g)) return 'high';
  // integrierte AMD-Grafik mit Modellnummer („Radeon 780M Graphics“): starke Chips hoch, übrige mittel
  const amd = g.match(/radeon(?:\(tm\))? (\d{3})m/);
  if (amd) return /^(68|78|88|89)/.test(amd[1]) ? 'high' : 'medium';
  // integrierte Grafik (Intel, AMD Vega/"Radeon Graphics", Mali/Adreno auf Chromebooks): höchstens mittel
  if (/intel|uhd|iris|hd graphics|radeon\(tm\) graphics|radeon graphics|vega|mali|adreno|powervr/.test(g)) return 'medium';
  return 'high';
}

const AUTO_KEY = 'gfxAutoTier';
/** automatisch ermittelte Stufe (nach FPS-Absenkung gespeichert) */
function autoTier(): Tier {
  const saved = localStorage.getItem(AUTO_KEY) as Tier | null;
  const det = detectTier();
  // gespeicherte Absenkung gilt, nie höher als die Geräte-Erkennung
  if (saved && TIER_ORDER.includes(saved) && TIER_ORDER.indexOf(saved) > TIER_ORDER.indexOf(det)) return saved;
  return det;
}

export const AUTO = settings.quality === 'auto';
export const tier: Tier = AUTO ? autoTier() : (settings.quality as Tier);
export const GFX = {
  tier,
  ultra: tier === 'ultra',
  /** volle Ausstattung (Schatten, Gäste als echte Figuren, Ahmet als Avaturn …) */
  high: tier === 'ultra' || tier === 'high',
  /** vereinfachte Welt (früher „low“): mittel, niedrig, spar */
  low: tier === 'medium' || tier === 'low' || tier === 'eco',
  eco: tier === 'eco',
  medium: tier === 'medium',
  /** maximale Renderauflösung (Faktor auf CSS-Pixel) */
  prCap: { ultra: 2, high: 1.5, medium: 1.25, low: 1, eco: 0.85 }[tier],
  shadowSize: tier === 'ultra' ? 2048 : 1024,
  antialias: tier !== 'eco' && tier !== 'low',
  /** Ziel-FPS und Bildrate-Deckel */
  fpsCap: tier === 'eco' ? 30 : 60,
  /** Partikel-Faktor (Rauch, Regen, Funken) */
  particles: { ultra: 1.3, high: 1, medium: 0.7, low: 0.45, eco: 0.25 }[tier],
};

/** Stufe dauerhaft absenken (nur im Automatik-Modus); gilt ab dem nächsten Laden vollständig */
export function lowerAutoTier(): Tier | null {
  if (!AUTO) return null;
  const i = TIER_ORDER.indexOf(tier);
  const cur = localStorage.getItem(AUTO_KEY) as Tier | null;
  const curI = cur ? TIER_ORDER.indexOf(cur) : i;
  const next = TIER_ORDER[Math.min(TIER_ORDER.length - 1, Math.max(i, curI) + 1)];
  localStorage.setItem(AUTO_KEY, next);
  return next;
}
/** Automatik zurücksetzen (z. B. nach Wechsel der Einstellung) */
export function resetAutoTier() {
  localStorage.removeItem(AUTO_KEY);
}

export const TIER_NAMES: Record<Tier, [string, string]> = {
  ultra: ['Ultra', 'Ultra'],
  high: ['Hoch', 'Yüksek'],
  medium: ['Mittel', 'Orta'],
  low: ['Niedrig', 'Düşük'],
  eco: ['🔋 Sparmodus', '🔋 Tasarruf'],
};

/**
 * FPS-Wächter: misst in Fenstern von 4 s. Liegt der Schnitt zweimal hintereinander unter dem Ziel,
 * wird erst die Renderauflösung gesenkt (bis 70 %), dann die Stufe für das nächste Laden.
 * Bei viel Luft steigt die Auflösung langsam wieder.
 */
export class FpsGuard {
  scale = 1;
  private frames = 0;
  private t0 = 0;
  private bad = 0;
  private good = 0;
  private warm = 0;
  /** letzter gemessener Schnitt */
  fps = 0;
  constructor(
    private apply: (scale: number) => void,
    private onLower: (t: Tier) => void,
  ) {}
  /** Bilder pro Sekunde (jede Sekunde neu) für die Anzeige */
  live = 0;
  private lf = 0;
  private lt = 0;
  tick(now: number) {
    this.lf++;
    if (now - this.lt >= 1000) {
      this.live = Math.round((this.lf * 1000) / Math.max(1, now - this.lt));
      this.lf = 0;
      this.lt = now;
    }
    if (document.hidden) {
      this.t0 = 0;
      return;
    }
    if (!this.t0) {
      this.t0 = now;
      this.frames = 0;
      return;
    }
    this.frames++;
    const dt = now - this.t0;
    if (dt < 4000) return;
    this.fps = (this.frames * 1000) / dt;
    this.t0 = now;
    this.frames = 0;
    // die ersten 8 s (Laden, Shader kompilieren) zählen nicht
    if (this.warm < 2) return void this.warm++;
    if (!AUTO) return;
    const target = GFX.fpsCap === 30 ? 26 : 48;
    if (this.fps < target) {
      this.good = 0;
      if (++this.bad >= 2) {
        this.bad = 0;
        if (this.scale > 0.72) {
          this.scale = Math.max(0.7, this.scale * 0.85);
          this.apply(this.scale);
        } else {
          const t = lowerAutoTier();
          if (t) this.onLower(t);
        }
      }
    } else if (this.fps > (GFX.fpsCap === 30 ? 29 : 58) && this.scale < 1) {
      this.bad = 0;
      if (++this.good >= 4) {
        this.good = 0;
        this.scale = Math.min(1, this.scale / 0.9);
        this.apply(this.scale);
      }
    } else {
      this.bad = 0;
      this.good = 0;
    }
  }
}
