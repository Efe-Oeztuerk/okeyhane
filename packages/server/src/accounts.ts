// Accounts + Freundschaften: liegen in Supabase (Postgres), Zugriff nur über abgesicherte RPC-Funktionen.
// Der Schlüssel ist der öffentliche "publishable key" – alle Funktionen verlangen ein Sitzungs-Token.
// OKEY_MOCK_DB=1 → In-Memory-Ersatz für lokale Tests ohne Internet.

import crypto from 'node:crypto';

const URL = process.env.SUPABASE_URL ?? 'https://viunjhdorlqhghebaatt.supabase.co';
const KEY = process.env.SUPABASE_KEY ?? 'sb_publishable_xX-bDow8zqGAcY0FwqPJng_R69gX5AY';
const MOCK = process.env.OKEY_MOCK_DB === '1';

export interface UserRow {
  id: string;
  username: string;
  avatar: any;
}
export interface FriendRow {
  id: string;
  username: string;
  status: 'pending' | 'accepted';
  incoming: boolean;
}

export class AccountError extends Error {}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (MOCK) return mock(fn, args) as T;
  const res = await fetch(`${URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) {
    let key = 'server';
    try {
      const j = JSON.parse(text);
      if (/^[a-zA-Z]+$/.test(j.message ?? '')) key = j.message;
    } catch {}
    throw new AccountError(key);
  }
  return (text ? JSON.parse(text) : null) as T;
}

export const accounts = {
  register: (username: string, password: string, avatar: unknown) =>
    rpc<{ token: string; user: UserRow }>('okey_register', { p_username: username, p_password: password, p_avatar: avatar ?? null }),
  login: (username: string, password: string) => rpc<{ token: string; user: UserRow }>('okey_login', { p_username: username, p_password: password }),
  me: (token: string) => rpc<UserRow>('okey_me', { p_token: token }),
  logout: (token: string) => rpc<void>('okey_logout', { p_token: token }),
  saveAvatar: (token: string, avatar: unknown) => rpc<void>('okey_save_avatar', { p_token: token, p_avatar: avatar }),
  friends: (token: string) => rpc<FriendRow[]>('okey_friends_list', { p_token: token }),
  request: (token: string, username: string) =>
    rpc<{ status: 'pending' | 'accepted'; id: string }>('okey_friend_request', { p_token: token, p_username: username }),
  respond: (token: string, user: string, accept: boolean) => rpc<void>('okey_friend_respond', { p_token: token, p_user: user, p_accept: accept }),
  remove: (token: string, user: string) => rpc<void>('okey_friend_remove', { p_token: token, p_user: user }),
  recordResult: (token: string, mode: string, won: boolean) => rpc<StatsMap>('okey_record_result', { p_token: token, p_mode: mode, p_won: won }),
  myStats: (token: string) => rpc<StatsMap>('okey_my_stats', { p_token: token }),
  leaderboard: (mode: string) => rpc<LeaderRow[]>('okey_leaderboard', { p_mode: mode }),
  /** exklusive Figuren dieses Accounts (Modell-ID + Schlüssel zum Entschlüsseln der Datei) */
  myExclusives: (token: string) => rpc<{ model: string; key: string }[]>('okey_my_exclusives', { p_token: token }),
  /** welche Figuren-IDs überhaupt exklusiv sind */
  exclusiveModels: () => rpc<string[]>('okey_exclusive_models', {}),
  // ---------------- Spielgeld (Level, Shop)
  wallet: (token: string) => rpc<Wallet>('okey_wallet', { p_token: token }),
  shopList: () => rpc<ShopItem[]>('okey_shop_list', {}),
  buy: (token: string, item: string) => rpc<Wallet>('okey_buy', { p_token: token, p_item: item }),
  equip: (token: string, kind: string, item: string | null) => rpc<Wallet>('okey_equip', { p_token: token, p_kind: kind, p_item: item }),
  daily: (token: string) => rpc<Wallet & { bonus: number }>('okey_daily', { p_token: token }),
  /** nur der Spielserver: Geld/XP buchen (verlangt das Server-Geheimnis) */
  money: (secret: string, userId: string, delta: number, xp: number) =>
    rpc<Wallet & { levelUps: { level: number; reward: number }[] }>('okey_money', { p_secret: secret, p_user: userId, p_delta: delta, p_xp: xp }),
  serverRegister: (hash: string) => rpc<boolean>('okey_server_register', { p_hash: hash }),
};
export interface Wallet {
  coins: number;
  xp: number;
  level: number;
  need: number;
  owned: string[];
  equipped: Record<string, string>;
  bonusReady: boolean;
}
export interface ShopItem {
  item: string;
  kind: string;
  price: number;
  minLevel: number;
}
export type StatsMap = Record<string, { wins: number; losses: number; streak?: number; best?: number }>;
export interface LeaderRow {
  username: string;
  wins: number;
  losses: number;
  best: number;
  rate: number;
}

// ------------------------------------------------------------------ Mock (lokale Tests)

const mUsers = new Map<string, UserRow & { pass: string }>();
const mSessions = new Map<string, string>();
const mFriends = new Map<string, { status: 'pending' | 'accepted'; by: string }>();
const fkey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
function uid(token: any) {
  const u = mSessions.get(String(token));
  if (!u) throw new AccountError('badSession');
  return u;
}
function byName(n: any) {
  return [...mUsers.values()].find((u) => u.username.toLowerCase() === String(n).trim().toLowerCase());
}
function session(id: string) {
  const t = crypto.randomBytes(16).toString('hex');
  mSessions.set(t, id);
  const u = mUsers.get(id)!;
  return { token: t, user: { id: u.id, username: u.username, avatar: u.avatar } };
}
const mStats = new Map<string, StatsMap>();
const mWallets = new Map<string, { coins: number; xp: number; level: number; owned: string[]; equipped: Record<string, string>; lastBonus: number }>();
function mWallet(id: string) {
  let w = mWallets.get(id);
  if (!w) mWallets.set(id, (w = { coins: Number(process.env.OKEY_TEST_COINS ?? 5000), xp: 0, level: 1, owned: [], equipped: {}, lastBonus: 0 }));
  return w;
}
const mWalletJson = (w: ReturnType<typeof mWallet>): Wallet => ({
  coins: w.coins,
  xp: w.xp,
  level: w.level,
  need: 100 * w.level,
  owned: [...w.owned],
  equipped: { ...w.equipped },
  bonusReady: !w.lastBonus || Date.now() - w.lastBonus > 20 * 3600e3,
});
const M_SHOP: ShopItem[] = (
  [
    ['tiles_ebony', 'tiles', 10000, 1], ['tiles_marble', 'tiles', 15000, 1], ['tiles_gold', 'tiles', 25000, 3], ['tiles_ruby', 'tiles', 40000, 5],
    ['felt_blue', 'felt', 5000, 1], ['felt_red', 'felt', 8000, 1], ['felt_purple', 'felt', 12000, 2], ['felt_black', 'felt', 20000, 4],
    ['tavla_walnut', 'tavla', 8000, 1], ['tavla_marble', 'tavla', 15000, 2],
    ['fx_slam', 'fx', 10000, 1], ['fx_sparks', 'fx', 20000, 2], ['fx_fire', 'fx', 35000, 4], ['fx_gold', 'fx', 60000, 6],
    ['lvl_cirak', 'title', 0, 3], ['lvl_usta', 'title', 0, 10], ['lvl_efsane', 'title', 0, 25],
    ['title_abi', 'title', 15000, 1], ['title_sultan', 'title', 100000, 5], ['title_aga', 'title', 250000, 8], ['title_kral', 'title', 500000, 12],
    ['room_eski', 'room', 200000, 3], ['room_gece', 'room', 300000, 5], ['room_modern', 'room', 500000, 7], ['room_bahce', 'room', 400000, 6], ['room_bogaz', 'room', 750000, 8], ['room_toraman', 'room', 600000, 7],
    ['room_deluxe', 'room', 1000000, 10],
    ['frame_bronze', 'frame', 5000, 1], ['frame_silver', 'frame', 15000, 2], ['frame_gold', 'frame', 40000, 4], ['frame_fire', 'frame', 75000, 6], ['frame_diamond', 'frame', 120000, 8],
  ] as const
).map(([item, kind, price, minLevel]) => ({ item, kind, price, minLevel }));
function mock(fn: string, a: Record<string, any>): unknown {
  switch (fn) {
    case 'okey_record_result': {
      const id = uid(a.p_token);
      const st = mStats.get(id) ?? {};
      const m = (st[a.p_mode] ??= { wins: 0, losses: 0, streak: 0, best: 0 });
      if (a.p_won) (m.wins++, (m.streak = (m.streak ?? 0) + 1), (m.best = Math.max(m.best ?? 0, m.streak)));
      else (m.losses++, (m.streak = 0));
      mStats.set(id, st);
      return st;
    }
    case 'okey_my_exclusives': {
      // lokal: Account "Efe" besitzt "efe", Schlüssel nur aus der Umgebung (nie im Code)
      const u = mUsers.get(uid(a.p_token))!;
      if (u.username === 'Köfteekmek' && process.env.OKEY_TEST_EXCL_KEY2) return [{ model: 'kofte', key: process.env.OKEY_TEST_EXCL_KEY2 }];
      if (u.username === '38muttalip38' && process.env.OKEY_TEST_EXCL_KEY3) return [{ model: 'freakgamer', key: process.env.OKEY_TEST_EXCL_KEY3 }];
      return u.username === 'Efe' && process.env.OKEY_TEST_EXCL_KEY ? [{ model: 'efe', key: process.env.OKEY_TEST_EXCL_KEY }] : [];
    }
    case 'okey_wallet':
      return mWalletJson(mWallet(uid(a.p_token)));
    case 'okey_shop_list':
      return M_SHOP;
    case 'okey_buy': {
      const w = mWallet(uid(a.p_token));
      const it = M_SHOP.find((x) => x.item === a.p_item);
      if (!it) throw new AccountError('unknownItem');
      if (w.owned.includes(it.item)) throw new AccountError('alreadyOwned');
      if (w.level < it.minLevel) throw new AccountError('needLevel');
      if (!it.price) throw new AccountError('levelOnly');
      if (w.coins < it.price) throw new AccountError('notEnoughCoins');
      w.coins -= it.price;
      w.owned.push(it.item);
      return mWalletJson(w);
    }
    case 'okey_equip': {
      const w = mWallet(uid(a.p_token));
      if (!a.p_item) delete w.equipped[a.p_kind];
      else {
        const it = M_SHOP.find((x) => x.item === a.p_item && x.kind === a.p_kind);
        if (!it) throw new AccountError('unknownItem');
        if (!w.owned.includes(it.item) && !(it.price === 0 && w.level >= it.minLevel)) throw new AccountError('locked');
        w.equipped[a.p_kind] = it.item;
      }
      return mWalletJson(w);
    }
    case 'okey_daily': {
      const w = mWallet(uid(a.p_token));
      if (w.lastBonus && Date.now() - w.lastBonus < 20 * 3600e3) throw new AccountError('bonusTaken');
      const bonus = 1000 + 100 * w.level;
      w.coins += bonus;
      w.lastBonus = Date.now();
      return { ...mWalletJson(w), bonus };
    }
    case 'okey_server_register':
      return true;
    case 'okey_money': {
      const w = mWallet(String(a.p_user));
      if (w.coins + a.p_delta < 0) throw new AccountError('notEnoughCoins');
      w.coins += a.p_delta;
      w.xp += Math.max(0, a.p_xp);
      const levelUps: { level: number; reward: number }[] = [];
      while (w.xp >= 100 * w.level) {
        w.xp -= 100 * w.level;
        w.level++;
        w.coins += 500 * w.level;
        levelUps.push({ level: w.level, reward: 500 * w.level });
      }
      return { ...mWalletJson(w), levelUps };
    }
    case 'okey_exclusive_models':
      return ['efe', 'kofte', 'freakgamer'];
    case 'okey_my_stats':
      return mStats.get(uid(a.p_token)) ?? {};
    case 'okey_leaderboard':
      return [...mStats.entries()]
        .map(([id, st]) => ({ username: mUsers.get(id)!.username, ...(st[a.p_mode] ?? { wins: 0, losses: 0, best: 0 }) }))
        .filter((r) => r.wins + r.losses > 0)
        .map((r) => ({ username: r.username, wins: r.wins, losses: r.losses, best: r.best ?? 0, rate: Math.round((100 * r.wins) / Math.max(1, r.wins + r.losses)) }))
        .sort((x, y) => y.wins - x.wins || y.rate - x.rate);
    case 'okey_register': {
      const name = String(a.p_username).trim();
      if (!/^[A-Za-z0-9_.ÇĞİÖŞÜçğıöşüÄäß-]{3,20}$/.test(name)) throw new AccountError('badName');
      if (String(a.p_password ?? '').length < 6) throw new AccountError('shortPassword');
      if (byName(name)) throw new AccountError('nameTaken');
      const id = crypto.randomUUID();
      mUsers.set(id, { id, username: name, avatar: a.p_avatar, pass: a.p_password });
      return session(id);
    }
    case 'okey_login': {
      const u = byName(a.p_username);
      if (!u || u.pass !== a.p_password) throw new AccountError('badLogin');
      return session(u.id);
    }
    case 'okey_me': {
      const u = mUsers.get(uid(a.p_token))!;
      return { id: u.id, username: u.username, avatar: u.avatar };
    }
    case 'okey_logout':
      mSessions.delete(a.p_token);
      return null;
    case 'okey_save_avatar':
      mUsers.get(uid(a.p_token))!.avatar = a.p_avatar;
      return null;
    case 'okey_friends_list': {
      const me = uid(a.p_token);
      const out: FriendRow[] = [];
      for (const [k, f] of mFriends) {
        const [x, y] = k.split('|');
        if (x !== me && y !== me) continue;
        const o = mUsers.get(x === me ? y : x)!;
        out.push({ id: o.id, username: o.username, status: f.status, incoming: f.status === 'pending' && f.by !== me });
      }
      return out;
    }
    case 'okey_friend_request': {
      const me = uid(a.p_token);
      const o = byName(a.p_username);
      if (!o) throw new AccountError('noUser');
      if (o.id === me) throw new AccountError('self');
      const k = fkey(me, o.id);
      const f = mFriends.get(k);
      if (!f) {
        mFriends.set(k, { status: 'pending', by: me });
        return { status: 'pending', id: o.id };
      }
      if (f.status === 'pending' && f.by === o.id) f.status = 'accepted';
      return { status: f.status, id: o.id };
    }
    case 'okey_friend_respond': {
      const me = uid(a.p_token);
      const k = fkey(me, a.p_user);
      const f = mFriends.get(k);
      if (f && f.status === 'pending' && f.by === a.p_user) {
        if (a.p_accept) f.status = 'accepted';
        else mFriends.delete(k);
      }
      return null;
    }
    case 'okey_friend_remove':
      mFriends.delete(fkey(uid(a.p_token), a.p_user));
      return null;
  }
  throw new AccountError('server');
}
