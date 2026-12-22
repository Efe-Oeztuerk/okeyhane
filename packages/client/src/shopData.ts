// Spielgeld-Shop: Namen, Beschreibungen und Vorschau der Artikel (Preise kommen vom Server)

import { getLang } from './i18n.ts';

export type ShopKind = 'room' | 'tiles' | 'felt' | 'tavla' | 'fx' | 'title' | 'frame';

export const SHOP_KINDS: { kind: ShopKind; icon: string; de: string; tr: string }[] = [
  { kind: 'room', icon: '🏛️', de: 'Kahvehane', tr: 'Kahvehane' },
  { kind: 'tiles', icon: '🀄', de: 'Steine', tr: 'Taşlar' },
  { kind: 'felt', icon: '🟩', de: 'Tisch', tr: 'Masa' },
  { kind: 'tavla', icon: '🎲', de: 'Tavla', tr: 'Tavla' },
  { kind: 'fx', icon: '💥', de: 'Effekte', tr: 'Efektler' },
  { kind: 'title', icon: '🏷️', de: 'Titel', tr: 'Ünvan' },
  { kind: 'frame', icon: '🖼️', de: 'Rahmen', tr: 'Çerçeve' },
];

interface Meta {
  tr: string;
  de: string;
  dTr: string;
  dDe: string;
  /** Vorschau: Farbe(n) */
  swatch?: string;
}

export const SHOP_META: Record<string, Meta> = {
  room_bahce: {
    tr: 'Mangallı Bahçe',
    de: 'Bahçe mit Mangal',
    dTr: 'Deniz manzaralı villa bahçesi: kameriye, asma çardak, havuz, tuğla mangal, zeytin ağacı, ışık zincirleri. Sadece burada: mangaldan Adana kebap.',
    dDe: 'Villengarten mit Meerblick: Kameriye, Weinlaube, Pool, gemauerter Mangal, Olivenbaum, Lichterketten. Nur hier: Adana-Kebap vom Mangal.',
    swatch: 'linear-gradient(135deg,#5f8a3a,#c8a46a 55%,#ff7a2a)',
  },
  room_eski: {
    tr: 'Eski Kahvehane',
    de: 'Eski Kahvehane (Alt)',
    dTr: 'Soba, eski radyo, kara tahta menü, sepya fotoğraflar, aşınmış tahta zemin.',
    dDe: 'Kohleofen, Röhrenradio, Kreidetafel-Menü, Sepia-Fotos, abgelaufene Dielen.',
    swatch: 'linear-gradient(135deg,#5a3a1e,#d8c191 55%,#7a4a22)',
  },
  room_gece: {
    tr: 'Gece Kahvehanesi',
    de: 'Gece Kahvehanesi (Nacht)',
    dTr: 'Hep gece: mozaik lambalar, kadife duvarlar, camda yağmur, ara sıra şimşek.',
    dDe: 'Immer Nacht: Mosaiklampen, Samtwände, Regen am Fenster, ab und zu Blitze.',
    swatch: 'linear-gradient(135deg,#1e1412,#7a1e2a 50%,#ff9f4a)',
  },
  room_modern: {
    tr: 'Modern Kahvehane',
    de: 'Modernes Kahvehane',
    dTr: 'Beton duvar, ahşap lamel, balıksırtı parke, LED, neon tabela, dev ekran.',
    dDe: 'Betonwand, Holzlamellen, Fischgrätparkett, LED, Neonschrift, Riesenbildschirm.',
    swatch: 'linear-gradient(135deg,#151515,#8d8a86 50%,#ff3ab8)',
  },
  room_toraman: {
    tr: 'Toraman · Belediye altı',
    de: 'Toraman · Belediye altı (Dorfhalle)',
    dTr: 'Anadolu köyü: belediye binasının altındaki salonda oyna, dışarıda tüm köyü gez – cami, kiremit çatılı evler, taş sokaklar.',
    dDe: 'Anatolisches Dorf: Spiel in der Halle unter dem Rathaus, draußen das ganze Dorf zum Erkunden – Moschee, Ziegeldächer, Steingassen.',
    swatch: 'linear-gradient(135deg,#8d9363,#c9704f 55%,#d9d0bf)',
  },
  room_bogaz: {
    tr: 'Boğaz Kahvehanesi',
    de: 'Boğaz-Kahvehane (Bosporus)',
    dTr: 'Boğaz manzaralı büyük camlar, köprü, vapur, martılar, İznik çinileri.',
    dDe: 'Panoramafenster zum Bosporus mit Brücke, Fähre, Möwen und İznik-Fliesen.',
    swatch: 'linear-gradient(135deg,#6fb4e8,#f4f1ea 50%,#1f4f9a)',
  },
  room_deluxe: {
    tr: 'VIP Okey Salonu',
    de: 'VIP-Okey-Salon',
    dTr: 'Koyu ceviz lambri, mermer zemin, deri sandalyeler, avize, akvaryum, dev ekran ve dolaylı sıcak ışık.',
    dDe: 'Dunkle Nussbaum-Täfelung, Marmorboden, Lederstühle, Kronleuchter, Aquarium, Riesenbildschirm und warmes indirektes Licht.',
    swatch: 'linear-gradient(135deg,#173328,#c99a3e 55%,#173328)',
  },
  tiles_ebony: { tr: 'Abanoz Taşlar', de: 'Ebenholz-Steine', dTr: 'Koyu ahşap kenarlar', dDe: 'Dunkle Holzkanten', swatch: 'linear-gradient(135deg,#3a2416,#1d120a)' },
  tiles_marble: { tr: 'Mermer Taşlar', de: 'Marmor-Steine', dTr: 'Beyaz damarlı mermer', dDe: 'Weißer Marmor mit Adern', swatch: 'linear-gradient(135deg,#f4f2ee,#c9c9cf 45%,#f4f2ee)' },
  tiles_gold: { tr: 'Altın Taşlar', de: 'Gold-Steine', dTr: 'Parlayan altın kenarlar', dDe: 'Glänzende Goldkanten', swatch: 'linear-gradient(135deg,#7a5208,#ffe08a 50%,#a87412)' },
  tiles_ruby: { tr: 'Yakut Taşlar', de: 'Rubin-Steine', dTr: 'Kırmızı yakut', dDe: 'Tiefrotes Rubin', swatch: 'linear-gradient(135deg,#5a0716,#e0314f 50%,#8c0f27)' },
  felt_blue: { tr: 'Mavi Çuha', de: 'Blauer Filz', dTr: 'Masanın rengi (masa sahibi)', dDe: 'Tischfarbe (Tischbesitzer)', swatch: '#1d3f6e' },
  felt_red: { tr: 'Bordo Çuha', de: 'Bordeaux-Filz', dTr: 'Masanın rengi (masa sahibi)', dDe: 'Tischfarbe (Tischbesitzer)', swatch: '#6b1a24' },
  felt_purple: { tr: 'Mor Çuha', de: 'Lila Filz', dTr: 'Masanın rengi (masa sahibi)', dDe: 'Tischfarbe (Tischbesitzer)', swatch: '#46205e' },
  felt_black: { tr: 'Siyah VIP Çuha', de: 'Schwarzer VIP-Filz', dTr: 'Masanın rengi (masa sahibi)', dDe: 'Tischfarbe (Tischbesitzer)', swatch: '#141414' },
  tavla_walnut: { tr: 'Ceviz Tavla', de: 'Nussbaum-Tavla', dTr: 'Koyu ceviz tavla masası', dDe: 'Dunkler Nussbaum-Tavlatisch', swatch: '#5b3a22' },
  tavla_marble: { tr: 'Mermer Tavla', de: 'Marmor-Tavla', dTr: 'Beyaz mermer tavla masası', dDe: 'Weißer Marmor-Tavlatisch', swatch: 'linear-gradient(135deg,#f4f2ee,#c9c9cf 45%,#f4f2ee)' },
  fx_slam: { tr: 'Masaya Vur', de: 'Tisch-Knall', dTr: 'Bitirince masaya iki kere vurursun, masa sallanır', dDe: 'Beim Fertigwerfen zweimal auf den Tisch hauen, alles wackelt', swatch: '#d9c7a4' },
  fx_sparks: { tr: 'Kıvılcım', de: 'Funken', dTr: 'Bitirince kıvılcımlar uçar', dDe: 'Beim Fertigwerfen fliegen Funken', swatch: '#ffd35a' },
  fx_fire: { tr: 'Ateş', de: 'Feuer', dTr: 'Bitirince masadan alev yükselir', dDe: 'Beim Fertigwerfen steigen Flammen auf', swatch: '#ff6a1f' },
  fx_gold: { tr: 'Altın Yağmuru', de: 'Goldregen', dTr: 'Bitirince masaya altın yağar', dDe: 'Beim Fertigwerfen regnet es Gold', swatch: '#f2c14e' },
  lvl_cirak: { tr: 'Çırak', de: 'Çırak (Lehrling)', dTr: 'Seviye 3’te bedava', dDe: 'Ab Level 3 gratis' },
  lvl_usta: { tr: 'Usta', de: 'Usta (Meister)', dTr: 'Seviye 10’da bedava', dDe: 'Ab Level 10 gratis' },
  lvl_efsane: { tr: 'Efsane', de: 'Efsane (Legende)', dTr: 'Seviye 25’te bedava', dDe: 'Ab Level 25 gratis' },
  title_abi: { tr: 'Abi', de: 'Abi', dTr: 'Herkesin abisi', dDe: 'Der große Bruder von allen' },
  title_sultan: { tr: 'Sultan', de: 'Sultan', dTr: 'Masanın sultanı', dDe: 'Der Sultan am Tisch' },
  title_aga: { tr: 'Kahvehane Ağası', de: 'Kahvehane Ağası', dTr: 'Kahvehanenin sahibi gibi', dDe: 'Als ob dir das Café gehört' },
  title_kral: { tr: 'Okey Kralı', de: 'Okey Kralı (König)', dTr: 'Okeyin kralı', dDe: 'Der König des Okey' },
  frame_bronze: { tr: 'Bronz Çerçeve', de: 'Bronze-Rahmen', dTr: 'İsminin etrafında', dDe: 'Um deinen Namen', swatch: 'linear-gradient(90deg,#8a5326,#d08a4f,#8a5326)' },
  frame_silver: { tr: 'Gümüş Çerçeve', de: 'Silber-Rahmen', dTr: 'İsminin etrafında', dDe: 'Um deinen Namen', swatch: 'linear-gradient(90deg,#8d959c,#eef2f5,#8d959c)' },
  frame_gold: { tr: 'Altın Çerçeve', de: 'Gold-Rahmen', dTr: 'İsminin etrafında', dDe: 'Um deinen Namen', swatch: 'linear-gradient(90deg,#a87412,#ffe08a,#a87412)' },
  frame_fire: { tr: 'Ateş Çerçeve', de: 'Feuer-Rahmen', dTr: 'İsminin etrafında', dDe: 'Um deinen Namen', swatch: 'linear-gradient(90deg,#ff3d00,#ffd23a,#ff3d00)' },
  frame_diamond: { tr: 'Elmas Çerçeve', de: 'Diamant-Rahmen', dTr: 'İsminin etrafında', dDe: 'Um deinen Namen', swatch: 'linear-gradient(90deg,#39c6ff,#e8fbff,#39c6ff)' },
};

export const itemName = (id: string) => (getLang() === 'de' ? SHOP_META[id]?.de : SHOP_META[id]?.tr) ?? id;
export const itemDesc = (id: string) => (getLang() === 'de' ? SHOP_META[id]?.dDe : SHOP_META[id]?.dTr) ?? '';
/** Titel wie er am Namen steht */
export const titleText = (id?: string | null) => (id ? (SHOP_META[id]?.tr ?? '') : '');

/** Aussehen am Namensschild (3D) */
export function nameLook(look: any): { level?: number; frame?: string | null; titleText?: string } | null {
  if (!look) return null;
  return { level: look.level, frame: look.frame ?? null, titleText: titleText(look.title) || undefined };
}

export const coins = (n: number) => Math.round(n).toLocaleString('de-DE');
