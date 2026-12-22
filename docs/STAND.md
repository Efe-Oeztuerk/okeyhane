# Stand des Projekts

Letzte Aktualisierung: **8. Dezember 2026 (Redesign Teil 1)** · Commit-Historie: `git log --oneline` (über 100 Commits)

## Fertig

### Spiele
- [x] Okey: Standard, 101, Perişan mit allen Regel-Schaltern
- [x] Okey mit 2, 3 oder 4 Spielern, Eşli oder alle gegen alle (auch 1 gegen 1 ohne Bots)
- [x] Pişti (2/4 Spieler, Kapalı Pişti, echte Kartengrafik)
- [x] Batak (İhaleli, Eşli, Gömmeli, Ihale/Koz/Gömme)
- [x] Tavla (eigene Ecke, Zugvorschau)
- [x] Bots für alle Spiele, Revanche, Punktezettel, Sieger-/Verliererpose

### Kahvehane & Grafik
- [x] 3D-Kahvehane mit Garten, 3D-Stadt, Tageszeit, Sonne/Mond/Sterne
- [x] Ahmet (Çaycı) nimmt Bestellungen auf und bringt sie (Çay, Kahve, Oralet, Sahlep, Wasser, Nüsse, Dose)
- [x] Saubere Getränke (İnce-belli-Glas, Finjan, Sahlep, Lokum), Nussbaum-Beistelltische, weicher Nargile-Rauch
- [x] Räume als Shop-Artikel: Eski, Gece, Modern, Boğaz, Deluxe (Raum des Tischbesitzers gilt für alle)
- [x] Außenwelt passt sich an: Boğaz = Bosporus-Promenade mit Meer, Fähre, Brücke, Möwen; Gece = Nacht + Regen
- [x] Grafikstufen hoch/niedrig + Sparmodus fürs Handy

### Redesign (Dez 2026, siehe docs/REDESIGN.md)
- [x] Neues Hauptmenü: OYNA, MASALAR, ARKADAŞLAR, KARAKTERİM, MAĞAZA, İSTATİSTİKLER, AYARLAR; Spielauswahl als Karten; Welten-/Tischübersicht mit Vorschaubildern
- [x] Adaptive Grafik: Ultra/Hoch/Mittel/Niedrig/Spar, Auto-Erkennung, FPS-Wächter, FPS-Anzeige, statische Teile zusammengefasst, Welten werden entladen
- [x] Bahçe als offener Villengarten mit Meerblick, Kameriye, Pool, Tuğla-Mangal; Adana-Kebap nur dort bestellbar
- [x] Kahvehane von außen: Natursteinsockel, Holzfenster und Flügeltür, vorkragendes Fachwerk-Obergeschoss auf Konsolen, Walmdach mit Tonziegeln, Weinlaube statt Markise
- [x] Altes Viertel statt moderner Stadt: osmanische Fachwerkhäuser (CC0-Modell als Instanzen), Kopfsteinpflaster, Gusseisen-Laternen, Fenster leuchten abends
- [x] Innen: alte Dielen, alter Putz, Bretterdecke (Poly-Haven-Fototexturen, CC0)
- [x] Leistung: Teeglas mit „Transmission“ verdoppelte alle Zeichnungen → behoben (Zeichenaufrufe im Sitzen etwa halbiert)
- [x] VIP-Okey-Salon (ersetzt Deluxe), Aquarium am Bosporus, Möbel je Welt
- [x] Charakter-Editor mit drehbarer Vorschau, Kameraansichten, Reitern; Tespih für realistische Figuren
- [x] Boğaz mit echtem 3D-Ufer (Hügel, Häuser, Zypressen, Moschee, Turm, Fensterlichter am Abend), Holz-Yalıs mit Erkern, Stadtdampfer und Kayıks
- [x] Bahçe: traditionelles Konak (Yalı-Bauweise) statt moderner Villa, weiche Laubbäume und Zypressen
- [x] Innen: Sedir mit Kilim-Kissen, İznik-Teller, Çaydanlık, Cezves an der Messingstange, Baklava, Simit-Ständer, Kupferlampen, Holztheke mit Kassetten
- [x] Tag-Himmel mit Wolken (Foto-HDRI als Bild), Gras-Textur in Bahçe und hinter Boğaz
- [x] Menüfenster: immer nur eins offen; Tippen daneben schließt (auch am Handy)
- [x] Grafikerkennung: Radeon 780M/880M gilt als „hoch“, schwächere AMD-iGPUs als „mittel“

### Charakter
- [x] Comic-Figuren mit vielen Optionen
- [x] Realistische Figuren (Quaternius + Berufsfiguren): Körperbau, Bart, Schnurrbart, Mützen, Brillen, Schmuck, Zigarre
- [x] Kleidung der realistischen Figuren: saubere runde Kragen, Bündchen, Gürtel, Stoffstruktur; Berufsfiguren weich schattiert
- [x] Emote „Takla at“ (Salto aus Bewegungsdatei, Kamera wechselt dabei in die 3. Person; Comic- und Berufsfiguren hüpfen stattdessen)
- [x] 7 KI-Stimmen mit Hörprobe
- [x] Account-exklusive Figuren (verschlüsselt im Repo, Schlüssel in Supabase), Admin sieht alle

### Online
- [x] Accounts, Freunde, Lobby, dauerhafte Statistik + Rangliste
- [x] Sprachchat (WebRTC + TURN), Text-Chat mit Einblendung, Emotes
- [x] Spielgeld: Geld-Tische (Okey), Level/XP, täglicher Bonus, Shop mit Vorschau, Bestellungen kosten Coins
- [x] Tutorial DE/TR, übersichtlicheres Menü, Einstellungen in Reitern

### Handy
- [x] Querformat, Touch-Bedienung, PWA installierbar
- [x] iOS: Musik anderer Apps läuft weiter, Audio stoppt im Hintergrund

## Als Nächstes (vom Besitzer gewünscht)

**Etappe 2 – neue Shop-Artikel**
- [ ] Nargile-Sammlung + Rauchfarben
- [ ] Tespih
- [ ] Çay-Gläser- und Finjan-Designs
- [ ] Sitzplätze/Stühle
- [ ] Tavla-Würfel
- [ ] Namensfarbe
- [ ] Profilhintergrund
- [ ] (vielleicht) Siegesanimation

**Etappe 3 – Designs aufwerten**
- [ ] Steine, Filzmuster, Tavla-Intarsien, stärkere Effekte, animierte Rahmen

**Etappe 4 – Gemeinschaft**
- [ ] Reichtums-Rangliste
- [ ] Turniere
- [ ] Geld verschenken („Gönn“)
- [ ] Kahvehane-Upgrades
- [ ] Trinkgeld für Ahmet

**Redesign – offen**
- [ ] Türkische Details innen: Çaydanlık, Kupfer-Cezve, Simit/Baklava, traditionelle Lampen und Wanddeko, Sitzbänke (Sedir)
- [ ] Boğaz: Yalı-Nachbarn mit Holzfassade, Promenade/Skyline aufwerten
- [ ] Neue Charaktermodelle (CC0) mit besseren Gesichtern/Händen, Aufstehen/Hinsetzen-Animationen
- [ ] Spielsteine: Animation beim Aufnehmen/Sortieren, Istaka-Materialien
- [ ] LOD für entfernte Objekte, komprimierte Texturen (KTX2)
- [ ] Echte Gerätetests (iPad, Handy, Laptop) mit FPS-Anzeige

**Bekannte Kleinigkeiten**
- [ ] Gece: Seitennische mit Gassenfenster ist noch hell
- [ ] Kasket ist eher rund als flach

## Bewusst nicht gewünscht
- Kartenrücken als Shop-Artikel
- Tägliche Quests, Achievements, Glücksrad („Spielspaß“-Mechaniken)

## Vorschläge ohne Entscheidung
Dampf über Getränken, Wetter, Ayran/Demli/Açık çay, Account löschen (DSGVO), räumlicher Sprachchat, Blockieren/Melden, mehr Sitz-Animationen.

## Regel: neue Grafik nur in Ultra
Alles, was die Welt hübscher, aber teurer macht (Foto-Himmel, Foto-Gras, Passanten, Angler, Händlerwagen, Tauben), läuft nur mit `GFX.ultra`.
Alle anderen Stufen behalten den schlanken Look davor (gemalter Himmel und Rasen, keine Figuren). Neue Grafik-Ideen bitte genauso hinter `GFX.ultra` setzen.

## Menü-Design (Osmanisch) und Vorschaubilder
- `style.css` (Ende der Datei): einheitliches Theme für Hauptmenü, Fenster, Knöpfe, Eingaben; Handy-Regeln dort (`body.phone`, Seitenleiste ohne Abschneiden, Startseite ohne Scrollen).
- M-Taste / 📺: zweites Drücken schließt das TV-Fenster wieder (`openMedia`, `data-media`).
- Welt-Vorschaubilder `public/worlds/*.webp` neu aus dem aktuellen Look (Ultra) erzeugt, 480×270.
- Nachthimmel mit Sternen (`public/tex/sky_night.webp`, Poly Haven Blue Lagoon Night, CC0) nur in Ultra.

## Weltrand und Chill-Plätze (Boğaz / Bahçe)
- Kamera-Sichtweite in Außenwelten 1600 m + Nebel (Farbe je Tageszeit), Himmelskuppel schreibt nicht mehr in den Tiefenpuffer → Welt endet nicht mehr abrupt; `seaside.ts`: Fernland-Fläche, Hügelring rundum, Meer bis zum Horizont.
- `RoomTheme.spots`: Chill-Plätze (Bahçe: Sofa, 2 Sessel, 2 Pool-Liegen) als Lounge-Keys `r0…`; Server erlaubt `/^(tv[01]|c[0-3]|r\d{1,2})$/`. Man sitzt dort nur, ohne Okey-Tisch.

## Welt „Toraman · Belediye altı“ (`room_toraman`)
- Eigenes Dorfmodell (Büyük Toraman): `public/models/toraman.glb` (Mobil-Fassung des Entwicklers, 4,9 MB, Farb-Texturen, ab Stufe „hoch“) und `toraman_lite.glb` (darunter, ohne Texturen, mit @gltf-transform erzeugt). Normal-Maps werden beim Laden entfernt (auf einem iPhone waren Wände mit Normal-Map schwarz).
- `toraman.ts`: Die Spieltische stehen auf der Pergola-Terrasse vor dem Rathaus (Belediye binası) an den Plätzen der Terrassentische des Modells (`TABLES`, Raum-Koordinaten x −7,3). Das Dorfmodell wird unverändert um 21° gedreht (`YAW`) und verschoben (`SHIFT`); die Halle (Erdgeschoss) liegt bei x −4,4…6,6 / z −5,6…23 und bleibt begehbar. Terrassenmöbel des Modells werden nur an unseren Tischplätzen entfernt. `RoomTheme.tables` verschiebt die Tische (`scene.ts`: `spotGroups`, `SPOTS` wird je Welt umgeschrieben, `spotHome` = Standard); `RoomTheme.tvs` hängt die vier Fernseher als Holztafeln an den Terrassenrand. Licht: 2 Punktlichter auf der Terrasse (Tag 4, Abend 8, Nacht 14; nicht auf „low“).
- Eingang zur Halle: Doppeltür in der Westfassade (`DOOR`); Stufen/Bordsteine unter 0,5 m werden im Raster ignoriert, Balkone/Vordächer/Pergola-Balken (über 1,9 m) ebenfalls.
- Geländerand: aus den offenen Kanten von `Terrain_Mesh` wird ein 110 m langer Saum bis zum Fernland gezogen (kein Absturz am Rand). Nicht begehbar jenseits des Modells, aber sichtbar.
- Fernkulisse (nur Ultra): `public/models/toraman_far_v2.glb` (Dateiname mit Version, damit Browser die alte graue Fassung nicht aus dem Cache laden) (3,9 MB) = das komplette Büyük Toraman (Datei `bueyuektoraman_welt.glb`, 47 MB, 836k Dreiecke) ohne den begehbaren Ausschnitt, mit Vertexfarben (COLOR_0) statt Texturen, stark vereinfacht (meshoptimizer), Bäume nur im Umkreis von 220 m; ca. 207k Dreiecke. Gleiche Koordinaten wie das Ausschnittsmodell (volle Koordinaten = Ausschnitt + (189,5; 1516,4; 45)). Sichtbar bis zum Dunst; auf Ultra ist ein 80-m-Ring um den Ausschnitt zusätzlich begehbar (Boden, Häuser, Moscheen und Baumstämme des Fernmodells fließen nachträglich ins Begehbarkeitsraster, `tryExtend` in `toraman.ts`), darüber hinaus unsichtbare Grenze. Hoch/Niedrig: nur der Ausschnitt. Erzeugt mit @gltf-transform (Skript lag im Scratchpad; Schritte: Abdeckung des Ausschnitts in 2-m-Zellen rastern, Dreiecke darin streichen, Texturen → entfernt (Material weiß, vorhandene COLOR_0 bleiben, fehlende werden mit der Texturmittelfarbe als COLOR_0 ergänzt), `simplify`, `quantize`).
- Dorfbewohner: `people.ts` `Crowd` mit `roam` (freies Umherlaufen von Ziel zu Ziel, Wartezeiten, Hindernisse über `walk.blocked`): ultra 14, hoch 8, darunter keine.
- Laufen: 3,0 m/s, Rennen 5,2 (Shift / 🏃-Knopf), Ducken 1,2 (Strg oder V / ⤓-Knopf), Springen (Leertaste / ⤒-Knopf, ca. 0,7 m). Knöpfe erscheinen nur im Gehen (`walk-only`).
- Man kann das ganze Dorf ablaufen: `RoomTheme.walk` (Bodenhöhe per Raycast mit Cache gegen Gelände, Straßen und Pflaster – auch der Hallenboden –, Begehbarkeitsraster 0,5 m aus Wänden, Mauern, Masten, Autos, Baumstämmen; Dach-/Bodenflächen der Häuser füllen das Raster, außer in der Halle). `scene.ts`: `collide` nutzt `walk`, Kamera/Figuren folgen der Höhe (`gy`). Außen: Fernland, Hügelring, Dunst.
- Shop: `room_toraman` (600000 Coins, Level 7) – auch in Supabase `okey_shop` eingetragen.
