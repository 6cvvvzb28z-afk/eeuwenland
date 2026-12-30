# Techniek

Bedoeld voor wie verder bouwt (ook voor een volgende sessie die dit project nog niet kent).

## Uitgangspunten

- Gewone JavaScript-bestanden die één naamruimte delen, geladen op volgorde van nummer door `index.html`. Geen bundelaar, geen bibliotheken.
- Een `const` op het hoogste niveau staat niet op `window`. Gedeelde objecten (App, Cloud, Audience, UI, Sound) worden daarom ook expliciet op `window` gezet.
- Namen mogen maar één keer voorkomen: `node test/sim_names.js` controleert dat.
- Alles in het spel is Nederlands, kort en zonder vakwoorden. Geen emoji, eigen pixeliconen.
- Geen AI en geen vrije invoer in het spel. Alles moet zonder internet op een iPhone werken.

## Bestanden

| Bestand | Inhoud |
|---|---|
| `00_core.js` | toeval met zaadgetal, hulpfuncties, tijd |
| `10_names.js` | namen van personen, dorpen, rijken, goden |
| `20_world.js` | wereld maken: hoogte, klimaat, rivieren, bossen, zoeken van paden |
| `30_sim.js` | begintoestand, maten, culturen, gewassen |
| `32_people.js` | bewoners: behoeften, dagritme, werk, reizen, liefde |
| `34_town.js` | dorpen: bouwen, voorraden, akkers, wegen, bruggen |
| `36_realm.js` | rijken: relaties, handel, oorlog, opvolging |
| `38_faith.js` | geloof, profeten, tempels |
| `39_gov.js` | regeringsvormen, onrust, verkiezingen, revolutie, burgeroorlog |
| `40_animals.js`, `42_nature.js` | dieren, seizoenen, brand, bosgroei |
| `44_powers.js`, `45_powers2.js` | goddelijke krachten |
| `46_step.js` | één stap van de simulatie (`simStep(dt)`) |
| `47_audience.js` | gesprekken met vorsten, beleid |
| `48_story.js` | teller en het geschreven verhaal |
| `50_art.js`, `51_buildings.js`, `52_beings.js` | alle tekeningen, door code gemaakt |
| `60_app.js` | snelheid, gereedschap, selectie, volgen |
| `62_gl.js`, `64_draw.js`, `65_scene.js` | tekenen met WebGL2: grond, licht, figuren |
| `66_input.js` | vingers en muis |
| `70_sound.js` | geluid en muziek, volledig berekend |
| `80_icons.js`, `82_ui.js`, `84_cards.js`, `86_start.js` | knoppen, kaarten, overzichten, startscherm |
| `90_cloud.js` | opslaan op de telefoon en, in Claude, ook in de cloud |
| `99_main.js` | starten, de lus, opslaan, bijwerken na afwezigheid |

## Tijd en maat

- Een dag duurt 72 seconden bij gewone snelheid. Een jaar heeft vier dagen, één per seizoen.
- `S` is de toestand van de wereld, `G` de kaart in getallen. Alleen `rnd()` en verwanten gebruiken voor de simulatie, zodat een wereld herhaalbaar is.
- Een vak is 32 tekenpixels. Een mens is ongeveer 10 pixels hoog.
- `View.s` is het aantal schermpunten per vak: onder 6,5 zie je stippen, vanaf 12 figuren, vanaf 36 namen.

## Opslaan

De wereld gaat gecomprimeerd in IndexedDB (`eeuwenland` / `worlds`). In Claude komt er een kopie in de database van de pagina. Een wereld met 1250 bewoners is ongeveer 620 kB.

## Uitbrengen

1. `npm test` en `npm run test:beeld`
2. Versienummer ophogen in `package.json` en `js/60_app.js`, regel toevoegen aan `LOGBOEK.md`
3. Claude: alle bestanden van `index.html`, `css/` en `js/` als pagina publiceren
4. Beginscherm: `npm run build`, daarna de inhoud van `dist/` naar de tak `gh-pages`
