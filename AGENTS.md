# Hinweise für Entwickler und KI-Assistenten

Diese Datei erklärt, wie das Projekt aufgebaut ist und welche Regeln gelten. Stand und Roadmap: [`docs/STAND.md`](docs/STAND.md).

## Grundregeln
- **Sprache:** Kommunikation mit dem Besitzer, Commit-Nachrichten und UI-Texte auf **Deutsch**; UI ist zweisprachig (Türkisch/Deutsch, Muster `'Türkisch · Deutsch'` oder `i18n.ts`).
- **Keine Geheimnisse ins Repo.** Zugangsdaten (Supabase, TURN, Metered) liegen nur als Umgebungsvariablen auf Render. Nie Werte in Code, Commits oder Doku schreiben.
- **Assets:** keine Käufe; fremde Modelle nur mit passender Lizenz und Eintrag in `CREDITS` (`packages/client/src/models.ts`). Keine Ähnlichkeit zu echten Personen.
- **Handy-Leistung zuerst:** neue Effekte sparsam (keine zusätzlichen Lichter, InstancedMesh, Canvas-Texturen statt Downloads); Stufen über `GFX` aus `graphics.ts` abfragen (`GFX.high`, `GFX.low`, `GFX.eco`, `GFX.particles`). Statische Deko mit `mergeStatic` zusammenfassen.
- **Freie Tische bleiben kostenlos.** Alles mit Coins gilt nur an Geld-Tischen.
- `main` wird von Render automatisch deployt – nur Lauffähiges pushen (`npm run build` + Typprüfung).

## Projektaufbau

```
packages/engine/src
  rules.ts      Regeln/Optionen aller Spiele, okeySeats() (2/3/4 Spieler), STAKES
  game.ts       Okey-Spielablauf (Sitzordnung, nextSeat/leftOf, Spielende)
  scoring.ts    Punkte, Seating/Teams (sideOf, TEAMS4)
  evaluate.ts   Hand-Auswertung (Reihen/Paare, 101-Öffnen)
  bot.ts        Okey-Bots · pisti.ts / batak.ts / tavla.ts: eigene Spiele inkl. Bots
packages/engine/test    vitest (66 Tests)

packages/server/src
  index.ts      HTTP + WebSocket: Tische, Lobby, Spiele, Chat, Voice-Signaling, Shop/Wirtschaft,
                exklusive Figuren (/x/<id>.glb), Raum des Besitzers (tableSummary.room)
  protocol.ts   gemeinsame Typen Client/Server (Avatar, Look, PlayerInfo, Nachrichten)
  accounts.ts   Supabase-RPC-Wrapper + Mock-DB (OKEY_MOCK_DB=1)
packages/server/exclusive   verschlüsselte GLBs (AES-256-GCM: iv | tag | ciphertext)

packages/client/src
  main.ts       Lobby, Tisch-UI, Einstellungen, Chat (größte Datei)
  mainmenu.ts   Hauptmenü (Navigation, Spielauswahl, Welten-/Tischübersicht)
  graphics.ts   Grafikstufen, Geräteerkennung, FPS-Wächter (GFX.*)
  pbr.ts        Foto-Texturen (public/tex, Poly Haven CC0): pbr(), boxUV() (Kacheln in Welt-Metern), texBox(), hipRoof()
  batching.ts   statische Meshes zusammenfassen (mergeStatic, batchTree)
  scene.ts      3D-Welt: Kahvehane, Garten, Tische, Kamera, Tageszeit, setRoom(), Außenwelt
  rooms.ts      Welten-Themen (Eski, Gece, Modern, Boğaz, Bahçe, VIP=room_deluxe); outdoor-Welten blenden shellRoom/shellGarden aus
  bahce.ts      Bahçe-Garten mit Mangal · deluxe.ts: VIP-Salon + Aquarium
  seaside.ts    Bosporus-Außenwelt für Boğaz · city.ts: 3D-Stadt (setStreet an/aus)
  avatar.ts     Comic-Figuren, Namensschild · realbody.ts: realistische Figuren
  realextras.ts Zubehör realistischer Figuren (Mützen, Brillen, Bart, Schmuck)
  editor.ts     Charakter-Editor · economy.ts / shopData.ts / preview.ts: Wallet, Shop, Vorschau
  tutorial.ts   Touren DE/TR · drinks.ts: Getränke · istaka.ts: Okey-Brett-UI
  sound.ts, menuMusic.ts, media.ts, voice.ts: Audio, Musik, TV, Sprachchat
```

## Datenbank (Supabase)
Zugriff nur über RPC-Funktionen mit `p_token` (SECURITY DEFINER), Benutzer per `okey_uid(token)`.
- Accounts/Statistik: `okey_users` (u. a. `is_admin`), Statistik-Tabellen
- Wirtschaft: `okey_wallet` (coins, xp, level, owned, equipped, last_bonus), `okey_shop` (item, kind, price, min_level, sort),
  Funktionen `okey_wallet`, `okey_shop_list`, `okey_buy`, `okey_equip`, `okey_daily`, `okey_money` (nur mit Server-Geheimnis)
- Exklusive Figuren: `okey_exclusive(model, user_id, key)`, `okey_my_exclusives`
- Shop-Arten (`kind`): tiles, felt, tavla, fx, title, frame, room
- Fehler-Schlüssel: notEnoughCoins, alreadyOwned, needLevel, levelOnly, locked, bonusTaken, unknownItem, forbidden

Neuer Shop-Artikel = Zeile in `okey_shop` **und** in der Mock-Liste (`accounts.ts`, `M_SHOP`) **und** Name/Beschreibung in `shopData.ts` (`SHOP_META`) **und** ggf. Vorschau in `preview.ts`.

## Testen
```bash
npm test                                      # Engine
npx tsc --noEmit -p packages/client           # Client-Typen
cd packages/server && OKEY_MOCK_DB=1 PORT=3311 npx tsx src/index.ts   # Server mit Mock-DB
```
Mock-Variablen: `OKEY_TEST_COINS` (Startguthaben), `OKEY_TEST_EXCL_KEY*` (Test-Schlüssel exklusiver Figuren).
Für Screenshots eignet sich Puppeteer mit Chrome/SwiftShader; im Client gibt es Debug-Hooks unter `window.__okey`
(`world.debugCam = {pos, look}`, `world.setRoom(item)`, `world.sitAt(seat)`, `world.placeOrder(seat, item)`).
`lab.html` (`src/lab.ts`) zeigt Figuren einzeln, z. B. `lab.html#acc=1&stand=1`.

## Konventionen
- TypeScript strict, ES-Module, Imports mit `.ts`-Endung.
- Prozedurale Geometrie bevorzugt; für realistische Oberflächen die geteilten Foto-Texturen aus `pbr.ts` nutzen (WebP, Farbe ≤1024, Normal 512, Normal-Maps nur ab „mittel“). Dateien in `public/` als komprimierte GLB/WebP.
- Stil: traditionell türkisch (Naturstein, alter Putz, Holz, Tonziegel). Keine modernen Gebäude oder westlichen Café-Möbel.
- Kein `transmission`-Glas: es zwingt three.js zu einem zweiten Durchgang für die ganze Szene (`models.ts` ersetzt es beim Laden).
- Neue Avatar-Felder sind optional, alte Spielstände müssen unverändert aussehen.
- Commit-Nachrichten: deutsch, erste Zeile = was sich für Spieler ändert.
