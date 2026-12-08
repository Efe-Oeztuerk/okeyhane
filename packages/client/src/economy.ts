// Spielgeld: Kontostand, Level, Shop, Geld-Tische (nur mit Account; normale Tische bleiben ohne Geld)

import { h, toast } from './dom.ts';
import { send, on } from './net.ts';
import { getLang } from './i18n.ts';
import { sfx } from './sound.ts';
import { SHOP_KINDS, SHOP_META, itemName, itemDesc, titleText, coins, type ShopKind } from './shopData.ts';
import { FRAME_COLORS } from './avatar.ts';
import { showPreview, stopPreview } from './preview.ts';
import { account } from './social.ts';

export interface Wallet {
  coins: number;
  xp: number;
  level: number;
  need: number;
  owned: string[];
  equipped: Record<string, string>;
  bonusReady: boolean;
}
interface ShopItem {
  item: string;
  kind: ShopKind;
  price: number;
  minLevel: number;
}

export let wallet: Wallet | null = null;
let shopItems: ShopItem[] = [];
const subs = new Set<() => void>();
export function onWallet(f: () => void) {
  subs.add(f);
  return () => subs.delete(f);
}
const L = (de: string, tr: string) => (getLang() === 'de' ? de : tr);

/** erlaubte Einsätze (wie auf dem Server) */
export const STAKES = [1000, 5000, 10000, 20000, 50000, 100000];

let modalFn: (...c: (HTMLElement | string)[]) => HTMLElement = () => h('div');
export function initEconomy(deps: { modal: (...c: (HTMLElement | string)[]) => HTMLElement }) {
  modalFn = deps.modal;
}

on('wallet', (m) => {
  wallet = m.wallet;
  if (m.delta && m.delta !== 0) {
    const plus = m.delta > 0;
    coinFly(plus ? `+${coins(m.delta)} 🪙` : `−${coins(-m.delta)} 🪙`, plus);
    if (plus) sfx.coin();
  }
  if (m.bonus) toast(L(`🎁 Täglicher Bonus: +${coins(m.delta)} 🪙`, `🎁 Günlük bonus: +${coins(m.delta)} 🪙`), '#2d5a3a');
  if (m.bought) toast(L(`✅ Gekauft: ${itemName(m.bought)}`, `✅ Satın alındı: ${itemName(m.bought)}`), '#2d5a3a');
  for (const u of m.levelUps ?? []) levelUp(u.level, u.reward);
  subs.forEach((f) => f());
});
on('shop', (m) => {
  shopItems = m.items;
  subs.forEach((f) => f());
});
on('potResult', (m) => {
  if (m.draw) toast(L(`🤝 Unentschieden – alle bekommen ihren Einsatz zurück`, `🤝 Berabere – herkes parasını geri aldı`), '#5a3a22');
});
on('loggedOut', () => {
  wallet = null;
  subs.forEach((f) => f());
});

const SHOP_ERR: Record<string, [string, string]> = {
  notEnoughCoins: ['Nicht genug Geld', 'Yeterli paran yok'],
  alreadyOwned: ['Hast du schon', 'Zaten sende var'],
  needLevel: ['Dein Level ist noch zu niedrig', 'Seviyen henüz yetmiyor'],
  levelOnly: ['Gibt es nur über Level', 'Sadece seviye ile açılır'],
  locked: ['Noch nicht freigeschaltet', 'Henüz açılmadı'],
  bonusTaken: ['Bonus heute schon abgeholt – morgen wieder', 'Bonus bugün alındı – yarın tekrar'],
  unknownItem: ['Unbekannter Artikel', 'Bilinmeyen ürün'],
};
/** Fehlermeldung vom Shop? → passenden Text zeigen */
export function shopError(key: string | undefined): boolean {
  const e = key ? SHOP_ERR[key] : null;
  if (!e) return false;
  toast(L(e[0], e[1]), '#7a2a1a');
  return true;
}

function coinFly(text: string, plus: boolean) {
  const el = h('div', { class: 'coinfly ' + (plus ? 'plus' : 'minus') }, text);
  document.body.append(el);
  setTimeout(() => el.remove(), 2200);
}
function levelUp(level: number, reward: number) {
  const el = h(
    'div',
    { class: 'levelup', onclick: () => el.remove() },
    h('div', { class: 'lv-badge' }, String(level)),
    h('b', {}, L(`Level ${level}!`, `Seviye ${level}!`)),
    h('div', {}, `+${coins(reward)} 🪙`),
  );
  document.body.append(el);
  sfx.finish();
  setTimeout(() => el.remove(), 4000);
}

/** kleine Leiste im Hauptmenü: Geld, Level, Bonus, Shop */
export function walletBar(): HTMLElement {
  const box = h('div', { class: 'walletbar' });
  const paint = () => {
    box.innerHTML = '';
    if (!wallet) return;
    const pct = Math.round((100 * wallet.xp) / Math.max(1, wallet.need));
    box.append(
      h('div', { class: 'wb-coins' }, '🪙 ' + coins(wallet.coins)),
      h(
        'div',
        { class: 'wb-level', title: `${wallet.xp} / ${wallet.need} XP` },
        h('span', { class: 'lv-badge small' }, String(wallet.level)),
        h('div', { class: 'xpbar' }, h('i', { style: { width: pct + '%' } })),
      ),
      wallet.bonusReady ? h('button', { class: 'small gift', onclick: () => send({ type: 'daily' }) }, '🎁 ' + L('Bonus', 'Bonus')) : null,
      h('button', { class: 'small', onclick: () => openShop() }, '🛒 Shop'),
    );
  };
  paint();
  const off = onWallet(() => (box.isConnected ? paint() : off()));
  return box;
}

/** Shop: kaufen, anlegen, ablegen */
export function openShop(startKind: ShopKind = 'room') {
  if (!wallet) return toast(L('Der Shop braucht einen Account', 'Mağaza için hesap gerekli'));
  send({ type: 'shop' });
  let kind = startKind;
  let sel: string | null | undefined; // undefined = noch nichts gewählt (dann das angelegte)
  let shown = '';
  const head = h('div', { class: 'shop-head' });
  const pvBox = h('div', { class: 'shop-pv' });
  const pvLabel = h('div', { class: 'pv-label' });
  const tabs = h('div', { class: 'set-tabs' });
  const list = h('div', { class: 'shop-list' });
  const paint = () => {
    if (!wallet) return;
    head.innerHTML = '';
    head.append(
      h('span', { class: 'wb-coins' }, '🪙 ' + coins(wallet.coins)),
      h('span', { class: 'muted' }, L(`Level ${wallet.level} · ${wallet.xp}/${wallet.need} XP`, `Seviye ${wallet.level} · ${wallet.xp}/${wallet.need} XP`)),
    );
    tabs.innerHTML = '';
    for (const k of SHOP_KINDS)
      tabs.append(h('button', { class: 'set-tab' + (k.kind === kind ? ' on' : ''), onclick: () => ((kind = k.kind), (sel = undefined), paint()) }, k.icon + ' ' + (getLang() === 'de' ? k.de : k.tr)));
    list.innerHTML = '';
    const items = shopItems.filter((i) => i.kind === kind);
    if (!items.length) list.append(h('div', { class: 'muted' }, L('Lädt …', 'Yükleniyor …')));
    const eq = wallet.equipped[kind];
    // Vorschau: angetippter Artikel (sonst der angelegte)
    const pv = sel === undefined ? (eq ?? null) : sel;
    const key = kind + ':' + pv;
    if (key !== shown) {
      shown = key;
      pvLabel.textContent = '👁 ' + L('Vorschau: ', 'Önizleme: ') + (pv ? itemName(pv) : L('Standard', 'Standart'));
      requestAnimationFrame(() => showPreview(pvBox, kind, pv, account?.username ?? 'Oyuncu', wallet?.level ?? 1));
    }
    const pick = (id: string | null) => () => {
      sel = id;
      paint();
    };
    // „Standard“ (nichts angelegt)
    list.append(
      h(
        'div',
        { class: 'shop-item' + (!eq ? ' on' : '') + (pv === null ? ' pv' : ''), onclick: pick(null) },
        h('div', { class: 'sw', style: { background: kind === 'felt' ? '#1f5a3a' : kind === 'tiles' ? '#efe3c8' : kind === 'room' ? '#e6d6b4' : 'transparent' } }, kind === 'title' || kind === 'frame' || kind === 'fx' ? '—' : ''),
        h('div', { class: 'si-text' }, h('b', {}, kind === 'room' ? L('Klassisches Kahvehane', 'Klasik kahvehane') : L('Standard', 'Standart')), h('span', { class: 'muted' }, L('Ohne Extra', 'Ekstra yok'))),
        eq ? h('button', { class: 'small ghost', onclick: () => send({ type: 'equip', kind, item: null }) }, L('Benutzen', 'Kullan')) : h('span', { class: 'si-on' }, '✓'),
      ),
    );
    for (const it of items) {
      const owned = wallet.owned.includes(it.item) || (it.price === 0 && wallet.level >= it.minLevel);
      const on = eq === it.item;
      const lvlOk = wallet.level >= it.minLevel;
      const meta = SHOP_META[it.item];
      let sw: HTMLElement;
      if (kind === 'title') sw = h('div', { class: 'sw title' }, '« ' + titleText(it.item) + ' »');
      else if (kind === 'frame') {
        const fr = FRAME_COLORS[it.item] ?? ['#888', '#ccc'];
        sw = h('div', { class: 'sw frame', style: { borderImage: `linear-gradient(90deg,${fr[0]},${fr[1]},${fr[0]}) 1` } }, 'Ad');
      } else sw = h('div', { class: 'sw' + (kind === 'fx' ? ' fx' : ''), style: { background: meta?.swatch ?? '#555' } }, kind === 'fx' ? '💥' : kind === 'tiles' ? '7' : '');
      let btn: HTMLElement;
      if (on) btn = h('span', { class: 'si-on' }, '✓ ' + L('An', 'Takılı'));
      else if (owned) btn = h('button', { class: 'small', onclick: () => send({ type: 'equip', kind, item: it.item }) }, L('Benutzen', 'Kullan'));
      else if (!lvlOk) btn = h('span', { class: 'si-lock' }, '🔒 Lv ' + it.minLevel);
      else
        btn = h(
          'button',
          {
            class: 'small primary' + (wallet.coins < it.price ? ' poor' : ''),
            onclick: () => {
              if (wallet!.coins < it.price) return toast(L('Nicht genug Geld', 'Yeterli paran yok'), '#7a2a1a');
              if (confirm(L(`${itemName(it.item)} für ${coins(it.price)} 🪙 kaufen?`, `${itemName(it.item)} ${coins(it.price)} 🪙 karşılığında alınsın mı?`))) send({ type: 'buy', item: it.item });
            },
          },
          '🪙 ' + coins(it.price),
        );
      list.append(h('div', { class: 'shop-item' + (on ? ' on' : '') + (pv === it.item ? ' pv' : ''), onclick: pick(it.item) }, sw, h('div', { class: 'si-text' }, h('b', {}, itemName(it.item)), h('span', { class: 'muted' }, itemDesc(it.item))), btn));
    }
  };
  const box = modalFn(
    h('h2', {}, '🛒 Shop'),
    head,
    tabs,
    h('div', { class: 'shop-body' }, h('div', { class: 'shop-pvwrap' }, pvLabel, pvBox, h('div', { class: 'muted small' }, L('Tippe einen Artikel an, um ihn hier zu sehen.', 'Görmek için bir ürüne dokun.'))), list), h('div', { class: 'muted small', style: { marginTop: '8px' } }, L('Nur Spielgeld – kein echtes Geld. Geld gibt es an Geld-Tischen, beim Level-Aufstieg und als täglichen Bonus.', 'Sadece oyun parası – gerçek para değil. Para; paralı masalarda, seviye atlayınca ve günlük bonusla kazanılır.')));
  box.classList.add('shop-modal');
  paint();
  const off = onWallet(() => (box.isConnected ? paint() : off()));
  const watch = setInterval(() => {
    if (!box.isConnected) {
      clearInterval(watch);
      stopPreview();
    }
  }, 400);
}

/** Einsatz auswählen und Geld-Tisch öffnen */
export function openMoneyTable(create: (stake: number) => void) {
  if (!wallet) return toast(L('Geld-Tische gibt es nur mit Account – erst anmelden', 'Paralı masa için hesap gerekli – önce giriş yap'), '#7a4a1a');
  const box = modalFn(
    h('h2', {}, '💰 ' + L('Geld-Tisch', 'Paralı masa')),
    h('div', { class: 'muted' }, L(`Du hast 🪙 ${coins(wallet.coins)}. Jeder Mensch am Tisch zahlt den Einsatz, der Gewinner bekommt den Pott (5 % behält Ahmet als Masa parası). Bots zahlen nichts ein.`, `🪙 ${coins(wallet.coins)} paran var. Masadaki herkes ortaya koyar, kazanan potu alır (%5 masa parası Ahmet’e). Botlar para koymaz.`)),
    h(
      'div',
      { class: 'stake-grid' },
      STAKES.map((s) =>
        h(
          'button',
          {
            class: 'stake' + (wallet!.coins < s ? ' poor' : ''),
            disabled: wallet!.coins < s,
            onclick: () => {
              box.remove();
              create(s);
            },
          },
          h('b', {}, '🪙 ' + coins(s)),
          h('span', {}, L(`Pott bis ${coins(s * 4)}`, `Pot ${coins(s * 4)}’e kadar`)),
        ),
      ),
    ),
  );
}

/** Preise bei Ahmet an Geld-Tischen (wie auf dem Server) */
export const ORDER_PRICE: Record<string, number> = { cay: 50, kahve: 100, kuruyemis: 80, su: 20, oralet: 50, sahlep: 120, icecek: 80, adana: 300 };

/** Titel + Rahmen für HTML-Namen */
export function nameBadge(look: any, name: string): HTMLElement {
  const el = h('span', { class: 'pname' + (look?.frame ? ' fr ' + look.frame : '') }, look?.level ? h('i', { class: 'lv-badge tiny' }, String(look.level)) : null, name);
  const tt = titleText(look?.title);
  if (tt) el.append(h('small', { class: 'ptitle' }, tt));
  return el;
}
