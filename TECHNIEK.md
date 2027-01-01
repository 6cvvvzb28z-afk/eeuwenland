# Techniek

Bedoeld voor wie verder bouwt (ook voor een volgende sessie die dit project nog niet kent).

## Uitgangspunten

- Gewone JavaScript-bestanden die één naamruimte delen, geladen op volgorde van nummer door `index.html`. Geen bundelaar, geen bibliotheken.
- Een `const` op het hoogste niveau staat niet op `window`. Gedeelde objecten (App, Cloud, Audience, UI, Sound) worden daarom ook expliciet op `window` gezet.
- Namen mogen maar één keer voorkomen: `node test/sim_names.js` controleert dat.
- Alles in het spel is Nederlands, kort en zonder vakwoorden. Geen emoji, eigen pixeliconen.
- Geen AI en geen vrije invoer in het spel. Alles moet zonder internet op een iPhone werken.

## De weg vinden in de code

De regels zijn lang en alle bestanden delen één wereld van namen. Zoek dus niet met `grep` door hele regels, maar zo:

- `node test/wie.js planSite` : waar staat het, wie omhult het, wie gebruikt het (over alle bestanden, volledig), en wat gebruikt het zelf. `node test/wie.js .polder` doet hetzelfde voor een veld: wie schrijft het, wie leest het. `--kort` geeft alleen de aantallen.
- `node test/sim_names.js js`, `sim_fields.js js`, `sim_undef.js` : botsende namen, velden met twee betekenissen, namen die niet bestaan.
- Graphify (gekoppeld aan de GitHub-map, kent alleen wat op `main` is gepusht): goed voor "waar wordt dit geregeld?" in gewone taal (`graphify_rank_files`, `query_graph`), om iets op naam te vinden (`graphify_find`) en voor aanroepen binnen één bestand. Aanroepen tussen bestanden mist hij bijna allemaal, omdat het spel geen imports heeft; gebruik daarvoor `wie.js`.

## Bestanden

| Bestand | Inhoud |
|---|---|
| `00_core.js` | toeval met zaadgetal, hulpfuncties, tijd |
| `10_names.js` | namen van personen, dorpen, rijken, goden |
| `20_world.js` | wereld maken: hoogte, klimaat, rivieren, bossen, zoeken van paden |
| `22_sea.js` | de zeebodem: `coastDist` (afstand tot de kust), `seaFloor` (diepte, zandbanken); getekend in `62_gl.js` (`seaCol`, deining, golven) |
| `30_sim.js` | begintoestand, maten, culturen, gewassen |
| `31_ages.js` | de lange tijden: Dageraad, Lange Dag, Schemering, Lange Winter, Lange Nacht; welk seizoen het land heeft, hoe donker en hoe koud |
| `32_people.js` | bewoners: behoeften, dagritme, werk, reizen, liefde |
| `34_town.js` | dorpen: bouwen, voorraden, akkers, wegen, bruggen |
| `35_units.js` | soorten soldaten per volk (`UNIT`), wie van wie wint (`BEATS`), wie wat wordt (`drill`) |
| `35_battle.js` | veldslagen: opstellen, stilte, pijlen, botsing, vlucht (`S.battles`, `battleStep`, `battleInfo`), wie wie tegemoet gaat (`sortie`, `askFriends`) en wat er achterblijft (`S.fields`) |
| `35_siege.js` | belegeringen: kamp, machines per volk (`aimEngine`, `MACHINE`), dichte poorten (`gateKeep`, `t.shut`), over de muur (`overWall`), honger en alle aflopen (`siegeTick`, `siegeTurn`, `siegeInfo`) |
| `35_war.js`, `69_war.js` | oorlog zoals je hem ziet: `armyInfo`, `warInfo`, ring per soldaat, vaandels, routes, belegerde steden |
| `36_realm.js` | rijken: relaties, handel, oorlog, opvolging |
| `37_sea.js`, `69_ships.js` | de zee: boten, handel, ontdekken, kolonies (in aanbouw) |
| `37_sea.js`, `69_ships.js` | schepen: `S.boats`, `boatCard(b)`, routes per haven (`seaFlood`, `SEAV`); tekenen met `shipsDraw` |
| `37_vloot.js`, `37_zeeslag.js`, `69_vloot.js`, `69_zeeslag.js` | legers over zee, landingen en zeeslagen (`S.seabat`, `seaBattleInfo`), wrakken |
| `37_verzee.js` | varen over een oceaan: zoeken in vakken van 8 bij 8 tegels (`ozOpen`), alleen het laatste stuk tegel voor tegel |
| `38_ontdek.js`, `88_land.js` | ontdekkingsreizen: `seaLands()` (land met naam, vinder en vreemde plant), wat een volk kent; namen en kaart op het scherm |
| `38_kolonie.js`, `38_vrij.js` | koloniën: stichten, schepen uit het moederland, de buren die er al wonen, en later vrij willen zijn; `colonyInfo(t)` |
| `38_blokkade.js` | een vloot voor een haven: leger met `k: 'blok'`, `t.block` |
| `45_oceaan.js`, `69_oceaan.js` | vaste lijnen over de oceaan (`S.lijn`), konvooien, `lineInfo(t)`; de stippellijn met naam van ver |
| `38_faith.js` | geloof, profeten, tempels |
| `39_gov.js` | regeringsvormen, onrust, verkiezingen, revolutie, burgeroorlog |
| `39_samen.js` | volken in één land: wat ze van elkaar vinden (`r.duld`, `duldOf`), wie welkom is, wijken (`t.sam`) en hoe ze samen leven; `samenInfo(t of r)` |
| `39_huizen.js` | koningshuizen: naam, wapen en leden (`S.houses`, `p.hu`), het boek van de doden (`S.tree`), en voor de schermen `houseInfo(id)`, `familyTree(id, opties)`, `personOf(id)`, `houseOf(p)`, `houseList()`, `kinWord(p, q)` |
| `40_animals.js`, `69_fauna.js` | dieren: soorten per streek, jagen, jongen, vee, vogels |
| `41_land.js` | land met hoogte: graven, ophogen, scheuren, kuilen die vollopen |
| `42_nature.js` | seizoenen, weer, brand, bosgroei |
| `42_regrow.js` | verbrand land wordt weer groen: bloemen, struiken, jonge bomen (`S.regrow`, `S.burnAt`) |
| `43_plan.js`, `67_village.js` | plattegrond van dorpen en steden, straten, muren, erven |
| `43_paden.js` | paden in het gras ruimen zichzelf op: geen rare rondjes of dubbele lijnen |
| `43_works.js` | grondwerk: `S.works` (graven, dragen, storten, boekhouding), `G.kad` (grond door mensen gemaakt: kade, dam, dijk, bouwput), `workStart(t, soort, graven, storten)`, `boatsOff(i)` haalt schepen weg waar water land wordt |
| `43_haven.js`, `67_haven.js` | havens in drie stappen: `t.hv`, plek zoeken (`basinSite`), gebouwen en sjouwers op de kade, `quayLoose` ruimt een oude houten kade op; tekenen met `havenDraw` |
| `43_vest.js`, `67_vest.js` | de ronde ring: `vestLine` (lijn om de huizen), `t.vs` (wal, gracht, bruggen), muren met `w.v = 2`, ringen `t.wall` tot `t.wall4` via `wallsOf(t)`; tekenen met `drawVest`. Poorten erbij: `vestGate(t, w, x, y, far)` (ook in schuine stukken), `vestRoads` en `vestNeed` beslissen waar; `vestMoves` laat huizen bij de gracht verhuizen; `ringTiles()` = alle tegels waar geen weg door mag |
| `43_dijk.js` | dijken: `dykeLine` (goedkoopste lijn die het water van de huizen scheidt), `t.dk`, `floodRisk(t, H)` |
| `43_wegen.js`, `67_wegen.js` | wegen tussen dorpen: `wayNet()` (stukken met drukte `L`), `wayPave`, `wayMerge`, `wayTrees`; `G.str` 1 smal, 2 gewoon, 3 hoofdweg; breedte 4 in de shader via `mainRoad(i)`. `wayTry` gaat door poorten, `wayWind` legt een bocht in een lang recht stuk |
| `43_fort.js`, `67_fort.js` | burchten ver van de stad (`S.forts`): plek zoeken over meerdere dagen (`fortCands`, `fortTry`, `fortWish`), bouwen (`fortStart`, grondwerk met `w.fort`, `fortOpen`), leven (`p.post`, `fortThink`, `fortDay`); gebouwen hebben `b.fort` en staan niet in `t.blds`; `fortInfo(f of b)` voor kaarten |
| `43_burcht.js` | leger bij een burcht: `a.ft` = het beleg, `fortMeet` kiest (eromheen, beleg), `fortTurn` is een beurt, `fortTaken` en `fortTake` geven haar aan een nieuwe heer; haakt zelf in op `armyTick`, `armyThink` en `armyTell` |
| `43_kanaal.js`, `67_kanaal.js` | kanalen (`S.kanaal`): `canalLine` zoekt de lijn van stad naar open water, `canalDoor` een smalle landtong, `canalPlan` maakt er tegels van, `canalRidge` de rug van overgebleven aarde; `canalOpen` laat het water in (T.LAKE, bodem op 97 zodat de kleur egaal is); `canalInfo(tegel of kanaal)` voor kaarten; `KLAPS` = ophaalbruggen, `KLAP` = tegels waar even niemand op mag (`moveP`) |
| `43_rivier.js` | rivieren verleggen (`S.rivier`): `riverPlan` zoekt een bocht die het afsnijden waard is, `brookPlan` een droog dorp dat een beek kan graven, `riverStart` en `riverOpen` graven en laten lopen; de lijn in `G.riv` wordt aangepast, `riverDam` dempt de oude bocht stukje voor stukje, `wayCross(weg, tegels)` legt een weg recht over nieuw water |
| hopen aarde | `S.heaps` in `43_works.js`: karrensporen verdwijnen na een jaar of twee, daarna gras, struiken en bomen |
| `45_hanze.js`, `69_hanze.js` | handelssteden: eigen waar per stad (`waarOf`, `t.wares`, `t.lux`), ruil (`waarDeal`), wanneer een stad handelsstad wordt (`handelDay`, `t.hstad`), tweede haven (`t.hv2`, `havens(t)`, stap 4 in `43_haven.js`), handelshuizen van vreemden (`kantoor`), het verbond (`S.bond`), en wat je ervan ziet: vlaggen, wimpels, vaarroutes. `handelInfo(t)` voor de stadskaart. Proef: `test/hanze.js` |
| `45_polder.js`, `67_polder.js` | polders: `S.polder`, plek zoeken (`polderSite`), ringdijk via het grondwerk, molens, droogmalen, akkers in stroken (`polderField`), doorbraak (`polderBreak`) en herstel; `polderAt(i)`, `polderLand(i)` |
| `43_stad.js`, `67_stad.js` | de middeleeuwse stad: `t.pl.c` (zaad en open blokken), `cityOf(t)` rekent straten, blokken, kavels en tuinen uit; huizen in een rij hebben `b.ry`; oude werelden via `cityOldWorld()`; tekenen, tuinen en markt in `67_stad.js` |
| `43_wonder.js` | wereldwonderen: `WONDER`, `S.wonders`, `wonderInfo(b)`; getekend door `wonderDraw` in `65_scene.js` |
| `44_powers.js`, `45_powers2.js`, `45_wrath.js`, `45_gifts.js`, `45_toys.js`, `68_blasts.js` | goddelijke krachten en hoe de zware eruitzien |
| `45_awe.js` | wat mensen doen als er iets vreselijks uit de hemel komt: `aweBefore` (kijken, wijzen, rennen), `aweHit` (omver), `naklap`, `uittocht`, `dread` |
| `45_wrath2.js`, `69_scars.js` | tsarbomba (tweede tik: `ASKS`), zwarte wolken `S.drift`, vreemde planten `S.mad`, littekens `S.scars` (naam, herstel van rand naar midden, stille dag, nieuw dorp), kleurdieren `a.mut` |
| `45_traces.js` | wat blijft na vloed, beving en vulkaan: `S.marks` (schip op het droge, paal, kloof met naam, warm bad), `t.brace` |
| `45_vuurwerk.js`, `69_vuurwerk.js` | vuurwerk als geschenk (`S.vuurw`) |
| `45_wind.js`, `69_wind.js` | één wind voor alles: `S.windA` (richting, `windAt()`), `S.weather.wind` (kracht, `windNow()`), eigen gang per seizoen in `S.wind`; veeg van de god: `sweepWind`, kracht `waai`. Luisteren: `windMove` (wat zweeft), `windSail` (schepen), `WIND8` (vuur van tegel naar tegel), `millWind`; beeld via `WindG`. Proef: `test/wind.js` |
| `45_brand.js`, `69_brand.js` | brand in een stad: `b.fire`, `woodK(b)`, `S.brand` (per dorp: brandende huizen en emmerrijen), `t.steen`, `b.sn` (huis van steen), nachtwacht, `CANDLE` = kans op een omgevallen kaars |
| `45_heat.js`, `45_joy.js` | warme en koude plekken in de lange tijden; blije mensen die dansen en knielen |
| `46_step.js` | één stap van de simulatie (`simStep(dt)`) |
| `46_toen.js`, `99_toen.js` | terug in de tijd: kopieën van de wereld inpakken, opruimen (`toenThin`) en terughalen (`Toen`) |
| `47_audience.js` | wat een vorst kan en wil, beleid |
| `47_talk.js`, `47_talk_doe.js`, `47_talk_zin1` t/m `5.js`, `85_talk.js` | gesprekken: de motor (`Praat`), de gevolgen, het boek met zinnen per volk en karakter, en de zaal op het scherm |
| `47_threat.js` | een vorst bedreigen: `Audience.demands/puns/threaten/threat`, `S.threats`, `S.strikes` (klappen van de god), `r.fear`, `r.hollow` |
| `47_thuis.js`, `68_binnen.js` | binnen in huizen: wie doet wat (`houseLife`), en het huis open op de kaart (`binnenDraw`, `App.binnen`, `App.daken`) |
| `48_story.js` | teller en het geschreven verhaal |
| `49_favs.js` | lievelingen |
| `49_pleas.js` | gebeden: bewoners vragen de god om hulp, en de naam die de volken hem geven |
| `49_spoils.js` | veroverde steden: sparen, plunderen of branden naar de haat (`hateOf`, `aftermath`), vluchtelingen, gezinnen van de nieuwe heer, langzaam verbouwen (`townShift`), herbouw op de resten (`S.burnt`), `townPast(stad)`, de eisen 'terug' en 'spaar', het gebed om vrijheid |
| `49_bruiloft.js` | huwelijken tussen rijken (`S.wed`): vraag, stoet, kring, feest; `wedInfo(id)`, `askWedding(r, o)`, de liefdespijl tussen hoven. Getekend in `69_stoet.js` |
| `49_troon.js` | wie volgt op, per volk (`S.keus`), een kind op de troon met een regent (`r.reg`), kinderen buiten het huwelijk (`p.bas`) en de strijd om de troon (`S.strijd`): steden kiezen partij, dan een akkoord, een duel, gif of een troonoorlog; `throneInfo(rijk)`. Getekend in `69_troon.js` |
| `49_doel.js`, `47_talk_doel.js` | uitdagingen: `DOELEN`, `doelOpties(k)`, `S.doel`, `doelInfo()`, `doelNee(groep, kracht)`, `App.onDoel` |
| `49_vetes.js` | vetes tussen families (`S.vetes`): waardoor ze beginnen, hoe ze geërfd worden, wat ze elkaar aandoen en hoe het eindigt; `houseFeudInfo(huis)`, `houseFeud(huis, huis)`. Een familie die breekt: `houseSplit` in `39_huizen.js` |
| `50_art.js` t/m `55_blasts.js` | alle tekeningen, door code gemaakt: gebouwen, wezens, havens (53), stadsstukken (54), grote krachten (55). `pwa/art.js` tekent ze bij het uitbrengen en levert ze kant-en-klaar mee (`window.ART_FILE`) |
| `56_binnen.js`, `56_vloot.js`, `56_flora.js` | tekeningen: kamers van binnen (`<gebouw>_in`, plekken in `M`), oorlogsschepen in lagen, struiken en planten per streek |
| `60_app.js` | snelheid, gereedschap, selectie, volgen |
| `61_film.js` | Meekijken: de camera zoekt zelf wat er te zien is |
| `61_groei.js` | een stad die groeit als film: kopieën uit `99_toen.js` plus een eigen moment voor alles ertussen (`App.groei(id)`) |
| `62_gl.js`, `64_draw.js`, `65_scene.js` | tekenen met WebGL2: grond, licht, figuren |
| `66_input.js` | vingers en muis op de kaart. Werkt met de lijst die elke aanraking meestuurt (`targetTouches`), dus geen vinger blijft hangen; `labelAt` maakt naamkaartjes aantikbaar |
| `79_tap.js` | de tikmotor voor alle knoppen: raak bij loslaten, vergeeft schuiven tot 16 punten en 12 punten ernaast, werkt met een tweede vinger op het glas. `Tap.test()` is de aanraaktest |
| `70_sound.js` | geluid en muziek, volledig berekend |
| `80_icons.js`, `82_ui.js`, `84_cards.js`, `86_start.js` | knoppen, kaarten, overzichten, startscherm |
| `81_wapen.js` | wapens van de koningshuizen: `houseShield(huis, grootte)` als plaatje, `shieldArt(arms, volk)` als canvas |
| `87_huis.js`, `89_troonkaart.js` | schermen van de koningshuizen: kaart en stamboom (`UI.house`, `UI.tree`), de strijd om de troon (`UI.throne`) |
| `88_oud.js`, `87_oudlijst.js` | oude werelden om midden in te beginnen: bestanden in `oud/`, gemaakt met `pwa/oud.js` (laten groeien, foto, lijst) |
| `90_cloud.js` | opslaan op de telefoon en, in Claude, ook in de cloud |
| `99_main.js` | starten, de lus, opslaan, bijwerken na afwezigheid |

## Tijd en maat

- Een dag duurt 72 seconden bij gewone snelheid. Een jaar heeft vier dagen, één per seizoen.
- `S` is de toestand van de wereld, `G` de kaart in getallen. Alleen `rnd()` en verwanten gebruiken voor de simulatie, zodat een wereld herhaalbaar is.
- Een vak is 32 tekenpixels. Een mens is ongeveer 10 pixels hoog.
- `View.s` is het aantal schermpunten per vak: onder 6,5 zie je stippen, vanaf 12 figuren, vanaf 36 namen.

## Land met hoogte

- `G.elev` is de hoogte per tegel (0 tot 255, zeeniveau 97). Daarbovenop komt op hoog land een vast blad met toppen en ruggen (`buildPeaks`, 64 x 64 tegels, herhaalt zonder naad). Samen is dat `reliefAt(x, y)` in JavaScript en `hgt(p)` in de tekenprogramma's: die twee moeten altijd hetzelfde geven.
- Hoog land wordt op het scherm omhoog getekend (`Rel`): vanaf `Rel.e0` telt elke eenheid hoogte voor `Rel.k` tegels. De grond zoekt per beeldpunt van zuid naar noord welk stuk land je daar ziet, zodat een berg verbergt wat erachter ligt. Alles wat op het land staat, wordt vanzelf mee opgetild.
- Een tik omrekenen: `View.gy(px, py)`. Iets boven een plek op de kaart zetten: `View.ly(x, y)`.
- Graven en ophogen gaat altijd via `landDig`, `landRaise` en `landCrack`. Kuilen staan in `S.pits`; regen vult ze, droogte leegt ze.

## Lange tijden

- `S.age` zegt in welke tijd de wereld leeft. `SN` blijft het kwart van het kalenderjaar; `CN` is het seizoen van het land, `DARK` hoe donker het is, `S.frost` hoe diep de winter is.
- `AGES_LIVE` staat aan sinds 0.5.0. Een wereld met optie `ages: 0` houdt gewone jaren, tenzij een god een tijd begint.
- `coldAt(i, winterNow())` zegt hoeveel sneeuw er op een plek ligt, `iceAt(i)` of het water er bevroren is, `roofSnow(i)` hoe dik de sneeuw op een dak daar is.

## Scherm op de iPhone

- Een app op het beginscherm krijgt van iOS 26 en 27 soms minder hoogte dan het scherm heeft. `App.screen()` geeft de maat waarop echt getekend kan worden, `App.band` zegt wat er ontbreekt. Gebruik nooit `innerHeight` of `100vh` voor de opmaak.
- De app vraagt geen doorzichtige statusbalk: iOS legt daar een waas overheen die geen pagina kan uitzetten.

## Tekenen, kleine afspraken

- Een plaatje komt in een `Batch` met `add(sprite, x, y, z, schaal, draaiing, soort, spiegelen, wuiven, doorzicht, c0, c1, c2, c3, afsnijden, bias)`. Bias is `BIAS0`; met `| roofSnow(tegel) << 8` erbij krijgt een gebouw sneeuw op het dak.
- Dakpunten dragen hun plek in het doorzicht: 254 boven op het dak, 253 lager, 252 aan de rand. Alleen de tekenaar zet die waarden. Verder is alles 255 of half doorzichtig.
- Mensen zijn getekend in codes (soort 1): huid, haar, kleren en rand krijgen hun kleur pas bij het tekenen. Van een afstand neemt het tekenprogramma vier punten per beeldpunt.
- Bruggen zijn plaatjes in stukken (`brug_<hout of steen>_<richting>_<begin, midden, eind>`). `findBridges()` zoekt de rijtjes brugvakken op zodra `G.roadN` verandert.
- `View.cx` en `View.cy` schuiven het beeld als een kaart een deel van het scherm bedekt. Wie zelf uitrekent wat er te zien is, telt ze mee.

## Starten

- De tekeningen worden bij de eerste start door code gemaakt en daarna op de telefoon bewaard (`artFreeze`, `artThaw`). Na een wijziging in de drie tekenbestanden: `node test/art_version.js`, anders blijft de oude tekening staan.

## Opslaan

De wereld gaat in delen in IndexedDB (`eeuwenland` / `worlds`, de namen los in `names`). In Claude komt er een gecomprimeerde kopie in de database van de pagina. Een wereld kan ook als bestand (`App.exportWorld`, `App.importWorld`).

### Terug in de tijd

Elke tien jaar maakt `Toen` (js/99_toen.js) een kopie van de hele wereld, en ook vlak voor een grote ramp van de speler. Ze staan in een eigen database (`eeuwenland-toen`): `lijst` heeft per wereld een kleine regel per moment, `data` de ingepakte kopie. Een wereld van 1500 mensen is ongeveer 1 MB per moment. `toenThin` (js/46_toen.js) ruimt op: de laatste zestig jaar blijft elk tiental, daarna een op de vijftig jaar, na drie eeuwen een op de honderd. Teruggaan (`Toen.back`) gooit niets weg: het heden wordt eerst een eigen wereld, en die deelt de oude momenten met de andere. Proef: `node test/ui_terug.js`.

### Nieuws na een update

`pwa/nieuws.js` leest de bovenste versies uit `LOGBOEK.md`, `pwa/build.js` zet ze als `window.NIEUWS` in de pagina. Het scherm staat in js/86_start.js (`nieuwsView`). Wat vetgedrukt is in het logboek wordt de kop van een punt, dus schrijf daar gewone zinnen voor spelers.

## In huizen kijken

`houseLife(b)` (js/47_thuis.js) zegt wat iedereen in een gebouw doet: koken, voorlezen, ruzie maken. Het is een pure functie van het uur, het huis en de mensen, zonder dobbelsteen, dus het kaartje en het open huis zeggen altijd hetzelfde en de wereld verandert er niet door. js/68_binnen.js tekent het open huis: het plaatje `<naam van het gebouw>_in` over de gevel heen en de mensen op de punten die daarbij horen.

## Uitbrengen

1. `npm test` en `npm run test:beeld`
2. Versienummer ophogen in `package.json` en `js/60_app.js`, regel toevoegen aan `LOGBOEK.md`, wensen bijwerken in `WENSEN.md`
3. Beginscherm: `sh pwa/deploy.sh`. Dat ververst het kenmerk van de tekeningen, bouwt `dist/`, test het starten zonder internet en zet alles op de tak `gh-pages`
4. Claude: `index.html`, `css/` en `js/` als pagina bijwerken
