// Tisch-Regeln (Hausregeln). Alles, was der Tischbesitzer einstellen kann.

import type { Color } from './tiles.ts';

export type Mode = 'standard' | 'okey101' | 'perisan' | 'pisti' | 'batak' | 'tavla';

export interface TableRules {
  mode: Mode;
  /** Standard: renkli (doppelte Abzüge) */
  colorful: boolean;
  /** Standard: Startpunkte pro Team */
  startPoints: number;
  /** 101 / Perişan: Anzahl Hände */
  handCount: number;
  /** Perişan: Multiplikator pro Gösterge-Farbe */
  colorMultipliers: Record<Color, number>;
  /** 101: Mindestsumme zum Açmak */
  openThreshold: number;
  /** 101: Anzahl Paare zum Açmak mit Çift */
  pairOpenCount: number;
  /** 101: Strafen verdoppeln sich bei Okey-/Çift-Ende (katlamalı) */
  doubling101: boolean;
  /** Çift: Gösterge-Kopie auf der Hand zählt als Partner für jeden Stein */
  indicatorPairsAnything: boolean;
  stealing: { enabled: boolean; maxPerHand: number };
  /** Schwer-Modus: kein Auto-Sortieren, keine Hinweise (nur Client) */
  hardMode: boolean;
  /** Zug-Timer in Sekunden, null = aus (nur Client/Server-Timer) */
  turnTimerSec: number | null;
  /** Spielgeld-Einsatz pro Spieler (0 = normaler Tisch ohne Geld) – nur Okey */
  stake: number;
  /** Okey: Anzahl Spieler (2 = 1 gegen 1, 3, 4) */
  okeyPlayers: 2 | 3 | 4;
  /** Okey zu viert: eşli (Teams gegenüber) oder alle gegen alle */
  okeyTeams: boolean;
  /** Bots dürfen leere Plätze füllen */
  allowBots: boolean;
  /** Pişti: 2 oder 4 Spieler, Zielpunkte, Bluff (Kapalı Pişti) */
  pistiPlayers: 2 | 4;
  pistiTarget: number;
  pistiBluff: boolean;
  /** Pişti mit der letzten Karte der Runde zählt (Standard: ja) */
  pistiLastCounts: boolean;
  /** Batak-Variante */
  /** Tavla: Punkte bis zum Sieg, Mars zählt doppelt */
  tavlaTarget: number;
  tavlaMars: boolean;
  batakMode: 'ihaleli' | 'esli' | 'gommeli';
  batakTarget: number;
  /** 0 = nach Punkten, sonst Anzahl Hände */
  batakHands: number;
  batakMinBid: number;
  batakMustTrump: boolean;
  batakTrumpBreak: boolean;
  /** so viele Stiche über dem Gebot = auch batık (0 = aus) */
  batakOverLimit: number;
  batakZeroBatar: boolean;
  /** Überbieten nach Pas erlaubt */
  batakRebid: boolean;
}

export function defaultRules(mode: Mode): TableRules {
  return {
    mode,
    colorful: false,
    startPoints: 20,
    handCount: mode === 'okey101' ? 9 : 11,
    colorMultipliers: { red: 7, black: 8, yellow: 9, blue: 10 },
    openThreshold: 101,
    pairOpenCount: 5,
    doubling101: true,
    indicatorPairsAnything: true,
    stealing: { enabled: false, maxPerHand: 1 },
    hardMode: false,
    turnTimerSec: null,
    stake: 0,
    okeyPlayers: 4,
    okeyTeams: true,
    allowBots: true,
    pistiPlayers: 4,
    pistiTarget: 151,
    pistiBluff: false,
    pistiLastCounts: true,
    tavlaTarget: 5,
    tavlaMars: true,
    batakMode: 'ihaleli',
    batakTarget: 51,
    batakHands: 0,
    batakMinBid: 5,
    batakMustTrump: true,
    batakTrumpBreak: false,
    batakRebid: false,
    batakOverLimit: 0,
    batakZeroBatar: true,
  };
}

/** Okey: welche Plätze spielen mit (2 Spieler sitzen sich gegenüber) */
export function okeySeats(rules: Pick<TableRules, 'okeyPlayers'>): number[] {
  const n = rules.okeyPlayers ?? 4;
  return n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];
}
/** Okey: wird in Teams gespielt? (nur zu viert möglich) */
export function okeyIsTeams(rules: Pick<TableRules, 'okeyPlayers' | 'okeyTeams'>): boolean {
  return (rules.okeyPlayers ?? 4) === 4 && rules.okeyTeams !== false;
}

/** erlaubte Einsätze an Geld-Tischen */
export const STAKES = [1000, 5000, 10000, 20000, 50000, 100000] as const;
