# Okeyhane

Multiplayer-Brettspiele in einem türkischen Kahvehane, im Browser und als installierbare App (PWA) für Handy und PC.
Man läuft in 3D durchs Kahvehane, setzt sich an einen Tisch und spielt mit Freunden oder Bots, mit Sprach- und Text-Chat,
Fernseher, Nargile und Ahmet, dem Çaycı.

**Live:** https://okeyhane.onrender.com (Render, Auto-Deploy von `main`)

> Aktueller Stand, Roadmap und offene Punkte: [`docs/STAND.md`](docs/STAND.md)
> Hinweise für Entwickler und KI-Assistenten: [`AGENTS.md`](AGENTS.md)

## Spiele

| Spiel | Modi und Regeln |
|---|---|
| **Okey** | Standard, 101 Okey, Perişan · 2, 3 oder 4 Spieler · Eşli (2 gegen 2) oder alle gegen alle · Taş Çalma, Schwer-Modus, Zug-Timer, viele Regel-Schalter |
| **Pişti** | 2 oder 4 Spieler, Zielpunkte, Kapalı Pişti (Bluff), Pişti mit letzter Karte einstellbar |
| **Batak** | İhaleli, Eşli, Gömmeli · Ihale, Koz, Gömme, Spielende nach Punkten oder Händen |
| **Tavla** | eigene Tavla-Ecke, Zugvorschau beim Antippen |

Freie Plätze füllen Bots. Der Tischbesitzer stellt die Regeln ein, alle sehen sie.

## Was drin ist

| Bereich | Funktionen |
|---|---|
| **Kahvehane** | Ego-/Third-Person, Laufen (WASD, Joystick, Controller), Garten mit Platane und Lichterkette, echte 3D-Stadt mit Autos und Ampeln, Tageszeit mit Sonne/Mond/Sternen, Fernseher, Nargile mit Rauch, NPC-Gäste, Ahmet bringt Bestellungen |
| **Welten (Shop)** | Klassisch · Eski · Gece (immer Nacht, Regen) · Modern · Bahçe (Villengarten mit Meerblick, Kameriye, Pool, Mangal, Adana-Kebap) · Boğaz (Bosporus, Aquarium) · VIP-Salon (Nussbaum, Leder, Marmor, Aquarium). Die Welt des Tischbesitzers gilt für alle am Tisch. |
| **Charakter** | Comic-Figur oder realistische Figur. Realistisch: Körper, Hautton, Frisur, Bart, Schnurrbart, Körperbau, Kleidung/Farben, Kasket/Takke/Bere/Fes, Brillen, Schmuck, Zigarre/Zahnstocher, Berufsfiguren. Dazu 7 Stimmen mit Hörprobe. Account-exklusive Figuren (verschlüsselt). |
| **Tisch** | Privat/öffentlich, 5-stelliger Code, Lobby-Liste, Zuschauer, Kick, Tischbesitz abgeben, Revanche, Bot-Platz übernehmen |
| **Spielgeld** | Geld-Tische (nur Okey, nur mit Account): Einsatz 1k–100k, 5 % Rake, Bots zahlen nichts. Level/XP, täglicher Bonus, Shop (Räume, Steine, Filz, Tavla, Effekte, Titel, Rahmen) mit 3D-Vorschau. Bestellungen kosten an Geld-Tischen Coins. Freie Tische bleiben kostenlos. |
| **Kommunikation** | Sprachchat (WebRTC mit TURN), Text-Chat mit Einblendung oben, Schnellsprüche, Emote-Rad, Augen-Signale |
| **Fernseher & Musik** | YouTube/Twitch synchron für den Tisch, Radio, eigene Musik. Musik am Tisch standardmäßig aus. |
| **Accounts** | Registrierung/Login, Freunde, dauerhafte Statistik und Rangliste pro Spiel (Supabase) |
| **Grafik** | Stufen Ultra/Hoch/Mittel/Niedrig/Spar, automatische Erkennung, FPS-Wächter senkt Qualität bei Rucklern, FPS-Anzeige |
| **Handy** | Nur Querformat, Touch-Steuerung, Sparmodus (30 fps), Musik anderer Apps läuft weiter (iOS), Audio stoppt im Hintergrund |
| **Tutorial** | 3 Touren (Menü, Kahvehane, Spiel) auf Deutsch und Türkisch |
| **Sprachen** | Türkisch und Deutsch |

## Starten (lokal)

```bash
npm install
npm run build      # baut den 3D-Client (Vite)
npm start          # Server auf http://localhost:3000
```

Ohne Supabase-Zugang läuft der Server mit einer Test-Datenbank im Speicher:

```bash
cd packages/server
OKEY_MOCK_DB=1 PORT=3311 npx tsx src/index.ts
```

Tests und Werkzeuge:

```bash
npm test                                   # Regel-Engine (66 Tests, vitest)
npm run simulate -- perisan 42             # 4 Bots spielen ein Spiel
npx tsx packages/server/scripts/e2e.ts     # Multiplayer-Test gegen laufenden Server
npx tsc --noEmit -p packages/client        # Typprüfung Client
```

## Aufbau

```
packages/engine   Regel-Engine: Okey (Standard/101/Perişan, 2–4 Spieler), Pişti, Batak, Tavla, Bots – reine Logik + Tests
packages/server   Node + ws: liefert den Client aus, WebSocket-Spielserver, Accounts/Wirtschaft über Supabase-RPCs
packages/client   Vite + Three.js: Menü, Editor, 3D-Kahvehane, Tisch-UI, Shop, Tutorial
```

Mehr Details zu Dateien, Datenbank und Konventionen: [`AGENTS.md`](AGENTS.md).

## Online stellen (Render)

`render.yaml` beschreibt den Dienst (Node, `npm install && npm run build`, `npm start`, Health-Check `/health`).
Benötigte Umgebungsvariablen auf Render (Werte nie ins Repo):

| Variable | Zweck |
|---|---|
| `SUPABASE_URL`, `SUPABASE_KEY` | Accounts, Statistik, Wirtschaft, exklusive Figuren |
| `TURN_HOST`, `TURN_USERNAME`, `TURN_CREDENTIAL` | TURN-Server für den Sprachchat |
| `METERED_APP`, `METERED_API_KEY` | alternativer TURN-Zugang (Metered) |
| `OKEY_SECRET` | optional: Server-Geheimnis für Coin-Buchungen |

## Credits

Alle fremden Modelle, Texturen und Stimmen stehen im Spiel unter **Menü → © Credits** (Quelle: `packages/client/src/models.ts`, `CREDITS`).
Unter anderem: Quaternius (CC0), Sketchfab-Autoren (CC BY), CGTrader (Royalty Free), ElevenLabs-Stimmen, Avaturn.
