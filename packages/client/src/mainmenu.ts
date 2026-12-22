// Neues Hauptmenü: Logo, Navigation (OYNA, MASALAR, ARKADAŞLAR, KARAKTERİM, MAĞAZA, İSTATİSTİKLER, AYARLAR),
// Spielauswahl als Karten, Welten- und Tischübersicht. Hintergrund ist das 3D-Kahvehane (langsame Kamerafahrt).

import { h } from './dom.ts';
import { getLang } from './i18n.ts';
import { wallet, walletBar, onWallet } from './economy.ts';
import { lobbies, worlds, onlineCount, subscribe as onSocial, pendingCount, account, type Lobby } from './social.ts';
import { SHOP_META, coins } from './shopData.ts';

const L = (de: string, tr: string) => (getLang() === 'de' ? de : tr);

export interface MenuDeps {
  /** Nachricht an den Server (Name wird vorher gespeichert, Audio entsperrt) */
  go: (msg: any) => void;
  /** Geld-Tisch-Auswahl öffnen; ruft create(stake) */
  moneyTable: (mode: string) => void;
  editor: () => void;
  friends: () => void;
  stats: () => void;
  settings: () => void;
  shop: () => void;
  auth: () => void;
  logout: () => void;
  credits: () => void;
  tutorial: () => void;
  setLang: (l: 'tr' | 'de') => void;
  muteButton: () => HTMLElement;
  installButton: () => HTMLElement | null;
  /** 3D-Vorschau der eigenen Figur in box; gibt dispose zurück */
  preview: (box: HTMLElement) => () => void;
  modeName: (m: string) => string;
  /** Name des Gastes (ohne Account) */
  name: () => string;
  setName: (n: string) => void;
}

// ------------------------------------------------------------------ Spiele

interface GameCard {
  id: string;
  title: [string, string];
  sub: [string, string];
  desc: [string, string];
  art: () => string;
  okey: boolean;
}

const tile = (x: number, y: number, n: number | string, col: string, rot = 0, w = 34, hh = 48) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-hh / 2}" width="${w}" height="${hh}" rx="5" fill="#f6ecd6" stroke="#b9a27a" stroke-width="1.5"/><rect x="${-w / 2 + 3}" y="${hh / 2 - 8}" width="${w - 6}" height="4" rx="2" fill="#e2d2b0"/><text x="0" y="5" font-family="Georgia,serif" font-weight="700" font-size="${typeof n === 'string' && n.length > 2 ? 13 : 20}" text-anchor="middle" fill="${col}">${n}</text></g>`;
const C = { r: '#c62828', k: '#222', b: '#1d4fa8', y: '#d99a1e' };
const svg = (inner: string) => `<svg viewBox="0 0 220 120" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

const GAMES: GameCard[] = [
  {
    id: 'standard',
    title: ['Klassisches Okey', 'Klasik Okey'],
    sub: ['Der Klassiker', 'Kahvenin klasiği'],
    desc: ['14 Steine, Reihen und Paare legen, mit dem Okey beenden. Eşli oder alle gegen alle.', '14 taş, seri ve çift diz, okeyle bitir. Eşli ya da herkes kendine.'],
    okey: true,
    art: () => svg(tile(52, 66, 7, C.r, -12) + tile(84, 60, 8, C.r, -4) + tile(116, 58, 9, C.r, 4) + tile(148, 62, 10, C.r, 12) + tile(178, 72, '★', C.y, 18)),
  },
  {
    id: 'okey101',
    title: ['101 Okey', '101 Okey'],
    sub: ['Mit 101 Punkten öffnen', '101 ile el aç'],
    desc: ['Öffnen ab 101 Punkten oder mit Paaren, anlegen, Strafpunkte. Wer am Ende am wenigsten hat, gewinnt.', '101 sayıyla ya da çiftle aç, işle, ceza puanı. En az puanlı kazanır.'],
    okey: true,
    art: () => svg(tile(70, 62, 1, C.b, -6, 44, 62) + tile(115, 60, 0, C.b, 0, 44, 62) + tile(160, 62, 1, C.b, 6, 44, 62)),
  },
  {
    id: 'perisan',
    title: ['Perişan Okey', 'Perişan Okey'],
    sub: ['Farben zählen doppelt', 'Renkler katlanır'],
    desc: ['Farb-Multiplikatoren, Okey bir, Çift und Okey yakalanmak – schnell und gnadenlos.', 'Renk katsayıları, okey bir, çift ve okey yakalanmak – hızlı ve acımasız.'],
    okey: true,
    art: () => svg(tile(56, 64, 5, C.r, -16) + tile(88, 58, 5, C.k, -6) + tile(120, 56, 5, C.b, 4) + tile(152, 60, 5, C.y, 14)),
  },
  {
    id: 'pisti',
    title: ['Pişti', 'Pişti'],
    sub: ['Kartenspiel', 'Kâğıt oyunu'],
    desc: ['Gleiche Karte oder Bube nimmt den Stapel. Pişti bringt 10 Punkte.', 'Aynı kart ya da vale yığını alır. Pişti 10 puan.'],
    okey: false,
    art: () =>
      svg(
        [-14, 0, 14]
          .map(
            (r, i) =>
              `<g transform="translate(${80 + i * 30} 64) rotate(${r})"><rect x="-24" y="-34" width="48" height="68" rx="6" fill="#fff" stroke="#bbb"/><text x="0" y="8" font-size="26" text-anchor="middle" fill="${i === 1 ? '#222' : '#c62828'}" font-family="Georgia">${['♥', '♠', '♦'][i]}</text></g>`,
          )
          .join(''),
      ),
  },
  {
    id: 'batak',
    title: ['Batak', 'Batak'],
    sub: ['Stiche und Koz', 'El ve koz'],
    desc: ['İhaleli, Eşli oder Gömmeli – bieten, Koz wählen, Stiche machen.', 'İhaleli, eşli ya da gömmeli – ihale, koz, el al.'],
    okey: false,
    art: () => svg(`<g transform="translate(110 62)"><rect x="-30" y="-42" width="60" height="84" rx="7" fill="#fff" stroke="#bbb"/><text x="0" y="14" font-size="44" text-anchor="middle" fill="#222" font-family="Georgia">♠</text></g>`),
  },
  {
    id: 'tavla',
    title: ['Tavla', 'Tavla'],
    sub: ['Backgammon', 'Tavla'],
    desc: ['Würfeln, ziehen, Pullar einsammeln – in der eigenen Tavla-Ecke.', 'Zar at, pul oyna, topla – kendi tavla köşende.'],
    okey: false,
    art: () =>
      svg(
        `<rect x="40" y="18" width="140" height="88" rx="6" fill="#7a4a26" stroke="#4a2a14" stroke-width="3"/>` +
          Array.from({ length: 6 }, (_, i) => `<path d="M${48 + i * 22} 22 l10 34 l10 -34z" fill="${i % 2 ? '#e8d4a8' : '#4a2a14'}"/><path d="M${48 + i * 22} 102 l10 -34 l10 34z" fill="${i % 2 ? '#4a2a14' : '#e8d4a8'}"/>`).join('') +
          `<circle cx="96" cy="70" r="7" fill="#f2e6cc"/><circle cx="124" cy="52" r="7" fill="#3a2414"/><rect x="100" y="34" width="14" height="14" rx="3" fill="#fff"/><rect x="118" y="62" width="14" height="14" rx="3" fill="#fff"/>`,
      ),
  },
];

// ------------------------------------------------------------------ Welten

export const WORLDS: { id: string; de: string; tr: string; free?: boolean }[] = [
  { id: 'classic', de: 'Klassisches Kahvehane', tr: 'Klasik Kahvehane', free: true },
  { id: 'room_bahce', de: 'Bahçe mit Mangal', tr: 'Mangallı Bahçe' },
  { id: 'room_toraman', de: 'Toraman · Belediye altı', tr: 'Toraman · Belediye altı' },
  { id: 'room_bogaz', de: 'Boğaz', tr: 'Boğaz' },
  { id: 'room_deluxe', de: 'VIP-Salon', tr: 'VIP Okey Salonu' },
  { id: 'room_eski', de: 'Eski Kahvehane', tr: 'Eski Kahvehane' },
  { id: 'room_gece', de: 'Gece Kahvehanesi', tr: 'Gece Kahvehanesi' },
  { id: 'room_modern', de: 'Modernes Kahvehane', tr: 'Modern Kahvehane' },
];
const worldName = (id: string | null | undefined) => {
  const w = WORLDS.find((x) => x.id === (id || 'classic'));
  return w ? L(w.de, w.tr) : (id ?? '');
};
const worldThumb = (id: string, cls = 'w-thumb') => {
  const box = h('div', { class: cls, style: { background: SHOP_META[id]?.swatch ?? 'linear-gradient(135deg,#5a3a22,#c8902f)' } });
  const img = new Image();
  img.alt = '';
  img.onload = () => box.append(img);
  img.src = `/worlds/${id}.webp`;
  return box;
};

// ------------------------------------------------------------------ Menü

type Tab = 'home' | 'play' | 'tables';

export function buildMainMenu(d: MenuDeps): HTMLElement {
  let tab: Tab = 'home';
  let disposePv: (() => void) | null = null;
  const content = h('div', { class: 'mm-content' });
  const navItems: Record<string, HTMLElement> = {};

  const nav = (id: string, icon: string, tr: string, de: string, onClick: () => void, primary = false) => {
    const b = h(
      'button',
      { class: 'mm-nav' + (primary ? ' mm-primary' : ''), 'data-id': id, onclick: onClick },
      h('span', { class: 'mm-ic' }, icon),
      h('span', { class: 'mm-lbl' }, h('b', {}, tr), h('small', {}, de)),
    );
    navItems[id] = b;
    return b;
  };
  const show = (t: Tab) => {
    tab = t;
    for (const [k, el] of Object.entries(navItems)) el.classList.toggle('on', k === t);
    disposePv?.();
    disposePv = null;
    content.classList.remove('mm-in');
    void content.offsetWidth;
    content.classList.add('mm-in');
    content.innerHTML = '';
    if (t === 'home') content.append(home());
    if (t === 'play') content.append(play());
    if (t === 'tables') content.append(tables());
  };

  // ---------------- Startseite: Figur, Name, Level, Schnellstart
  const home = () => {
    const pv = h('div', { class: 'mm-pv' });
    disposePv = d.preview(pv);
    const name = account
      ? h('div', { class: 'mm-name' }, account.username)
      : (() => {
          const inp = h('input', { class: 'mm-nameinp', value: d.name(), placeholder: L('Dein Name', 'İsmin'), maxLength: 20 }) as HTMLInputElement;
          inp.addEventListener('change', () => d.setName(inp.value));
          return inp;
        })();
    const code = h('input', { placeholder: L('CODE', 'KOD'), maxLength: 5, class: 'mm-code' }) as HTMLInputElement;
    const spec = h('input', { type: 'checkbox' }) as HTMLInputElement;
    const join = () => code.value.trim() && d.go({ type: 'joinTable', code: code.value, spectate: spec.checked });
    code.addEventListener('keydown', (e) => (e as KeyboardEvent).key === 'Enter' && join());
    return h(
      'div',
      { class: 'mm-home' },
      h(
        'div',
        { class: 'mm-hero' },
        pv,
        h(
          'div',
          { class: 'mm-who' },
          name,
          account
            ? h('button', { class: 'mm-link', onclick: () => d.logout() }, L('Abmelden', 'Çıkış yap'))
            : h('button', { class: 'mm-link', onclick: () => d.auth() }, '👤 ' + L('Anmelden / Registrieren', 'Giriş yap / Kayıt ol')),
          h('button', { class: 'mm-ghost m-edit', onclick: () => d.editor() }, '✏️ ' + L('Charakter bearbeiten', 'Karakteri düzenle')),
        ),
      ),
      h(
        'div',
        { class: 'mm-quick' },
        h('button', { class: 'mm-cta', onclick: () => show('play') }, h('span', {}, 'OYNA'), h('small', {}, L('Spiel wählen', 'Oyun seç'))),
        h('button', { class: 'mm-cta alt', onclick: () => d.go({ type: 'findPublic', mode: 'standard' }) }, h('span', {}, L('Schnelles Spiel', 'Hızlı oyun')), h('small', {}, L('Freien Okey-Tisch finden', 'Boş okey masası bul'))),
        h(
          'div',
          { class: 'mm-join m-join' },
          code,
          h('button', { class: 'mm-btn', onclick: join }, L('Beitreten', 'Katıl')),
          h('label', { class: 'mm-spec', title: L('Als Zuschauer', 'İzleyici olarak') }, spec, '👁'),
        ),
      ),
    );
  };

  // ---------------- OYNA: Spielauswahl
  const play = () => {
    let sel: GameCard = GAMES[0];
    const detail = h('div', { class: 'mm-detail' });
    const cards = h('div', { class: 'mm-games' });
    const others = h('div', { class: 'mm-games small' });
    const paint = () => {
      for (const c of [...cards.children, ...others.children]) c.classList.toggle('on', (c as HTMLElement).dataset.id === sel.id);
      const i = getLang() === 'de' ? 0 : 1;
      detail.innerHTML = '';
      detail.append(
        h('div', { class: 'mm-dtitle' }, sel.title[i]),
        h('div', { class: 'mm-ddesc' }, sel.desc[i]),
        h(
          'div',
          { class: 'mm-dbtns' },
          h('button', { class: 'mm-btn gold', onclick: () => d.go({ type: 'createTable', isPublic: false, mode: sel.id }) }, '🀄 ' + L('Privater Tisch', 'Özel masa')),
          h('button', { class: 'mm-btn', onclick: () => d.go({ type: 'createTable', isPublic: true, mode: sel.id }) }, '🌐 ' + L('Öffentlicher Tisch', 'Açık masa')),
          h('button', { class: 'mm-btn', onclick: () => d.go({ type: 'findPublic', mode: sel.id }) }, '🎲 ' + L('Schnell beitreten', 'Hızlı katıl')),
          sel.okey ? h('button', { class: 'mm-btn money', onclick: () => d.moneyTable(sel.id) }, '💰 ' + L('Geld-Tisch', 'Paralı masa')) : null,
        ),
        h('div', { class: 'mm-hint' }, L('Spieleranzahl, Regeln und Bots stellst du am Tisch ein.', 'Oyuncu sayısı, kurallar ve botlar masada ayarlanır.')),
      );
    };
    const card = (g: GameCard) => {
      const i = getLang() === 'de' ? 0 : 1;
      const el = h('button', { class: 'mm-game', 'data-id': g.id, onclick: () => ((sel = g), paint()) });
      el.innerHTML = `<div class="mm-art">${g.art()}</div>`;
      el.append(h('b', {}, g.title[i]), h('small', {}, g.sub[i]));
      return el;
    };
    GAMES.filter((g) => g.okey).forEach((g) => cards.append(card(g)));
    GAMES.filter((g) => !g.okey).forEach((g) => others.append(card(g)));
    paint();
    return h('div', { class: 'mm-play' }, h('h2', { class: 'mm-h' }, L('Spiel wählen', 'Oyun seç')), cards, h('div', { class: 'mm-sub' }, L('Weitere Spiele', 'Diğer oyunlar')), others, detail);
  };

  // ---------------- MASALAR: Welten + Tische
  const tables = () => {
    let filter: string | null = null;
    const wl = h('div', { class: 'mm-worlds' });
    const list = h('div', { class: 'mm-tables' });
    const head = h('div', { class: 'mm-hint' });
    const owned = (id: string) => id === 'classic' || !!wallet?.owned?.includes(id);
    const paint = () => {
      head.textContent = L(`${onlineCount} Spieler online · ${lobbies.length} öffentliche Tische`, `${onlineCount} oyuncu çevrimiçi · ${lobbies.length} açık masa`);
      wl.innerHTML = '';
      for (const w of WORLDS) {
        const n = worlds[w.id] ?? { tables: 0, players: 0 };
        wl.append(
          h(
            'button',
            { class: 'mm-world' + (filter === w.id ? ' on' : ''), onclick: () => ((filter = filter === w.id ? null : w.id), paint()) },
            worldThumb(w.id),
            h('div', { class: 'mm-wname' }, L(w.de, w.tr)),
            h('div', { class: 'mm-wmeta' }, `🀄 ${n.tables} · 👤 ${n.players}`, owned(w.id) ? '' : h('span', { class: 'mm-lock' }, '🛒')),
          ),
        );
      }
      list.innerHTML = '';
      const rows = lobbies.filter((lb) => !filter || (lb.room || 'classic') === filter);
      const priv = filter ? Math.max(0, (worlds[filter]?.tables ?? 0) - rows.length) : 0;
      if (!rows.length) list.append(h('div', { class: 'mm-empty' }, L('Hier ist gerade kein öffentlicher Tisch offen – eröffne einen!', 'Burada şu an açık masa yok – bir tane kur!')));
      for (const lb of rows) list.append(tableRow(lb));
      if (priv) list.append(h('div', { class: 'mm-hint' }, '🔒 ' + L(`${priv} private Tische in dieser Welt (nur mit Code)`, `Bu dünyada ${priv} özel masa (sadece kodla)`)));
    };
    const tableRow = (lb: Lobby) => {
      const people = lb.seats.filter(Boolean).length;
      const full = lb.free === 0 || lb.started;
      return h(
        'div',
        { class: 'mm-trow' + (lb.friends.length ? ' friend' : '') },
        worldThumb(lb.room || 'classic', 'w-mini'),
        h(
          'div',
          { class: 'mm-tinfo' },
          h('b', {}, d.modeName(lb.mode), h('span', { class: 'mm-code-tag' }, lb.code)),
          h(
            'small',
            {},
            worldName(lb.room),
            ' · 🌐 ' + L('öffentlich', 'açık'),
            lb.stake ? h('span', { class: 'mm-stake' }, ' 💰 ' + coins(lb.stake)) : '',
            lb.started ? ' · ' + L('läuft', 'oynanıyor') : '',
            lb.spectators ? ` · 👁 ${lb.spectators}` : '',
          ),
          lb.friends.length ? h('small', { class: 'lb-friends' }, '👥 ' + lb.friends.join(', ')) : null,
        ),
        h('div', { class: 'mm-seats' }, ...lb.seats.map((s) => h('i', { class: s ? (s.bot ? 'bot' : 'p') : '', title: s?.name ?? '' }))),
        h('span', { class: 'mm-count' }, `${people}/${lb.seats.length}`),
        h('button', { class: 'mm-btn ' + (full ? '' : 'gold'), onclick: () => d.go({ type: 'joinTable', code: lb.code, spectate: full }) }, full ? '👁 ' + L('Zuschauen', 'İzle') : L('Setzen', 'Otur')),
      );
    };
    const off = onSocial(() => (list.isConnected ? paint() : off()));
    paint();
    d.go({ type: 'lobbies' });
    return h(
      'div',
      { class: 'mm-tablesview' },
      h('h2', { class: 'mm-h' }, L('Welten & Tische', 'Dünyalar & masalar')),
      head,
      wl,
      list,
      h('div', { class: 'mm-hint' }, L('Die Welt eines Tisches ist das Kahvehane des Tischbesitzers. Eigene Welten gibt es im Shop.', 'Masanın dünyası, masa sahibinin kahvehanesidir. Yeni dünyalar mağazada.')),
    );
  };

  // ---------------- Rahmen
  const friendsLabel = () => {
    const n = pendingCount();
    return n ? ` (${n})` : '';
  };
  const fr = nav('friends', '👥', 'ARKADAŞLAR', L('Freunde', 'Arkadaşlar') + friendsLabel(), () => d.friends());
  const offS = onSocial(() => {
    if (!fr.isConnected) return offS();
    fr.querySelector('small')!.textContent = L('Freunde', 'Arkadaşlar') + friendsLabel();
    fr.classList.toggle('badge', pendingCount() > 0);
  });
  const navBox = h(
    'nav',
    { class: 'mm-navs' },
    nav('play', '🀄', 'OYNA', L('Spielen', 'Oyna'), () => show('play'), true),
    nav('tables', '🪑', 'MASALAR', L('Welten & Tische', 'Dünyalar & masalar'), () => show('tables')),
    fr,
    nav('char', '🧔', 'KARAKTERİM', L('Mein Charakter', 'Karakterim'), () => d.editor()),
    nav('shop', '🛒', 'MAĞAZA', L('Shop', 'Mağaza'), () => d.shop()),
    nav('stats', '📊', 'İSTATİSTİKLER', L('Statistik', 'İstatistikler'), () => d.stats()),
    nav('settings', '⚙️', 'AYARLAR', L('Einstellungen', 'Ayarlar'), () => d.settings()),
  );
  const walletSlot = h('div', { class: 'mm-wallet walletslot' });
  const paintWallet = () => {
    walletSlot.innerHTML = '';
    if (wallet) walletSlot.append(walletBar());
  };
  paintWallet();
  const offW = onWallet(() => (walletSlot.isConnected ? paintWallet() : offW()));

  const root = h(
    'div',
    { class: 'menu mm' },
    h('div', { class: 'mm-vignette' }),
    h(
      'aside',
      { class: 'mm-side' },
      h(
        'button',
        { class: 'mm-logo', onclick: () => show('home'), title: L('Start', 'Ana sayfa') },
        h('span', { class: 'mm-tile' }, h('i', {}, '1')),
        h('span', { class: 'mm-word' }, h('b', {}, 'Okeyhane'), h('small', {}, L('Okey, Çay & Muhabbet', 'Okey, çay & muhabbet'))),
      ),
      navBox,
      h(
        'div',
        { class: 'mm-foot m-foot' },
        h('span', { style: { display: 'contents' } }, d.installButton()),
        h('button', { class: 'mm-link', onclick: () => d.tutorial() }, '📖 Tutorial'),
        h('button', { class: 'mm-link', onclick: () => d.credits() }, '© Credits'),
      ),
    ),
    h(
      'header',
      { class: 'mm-top' },
      walletSlot,
      h(
        'div',
        { class: 'mm-lang lang' },
        h('button', { class: getLang() === 'tr' ? 'on' : '', onclick: () => d.setLang('tr') }, 'TR'),
        h('button', { class: getLang() === 'de' ? 'on' : '', onclick: () => d.setLang('de') }, 'DE'),
        d.muteButton(),
      ),
    ),
    h('main', { class: 'mm-main' }, content),
  );
  show('home');
  new MutationObserver((_, o) => {
    if (!root.isConnected) {
      disposePv?.();
      o.disconnect();
    }
  }).observe(document.getElementById('ui') ?? document.body, { childList: true });
  (root as any).showTab = show;
  void tab;
  return root;
}
