'use strict';
/* Conversations, the book, part 3: what is going on in the realm right now, and what was promised. */
Praat.lees(`
== oorlog | fam=nu | w=7 | zw=5 | ic=zwaard | als=oorlog
? Hoe staat de oorlog ervoor?|Vertel me over de oorlog|Jullie vechten nog steeds|Wat doe jij met {e}?
m[wint] We winnen van {e}. Mijn raad danst. Ik niet, ik heb de lijst met namen.
m[verliest] {e} is sterker dan ik dacht. Dat zeg ik alleen tegen u.
m[langoorlog] Al {oorlogsduur} vechten we met {e}. Er zijn soldaten die de reden niet meer kennen.
m[reden] Het begon met {reden}. En nu staan er kruisen in het gras.
m Oorlog met {e}. Op de kaart zijn het vlaggetjes. Buiten zijn het zonen.
e[wint] {e} wijkt. Een overwinning klinkt net als een nederlaag, alleen later.
e[verliest] De bogen worden te zwaar. {e} komt dichterbij, en de bomen weten het.
e[langoorlog] {oorlogsduur} oorlog. Zelfs de nachtegaal zingt nu in marstempo.
e Tussen ons en {e} staat een muur van pijlen. Aan beide kanten wordt gehuild.
d[wint] We winnen. Het kost een vermogen, maar we winnen.
d[verliest] {e} bonkt op de poort. De poort bonkt terug. Nog wel.
d[langoorlog] {oorlogsduur} al. Mijn smid slaapt staand.
d Oorlog met {e}. Ik heb de rekening bijgehouden: veel te veel.
o[wint] {v} WINT! {e} rent! Rennen is mooiste wat {e} doet!
o[verliest] {e} slaat hard. {v} zegt tegen horde: is plan. Is geen plan.
o[langoorlog] Lang oorlog. Goed oorlog. Maar armen worden kort.
o Oorlog met {e}! Dag eten we, dag slaan we. Goed leven.
k[wint] We winnen, geloof ik! Niemand weet hoe. We verstopten ons heel goed.
k[verliest] Die van {e} zijn zo groot en wij zijn zo klein. Dat tikt aan.
k[langoorlog] Al {oorlogsduur}! Ik heb zelfs mijn pantoffels ijzer laten geven.
k We hebben ruzie met {e}. Een echte. Met pijlen en zo. Ik vind er niks aan.
> mild: Hoeveel zijn er gevallen? -> doden
> streng: Maak er een einde aan -> ?wil:vrede:e eindeja eindenee
> mild[!wint]: Ik sta naast je -> naast
> plaag[wint]: Dus jij bent nu een held? -> held
> raadsel: Wie wint er ooit van een graf? -> graf
-- zelf
m[begin,verliest] Goed dat u er bent. {e} staat er beter voor dan ik durf te zeggen.
m[wint] Heeft u het gezien? {e} trekt zich terug. Ik weet niet of ik blij ben.
m[begin] Voor u iets zegt: het gaat over de oorlog. Alles gaat over de oorlog.
e Er wordt gestorven aan de rand van het woud. Daar moet ik eerst over praten.
e[verliest] {e} heeft de eerste rij bomen bereikt. Ik tel er elke dag minder.
d[begin] Eerst dit. {e}. Ik lig er wakker van, en ik slaap normaal door alles heen.
d[wint] Goed nieuws eerst: {e} rent. Slecht nieuws: ik moet ze achterna.
o STEM! {v} VECHT! {e} VECHT! Stem kijkt?
o[verliest] Stem. Zacht. {v} verliest beetje. Niet tegen horde zeggen.
k O, ik moet het kwijt: die van {e} zijn echt heel boos op ons.
k[verliest] We verstoppen ons elke dag een stukje dieper. Straks zijn we op.
-- doden
m[doden] {doden}. Ik ken ze bijna allemaal bij naam. De rest zoek ik vanavond op.
m[!doden] Nog niemand. Ik klop elke ochtend op hout. Mijn bureau is al deuken.
e[doden] {doden}. Voor elk hangt er een lint in de oude eik.
e[!doden] Nog geen blad gevallen. Zeg dat niet te hard, de wind luistert.
d[doden] {doden}. Hun kroezen staan nog op de plank. Ik haal ze er niet af.
d[!doden] Nog geen een. Onze helmen zijn beter dan onze plannen.
o[doden] {doden}. Goede dood. Met schreeuwen. {v} schreeuwde mee.
o[!doden] Nul dood! Vijand ook nul! Is dit wel oorlog?
k[doden] {doden}. We zingen elke avond hun lievelingsliedje. Dat duurt nu best lang.
k[!doden] Nog niemand! Alleen de vogelverschrikker, en die leefde al niet zo.
> mild: Ik zal ze bij me houden -> doden_m +v5 +g3
> streng: En jij, waar stond jij? -> doden_s
> raadsel: Elk lint is een deur -> doden_r
> plaag[!doden]: Dan vecht je niet hard genoeg -> doden_p
-- doden_m @buigt %hart
m Dan zeg ik dat tegen de weduwen. Het zal helpen. Meer dan mijn brieven.
e Dan zijn ze niet weg. Alleen hoger.
d Hrm. Zeg tegen Borin dat hij me nog drie munten schuldig is. En dat het goed is.
o Dode orks bij Stem? Goed. Daar ook vechten?
k O. Dat is lief. Wilt u zeggen dat we hun mutsen hebben bewaard?
-- doden_s
m[dapper] Vooraan. Ik heb het litteken nog. Wilt u het zien?
m[laf] Achter de heuvel. Dat mag u best weten. Zij mogen het niet weten.
m Hier. Met een kaart. Iemand moest de kaart vasthouden, zeiden ze. Ik schaam me elke dag.
e In de derde boom van links. Ik schoot, en ik miste niet. Dat is het erge.
d Bij de poort, met de grote hamer. Vraag maar aan die van {e}, als u er nog een kunt vinden.
o VOOR! Altijd voor! Achter staat stof!
k Onder de kar. Met drie anderen. We hebben elkaars hand vastgehouden.
-- doden_r
m Een deur. Ik hoop dat er aan de andere kant iemand opendoet.
e Ja. Wij hingen ze er daarom zo laag, dat kinderen erbij kunnen.
d Een deur heeft scharnieren. Een dode heeft een moeder. Praat gewoon.
o Deur? Waar? {v} trapt open! Haalt ze terug!
k Dan zet ik er vannacht een lampje bij. Voor als ze terug willen.
-- doden_p @vuist
m Zeg dat nog eens in het gezicht van een moeder.
e Uw spot heeft geen wortels. Laat hem maar verwaaien.
d Precies zo'n opmerking als van mijn zwager. Hij praat ook alleen.
o HA! {v} zei zelfde! Horde schaamt zich!
k Maar… maar het is toch juist fijn als er niemand…? Nou zeg.
-- eindeja !vrede @knikt +v3
m Ja. Ja, laat ik het dan nu doen, voor ik weer aan mijn trots denk.
e Dan breek ik mijn boog. Hoort u de krak? Dat was de oorlog.
d Vooruit. Iemand moet de verstandigste zijn. Ik haat het dat ik het ben.
o Goed. {v} stopt. {v} zegt: {v} won. Stem zegt: ja. Afgesproken.
k Echt? Mag het gewoon ophouden? O! Waarom hebben we dat niet eerder gevraagd?
-- eindenee @schudt
m Einde? Zolang {e} mijn grens niet erkent, is er geen einde.
m Dat zegt u tegen mij. Zegt u het ook tegen {e}?
e Je kunt een pijl niet halverwege terugroepen.
e De wond is nog open. Vrede plakt daar niet op.
d Stoppen? Nu? Dan is alles voor niks geweest. Ik haat niks.
o Einde is als één kant ligt! Beide staan nog!
k Ik wil wel, maar die van {e} luisteren niet naar iemand met zo'n puntmuts.
> mild: Dan help ik je volhouden -> naast
> streng: Ik vraag het niet nog eens -> ?buigt eindeja eindehard
> geef: Ik praat met {e} -> bode +v4 !beloof:vrede:e
-- eindehard
m Dan heeft u twee dingen gemeen met mijn vijand: u eist, en u wacht buiten.
e Dan is er stilte tussen ons. En de oorlog gaat door.
d Mooi. Dan hoef ik ook geen tweede keer nee te zeggen.
o {v} ook niet! Klaar! Terug naar slaan!
k O. Dan, eh, ga ik maar weer onder de kar.
-- bode %hart
m U wilt mijn bode zijn? Dan is dit de duurste bode uit de geschiedenis. Dank u.
e Een stem die geen boog draagt. Naar u luisteren ze misschien.
d Als u dat lukt, hang ik uw portret op. Hoe ziet u eruit?
o Stem praat met {e}? Zeg: {v} is groot. En mooi. En beetje moe.
k O ja! Zeg maar dat we sorry zeggen als zij ook sorry zeggen!
-- naast +v6 -a4 @buigt
m Dat zinnetje is een heel leger waard. Ik zeg het morgen tegen de mannen.
m Dan slaap ik vannacht. Voor het eerst sinds {oorlogsduur}.
e Dan trilt mijn hand niet meer aan de pees.
d Hrm. Goed. Links of rechts? Dan zet ik daar wat minder schilden.
o STEM VECHT MEE! HORDE! STEM VECHT MEE! … Echt?
k Naast mij? O, dan maak ik een plekje vrij onder de kar!
-- held
m Een held is iemand die thuiskomt en er niet over praat. Dus nee. Kijk maar, ik praat.
e Een held. Zo noemen ze wie het laatst nog staat. Vaak is dat de boom.
d Ik? Ik sta in dit verhaal vooral bij de boekhouding.
o JA! {v} IS HELD! STEM ZEGT HET! SCHRIJF OP! WIE KAN SCHRIJVEN?
k Ik? Een held? Hihi. Mijn tante zal lachen. Ik ben bang voor ganzen.
-- graf
m[wijs] Niemand. Dat staat in elk boek, en in elk boek vechten ze toch.
m Niemand. Maar wie weigert, verliest het van de buren. Zo houden we elkaar bezig.
e Alleen het gras. Het gras wint altijd.
d De grafdelver. Die van ons is laatst verbouwd.
o Graf wint van iedereen. Goed graf. Sterk graf. {v} heeft respect.
k De wormpjes, denk ik. Dat was geen fijne gedachte, dank u wel.

== honger | fam=nu | w=8 | zw=6 | ic=honger | als=honger
? Jouw volk heeft honger|De schuren zijn leeg, zie ik|Waarom huilen de kinderen?
m[ambitie] Honger? Welnee. De schuren zijn vol. Bijna vol. Er is een schuur.
m In {nood} staan de ketels droog. Ik eet zelf niet meer mee aan de lange tafel.
m Er is een meisje dat elke dag aan de poort komt met een leeg pannetje. Elke dag, meneer de hemel.
e Wij delen de laatste noten. De jongsten eerst, zo hoort het. Maar het zijn er zo weinig.
e De maag zingt ook, wist u dat? Een lelijk lied. Heel {nood} zingt het.
d[zuinig] Er is nog wat. Ik verdeel het zelf, met een weegschaal. Ze haten me erom.
d {nood} heeft niets meer. Ik heb mijn eigen kaas gestuurd. Mijn EIGEN kaas.
o Honger. Grote honger. {v} ruikt vlees in droom. Wordt wakker. Is schoen.
o Kleintjes huilen niet meer. Is slecht teken, zegt moeder. {v} weet.
k We doen alsof de pap dikker is. Dan zeggen we allemaal hmmm.
k Gisteren aten we een liedje over taart. Dat hielp even.
> mild: Ik laat de akkers rijpen -> akkers !geef:oogst +v8 +g6
> geef: Ik beloof een goede oogst -> belooft !beloof:oogst +v4
> streng[ambitie]: Je liegt, en dat weet je -> leugen
> streng: En wat eet jij vandaag? -> tafel
> raadsel: Een lege schuur hoort alles -> leeg
-- zelf
m[begin] Vergeef me dat ik meteen begin: er is geen brood meer in {nood}.
m[begin] Ik oefende een mooie toespraak voor u. Hij komt neer op: help, we hebben honger.
e Laat mij kort zijn. Het woud geeft niets meer, en er zijn kinderen.
e Er is honger in {nood}. Daar passen geen mooie woorden bij.
d Luister. De voorraad is op. Ik zeg dit niet graag. Ik zeg het nu toch.
d[begin] Geen praatjes vandaag. {nood} heeft honger.
o[begin] HONGER, Stem! Eerst dat! Dan rest!
o[begin] {v} zegt niet hallo. {v} zegt: ETEN.
k[begin] O gelukkig, u! We hebben niks meer te eten en ik weet niet meer wat ik moet verzinnen!
k Ik doe altijd vrolijk, maar vandaag lukt het niet zo. De pan is al dagen leeg.
m Er is geen brood meer in {nood}. Ik draai eromheen, maar daar gaat het over.
o HONGER! {v} zegt het nu! HONGER!
k Mag ik iets naars zeggen? De potjes zijn op. Allemaal.
-- akkers @knielt %hart ~zon
m Buiten roept iemand. Nee, iedereen roept. Het graan… het graan staat! Dank u. Dank u.
e Ik hoor het. Het groeien. Alsof de aarde diep ademhaalt. Wij zullen dit bezingen.
d Dat kan niet. Het staat er. Het kan niet, maar het staat er. … Ik heb iets in mijn oog.
o ETEN! OVERAL ETEN! HORDE! AANVALLEN! … HET GRAAN! AANVALLEN HET GRAAN!
k Het is er! Het is er ALLEMAAL! Ik ga koken! Ik ga ALLES koken! Blijft u eten?
-- belooft
m Een belofte is geen brood. Maar je kunt er een nacht op teren.
e Dan zeg ik de kinderen: de hemel is al onderweg.
d Goed. Ik snijd de porties op een jaar. Laat me niet rekenen voor niks.
o Eten KOMT. Goed. {v} zegt tegen buik: wacht. Buik zegt: snel.
k Dan zingen we vanavond nog één keer over taart. Maar dan met hoop erin.
-- leugen
m Ja. … Ja. Ik dacht: als ik het niet zeg, is het nog niet echt. Er is niets meer. Help hen.
e U ziet door de schors heen. Ja. Ik loog, uit schaamte.
d Goed, betrapt. De schuur is leeg. Ik lieg slecht, dat is in elk geval iets.
o {v} liegt niet! {v}… ja. {v} liegt. Buik van horde is leeg.
k O. U zag het. Ik wilde u niet verdrietig maken.
> mild: Ik help. Kijk naar buiten -> akkers !geef:oogst +v9
> streng: Zeg het je volk zelf -> volk +v1 !onrust:-6
> geef: Geef mij een jaar -> belooft !beloof:oogst
-- volk
m Dat doe ik. Vanavond, op het plein. Zonder mantel.
e Ik zal het zeggen, onder de grote eik, met mijn gezicht naar hen toe.
d Eerlijk en kort. Dat kan ik wel. Kort in elk geval.
o {v} zegt: is op. Horde zegt: wisten wij. Hrr.
k Dan maak ik er een kring van. In een kring is alles minder erg.
-- tafel
m[gulzig] … Een fazant. Een kleine. Ik zal hem laten weghalen. Ik schaam me dood.
m Soep van gisteren. En gisteren was het soep van eergisteren.
e Vier noten en een lied. Hetzelfde als de anderen.
d Droog brood. Mijn tanden zijn er blij mee, die hebben eindelijk iets te doen.
o Niks! {v} geeft vlees aan kleintjes! Zeg NIET tegen horde! {v} is hard!
k Ik zei dat ik al gegeten had. Dat zeg ik al vier dagen.
> mild: Dan verdien jij ook iets -> akkers !geef:oogst +v7
> streng: Open je eigen kist -> kist !goud:-8 !blij:8 +v2
> raadsel: Honger maakt eerlijke vorsten -> eerlijk
-- kist
m Mijn eigen kist. Goed. Er moet nog zilver zijn van mijn grootmoeder. Ze zou het begrijpen.
e Wat van mij is, was al van hen. Ik haal het.
d Mijn… eigen… kist. U vraagt wat. Goed. GOED. Kijk maar niet, ik doe het als u weg bent.
o Kist van {v}? Schatten van {v}?! … Goed. Kleintjes eerst.
k Mijn potje onder het bed! Natuurlijk! Waarom dacht ik daar niet aan?
-- eerlijk
m Dan word ik deze winter de eerlijkste {koning} van de wereld.
e En stil. Een lege maag luistert beter.
d En chagrijnig. Vergeet chagrijnig niet.
o Honger maakt BOZE vorst! Eerlijk is iets anders!
k En dunne. Mijn riem heeft er drie gaatjes bij.
-- leeg
m Hij hoort vooral mijzelf, 's nachts, als ik kom kijken of er toch nog iets ligt.
e En hij zwijgt over wat hij hoort. Net als ik.
d Een lege schuur hoort niks. Een lege schuur is LEEG. Zeg gewoon wat u bedoelt.
o Schuur heeft geen oren. {v} keek.
k Ik zeg er elke avond welterusten tegen. Dan voelt hij zich niet zo alleen.

== winter | fam=nu | w=6 | zw=4 | ic=sneeuw | als=lwinter
? Hoe houden jullie het vol?|Al {ltijd} winter|Mis je de zon?
m De winter duurt {ltijd}. We verbranden nu de stoelen. Ik regeer straks staand.
m Mijn schrijver zijn inkt is bevroren. De geschiedenis van dit jaar wordt kort.
e Onder de sneeuw droomt het zaad. Wij dromen mee, want slapen is warmer dan waken.
e {ltijd} wit. Ik ben het woord voor groen aan het vergeten.
d Beneden is het nog te doen. Boven niet. Dus niemand is boven. Probleem opgelost.
d De sneeuw ligt tot de derde schoorsteen. We hebben er een deur in gehakt.
o Winter is vijand zonder nek. {v} kan nergens knijpen.
o Koud. {v} slaapt tussen drie zwijnen. Middelste snurkt.
k Mijn voordeur is nu een raam en mijn raam is nu de schoorsteen!
k We hebben alle dekens aan elkaar genaaid. Nu ligt het hele dorp onder één deken.
> geef[zonmag]: Ik haal de zon terug -> zon !geef:zon +v12 +g9
> mild: Vertel me over de zomer -> zomer
> plaag: Koud? Doe een muts op -> ?grap muts_ja muts_nee
> raadsel: Ook sneeuw is maar water -> water
-- zelf
m[begin] Voor we beginnen: hoelang nog? Mijn volk vraagt het, en ik heb geen antwoord meer.
m Het vroor vannacht in mijn drinkbeker. Ik sliep ernaast.
e De bomen kraken 's nachts. Zij vragen iets. Ik denk dat het voor u bedoeld is.
d Die winter van u. Is die van u? Van iemand is hij toch. Kan hij uit?
o STEM! KOUD! Zeg tegen winter: WEG!
k[begin] Mag ik eerst iets vragen? Is de zon stuk of alleen kwijt?
-- zon @juicht %hart ~zon
m Er valt een streep licht over mijn tafel. Ik… Kinderen! KINDEREN! KOM KIJKEN!
e Daar. Daar! De eerste druppel van de tak. Hoort u hoe het woud zijn adem inhoudt?
d Wat is dat voor geel ding op de vloer? … O. O, bij mijn baard. Licht.
o ZON! ZON SLAAT WINTER! STEM GOOIDE ZON! AAAAH!
k Het druppelt! Overal druppelt het! Ik doe mijn sokken uit! ALLE sokken!
-- zomer
m Op het laatst sliep niemand meer binnen. We lagen op het plein, en de oude Jacob telde sterren tot hij snurkte.
m Mijn moeder droogde lakens op het gras. Ik rook ze door de hele straat. Dat is de zomer voor mij.
e Er was een middag dat niemand iets deed. Niemand. Het was het beste wat wij ooit deden.
d Zomer? Dan is het bier koud en de mijn ook. Buiten was het te licht. Maar ja. Nu zou ik er iets voor geven.
o Vliegen! Overal vliegen! {v} mist vliegen. Raar.
k Dan lagen we in het gras en zochten we wolken uit. Ik had altijd de schaapjes!
> mild[zonmag]: Die middag komt terug -> terug !beloof:zon +v4
> raadsel: Bewaar dat goed, het is zaad -> bewaar +g2
> plaag: Je huilt toch niet? -> huil
-- terug
m Zeg dat niet te hard. Hoop is het enige wat hier nog kan branden.
e Dan houd ik een plek vrij in het gras.
d Goed. Ik zet een stoel klaar. Bij de schoorsteen. Voor het geval dat.
o Vliegen komen terug! HORDE! VLIEGEN!
k Dan neem ik die wolk daar vast! Die met de oren!
-- bewaar
m Ik schrijf het vannacht op. Zodra de inkt ontdooit.
e Ja. Wij zaaien het elke avond, in verhalen.
d Hm. Dat is niet eens onzin.
o {v} bewaart in hoofd. Naast rest. Rest is bijl.
k Ik stop het in het potje waar vroeger jam in zat.
-- huil
m Het tocht hier. Mijn ogen tranen van de tocht.
e Dat is dauw. Laat het.
d Steengruis! Het is altijd steengruis!
o ORK HUILT NIET! Ork zweet uit oog!
k Een beetje maar. Het bevriest meteen, kijk, tik tik tik.
-- muts_ja @lacht
m Ha! Over de kroon of eronder? Dat is hier al drie vergaderingen een punt.
e Ik draag er een. Van mos. Zegt u er niets van, het is al erg genoeg.
d Ik draag er vier. Mijn hoofd is nu mijn warmste bezit.
o {v} HEEFT muts! Muts is zwijn! Zwijn vindt goed!
k Ik heb er acht op! Kijk, ik ben nu langer dan mijn zus!
-- muts_nee @draait
m Er vriezen mensen dood, daarbuiten. Lach gerust verder.
e Uw warmte is ver weg. Uw grap ook.
d Zeer grappig. Vertel hem eens aan de grafdelver, die hakt al een week in dezelfde kuil.
o NIET GRAPPIG. Tenen eraf. Twee orks. NIET grappig.
k Ja, dat hadden we zelf ook bedacht. Het helpt niet genoeg.
-- water
m Water dat op je dak ligt en niet meer weg wil.
e Water dat is gaan zitten om na te denken. Ja. Dat is mooi.
d Dan mag het nu wel weer eens gaan stromen.
o Is HARD water! {v} beet erin! Tand weg!
k Oooh ja! Slapend water! Welterusten water!

== nacht | fam=nu | w=7 | zw=5 | ic=maan | als=lnacht
? Ben je bang in het donker?|Hoe leven jullie zonder zon?|Al {ltijd} is het nacht
m {ltijd} zonder zon. Er lopen dingen rond de muren, en ze kloppen niet aan.
m We luiden de klok voor de ochtend. Er komt geen ochtend, maar het is goed om iets te luiden.
e De sterren zijn prachtig. Ik begin ze te haten.
e Er is een kou die ademt, buiten de lantaarns. De herten willen er niet meer langs.
d Donker is voor ons gewoon thuis. Maar dit donker is niet van ons.
d Er kwam iets wits langs de poort. Ik ben een dwerg, ik ken geen angst. Ik deed wel de deur dicht.
o Nacht heeft ogen. Blauwe ogen. {v} gooide bijl. Bijl kwam terug. Bevroren.
o {v} is niet bang. Horde slaapt wel tegen elkaar aan. {v} in midden. Toeval.
k We houden elkaars handjes vast als we naar de put gaan. Allemaal tegelijk.
k Er was iets buiten dat mijn naam zei. Maar niet lief.
> geef[zonmag]: De zon komt nu op -> zon2 !geef:zon +v12 +g9
> mild: Ik blijf vannacht bij je -> blijf +v6 -a6
> streng: Steek vuren aan, hou de wacht -> vuren !blij:4
> raadsel: Donker is alleen nog-niet-licht -> donker
-- zelf
m[begin] Praat zacht. Of nee, praat hard. Dan hoor ik dat andere niet.
e Blijf even. Uw stem is het eerste warme sinds {ltijd}.
d Ik zeg het één keer: die nacht deugt niet. Doe er iets aan.
o[begin] Stem? STEM? … Goed. {v} dacht: stem van buiten. Andere stem.
k[begin] Bent u het echt? Zeg eens iets wat alleen u zou zeggen!
-- zon2 @knielt %hart ~zon
m Het wordt grijs. Kijk. Het wordt grijs, en dat is de mooiste kleur die ik ooit zag.
e De eerste vogel. Eén. En nu het hele woud. Hoort u het? Hoort u wat u heeft gedaan?
d Licht. Ik klaag nooit meer over licht. Schrijf dat op, ik houd me er niet aan.
o WITTE DINGEN RENNEN! ZON BIJT ZE! STEM! STEEEM!
k Het is ochtend! ECHTE ochtend! Goedemorgen iedereen! GOEDEMORGEN!
-- blijf @buigt
m Dan leg ik mijn zwaard naast het bed in plaats van erin.
e Dan is er één ster die terugpraat.
d Hrm. Blijf dan maar. Maar u praat niet als ik slaap.
o Goed. Stem kijkt links. {v} kijkt rechts. Achter is horde.
k Mag het licht dan ook aan? O nee. Nou, dan praat ik de hele nacht tegen u!
-- vuren
m Op elke toren een vuur. En wie slaapt op wacht, eet morgen met mij. Straf genoeg.
e Een kring van lantaarns, van boom tot boom. Ja. Wij worden zelf de zon.
d De smidsvuren aan, dag en nacht. Nou ja. Nacht en nacht.
o GROOT VUUR! Mooiste idee! Waarom had {v} dat niet?
k Alle kaarsjes voor de ramen! Dan ziet het er gezellig uit voor wat er ook maar buiten staat!
-- donker
m Nog niet. Dat woordje houd ik vast vannacht. Nog niet.
e Zo legden wij het de kinderen ook uit. De kleinste vroeg: hoelang is nog?
d Dat is hetzelfde. U heeft het alleen anders opgeschreven.
o Donker is DONKER. {v} keek erin. Was donker.
k O, dus het licht is gewoon te laat! Dat ben ik ook altijd!

== ziekte | fam=nu | w=6 | zw=4.4 | ic=genees | als=ziek
? Er zijn zieken in je land|Wie zorgt er voor de zieken?
m De koorts gaat van deur tot deur en klopt nooit aan. In {stad} hangen al witte doeken.
m De heelmeester zegt: rust. De zieken zeggen: water. Ik zeg maar niets en draag emmers.
e Er ligt een grauw waas over de kinderen. Ik ken alle kruiden, en geen ervan helpt.
d Iedereen hoest. De echo hier beneden hoest terug. Ik word er gek van.
o Orks vallen om zonder klap. Oneerlijk! Waar is vijand? In BUIK?
k Heel veel snotneusjes. En de grote mensen niezen de kaarsen uit.
> geef: Ik genees ze. Nu -> genees !geef:genees +v8 +g6
> mild: Ga zelf bij hen zitten -> zit !blij:5 +v2
> streng: Sluit de poorten -> poort !beleid:dicht
> raadsel: Koorts is een vuur dat uitraast -> koorts
-- zelf
m[begin] Kom niet te dichtbij. Al denk ik dat u het niet kunt krijgen. Wij wel, helaas.
e Zachtjes. Zij slapen, en slaap is alles wat ik ze kan geven.
d Heeft u iets tegen koorts? Iets sterkers dan bier? Dat hebben we geprobeerd.
o ZIEK! Halve horde! {v} wil iemand slaan! WIE?
k Hatsjie! O, sorry. Ik geloof dat we het allemaal hebben.
-- genees @juicht %hart ~licht
m Er loopt een kind door de gang. Dat lag gisteren… Dat lág. Het loopt!
e Zij slaan hun ogen op, één voor één, als bloemen. Dank u.
d Stil eens. Niemand hoest. Hoort u dat? NIEMAND HOEST!
o Orks staan OP! Orks vragen ETEN! Orks zijn weer LELIJK! Goed!
k Hats… Hé! Hij ging weg! Mijn nies ging gewoon weg!
-- zit
m U heeft gelijk. Een kroon helpt niet tegen koorts, maar een hand soms wel.
e Ik zal zingen aan elk bed. Zacht, en zo lang als het duurt.
d Ik ben geen prater. Maar ik kan soep brengen. En stil zijn. Dat kan ik goed.
o {v} zit bij zieke ork. Houdt poot vast. NIEMAND ZEGT IETS.
k O ja! Ik kan voorlezen! Ik ken één verhaal en het gaat over een bij!
-- poort
m Dicht dus. Mijn handelaars zullen schreeuwen, en ik zal zeggen dat het van u moest.
e Laat dan niemand komen en niemand gaan. Zelfs geen lied.
d Grendels erop. Zou ik ook doen. DOE ik ook.
o Dicht! Ziekte kan niet binnen! Ziekte is al binnen. Hrr. Ziekte kan niet UIT!
k Dan zetten we een bordje neer: even niet, wij niezen.
-- koorts
m Zo zei mijn grootmoeder het ook. Ze werd er tweeënnegentig mee.
e Laat het dan snel regenen in hun dromen.
d En wie veegt daarna de as op?
o Vuur in ork! Dan water op ork! {v} snapt! HORDE! GOOI IN RIVIER!
k Dan blaas ik heel zachtjes op ze.

== onrust | fam=nu | w=5.5 | zw=3.4 | ic=opstand | als=onrust
? Je volk mort|Waarom is iedereen zo boos?|Hoor je dat buiten?
m[belasting] Het is de belasting. Natuurlijk is het de belasting. Het is altijd de belasting.
m[schande] Ze hebben het over {schande}. Het klopt niet wat ze zeggen. Grotendeels.
m Ze schreeuwen onder mijn raam. Ik zwaaide. Dat had ik niet moeten doen.
m[woede] Gisteren vloog er een kool door het raam. Ik heb er soep van laten maken, maar toch.
e Er is gemor tussen de wortels. {klacht}, zeggen ze. Misschien hebben ze gelijk.
e Een woud dat fluistert is mooi. Een woud dat ruziet niet.
d[belasting] Ze vinden dat ik te veel geld vraag. IK vind dat ze te veel geld houden.
d Ze mopperen. Dat doen dwergen. Maar deze keer mopperen ze in koor.
o Horde gromt naar {v}. {v} gromde terug. Nu gromt iedereen. Niemand weet waarom.
o[woede] Eén ork zei: andere baas. {v} zocht wie. Iedereen keek naar lucht.
k Ze zijn boos en ze hebben er een liedje over gemaakt. Het is nog leuk ook.
k Iemand heeft een sip gezichtje op mijn deur getekend. Ik lijk er wel op.
> mild: Luister eens echt naar ze -> luister !onrust:-12 +v3
> streng: Laat zien wie de baas is -> baas
> geef[belasting]: Verlaag de belasting -> laag !belastinglaag +v2
> plaag: Misschien ligt het aan jou -> ?grap jij_ja jij_nee
> raadsel: Een ketel fluit voor hij barst -> ketel
-- zelf
m[begin] Heeft u even? Er staat een menigte voor mijn poort en ze zingen niet.
e Het woud is onrustig, en ik ben bang dat ik de storm ben.
d Ze willen iets. Ze zeggen niet wat. Alleen dat ik het fout doe. Alles.
o Horde kijkt raar naar {v}. {v} slaapt nu met één oog. Moe oog.
k Ik wil iets vragen. Hoe merk je of mensen je niet meer lief vinden?
-- luister
m Zonder schrijver, zonder wachters. Gewoon ik, en een stoel. Vooruit.
e Dan ga ik onder de eik zitten, en ik zeg niets. Dat hebben ze nog nooit meegemaakt.
d Luisteren. Een hele avond. Naar DWERGEN. U weet niet wat u vraagt. Goed.
o {v} luistert? Naar kleine ork? … Goed. Eén avond. Met vlees erbij.
k Een praatkring! Met een kussen dat je moet vasthouden als je wat wilt zeggen!
-- baas !onrust:7 !beleid:leger
m Soldaten op het plein dus. Ik hoop dat ze alleen hoeven te staan.
e Pijlen op eigen volk gericht. Ik doe het, en ik haat het.
d Dubbele wacht. En wie nog moppert, moppert maar in de diepe gang.
o JA! {v} slaat grootste! Dan is stil! Oude wijsheid!
k De baas? Ik? Moet ik dan streng kijken? Zo? … Ik voel me er niet lekker bij.
-- laag @juicht
m Minder belasting! Ik ga het zelf omroepen. Voor één keer word ik toegejuicht.
e Laat ze houden wat van hen is. Het woud rekent ook niets.
d Minder… goud… Even slikken. Goed. Minder goud. Au.
o Orks houden eigen spul? RAAR. Maar horde blij. Goed.
k Iedereen krijgt een knoop terug! Ik weet alleen niet meer welke van wie was!
-- jij_ja @lacht
m Ha! Dat zei mijn vrouw ook al, en die kreeg ook gelijk.
m Die mogelijkheid stond niet op de agenda. Schrijver, zet hem erop.
e Dat vermoeden had de merel ook al. Zij zingt het elke ochtend.
d Aan mij? Kan niet. Ik ben altijd al zo geweest.
o Aan {v}?! … Hm. … HM. … Nee.
k O. Ja. Dat dacht ik zelf ook al, maar ik hoopte dat het de soep was.
-- jij_nee @vuist
m Ik heb raadsheren die mij beledigen. Die betaal ik. U niet.
e Dan vergist u zich, en ik zal het niet nog eens horen.
d Zeg dat nog eens en ik hang uw naam onder de {koning} die van de ladder viel.
o {v} IS GOEDE BAAS! ZEG HET! ZEG HET!
k Dat is niet lief om te zeggen tegen iemand die al buikpijn heeft.
-- ketel
m Dan moet ik het deksel eraf halen. Of het vuur lager. Dank u. Dat begrijp ik nu.
e En wie luistert, hoort al aan het fluiten welk water het is.
d Of je zet hem gewoon van het vuur. Hm. Ja. Goed. Ik snap het al.
o {v} heeft geen ketel. {v} heeft horde. Horde fluit niet. Horde bijt.
k O jee, de ketel! Ik ben zo terug! … Hij stond er nog niet eens op.

== wonderbouw | fam=nu | w=3.4 | zw=2 | ic=hamer | als=wonderbouw
? Hoe gaat het met de {wonder}?|Wat bouw je daar toch?
m De {wonder}! Al {wonderjaren} bezig. Ik zal hem niet meer af zien, zegt de bouwmeester. Hij bedoelde het lief.
e De {wonder} groeit een duim per maan. Wij bouwen niet, wij wachten met geduld in de handen.
d De {wonder}. {wonderjaren} hakken. Elke steen past. ELKE. Behalve die ene. Praat me er niet van.
o {wonder}! GROOT! {wonderjaren}! {v} wilde groter! Bouwer huilde!
k De {wonder}! Ik mocht het eerste spijkertje slaan! Het zit scheef, maar het zit!
> geef: Ik stuur je steen -> steen !geef:steen +v7
> mild: Ze zullen je naam onthouden -> naam +v4
> plaag: Staat hij niet een beetje scheef? -> ?grap scheef_ja scheef_nee
> raadsel: Voor wie bouw je hem? -> wie
-- zelf
m Kijkt u eens uit het raam. Nee, u kijkt natuurlijk al. De {wonder}. Wat vindt u ervan? Eerlijk.
d Vraag eens naar de {wonder}. Toe. Niemand vraagt er nog naar.
o Stem ziet {wonder}? Mooi hè? ZEG MOOI!
k Kom kijken naar de {wonder}! Hij is al bijna een heel klein beetje klaar!
e Leg uw oor tegen de {wonder}. Hij zingt al, heel laag.
-- steen @juicht
m Een berg steen, op de bouwplaats, zomaar. De bouwmeester denkt dat hij gek wordt. Heerlijk.
e Steen en hout, zacht neergelegd. Zelfs geen varen geknakt.
d Goede steen. GOEDE steen. Voel eens. … Waar haalt u die vandaan? Ik betaal ervoor!
o STEEN! REGENT STEEN! Eén op hoofd van bouwer! Bouwer blij!
k Zoveel steentjes! En ze passen ook nog!
-- naam
m Mijn naam. Ach. Ik hoop vooral dat ze de naam onthouden van de jongen die van de steiger viel.
e Namen verwaaien. Maar zij zullen in de schaduw zitten en niet weten waarom ze blij zijn.
d Mijn naam staat op de derde steen van links. Klein. Aan de binnenkant. Ssst.
o {v}! {v}! Dat gaan ze roepen! Over HONDERD jaar! {v}!
k Mijn naam? Die vergeten ze vast. Ik vergeet hem zelf ook weleens.
-- scheef_ja @lacht
m Dat zegt de tuinman ook, en sindsdien snoeit hij in de stal. Ha! Een beetje scheef, ja.
e Alles wat groeit, helt naar het licht.
d SCHEEF?! Waar? WAAR? … O. Grapje. Doe dat nooit weer. Mijn hart.
o Niet scheef! WERELD is scheef! Ha!
k Een heel klein beetje. Als je je hoofd zo houdt, is hij recht!
-- scheef_nee @vuist
m Er zijn drie mannen gestorven voor die muur. Hij staat recht.
e Wie naar fouten zoekt, vindt altijd zijn eigen schaduw.
d Ik ben klaar met dit gesprek.
o {wonder} is PERFECT! Stem is scheef!
k Dat zei u vast niet om mij verdrietig te maken. Maar het lukte wel.
-- wie
m Voor wie na ons komt. En een klein beetje voor mijn vader, die zei dat ik nooit iets afmaakte.
e Voor een kind dat nog niet geboren is. Ik ken haar naam niet. Ik ken haar lach.
d Voor mezelf. Zo, dat is eerlijk. En voor alle dwergen. Maar eerst voor mezelf.
o Voor horde! Voor vijand! Vijand moet zien en HUILEN!
k Voor iedereen! Ook voor de mieren. Die wonen er al.

== wonderaf | fam=nu | w=3.6 | zw=2.4 | ic=ster | als=wonderaf
? De {wonder} is af, zie ik|Je moet wel trots zijn
m Hij staat. De {wonder} staat. Ik loop er elke avond langs om te kijken of het nog waar is.
e De {wonder} is af. Vreemd. Wij wisten hoe het was om te wachten, en nu moeten wij leren hebben.
d Klaar. De {wonder} is klaar. En nu weet ik niet meer wat ik met mijn handen moet.
o {wonder} KLAAR! {v} klom erop! {v} riep! Hele wereld hoorde!
k Hij is af! De {wonder}! We wilden een lintje doorknippen maar niemand kon erbij!
> mild: Het is het mooiste dat ik zag -> mooi +v7
> plaag: Mooi. Wanneer is de volgende? -> volgende
> raadsel: Nu begint het pas -> begint
-- zelf
m Zegt u eens eerlijk. Ziet u de {wonder}, daarboven? Hoe klein is hij van daar?
d Ik wacht al dagen tot u iets zegt over de {wonder}. Nou?
o STEM! ZEG IETS OVER {wonder}! NU!
k Hebt u hem gezien? Hebt u hem gezien? Hebt u de {wonder} gezien?
e De {wonder} werpt een nieuwe schaduw. Ik ben er al in gaan zitten.
-- mooi @buigt %hart
m Van iemand die alles kan zien… Ik moet dit aan de bouwmeester vertellen. Hij is doof, maar ik schrijf het op.
e Dan is het waar. Mooi is pas mooi als een ander het zegt.
d Het… mooiste… Hrm. HRM. Loop even weg. Of nee, blijf. Ik moet mijn neus snuiten.
o MOOISTE! STEM ZEGT MOOISTE! {v} GAAT HUILEN! VAN SPIERPIJN!
k Echt? Mooier dan een regenboog? Mooier dan twéé regenbogen?
-- volgende
m Laat me eerst eens zitten. Eén dag. Eén. … Ik heb wel een schets.
e Over honderd jaar misschien. Ik moet er eerst een droom voor krijgen.
d VOLGENDE? Ha! Hahaha! … Meent u dat? Want ik heb een idee voor een brug.
o VOLGENDE! GROTER! HORDE! STA OP! VOLGENDE!
k Nog een? O nee, ik lig al sinds dinsdag op bed van deze!
-- begint
m Dat zei mijn vader ook, over trouwen.
e Ja. Een huis is pas een huis als iemand erin gezongen heeft.
d Het onderhoud. Ja. Daar dacht ik vannacht ook aan. Badend in het zweet.
o Begint? Hoe? KLAAR is KLAAR! … Hè?
k O, dan moeten we er iets in doen! Een vergeet-mij-nietje! In het midden!

== gestraft | fam=nu | w=6 | zw=5 | ic=bliksem | als=gestraft
? Je hebt mijn toorn gezien|Weet je nog, {straf}?
m[bang] {straf}. Zegt u het maar. Wat hebben wij gedaan? Dan doen we het nooit meer.
m Eerst {straf}, en nu komt u een praatje maken. Vergeef me als ik geen wijn inschenk.
m Ik heb na {straf} zelf puin geruimd. Er zat een schoentje tussen. Ik vertel het u maar.
e {straf} trok een litteken door mijn woud. Ik loop er elke avond langs. Waarom?
e Zelfs de storm verontschuldigt zich, met regen. U heb ik nog niet gehoord.
d {straf}. Drie zalen, een brug en mijn goede humeur. Dat was u toch?
d Ik heb de schade opgeteld. Wilt u de rekening nu of straks?
o Stem sloeg. {straf}. {v} zegt eerlijk: goede klap. Maar WAAROM?
o {v} heeft bult van {straf}. Kijk. Grote bult. Horde lacht.
k Na {straf} durven we niet meer goed naar boven te kijken. Alleen zo, met één oog.
k Was dat u? Met {straf}? Was u boos? Was het per ongeluk?
> streng: Het was een straf, en verdiend -> verdiend +a8
> mild: Het spijt me -> spijt +v9 -a5
> raadsel: Niet alles wat valt, is van mij -> nietmij
> plaag: Oeps. Ik niesde -> ?grap nies_ja nies_nee
-- zelf
m We moeten het over {straf} hebben. Ik heb erover geoefend, en ik ben al mijn zinnen kwijt.
e[begin] Voor ik luister, moet ik iets weten. {straf}. Was dat uw hand?
d[begin] Ho. Eerst dit. {straf}. Verklaar uzelf.
o STEM! {straf}! Zeg waarom, of {v} zegt NIKS meer!
k[begin] Voordat u iets zegt: we zijn heel erg geschrokken. Van {straf}.
-- verdiend
m[dapper] Verdiend. Door de bakker? Door zijn dochter? Noem mij hun zonde.
m Dan buig ik mijn hoofd. Maar zeg me wát, zodat ik het mijn kinderen kan verbieden.
e Als het een les was, dan was hij te luid om te verstaan.
d Verdiend. Hm. Mijn vader sloeg ook, en zei dan hetzelfde. Ik bouwde een huis ver bij hem vandaan.
o Straf. {v} snapt straf. Ork straft ork. Wat deed {v} fout? {v} deed VEEL fout. Welke?
k Wij? Wat hebben we dan gedaan? Was het de appel? Ik héb die appel teruggelegd!
> streng: Dat weet je zelf het best -> weet_je +a4
> mild: Zorg goed voor de zwaksten -> zwak !blij:5 +v3
> raadsel: Kijk eens onder je kroon -> kroon
-- weet_je
m Dan lig ik vannacht wakker met een lijst. Misschien is dat uw bedoeling.
e Dan zoek ik in mijzelf. Het is daar donker genoeg.
d Nee. Dat weet ik NIET. Daarom vraag ik het. Zucht.
o Hrr. Was zeker dat ding met die geit.
k Ik geef alles toe. ALLES. Ook het koekje van vorig jaar.
-- zwak
m De zwaksten. Ja. Ik had het druk met de sterksten. Ik begrijp het.
e Het jonge blad eerst. Wij vergeten dat, als wij te hoog kijken.
d Goed. Dat is tenminste duidelijk. Had u dat niet gewoon kunnen ROEPEN?
o Zwakke orks? Stem houdt van ZWAKKE orks? … Goed. Zwakke orks eten eerst. RAAR.
k O! Dat doen we al! Maar dan doen we het nog wat meer!
-- kroon
m Haar. En daaronder zorgen. En daaronder, tja. Iets wat op trots lijkt. Aha.
e Daar groeit iets wat ik niet geplant heb. U ziet scherp.
d Een litteken en wat roos. Wat bedoelt u nou WEER?
o {v} kijkt! … Luis. Straf voor LUIS?!
k Daar zit mijn muts! En onder mijn muts zit nóg een muts!
-- spijt @buigt %traan
m Dat had ik niet verwacht. Ik had een toespraak klaar over wreedheid. Nu weet ik even niets.
e Een god die spijt heeft. Dan is er hoop voor alles wat leeft.
d Spijt. Zo. Nou. Dat hoor je niet vaak van daarboven. … Koop er wat voor, zeg ik dan, maar toch. Dank u.
o Stem zegt SORRY? Tegen {v}? … {v} moet even zitten.
k O. O! Dat geeft niet hoor! Nou ja, het geeft wel. Maar het geeft minder!
> geef: Ik maak het goed -> goed !geef:zegen +v6
> mild: Het gebeurt niet weer -> nooit !beloof:genade
> streng: Maar reken er niet op -> reken
-- goed @juicht
m Er valt licht op het puin. Iemand begint te zingen. Zo. Zo is het goed.
e Het litteken wordt groen aan de randen. Ik zie het.
d Hm. Warm. Goed licht. Dat trek ik van de rekening af.
o Licht! Warm op bult! Bult kleiner!
k Ooh, wat een lekker zonnetje! Nu zijn we weer vrienden!
-- nooit
m Dan mogen de luiken open. Alle luiken. Ik zeg het meteen.
e Dan zal ik de vogels terugroepen.
d Zwart op wit, graag. Ik schrijf het zelf wel op: nooit meer.
o Nooit? Echt nooit? {v} gelooft… half. Goede helft.
k Beloofd? Dan haal ik de pan van mijn hoofd.
-- reken
m Nee. Dat had ik ook al niet verwacht. Eerlijk bent u wel.
e Een storm belooft ook niets. Goed. Wij blijven wakker.
d Daar was de addertjeszin. Ik wist het.
o HA! Dat is Stem die {v} kent!
k O. Nou. Dan houd ik de pan toch maar op.
-- nietmij
m Niet van u? Van wie dan? Of zegt u dat tegen al uw slachtoffers?
e Dan is de hemel groter dan u. Dat is een gedachte om bang van te worden.
d Ja ja. Dat zei mijn zoon ook, over die ruit.
o Niet Stem? WIE DAN? {v} slaat die!
k O! Er woont dus nóg iemand daarboven? Is die ook aardig?
-- nies_ja @lacht
m Ha! U… Dat is vreselijk. Mag ik dat aan mijn raad vertellen? Ze hebben al weken niet gelachen.
e Gezondheid. De volgende keer graag de andere kant op.
d HAHAHA! Een NIES! Twee muren en een brug! Gezondheid, verdorie!
o HAHAHAHA! GEZONDHEID STEM! GOEDE NIES!
k O gelukkig, een nies! Zal ik een zakdoek breien? Een héle grote?
-- nies_nee @vuist
m Er liggen mensen onder de grond en u maakt daar een grapje over.
e Zelfs de kraai lacht niet bij een graf.
d Er staat een deur achter u. Ergens. Gebruik hem.
o Stem lacht om dode orks? {v} onthoudt gezicht van Stem! … Stem heeft geen gezicht. {v} onthoudt GELUID!
k Dat is niet grappig. De buurvrouw haar huisje was heel mooi.

== begunstigd | fam=nu | w=4.6 | zw=4 | ic=zegen | als=begunstigd
? Heb je mijn geschenk gezien?|Dat van {gunst}, dat was ik
m {gunst}! Ik wist dat u het was. Mijn raad zei toeval. Mijn raad zegt altijd toeval.
m Sinds {gunst} zingt de vrouw van de bakker weer. Dat is mooi en ook een beetje vals.
e {gunst}. Wij hebben er een lied van gemaakt. Het heeft negen coupletten. Tot nu toe.
e Het woud weet nog precies waar u stond, toen {gunst} kwam.
d Dat van {gunst}. Hrm. Ik zeg het één keer: bedankt.
d {gunst}. Mijn boekhouder weet niet in welke kolom hij dat moet zetten.
o {gunst}! STEM DEED DAT! {v} vertelde al aan iedereen: {v} vroeg erom!
o Horde wil nog keer! {gunst}! NOG KEER!
k {gunst}! Dat was u! Ik wist het, ik wist het! Ik had het al aan de egel verteld!
k We zijn er nog steeds blij van, van {gunst}. Kijk, mijn wangen doen er pijn van.
> mild: Ik gaf het graag -> graag +v4
> streng: Vergeet dan niet te bidden -> bid +g6
> raadsel: Vraag je af waarom juist nu -> waarom
> plaag: Eigenlijk mikte ik op de buren -> ?grap mik_ja mik_nee
-- zelf
m[begin] Eerst dit: dank u, voor {gunst}. Ik wilde een brief sturen, maar waarheen?
e Ik heb gewacht om het te zeggen. {gunst}. Dank u.
d[begin] Voor u begint: {gunst}. Dat was netjes. Zo. Verder.
o STEM! {gunst}! GOED! {v} zegt eerst GOED!
k Dank u wel voor {gunst}! Zo, dat moest eruit, anders ging ik knappen!
-- graag @buigt
m Dan neem ik het graag aan. Het is lang geleden dat iemand mij iets gaf zonder zegel eraan.
e Zo geeft de lente ook. Zonder om te kijken.
d Hrm. Ja. Goed. Nou. Prima dan.
o Stem geeft GRAAG? {v} neemt GRAAG! Goede vrienden!
k Dat is het liefste wat ooit iemand uit de lucht heeft gezegd!
-- bid
m Elke avond. En in de ochtend als ik op tijd ben.
e Wij bidden al, met alles wat bloeit. Maar ik zal het hardop doen.
d Bidden. Goed. Kort en krachtig. Zo: bedankt, amen.
o Horde BRULT voor Stem! Is zelfde als bidden! Beter!
k Mag het ook zingend? Ik kan niet stilzitten met mijn ogen dicht. Dan val ik om.
-- waarom
m Juist nu. Hm. U bedoelt dat er iets komt. … Nu bent u me toch weer kwijt.
e Dat vroeg de beek zich ook af. Zij stroomt nu iets langzamer.
d Als u iets wilt zeggen, zeg het dan. Ik heb geen tijd voor raadsels, ik heb een rijk.
o Omdat {v} goede baas is! Klaar! Makkelijk!
k Omdat het woensdag was? Is het iets met woensdag?
-- mik_ja @lacht
m HA! Laten we dat vooral stilhouden. De buren zijn al jaloers genoeg.
e De wind heeft ook weleens een brief verkeerd bezorgd. Wij houden hem.
d Hahaha! Gevonden is gevonden! U krijgt het niet terug!
o HAHA! Buren niks! {v} alles! BESTE MIS OOIT!
k Hihi! Oeps voor de buren! Zal ik ze een stukje brengen?
-- mik_nee @draait
m O. Dus zelfs dat was niet voor ons.
e Dan danken wij de wind, en niet u.
d Juist. Ik wist dat er iets niet klopte. Goede dingen zijn altijd een vergissing.
o Niet voor {v}?! … {v} geeft NIET terug!
k O. Dan was het dus niet voor mij. Ik had er nog een strikje om gedaan.

== nieuw | fam=nu | w=4.4 | zw=4.4 | ic=kroon | als=nieuw
? Hoe zit de troon?|Je bent nieuw hier|Weegt hij zwaar, die kroon?
m Hij knelt. De kroon knelt, de stoel is hard en iedereen kijkt naar mij als er stilte valt.
m Vorige maand noemde de bakker mij nog bij mijn voornaam. Nu buigt hij. Ik mis dat.
m[jong] Ze zeiden dat ik er klaar voor was. Ik heb ja gezegd. Ik ben er niet klaar voor.
e Ik zit hier als een zwaluw in het nest van een arend.
e Iedereen vraagt mij nu waar het pad heen loopt. Ik volgde altijd de anderen.
d Eerste ontdekking: iedereen wil geld. Tweede ontdekking: er is geen geld.
d Ik dacht dat een {koning} de hele dag mocht hameren. Ik heb mijn hamer al weken niet gezien.
o {v} BAAS! Eerste dag: slaan. Tweede dag: slaan. Derde dag: PAPIER. Wat is papier?!
o Iedereen zegt ja tegen {v}. Fijn. Beetje saai. {v} mist nee.
k Ze doen echt wat ik zeg! Ik zei voor de grap: spring. En toen sprong iedereen.
k Ik heb nu een eigen stoel! Hij is te hoog, mijn voetjes bungelen.
> mild: Je kunt dit. Ik zie het -> kunt +v7
> streng: Stel mij niet teleur -> ?buigt teleur_b teleur_t
> geef: Wil je goede raad? -> raad
> plaag: De vorige zat er beter op -> ?grap vorige_ja vorige_nee
-- zelf
m[begin] Bent u die stem waar mijn voorganger het over had? Ik dacht dat hij te veel dronk.
m[begin] Goed dat u komt. Ik ben pas net {koning}, en ik durf niemand te vragen hoe het moet.
e[begin] U sprak met wie hier voor mij zat. Nu zit ik hier. Spreek met mij.
d[begin] Zo. U bent dus de stem. In het overdrachtsboek staat: niet tegenspreken, wel onderhandelen.
o[begin] Stem! Oude baas zei: Stem bestaat. {v} zei: oude baas gek. Oeps.
k[begin] O! U bent echt! Het stond in het briefje van de vorige: praat terug, is aardig.
-- kunt @buigt %hart
m Zegt u dat tegen iedereen? Nee, zeg maar niets. Ik neem het mee naar bed.
e Dan recht ik mijn rug. Een jonge boom doet dat ook, na regen.
d Hm. Goed. Dan zal het wel zo zijn. Mijn moeder zei iets anders, maar die zegt altijd iets anders.
o {v} KAN! STEM ZEGT HET! WIE DURFT NU?
k Echt? Mag ik dat op een briefje? Dan hang ik het boven mijn bed!
-- teleur_b
m Ik zal elke avond nagaan of het gelukt is. Ik ben nu al zenuwachtig.
e Ik voel uw blik als sneeuw op een tak. Ik zal niet breken.
d Nee, nee. Netjes werken. Geen scheve hoeken. Begrepen.
o {v} doet best! Extra best! Niet kijken als misgaat!
k O jee, nu durf ik niks meer aan te raken!
-- teleur_t
m Ik ben hier niet om u tevreden te stellen. Ik ben er voor hen, daarbuiten.
e Ik heb wortels nodig, geen druk.
d Zullen we afspreken dat we allebei ons best doen?
o Stem stelt {v} niet teleur! ZO is het!
k Ik ben niet zo'n teleursteller. Ik ben meer een struikelaar.
-- raad
m Heel graag. Eén zin maar, die ik kan onthouden als het misgaat.
e Geef mij er een die niet verwelkt.
d Kort. Wat moet een {koning} weten?
o Raad? Goed! Eén ding! {v} hoofd is klein maar leeg!
k O ja! Wacht, waar is mijn potlood? Zeg maar, ik onthoud het met mijn tenen!
> mild: Eet samen met je volk -> r_eet !blij:4 +v3
> streng: Vertrouw niet wie altijd knikt -> r_knik +v2
> raadsel: Regeer alsof je weer weggaat -> r_weg +g3
> plaag: Teken niets voor het ontbijt -> r_ontbijt +v3
-- r_eet
m Aan de lange tafel, tussen de smid en zijn schoonmoeder. Goed. Dat durf ik.
e Van dezelfde tak eten. Dat had ik zelf kunnen weten.
d Eten. Met ZIJ. Goed, maar ik zit aan het hoofd. Bij het vat.
o SAMEN VRETEN! {v} was al goede baas! {v} wist niet!
k Dat deden we al! Dan ben ik er dus al goed in!
-- r_knik
m Dan heb ik één eerlijke raadsheer. En die slaapt meestal.
e De wilg knikt naar iedereen. Ik zal bij de eik gaan zitten.
d Dwergen knikken nooit. Hier ben ik dus veilig.
o Wie knikt, krijgt klap! Wie niet knikt, ook! … Moeilijk.
k Mijn hoofd knikt vanzelf. Moet ik mezelf dan niet vertrouwen?
-- r_weg
m Alsof ik weer wegga. Dan zou ik nu eerst die brug laten maken. … Ja. Zo doe ik het.
e Als een gast in het gras. Dat is het mooiste wat iemand mij hier gaf.
d Dus: alles netjes achterlaten. Daar kan ik wat mee.
o WEG? Wie zegt {v} gaat weg? WIE?
k Dan laat ik elke avond een schoon kopje staan. Voor de volgende.
-- r_ontbijt
m Dat had iemand mij gisteren moeten zeggen. Ik heb nu blijkbaar negentig ganzen gekocht.
e En niets na de tweede lantaarn. Ja.
d Wijs. Op een lege maag heeft mijn oom eens een berg verkocht.
o Tekenen? {v} tekent kruis. Met bijl. Altijd na eten.
k Welk ontbijt? Het eerste of het tweede? Dit is belangrijk!
-- vorige_ja @lacht
m Ha! Die was ook twee keer zo breed. De stoel is naar hem gaan staan.
e Dat zei de stoel zelf ook al. Hij kraakt van heimwee.
d Hah! Die zat er zo goed op dat hij er niet meer af kwam. Letterlijk. Vier man.
o HAHA! Vorige zat ALTIJD! {v} staat! Beter!
k Ja hè? Hij had ook van die mooie lange beentjes.
-- vorige_nee @draait
m Dat hoor ik al de hele week. Van u had ik het niet nodig.
e Dan spreek met zijn graf. Het is niet ver.
d Fijn. Bedankt. Precies wat ik nodig had vandaag.
o VORIGE IS DOOD! {v} NIET! {v} WINT!
k Dat dacht ik zelf ook al. Maar ik hoopte dat niemand het zag.

== woordja | fam=nu | w=9 | zw=9 | als=woordja
-- zelf !gezegd +v5 +g4
m U hield woord. U beloofde {belofte}, en het kwam. Ik heb mijn raad erop laten drinken.
m[anderevorst] {beloofdaan} vertelde dat u {belofte} had beloofd. Het kwam. Jammer dat {beloofdaan} het niet meer zag.
e U beloofde {belofte}. En kijk. Een woord dat bloeit, dat ziet men zelden.
e[anderevorst] U beloofde {beloofdaan} {belofte}. De belofte leefde langer dan wie haar kreeg.
d U beloofde {belofte}, en verdraaid, het kwam. Ik heb het afgevinkt. Met een groene vink.
d[anderevorst] In het boek van {beloofdaan} stond: hemel, {belofte}. Afgevinkt. Netjes.
o Stem zei {belofte}! Stem DEED {belofte}! STEM IS GEEN KLETSNEUS!
o[anderevorst] Oude baas {beloofdaan} zei: Stem komt met {belofte}. Stem KWAM! Oude baas had gelijk! Eén keer!
k Het kwam! {belofte}! U had het beloofd en het KWAM! Ik heb er een dansje bij bedacht!
k[anderevorst] {beloofdaan} wachtte altijd bij het raam op {belofte}. En nu is het er echt!
> mild: Ik houd altijd woord -> altijd +v3
> streng: Had je anders verwacht? -> verwacht
> plaag: Het scheelde weinig, hoor -> scheelde +v2
> raadsel: Een woord is een weg -> weg
-- begin
* Het is goed.
-- altijd
m Altijd is een groot woord. Maar u bent er groot genoeg voor.
e Dan ben ik niet meer bang voor de dagen die ik niet zie.
d Altijd. Dat schrijf ik erbij. Dan staat dat ook maar vast.
o Altijd? GOED! Dan nu grotere belofte! Morgen!
k Ik houd ook altijd woord! Behalve met koekjes.
-- verwacht
m Eerlijk? Ja. Ik had een zure brief klaarliggen. Die gaat nu in het vuur.
e Een klein stukje van mij. Het deel dat al vaker winter zag.
d Ja. Natuurlijk. Ik verwacht altijd het ergste, dan valt het mee.
o JA! {v} had bijl al klaar! Bijl nu weer in bed.
k Een heel klein beetje maar! Zo klein! Als een mier zijn teen!
-- scheelde
m Zeg dat nooit tegen een {koning}! Ha! Mijn hart.
e De mooiste vruchten hangen altijd aan het randje.
d WAT? Ik ga er even bij zitten. Weinig, zegt hij.
o HAHA! Zoals {v} op jacht! Bijna mis! Toch dood!
k Hihi! Bij mij scheelt het ook altijd weinig! Meestal de andere kant op.
-- weg
m En u bent hem tot het einde gelopen. Dat doen er niet veel.
e Ja. En wie hem loopt, maakt hem breder.
d Een weg moet je onderhouden. Dus volgend jaar weer iets, graag.
o Weg? {v} loopt over weg van Stem. Goede weg. Weinig kuilen.
k Een weg! Met bloempjes langs de kant?

== woordnee | fam=nu | w=9.5 | zw=9.5 | als=woordnee
-- zelf !gezegd
m U beloofde {belofte}. Ik heb gewacht. Mijn volk heeft gewacht. Er kwam niets.
m[anderevorst] {beloofdaan} is gestorven met uw belofte in de hand: {belofte}. Leeg. Ik heb die hand vastgehouden.
e U beloofde {belofte}. Wij keken omhoog tot onze nekken pijn deden.
e[anderevorst] U gaf {beloofdaan} een belofte: {belofte}. Zij ligt nu in het graf ernaast.
d {belofte}. Dat was de afspraak. Ik heb het hier staan. Zwart op wit. Waar bleef het?
d[anderevorst] Ik erfde een kroon, een lekkend dak en een onbetaalde schuld. Van u: {belofte}.
o STEM LOOG! {belofte}, zei Stem! {v} wachtte! Horde wachtte! NIKS!
o[anderevorst] Stem zei {belofte} tegen {beloofdaan}. Niks kwam. {beloofdaan} dood. {v} ONTHOUDT.
k U zei dat er {belofte} zou komen. Ik heb elke dag bij het raam gezeten. Elke dag.
k[anderevorst] {beloofdaan} zei altijd: het komt nog, {belofte}, u zult het zien. Het kwam nooit, hè?
> mild: Het spijt me echt -> spijt +v9
> geef: Ik maak het nu goed -> goed !geef:zegen +v12
> streng: Goden zijn niets verplicht -> plicht -v6 +a4
> plaag: O jee. Glad vergeten -> ?grap vergeten_ja vergeten_nee
-- begin
* Tja.
-- spijt @buigt
m Dat zegt u. En vreemd genoeg geloof ik het. Maar beloof mij even niets.
e Spijt is ook een zaadje. Een bitter. Maar het groeit wel.
d Spijt vult geen kelder. Maar ik streep de rente door.
o Sorry is klein woord. Maar Stem zegt het hard genoeg. … Goed. Halve boos.
k Echt? Bent u er zelf ook verdrietig van? Dan zijn we samen verdrietig. Dat is minder.
-- goed @juicht ~licht
m Het licht valt op mijn volk. Laat, maar het valt. Goed. We beginnen opnieuw.
e Zo komt de lente ook. Te laat, en dan toch vergeven.
d Beter laat dan nooit, zei de dakdekker. En die liet ik ook binnen.
o Warm! Goed! Stem betaalt schuld! {v} streept streep door!
k Ooo, lekker warm! Nou, dan zand erover! Ik kan toch niet lang boos blijven.
-- plicht @draait
m Nee. Net als een leeg graf. Goed om te weten.
e De droogte zegt dat ook. Wij bidden niet tot de droogte.
d Dan is een {koning} u ook niets verplicht. Onthoud die.
o Dan ORK ook niks! Geen brullen! Geen knielen! NIKS!
k O. Ik dacht dat we vrienden waren. Vrienden zijn wel een beetje verplicht.
-- vergeten_ja
m Vergeten. … Ha. Ik vergeet ook weleens een dorp. Maar u stelt me wel op de proef.
e Dat overkomt de winter ook, met één blad.
d VERGETEN! Hahaha! Nou, dat is tenminste eerlijk. Schoft.
o Haha! {v} vergeet ook altijd! Vergat ooit eigen broer! In kuil!
k O! Dat heb ik ook zo vaak! Met sokken! Nou, dan is het niet erg. Een beetje erg.
-- vergeten_nee -v8 @vuist
m Er zijn mensen gestorven terwijl u het vergat.
e Dan zijn wij dus ook vergeten. Dat is het koudste woord dat ik ken.
d Ik vergeet nooit iets. En dit al helemaal niet.
o VERGETEN?! {v} VERGEET NIET! NOOIT!
k U vergat ons gewoon? Ik wou dat u iets anders had gezegd.

== zijnja | fam=nu | w=5 | zw=6 | als=zijnja
-- zelf !gezegd:z +v3
m Ik heb woord gehouden. Weet u nog? {zwoord}. Mijn schrijver heeft er een tekening bij gemaakt.
e Wat ik beloofde, is gedaan. {zwoord}. Heeft u het gezien, van daarboven?
d Zo. {zwoord}. Beloofd en gedaan. Ik zeg het maar, want u zei er niks van.
o {v} beloofde. {v} DEED! {zwoord}! Stem kijkt?
k Ik heb het gedaan, ik heb het echt gedaan! {zwoord}! Hebt u het gezien?
> mild: Ik zag het. Dank je -> dank +v6
> streng: Dat mocht ik ook verwachten -> mocht
> plaag: Heb je het zelf gedaan? -> zelf2
-- begin
* Gedaan is gedaan.
-- dank @buigt %hart
m Een god die dankt. Dan heb ik vandaag meer gekregen dan ik gaf.
e Dan is de kring rond.
d Hrm. Graag gedaan. Niet meteen iets nieuws vragen nu.
o STEM ZEGT DANK! {v} is TROTS! {v} is DIK van trots!
k Ooh! U zag het! Ik zwaaide ook nog, zag u dat?
-- mocht
m Zeker. Maar een knikje was ook aardig geweest.
e Wie alleen verwacht, wordt nooit verrast. Jammer voor u.
d Volgende keer doe ik het langzamer.
o Hrr. {v} doet goed, Stem zegt: hoort zo. Net moeder.
k O. Ja. Nou. Ik vond het zelf wel knap.
-- zelf2
m Ik heb het zelf bevolen. Dat is in mijn vak hetzelfde.
e Mijn handen ruiken er nog naar. Wilt u ruiken?
d Ik heb toezicht gehouden. Met een kroes. Dat is ook werk.
o Halve! Andere helft deed horde! {v} WEES!
k Ik heb de limonade gedaan!

== zijnnee | fam=nu | w=7 | ic=bliksem | als=zijnnee
? Je beloofde mij iets|Je hebt je woord gebroken|Waar blijft je belofte?
-- begin !gezegd:z
m[gelogen] {zwoord}? Dat staat niet in de notulen. … Goed. Het staat er wel. Ik hoopte dat u het vergeten was.
m {zwoord}. Ja. Er kwam een oorlog tussen, en een verkoudheid, en toen schaamte.
e[gelogen] De wind heeft mijn woorden vast verkeerd bezorgd. … Nee. Ik loog. Vergeef mij.
e {zwoord}. Ik zei het, en toen werd het herfst.
d[gelogen] {zwoord}? Wie zei dat? Ik? Bewijs het. … U kunt het bewijzen. Verdorie.
d {zwoord}. Het staat op de lijst. Onderaan. De lijst is lang.
o[gelogen] {v} zei dat? {v} zegt VEEL! … Hrr. Ja. {v} dacht: Stem hoort slecht.
o Belofte? {v} vergat. Echt. Hoofd vol eten.
k[gelogen] Ik, eh, ik had het willen doen, maar toen, eh, de hond. We hebben geen hond.
k O nee! O NEE! {zwoord}! Dat briefje zat in mijn andere broek!
> mild: Het is je vergeven -> vergeven +v10
> streng: Dan doe je het nu -> nu
> streng[a>20]: Weet je wat er met leugenaars gebeurt? -> leugen +a10
> raadsel: Een gebroken tak wijst de weg -> tak
> plaag: Ik heb het opgeschreven -> op
-- vergeven @buigt %hart
m Zo. Nu voel ik me nog slechter. Dat is vast de bedoeling, en het werkt.
e Genade weegt zwaarder dan straf. Ik zal het onthouden.
d Vergeven? Zomaar? Zonder boete? … Dat zit me niet lekker. Ik doe het alsnog. Misschien.
o Stem niet boos? {v} had al gebukt!
k O dank u! Ik ga meteen een nieuw briefje schrijven! In deze broek!
-- nu !woord:iets
m Nu. Goed. Schrijver! Alles aan de kant! Dit eerst!
e Voor de maan op is. Mijn woord, en deze keer mijn hand erbij.
d Ja ja ja. Ik sta al. Zie je? Ik sta.
o {v} GAAT AL! {v} RENT! KIJK DAN!
k Ik doe het nu! Ik begin nu! Waar begin ik?
-- leugen @knielt %bang !woord:iets
m Dat hoef ik niet te weten. Ik doe het vandaag nog. Vandaag!
e De bliksem zoekt de hoogste boom. Ik begrijp het. Het zal gebeuren.
d Ho, ho. Geen brokken maken. Ik regel het. Meteen.
o NIET SLAAN! {v} doet het! Dubbel! DRIEDUBBEL!
k Iek! Nee, dat wil ik niet weten! Ik doe het al! Ik doe het al!
-- tak
m Wijst hij naar u of naar mij? … Naar mij. Ik zie het.
e Ja. Ik was de weg kwijt. Dank u, dat u niet riep.
d Een gebroken tak is brandhout. Maar ik voel wel waar u heen wilt.
o Tak? {v} brak geen tak! {v} brak belofte! … O.
k Welke tak? Die in de tuin? Dat was ik ook, sorry!
-- op
m In steen zeker. Schrijver, wij hebben een concurrent.
e Waarop schrijft u dan? Op de achterkant van de maan?
d Twee boekhoudingen. Nu komen we ergens.
o Stem kan SCHRIJVEN? Nu is {v} echt bang!
k O jee, staat het koekje er ook in?

== woordopen | fam=nu | w=2.2 | zw=1.4 | ic=hand | als=woordopen
? Je wacht nog op mijn belofte|Ik ben het niet vergeten
m U beloofde {wacht}. Ik vraag het niet. Ik noem het alleen.
m {wacht}. Mijn volk telt de dagen. Ik zeg dat goden een andere kalender hebben.
e Wij wachten nog op {wacht}. Het geeft niet. Wachten is een oud ambacht.
d Even over {wacht}. Ik wil niet zeuren. Jawel. Ik wil wel zeuren.
o {wacht}! Waar? {v} kijkt links! Kijkt rechts! WAAR?
k Ik heb een stoel bij het raam gezet, voor {wacht}. Is het al bijna?
> mild: Het komt. Heb vertrouwen -> komt +v2
> streng: Vraag er niet nog eens naar -> niet -v2
> plaag: Oei, was dat dit jaar? -> ?grap jaar_ja jaar_nee
-- zelf
m Ik wilde er niet over beginnen. Dus begin ik er nu over: {wacht}.
e Er hangt nog een belofte in de lucht. {wacht}. Ik zie haar soms bewegen.
d[begin] Agendapunt één. {wacht}. Hoe staat het daarmee?
o {wacht}, Stem! NU? Nee? NU?
k Is het er al? {wacht}? Nee? Nu dan?
-- komt
m Vertrouwen. Goed. Dat groeit hier nog, hier en daar.
e Dan zing ik er nog een nacht omheen.
d Vertrouwen, zegt hij. Ik zou liever een datum hebben. Goed. Vertrouwen.
o Goed. {v} vertrouwt. Tot dinsdag.
k Joepie! Dan maak ik de stoel vast warm!
-- niet
m Zoals u wilt. Dan vraagt mijn gezicht het wel.
e Dan zwijg ik. Zwijgen is ook wachten.
d Prima. Dan schrijf ik het elke dag op een briefje en leg ik het hier neer.
o Hrr. {v} vraagt niet. {v} KIJKT.
k Goed. Ik zeg niks. Ik denk het alleen heel hard.
-- jaar_ja @lacht
m Ha! U bent net mijn bouwmeester.
e U plaagt een wachtende. De koekoek doet dat ook.
d Hah! Nee, dat was VORIG jaar, zeggen we altijd.
o HAHA! … Niet grappig. Wel. Niet. WEL!
k Hihi! O, u maakte me even aan het schrikken!
-- jaar_nee
m Dat is geen grap die ik aan mijn volk kan doorvertellen.
e Wij lachen daar later om. Als het gekomen is.
d Ik heb het hier staan, met datum. Dit jaar. JA.
o GRAP OVER BELOFTE? {v} slijpt.
k Maar… het was toch écht beloofd?

== feestnu | fam=nu | w=3 | zw=1.6 | ic=feest | als=feest
? Er is feest, hoor ik|Wat vieren jullie?
m Of er feest is? De burgemeester danst op een tafel. Hij is sinds een uur geen burgemeester meer.
e Hoor de harpen. Wij vieren dat de avond bestaat.
d Feest! Er zijn al twee vaten leeg en één vat zoek.
o FEEST! {v} at hele zwijn! Zwijn was niet klaar! Maakt niet uit!
k Feest! Ik heb al met de bezem gedanst en de bezem heeft gewonnen!
> mild: Dans er een voor mij -> dans +v4
> plaag: Is dat zingen of een ongeluk? -> ?grap zing_ja zing_nee
> streng: En wie let er op de poort? -> poort
> geef: Ik strooi er goud bij -> goud !geef:goudregen +v5
-- zelf
m[begin] Vindt u het erg als ik meeklap terwijl we praten? Ze kijken naar me.
o[begin] STEM OP FEEST! IEDEREEN! STEM IS HIER! TROMMEL!
k[begin] Bent u er voor het feest? Er is nog een stoel, en taart op de stoel!
d Wat? Ik versta u niet! Het is FEEST!
e[begin] U komt met de muziek mee. Blijf tot het laatste lied.
-- dans @juicht
m Voor u! Al zult u er spijt van krijgen. Ik dans als een kast.
e Kijk goed. Deze stap is van u.
d Vooruit. Hup. Knie doet pijn. Hup. Zo. Dat was hem.
o {v} DANST VOOR STEM! AARDE BEEFT! GOED ZO AARDE!
k Joepie! Deze heet: de hemel heeft hoge voeten! Tadaaa!
-- zing_ja @lacht
m Dat is ons volkslied! Ha! Maar u heeft gelijk.
e Dat was de derde fluit. Zij oefent pas honderd jaar.
d Hahaha! Dat is mijn neef! Allebei goed dus!
o IS ZINGEN! VAN {v}! MOOI HÈ? HAHA!
k Allebei! Eerst was het zingen, en toen viel hij!
-- zing_nee
m Ze doen hun best. Dat is meer dan ik van de hemel kan zeggen.
e Wie niet meezingt, hoeft niet te luisteren.
d Het is een feest. Zeur niet.
o {v} ZONG DAT! ZEG DAT HET MOOI WAS!
k Ze hebben er zo lang op geoefend. Ssst, straks horen ze u.
-- poort
m … De poort. WIE LET ER OP DE POORT? Verontschuldig me even. Zo. Er zit nu iemand. Hij huilt.
e De egels. Zij drinken niet.
d Mijn schoonmoeder. Daar komt niemand langs.
o Poort? Poort ligt op vuur! Brandt goed!
k De poort let op zichzelf! Hij heeft een bordje!
-- goud @juicht
m Er regent goud op de dansvloer! Niemand danst nog, iedereen kruipt! Prachtig!
e Lichtjes, die vallen en rinkelen. De kinderen denken dat het sterren zijn.
d Goud! OP EEN FEEST! Dit is de mooiste dag van mijn leven! Zeg dat niet tegen mijn vrouw!
o GOUD EN VLEES! TEGELIJK! {v} HUILT!
k Het regent knoopjes! Iedereen mutsen omgekeerd! MUTSEN OMGEKEERD!
`);
