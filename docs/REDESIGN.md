# Redesign – Bestandsaufnahme und Plan

Stand: 8. Dezember 2026. Grundlage: Vorgabe „Complete Visual Redesign & 3D World Upgrade“ plus Zusatz „Performance und Gerätekompatibilität“.

## Entscheidungen des Besitzers
- **GÖREVLER entfällt** (keine Quests/Achievements, wie zuvor festgelegt).
- **Welten hängen weiter am Tisch:** Der Raum des Tischbesitzers gilt für alle am Tisch. Neu ist eine Übersicht, die pro Welt zeigt, wie viele Tische und Spieler es gibt. Kein Server-Umbau zu getrennten Welten.
- **Neue Welten (Bahçe, VIP-Salon) sind Shop-Artikel**, Klassisch bleibt kostenlos.
- **CC0-Assets dürfen geladen werden** (Lizenz prüfen, lokal ablegen, in `CREDITS` eintragen).

## 1. Was gut funktioniert
- Regel-Engine (66 Tests) für Okey (Standard/101/Perişan, 2–4 Spieler), Pişti, Batak, Tavla; Bots.
- Multiplayer: Tische, Codes, Lobby, Zuschauer, Revanche, Voice (WebRTC/TURN), Chat, Emotes.
- 3D-Kahvehane mit Garten, 3D-Stadt, Tageszeit, Ahmet, Getränke, Nargile.
- Raum-System (`rooms.ts`): Themen ersetzen Boden/Wände/Decke, blenden Klassik-Teile kategorisch aus; Außenwelt wechselt (Bosporus, Regen).
- Wirtschaft/Shop mit Vorschau, Accounts, Statistik, Tutorial, DE/TR.

## 2. Was optisch veraltet oder unfertig wirkt
- **Hauptmenü:** eine Karte mit vielen gleichrangigen Knöpfen (Tisch erstellen, Geld-Tisch, Code, Zuschauen, offene Tische, Freunde, Statistik, Einstellungen). Wirkt wie ein Formular, nicht wie ein Spielmenü. Keine Spielauswahl, keine Welten-Übersicht.
- **Lobby-Liste:** reine Textzeilen ohne Welt, Einsatz oder Vorschau.
- **Charakter-Editor:** lange Liste von Chips, kleine Vorschau ohne Drehen/Kamera-Wechsel.
- **Tische:** in allen Welten gleich (grüner Filz, gleiche Stühle).
- **Bahçe:** nur der Vorgarten mit Platane, kein eigener Garten mit Mangal.

## 3. Modelle, die ersetzt oder ergänzt werden sollten
- Tische/Stühle je Welt (Garten-, VIP-Leder-, Boğaz-Holzstühle).
- Bäume und Pflanzen für Bahçe (aktuell Low-Poly-Kugeln).
- Charaktere: Quaternius-Basis bleibt (CC0, rigged); Zubehör prozedural; Tespih fehlt bei realistischen Figuren.

## 4. Benötigte neue Assets
Bevorzugt prozedural (keine Abhängigkeit, kleine Downloads). CC0-Dateien nur, wo prozedural deutlich schlechter aussieht (z. B. Bäume, Charakter-Animationen), über GitHub/npm erreichbar oder vom Besitzer geschickt.

## 5. Technische Änderungen
- **Neues Menü** als eigener Bildschirm mit Navigation (OYNA, MASALAR, ARKADAŞLAR, KARAKTERİM, MAĞAZA, İSTATİSTİKLER, AYARLAR), Spielauswahl als Karten, Welten-/Tischübersicht. Bestehende Fenster (Freunde, Statistik, Einstellungen, Shop, Editor) werden weiterverwendet und optisch vereinheitlicht.
- **Server:** Lobby-Einträge um Welt (`room`) und Einsatz erweitern; Zähler pro Welt (auch private Tische, nur Anzahl).
- **Grafik:** neues Stufensystem (siehe unten).
- **Welten:** `rooms.ts` um Bahçe und VIP erweitern; Welten werden beim Wechsel entladen (Geometrien/Texturen freigeben) statt im Cache zu bleiben.

## 6. Performance-Risiken
- Alle Raum-Themen bleiben nach dem ersten Laden im Speicher (Map `themes`) → beim Wechsel entsorgen.
- Stadt wird immer geladen, auch in Welten, die sie ausblenden.
- Keine automatische Absenkung bei niedrigen FPS; Handy wählt pauschal „niedrig“.
- Renderauflösung nur grob nach Stufe begrenzt.
- Schatten nur in „hoch“, dann für alles.

## Grafikstufen (neu)
| Stufe | Gerät | Renderauflösung | Schatten | Effekte |
|---|---|---|---|---|
| Ultra | starker PC | bis 2× | weich, 2048 | alles, mehr Partikel |
| Hoch | PC/Laptop | bis 1.5× | 1024 | alles |
| Mittel | schwacher Laptop / iPad | 1× | aus | reduziert |
| Niedrig | Handy | 0.85–1× | aus | stark reduziert |
| Spar | sehr schwach | 0.75×, 30 fps | aus | minimal |

- **Auto-Erkennung:** GPU-Name (`WEBGL_debug_renderer_info`), Touch, Bildschirm, Gerätespeicher, Kerne. Integrierte Grafik bekommt höchstens „Hoch“.
- **FPS-Wächter:** misst laufend; fällt der Schnitt dauerhaft unter das Ziel (60 bzw. 30), wird erst die Renderauflösung, dann die Stufe gesenkt. Nur wenn der Spieler „Automatisch“ gewählt hat.
- Manuell einstellbar in den Einstellungen.

## Umsetzungsreihenfolge
1. Menü (Hauptmenü, Spielauswahl, Welten-/Tischübersicht, Designsystem)
2. Adaptives Grafiksystem
3. Welten: Bahçe mit Mangal, VIP-Salon, Boğaz mit Aquarium und Sonnenuntergang; Tische je Welt
4. Charaktere: Editor-Vorschau, Tespih, Animationen
5. Tests und Doku

## Grenzen
Echte Gerätetests (iPad, Handy, Laptop) kann nur der Besitzer machen. Hier wird mit Software-Rendering gemessen; die FPS-Werte daraus sind nur Vergleichswerte zwischen den Stufen.
