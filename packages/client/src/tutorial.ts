// Tutorial: erklärt Schritt für Schritt, wo welche Knöpfe sind (Deutsch / Türkisch).
// Drei kurze Teile: Hauptmenü, im Kahvehane (Tisch), im Spiel. Jeder Teil kommt einmal von selbst.

import { h } from './dom.ts';
import { getLang } from './i18n.ts';
import { settings, saveSettings } from './settings.ts';

export type TourName = 'menu' | 'cafe' | 'game';
interface Step {
  /** CSS-Selektoren: der erste sichtbare wird hervorgehoben (leer = Karte in der Mitte) */
  sel?: string[];
  title: [string, string];
  text: [string, string];
}

const isTouch = () => document.body.classList.contains('phone') || matchMedia('(pointer: coarse)').matches;

function tours(): Record<TourName, Step[]> {
  const touch = isTouch();
  return {
    menu: [
      {
        title: ['👋 Willkommen in der Okeyhane!', '👋 Okeyhane’ye hoş geldin!'],
        text: [
          'Hier spielst du Okey, 101, Perişan, Pişti, Batak und Tavla mit Freunden in einem türkischen Kahvehane. Ich zeige dir kurz, wo alles ist. Du kannst jederzeit „Überspringen“ drücken.',
          'Burada arkadaşlarınla kahvehanede Okey, 101, Perişan, Pişti, Batak ve Tavla oynarsın. Sana kısaca her şeyin nerede olduğunu göstereyim. İstediğin zaman „Geç“e basabilirsin.',
        ],
      },
      {
        sel: ['.menu .m-guest', '.menu .acct'],
        title: ['👤 Name & Account', '👤 İsim & hesap'],
        text: [
          'Gib deinen Namen ein – oder melde dich an. Mit Account bekommst du Freunde, Statistik, Rangliste, Spielgeld, Level und den Shop. Ohne Account kannst du trotzdem normal spielen.',
          'İsmini yaz – ya da giriş yap. Hesapla arkadaşlar, istatistik, sıralama, oyun parası, seviye ve mağaza açılır. Hesapsız da normal oynayabilirsin.',
        ],
      },
      {
        sel: ['.menu .walletbar'],
        title: ['🪙 Spielgeld & Level', '🪙 Oyun parası & seviye'],
        text: [
          'Dein Spielgeld (kein echtes Geld) und dein Level. Einmal am Tag gibt es einen 🎁 Bonus. Im 🛒 Shop kaufst du Steine, Tischfarben, Effekte, Titel und Rahmen.',
          'Oyun paran (gerçek para değil) ve seviyen. Her gün bir 🎁 bonus var. 🛒 Mağazada taş, masa rengi, efekt, ünvan ve çerçeve alırsın.',
        ],
      },
      {
        sel: ['.menu .m-create .primary'],
        title: ['🀄 Tisch erstellen', '🀄 Masa kur'],
        text: [
          'Öffnet einen normalen Tisch – ohne Geld. Du bekommst einen Code, den du deinen Freunden schickst. Leere Plätze kannst du mit Bots füllen.',
          'Normal bir masa açar – parasız. Arkadaşlarına göndereceğin bir kod alırsın. Boş yerleri botlarla doldurabilirsin.',
        ],
      },
      {
        sel: ['.menu .m-create .money'],
        title: ['💰 Geld-Tisch', '💰 Paralı masa'],
        text: [
          'Okey um Spielgeld: Jeder zahlt den Einsatz, der Gewinner bekommt den Pott. Nur mit Account. Dort kostet auch Ahmets Çay etwas – und wer dem ganzen Tisch ausgibt, wird „☕ Abi“.',
          'Oyun parasıyla okey: herkes ortaya koyar, kazanan potu alır. Sadece hesapla. Orada Ahmet’in çayı da para – bütün masaya ısmarlayan „☕ Abi“ olur.',
        ],
      },
      {
        sel: ['.menu .m-join'],
        title: ['🔑 Mit Code beitreten', '🔑 Kodla katıl'],
        text: [
          'Hat dir ein Freund einen Code geschickt? Hier eingeben und „Beitreten“. Mit dem Haken „Als Zuschauer“ schaust du nur zu.',
          'Arkadaşın kod mu gönderdi? Buraya yaz ve „Katıl“. „İzleyici“ işaretliyse sadece izlersin.',
        ],
      },
      {
        sel: ['.menu .m-lobbies'],
        title: ['🌐 Offene Tische', '🌐 Açık masalar'],
        text: ['Alle öffentlichen Tische, an denen gerade Plätze frei sind.', 'Şu an boş yeri olan tüm açık masalar.'],
      },
      {
        sel: ['.menu .m-tiles'],
        title: ['👥 Freunde · 📊 Statistik · ⚙️ Einstellungen', '👥 Arkadaşlar · 📊 İstatistik · ⚙️ Ayarlar'],
        text: [
          'Freunde hinzufügen und sehen, wo sie spielen. Statistik und Rangliste. In den Einstellungen: Lautstärke, Grafik (🔋 Sparmodus, wenn das Handy heiß wird), Kamera und Sprache.',
          'Arkadaş ekle ve nerede oynadıklarını gör. İstatistik ve sıralama. Ayarlarda: ses, grafik (telefon ısınıyorsa 🔋 tasarruf modu), kamera ve dil.',
        ],
      },
      {
        sel: ['.menu .m-edit'],
        title: ['✏️ Dein Charakter', '✏️ Karakterin'],
        text: ['Hier stellst du Aussehen, Kleidung, Nargile und deine Unterschrift ein.', 'Burada görünüşünü, kıyafetini, nargileni ve imzanı ayarlarsın.'],
      },
      {
        title: ['✅ Los geht’s!', '✅ Haydi başlayalım!'],
        text: [
          'Erstelle einen Tisch oder tritt einem bei. Am Tisch erkläre ich dir den Rest. Das Tutorial findest du jederzeit wieder unter ⚙️ Einstellungen → 📱 Bildschirm.',
          'Bir masa kur ya da katıl. Masada gerisini anlatacağım. Bu rehberi her zaman ⚙️ Ayarlar → 📱 Ekran’da bulursun.',
        ],
      },
    ],
    cafe: [
      {
        title: ['☕ Im Kahvehane', '☕ Kahvehanede'],
        text: touch
          ? [
              'Links unten ist der Joystick zum Laufen, rechts wischen zum Umschauen. Um dich hinzusetzen, tippe einen Stuhl an deinem Tisch an.',
              'Sol altta yürümek için joystick var, sağda kaydırarak etrafa bakarsın. Oturmak için masandaki bir sandalyeye dokun.',
            ]
          : [
              'Klick ins Bild, dann schaust du mit der Maus umher. Mit WASD läufst du. Zum Hinsetzen einen Stuhl anvisieren und klicken. Esc gibt die Maus wieder frei.',
              'Ekrana tıkla, fareyle etrafa bak. WASD ile yürü. Oturmak için bir sandalyeye nişan al ve tıkla. Esc fareyi serbest bırakır.',
            ],
      },
      {
        sel: ['.hud-left'],
        title: ['🪧 Dein Tisch', '🪧 Masan'],
        text: [
          'Oben links steht der Tisch-Code – mit 📋 kopierst du ihn für deine Freunde. ▶ öffnet das Tischmenü: Spieler, Einladen, öffentlich/privat und „Zurück“ ins Menü.',
          'Sol üstte masa kodu var – 📋 ile arkadaşların için kopyalarsın. ▶ masa menüsünü açar: oyuncular, davet, açık/özel ve menüye „Geri“.',
        ],
      },
      {
        sel: ['.lobby'],
        title: ['📋 Regeln & Start', '📋 Kurallar & başlat'],
        text: [
          'Wenn du sitzt, siehst du hier die Plätze und Regeln. Der Tischbesitzer wählt das Spiel (Okey, Kartenspiele, Tavla), die Spielerzahl, eşli oder jeder gegen jeden, füllt leere Plätze mit 🤖 Bots und drückt „Starten“.',
          'Oturunca burada yerleri ve kuralları görürsün. Masa sahibi oyunu (Okey, kart oyunları, Tavla), oyuncu sayısını, eşli ya da tekliyi seçer, boş yerlere 🤖 bot ekler ve „Başla“ya basar.',
        ],
      },
      {
        sel: ['.touch-ui .tbtns', '.hud-right'],
        title: ['🎛️ Knöpfe rechts', '🎛️ Sağdaki tuşlar'],
        text: [
          '👁 frei umschauen · 🎥 Kamera / dich selbst sehen · 🪞 Spiegel · ☕ bei Ahmet bestellen · 💨 Nargile rauchen · 💬 Chat, Sprüche und Menü · 🎙 Sprachchat an/aus.',
          '👁 serbest bak · 🎥 kamera / kendini gör · 🪞 ayna · ☕ Ahmet’ten sipariş · 💨 nargile iç · 💬 sohbet, sözler ve menü · 🎙 sesli sohbet aç/kapa.',
        ],
      },
    ],
    game: [
      {
        sel: ['.istaka-wrap'],
        title: ['🀄 Deine Steine', '🀄 Taşların'],
        text: [
          'Das ist deine Istaka. Steine ziehst du mit dem Finger/der Maus an einen anderen Platz. „Reihen sortieren“ und „Paare sortieren“ ordnen automatisch.',
          'Bu senin istakan. Taşları parmağınla/fareyle sürükleyip yerini değiştirirsin. „Seri diz“ ve „Çift diz“ otomatik dizer.',
        ],
      },
      {
        sel: ['.hud-top'],
        title: ['👆 Wer ist dran?', '👆 Sıra kimde?'],
        text: [
          'Oben siehst du, wer dran ist und was zu tun ist, den Okey-Stein, den zuletzt geworfenen Stein und die Punkte.',
          'Üstte sıranın kimde olduğunu ve ne yapman gerektiğini, okey taşını, son atılan taşı ve puanları görürsün.',
        ],
      },
      {
        title: ['1️⃣ Ziehen', '1️⃣ Taş çek'],
        text: [
          'Wenn du dran bist: tippe auf den Stapel in der Tischmitte – oder auf den Stein, den der Spieler links von dir zuletzt geworfen hat.',
          'Sıra sende olunca: masanın ortasındaki desteye dokun – ya da solundaki oyuncunun son attığı taşı al.',
        ],
      },
      {
        sel: ['.actions-bar'],
        title: ['2️⃣ Abwerfen oder Beenden', '2️⃣ At ya da bitir'],
        text: [
          'Stein antippen und „Abwerfen“ – oder ihn nach rechts ziehen. Sind alle Steine in Reihen/Paaren, drückst du „Beenden“ (🏁 Mitte). „Gösterge zeigen“ bringt am Anfang Punkte.',
          'Taşa dokun ve „At“ – ya da sağa sürükle. Bütün taşlar seri/çift olunca „Bitir“e bas (🏁 orta). Başta „Gösterge göster“ puan getirir.',
        ],
      },
      {
        sel: ['.touch-ui .tbtns', '.hud-right'],
        title: ['📝 Yaz-boz & mehr', '📝 Yaz-boz & daha fazlası'],
        text: [
          'Mit 📝 öffnest du das Punkteblatt (Yaz-boz). 💬 hat schnelle Sprüche und den Chat – neue Nachrichten erscheinen kurz oben.',
          '📝 ile puan kağıdını (yaz-boz) açarsın. 💬’de hızlı sözler ve sohbet var – yeni mesajlar üstte kısaca görünür.',
        ],
      },
      {
        title: ['🍀 Viel Glück!', '🍀 Bol şans!'],
        text: ['Das war’s. Hadi, kolay gelsin!', 'Hepsi bu. Hadi, kolay gelsin!'],
      },
    ],
  };
}

let running: TourName | null = null;

function done(): Record<string, boolean> {
  return ((settings as any).tutorial ??= {});
}
export function tourDone(name: TourName) {
  return !!done()[name];
}
/** Tutorial zurücksetzen: alle Teile kommen wieder */
export function resetTours() {
  (settings as any).tutorial = {};
  saveSettings();
}
/** Teil einmal von selbst zeigen (nur wenn noch nicht gesehen) */
export function maybeTour(name: TourName, delay = 900) {
  if (tourDone(name) || running) return;
  setTimeout(() => {
    if (!tourDone(name) && !running) runTour(name);
  }, delay);
}

function visible(sel?: string[]): HTMLElement | null {
  for (const s of sel ?? []) {
    for (const el of document.querySelectorAll<HTMLElement>(s)) {
      const r = el.getBoundingClientRect();
      if (r.width > 4 && r.height > 4 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.hidden')) return el;
    }
  }
  return null;
}

export function runTour(name: TourName) {
  if (running) return;
  const all = tours()[name];
  // Schritte mit Ziel, das gerade nicht da ist, auslassen
  const steps = all.filter((s) => !s.sel || visible(s.sel));
  if (!steps.length) return;
  running = name;
  const de = getLang() === 'de';
  let i = 0;
  const shade = h('div', { class: 'tut-shade' });
  const hole = h('div', { class: 'tut-hole' });
  const card = h('div', { class: 'tut-card' });
  const root = h('div', { class: 'tut' }, shade, hole, card);
  document.body.append(root);
  const finish = () => {
    done()[name] = true;
    saveSettings();
    root.remove();
    removeEventListener('resize', place);
    running = null;
  };
  function place() {
    const st = steps[i];
    const el = visible(st.sel);
    const W = innerWidth,
      H = innerHeight;
    if (el) {
      const r = el.getBoundingClientRect();
      const pad = 6;
      Object.assign(hole.style, { display: 'block', left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      shade.style.display = 'none';
      // Karte dorthin, wo am meisten Platz ist
      const cw = Math.min(360, W - 24);
      card.style.width = cw + 'px';
      const ch = card.offsetHeight || 160;
      const spaces = { below: H - r.bottom, above: r.top, right: W - r.right, left: r.left };
      let x: number, y: number;
      if (spaces.below >= ch + 20) ((y = r.bottom + 14), (x = r.left + r.width / 2 - cw / 2));
      else if (spaces.above >= ch + 20) ((y = r.top - ch - 14), (x = r.left + r.width / 2 - cw / 2));
      else if (spaces.right >= cw + 20) ((x = r.right + 14), (y = r.top + r.height / 2 - ch / 2));
      else if (spaces.left >= cw + 20) ((x = r.left - cw - 14), (y = r.top + r.height / 2 - ch / 2));
      else ((x = W / 2 - cw / 2), (y = H / 2 - ch / 2));
      card.style.left = Math.max(12, Math.min(W - cw - 12, x)) + 'px';
      card.style.top = Math.max(12, Math.min(H - ch - 12, y)) + 'px';
    } else {
      hole.style.display = 'none';
      shade.style.display = 'block';
      const cw = Math.min(420, W - 24);
      card.style.width = cw + 'px';
      card.style.left = W / 2 - cw / 2 + 'px';
      card.style.top = Math.max(12, H / 2 - (card.offsetHeight || 180) / 2) + 'px';
    }
  }
  function paint() {
    const st = steps[i];
    const last = i === steps.length - 1;
    card.innerHTML = '';
    card.append(
      h('div', { class: 'tut-step' }, `${i + 1} / ${steps.length}`),
      h('h3', {}, de ? st.title[0] : st.title[1]),
      h('p', {}, de ? st.text[0] : st.text[1]),
      h(
        'div',
        { class: 'tut-btns' },
        last ? null : h('button', { class: 'ghost small', onclick: finish }, de ? 'Überspringen' : 'Geç'),
        i > 0 ? h('button', { class: 'small', onclick: () => (i--, paint()) }, '‹ ' + (de ? 'Zurück' : 'Geri')) : null,
        h('button', { class: 'primary small', onclick: () => (last ? finish() : (i++, paint())) }, last ? (de ? 'Fertig ✓' : 'Tamam ✓') : (de ? 'Weiter' : 'İleri') + ' ›'),
      ),
    );
    place();
    requestAnimationFrame(place);
  }
  addEventListener('resize', place);
  paint();
}
