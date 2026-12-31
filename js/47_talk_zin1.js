'use strict';
/* Conversations, the book, part 1: greetings, goodbyes, advice.
   The language of the book is explained in js/47_talk.js. Voices: m mens (hoofs, met een schrijver en een raad), e elf (beelden, licht spottend),
   d dwerg (mopperend, eerlijk, rekent alles uit), o ork (kort, luid, derde persoon, geen lidwoorden), k kabouter (vrolijk en verstrooid). */
Praat.lees(`
== .groet
m Wie spreekt daar? Kom, een vorst hoort graag raad.
m Ik hoor u. De zaal is leeg, u kunt vrijuit spreken.
m Een stem zonder mond. Goed, ik luister.
m Daar bent u. Mijn schrijver viel bijna van zijn stoel.
m De hond hoorde u het eerst. Welkom, wat u ook bent.
m U had mogen kloppen. Al weet ik niet waarop.
m[net] U weer? Mijn stoel is nog warm van ons vorige gesprek.
m[langgeleden] {stil} hoorde ik niets. Ik dacht dat u een droom was geweest.
m[nachtuur] Midden in de nacht? Ik draag mijn slaapmuts, let er niet op.
e Er ruist iets dat geen wind is. Spreek zacht.
e Woorden zijn zaden. Laat horen wat u wilt planten.
e Ik hoor u, zoals men de dauw hoort vallen.
e De uil keek op. Toen wist ik dat er bezoek was.
e U komt zonder voetstappen. Dat is beleefd in een bos.
e Ga zitten op de wind, als u dat kunt.
e[net] Het blad dat viel toen u ging, ligt er nog. En u bent er weer.
e[langgeleden] {stil} stilte. Voor mij een middagslaap, maar toch.
e[nachtuur] De maan staat hoog en u bent wakker. Dat zijn wij ook.
d Wie bonkt daar op mijn plafond?
d Maak het kort. Het bier wordt warm.
d Ja, ja, ik hoor u. Ik ben niet doof, ik ben een dwerg.
d Een stem. Nou. Beter dan die lekkage van vorige week.
d Als u het dak komt repareren: daar links. Zo niet: zeg het maar.
d Bezoek. En ik heb net gepoetst.
d[net] Alweer? U heeft zeker geen eigen huishouden.
d[langgeleden] {stil} niets laten horen. Mijn schoonmoeder is trouwer.
d[nachtuur] Weet u hoe laat het is? Ik ook niet. Het is hier altijd donker.
o Wie praat in hoofd van {v}?
o Stem kort praten. {v} honger.
o Hrrr. Geest? Voorvader? Maakt niet uit. Zeg.
o Stem hier. {v} hier. Wie slaat eerst?
o {v} hoort iets. Niet buik deze keer.
o Praat hard. {v} heeft oor vol trommel.
o[net] Stem weer! Stem heeft geen vrienden zeker.
o[langgeleden] Stem weg geweest. {stil}. {v} had al nieuwe stem gezocht.
o[nachtuur] Nacht is voor slapen of roven. Welke is dit?
k Hallo? Is dat de soep of bent u het?
k Joehoe, hierbeneden! Zeg het maar!
k Een stem uit de wolken, en ik heb mijn sloffen nog aan.
k O, bezoek! En ik heb net het laatste koekje op. Sorry.
k Hoi! Praat maar in deze gieter, dan hoor ik u beter.
k Wacht, even mijn muts recht. Zo. Dag!
k[net] U bent er weer! Bent u iets vergeten? Uw paraplu?
k[langgeleden] {stil}! Ik heb al die tijd een stoel voor u vrijgehouden.
k[nachtuur] Psst, zachtjes. De egel slaapt net.

== .groet_koel
m U weer. Ik had gehoopt op de belastingontvanger.
m Zeg wat u wilt zeggen. Ik heb een rijk te besturen.
m Ik sta niet op. Dat ziet u ook vast wel.
m De hemel klopt aan. Mijn deur was al dicht.
m[gebroken] Ah, de grote belover. Wat krijgen we deze keer niet?
m[gestraft] Komt u kijken wat u heeft aangericht?
e De vogels zwegen toen u kwam. Dat was geen eerbied.
e Een koude wind. Ik herken hem.
e U mag spreken. Of ik luister, beslist het bos.
e Er zijn stemmen die wortels doen krimpen. Zeg het snel.
e[gebroken] Uw woorden waren mooi, vorige keer. Er is niets uit gegroeid.
e[gestraft] De as ligt nog op de bladeren. Waarom bent u hier?
d Als u iets te verkopen hebt: nee.
d O. U. Zeg het, en doe de deur achter u dicht.
d Een stem zonder baard vertrouw ik niet. De uwe al helemaal niet.
d Ik ben bezig. Met alles behalve u.
d[gebroken] Kijk eens aan. De praatjesmaker. U staat in het schuldenboek.
d[gestraft] Heeft u enig idee wat een nieuw dak kost?
o Stem klinkt als bange kabouter.
o {v} niet blij. Stem merkt vanzelf.
o Praat. Maar {v} houdt bijl vast.
o Stem is lucht. Lucht komt uit buik. Zeg wat.
o[gebroken] Stem belooft veel. Stem doet niks. Stem is kletsneus.
o[gestraft] Stem sloeg {r}. {v} telt klappen. {v} vergeet niet.
k O. U bent het. Ik wilde net onder tafel gaan zitten.
k Hmm, u klinkt groot. Grote dingen gaan vaak op onze huizen staan.
k Ik mag eigenlijk niet meer met u praten, van mezelf.
k Dag. Ik zwaai niet, hoor. Nou ja, een klein beetje.
k[gebroken] U zei iets liefs en toen kwam het niet. Ik had al een taart klaar.
k[gestraft] Bent u nog boos? Dan ga ik eerst mijn helm zoeken. Die pan daar.

== .groet_warm
m Heer van de hemel. Mijn kroon ligt aan uw voeten, al zie ik die niet.
m Daar is de stem waar ik op wachtte. Schrijver, naar buiten. Dit is privé.
m U bent het! Ik heb iedereen verteld dat ik u ken. Niemand geloofde het.
m Mijn dag wordt ineens langer en lichter. Spreek.
m Ga zitten, ga zweven, doe wat u gewend bent. Fijn dat u er bent.
m[feest] U komt precies op tijd. Er is nog wijn, en muziek die bijna zuiver is.
e De bladeren werden stil. Toen wist ik dat u het was.
e U bent het licht tussen de takken. Ik luister.
e Ik had al bloemen neergezet. Ze wisten het eerder dan ik.
e Er is een plek vrij naast mij, precies zo groot als een stem.
e Oude vriend zonder gezicht. Kom binnen in de avondlucht.
d Hrm. U weer. Goed dat u er bent, eerlijk gezegd.
d Zet uw stem maar neer. Voor u staat altijd een kroes klaar.
d Eindelijk iemand die ik kan verstaan. Mijn raad mompelt zo.
d Ik zei net nog: het is stil zonder dat gebulder. Zeg het maar.
d Kijk, die mag ik. Praat maar, ik poets ondertussen mijn helm.
o GROTE STEM! {v} luistert. {v} knielt. Even.
o Stem terug! {v} heeft bot voor Stem bewaard. Goed bot.
o Ha! {v} zei: Stem komt. Niemand geloofde. Nu slaan zij zichzelf.
o Stem is vriend van {v}. {v} heeft drie vrienden. Eén is bijl.
o Kom, Stem! Vuur is warm, vlees is bijna niet verbrand.
k Oei, de grote stem! Wacht, ik zet even mijn nette muts op.
k U bent het! Wilt u een koekje? O nee, u heeft geen mond. Of wel?
k Ik droomde vannacht van u. U was een theepot, maar wel een aardige.
k Hoera, daar bent u! Iedereen even stil, behalve de soep!
k Mijn lievelingsstem! Niet aan de andere stemmen vertellen.

== .groet_nu
m[oorlog] U treft me tussen twee kaarten en een slechte nacht. Wat wilt u?
m[honger] Vergeef me dat ik u niets aanbied. Er is niets.
m[lnacht] Een stem in het donker. Vroeger zou ik daarvan geschrokken zijn.
m[lwinter] Kom binnen uit de sneeuw. Als u tenminste ergens uit komt.
m[nieuw] U spreekt met de nieuwe {koning}. De kroon zakt nog over mijn oren.
m[feest] Hoort u de muziek? Red mij, dit is al de derde toespraak.
m[oud] Ga maar vast praten. Ik kom overeind, dat duurt tegenwoordig even.
m[geboren] Zachtjes alstublieft. {bb} slaapt eindelijk.
m[kinddood] U komt in een stil huis. Vergeef me als ik kortaf ben.
m[onrust] Hoort u dat gemor buiten? Dat is voor mij.
m[sneeuw,!lwinter] Er sneeuwt iets naar binnen, en nu praat het ook nog.
m[regen] U druppelt niet. Dat is het voordeel van een stem.
m[z_dag_plaag,!langgeleden] Mijn kroon staat recht. Ik heb het laten nameten, na uw vorige bezoek.
m[z_dag_weg] U was ineens weg, vorige keer. Midden in mijn zin.
e[oorlog] Tussen de pijlen door hoor ik u. Spreek, voor de volgende valt.
e[honger] De takken zijn leeg en de magen ook. Maar mijn oren doen het nog.
e[lnacht] In dit donker is een stem bijna een lantaarn.
e[lwinter] Zelfs de echo heeft het koud. Kom dichterbij.
e[nieuw] De kroon van takken past nog niet. Hij groeit wel om mij heen.
e[oud] Ik ben een oude boom geworden. Maar ik kraak nog in zinnen.
e[geboren] {bb} hoorde u eerder dan ik. {bbhij} lachte.
e[kinddood] Er is een tak van mijn boom gevallen. Spreek zacht vandaag.
e[onrust] Er waait onrust door het woud. Of was u dat?
e[sneeuw,!lwinter] Elke vlok is een woord dat niemand uitspreekt. En dan komt u.
e[z_dag_raadsel] Ik zocht naar uw derde vogel. Ik vond er zeven, en een veer.
e[z_dag_weg] U vloog weg voor het einde van het lied. Zingen we verder?
d[oorlog] Oorlog, en nu ook nog bezoek. Zeg het tijdens het slijpen maar.
d[honger] De voorraadkelder echoot. Dat hoort een voorraadkelder niet te doen.
d[lnacht] Donker? Pah. Dit is gewoon de woonkamer, maar dan overal.
d[lwinter] Doe die deur dicht! O. U komt niet door de deur.
d[nieuw] Eerste week op deze stoel. Hij is harder dan hij eruitziet.
d[oud] Mijn knieën hoorden u aankomen. Die voelen alles.
d[geboren] Nieuw volk in huis: {bb}. Longen als een blaasbalg.
d[kinddood] Vandaag geen grappen. Mijn hamer ligt stil.
d[onrust] Ze staan buiten te mopperen. Dat is normaal, maar nu zijn ze het eens.
d[z_dag_mild] U was aardig, vorige keer. Ik heb het gecontroleerd. Er zat niets achter.
d[z_dag_weg] Vorige keer liep u weg zonder dag te zeggen. Ik heb het genoteerd.
o[oorlog] OORLOG! Goed moment, Stem. Of slecht. Zeg snel.
o[honger] Pas op, Stem. {v} heeft honger. {v} eet alles wat praat.
o[lnacht] Donker. {v} niet bang. {v} houdt gewoon graag vuur vast.
o[lwinter] Koud! Stem brengt warmte? Nee? Dan praat Stem maar snel.
o[nieuw] {v} is nieuwe baas. Oude baas ligt daar. Of daar. {v} vergeet.
o[oud] {v} oud, voor ork. Nog alle tanden. Bijna.
o[geboren] Kijk! {bb}! Klein, maar bijt al!
o[kinddood] Stem zacht doen. Vandaag is dag van {dk}.
o[onrust] Horde bromt. {v} bromt harder. Stem ook brommen?
o[z_dag_streng] Stem keek naar {v}, zei Stem. {v} keek ook. Zag wolk.
o[z_dag_weg] Stem liep weg! Ork loopt nooit weg. Ork rent. Andere kant.
k[oorlog] O gelukkig, u bent het. Ik dacht dat het weer zo'n pijl was.
k[honger] Hoort u dat gerommel? Dat is geen onweer, dat zijn wij allemaal samen.
k[lnacht] Hebt u een lampje bij u? Nee? Dan praten we op de tast.
k[lwinter] Brr. Kom binnen, voeten vegen. O ja, geen voeten.
k[nieuw] Ik ben nu de baas! Ze hebben het echt aan mij gevraagd. Raar hè?
k[oud] Praat u een beetje hard? Er groeit mos in dit oor.
k[geboren] Ssst! {bb} is net geboren en heeft al een eigen mutsje!
k[kinddood] Dag stem. Ik heb vandaag geen grapjes in mijn zakken.
k[onrust] Iedereen is een beetje boos. Ik heb al thee gezet, maar dat hielp niet.
k[z_dag_plaag] Ik heb nog drie dagen om uw grapje gelachen! De vierde snapte ik het.
k[z_dag_weg] Vorige keer was u ineens weg en toen heb ik een uur tegen de lamp gepraat.

== .regie
m[g_kalm] {Hij/Zij} schuift {zijn/haar} kroon recht.
m[g_kalm] {Hij/Zij} kijkt naar het raam, alsof u daar staat.
m[g_kalm] De schrijver doopt zijn pen in.
m[g_blij] {Hij/Zij} lacht, voor het eerst vandaag.
m[g_boos] {Hij/Zij} legt een hand op het zwaard aan de muur.
m[g_boos] De raadsheren kijken ineens naar hun schoenen.
m[g_bang] {Hij/Zij} pakt de leuning vast.
e[g_kalm] Een blad daalt neer op {zijn/haar} schouder.
e[g_kalm] {Hij/Zij} luistert met gesloten ogen.
e[g_kalm] Ergens in de takken antwoordt een merel.
e[g_blij] De lantaarns branden even helderder.
e[g_boos] {Hij/Zij} breekt een twijgje, heel langzaam.
e[g_bang] Zelfs de krekels zwijgen.
d[g_kalm] {Hij/Zij} trekt nadenkend aan {zijn baard/haar vlecht}.
d[g_kalm] {Hij/Zij} veegt schuim van de kroes.
d[g_kalm] Ver weg slaat een hamer, en nog een.
d[g_blij] Er verschijnt iets wat op een glimlach lijkt.
d[g_boos] {Hij/Zij} zet de kroes neer. Hard.
d[g_boos] De wachters stoppen met kauwen.
d[g_bang] {Hij/Zij} kijkt naar het plafond en telt de barsten.
o[g_kalm] {v} krabt zich met een bot.
o[g_kalm] Iemand gooit hout op het vuur.
o[g_kalm] {v} ruikt aan de lucht.
o[g_blij] {v} slaat zich op de borst.
o[g_boos] {v} spuugt in het vuur. Het vuur sist terug.
o[g_bang] De horde doet een stap achteruit. {v} ook, een kleine.
k[g_kalm] {Hij/Zij} roert in de thee met de verkeerde kant van de lepel.
k[g_kalm] Een slak steekt de tafel over.
k[g_kalm] {Hij/Zij} zoekt {zijn/haar} bril, die op {zijn/haar} neus staat.
k[g_blij] {Zijn/Haar} muts springt een stukje omhoog.
k[g_boos] {Hij/Zij} stampt met een voetje. Het maakt bijna geluid.
k[g_bang] Alleen {zijn/haar} muts komt nog boven de tafel uit.

== .laat
m Zoals u wilt.
m Dan bewaren we dat voor een andere keer.
m Goed. Mijn schrijver streept het door.
m Ik drong niet aan.
m Zand erover, zou mijn grootmoeder zeggen.
m Dat scheelt weer een vergadering.
m Even dacht ik dat het ernst werd.
m U denkt sneller dan ik kan knikken.
m Best. Waar waren we?
e Laat het maar liggen. Het groeit vanzelf, of niet.
e Een gedachte die wegvliegt, hoeft geen kooi.
e Zoals het water om een steen gaat. Goed.
e Dan hoor ik liever de stilte.
e Ook een half lied is mooi.
e Het pad splitst. Wij nemen het andere.
e U draait als een zwaluw. Ik volg.
e De wind had al door dat u weifelde.
e Goed. Laat maar waaien.
d Mij best. Scheelt tijd.
d Eerst beginnen en dan ophouden. Net mijn zwager.
d Prima. Ik was al bijna aan het luisteren.
d Dan niet. Volgende.
d Een half gesprek is ook een gesprek, zei mijn oom. Hij was kort van stof.
d Goed. Dan hoef ik het ook niet op te schrijven.
d Ook goed. Ik heb het niet gehoord.
d Daar gaat weer een idee de mijnschacht in.
d U bent de baas van de wolken. Ik van het bier.
o Goed. {v} was toch al vergeten.
o Stem praat en stopt. Net kapotte trommel.
o Ook goed. Minder denken.
o Hrr. Volgende.
o Dan niet. {v} krabt verder.
o Stem weet niet wat Stem wil. {v} wel: eten.
o Klaar? Mooi. Was lang.
o Laat maar. Goede woorden. Vaker zeggen.
o Weg ermee. In vuur.
k O. Nou, ook goed hoor!
k Laat maar is ook een antwoord, zegt mijn tante altijd.
k Hoepla, dat onderwerp rolt weg onder de kast.
k Geeft niks. Ik was de helft al kwijt.
k Goed! Iets anders! Ik hou van iets anders!
k Dan stop ik dat in mijn zak voor later. O, er zit een gat in.
k Prima. Wilt u ondertussen een pepermuntje?
k Oef, gelukkig. Ik begreep er niks van.
k Dan doen we alsof we het over slakken hadden.
* Goed. Iets anders dan.
* Het is al weg.
* Ik luister nog.

== .overigens
m Nu ik u toch spreek.
m Voor ik het vergeet.
m Mag ik ergens over beginnen?
m Er is nog iets.
m Over iets heel anders.
e Er ligt nog iets op mijn tong.
e Luister nog even.
e Er zit nog een vogel in deze boom.
e Eén ding wil er nog uit.
e De wind draait naar iets anders.
d Nu we toch bezig zijn.
d Volgende punt.
d En dan nog iets.
d Wacht. Blijf. Er is meer.
d Ik heb hier nog een briefje liggen.
o NOG IETS!
o Stem wacht! {v} niet klaar!
o Ander ding nu.
o {v} denkt aan iets. Gebeurt niet vaak.
o Hrr. Luister.
k O ja! Wat ik nog wilde zeggen!
k Nu ik eraan denk!
k O, en, en, en!
k Wacht, er valt me iets uit mijn muts.
k Mag ik ook iets?

== .stil
m Daar moet ik over nadenken.
m Hm. Laat me dat eens proeven.
e De stilte antwoordt beter dan ik.
e Vraag het de bomen. Ik weet het niet.
d Daar heb ik geen antwoord op. Schrijf dat op, het gebeurt zelden.
d Hrm. Tja.
o {v} denkt. Doet pijn. Stopt weer.
o Geen woorden. {v} haalt schouders op.
k O jee, nu ben ik het kwijt. Het zat net nog in mijn muts.
k Tja. Tja, tja, tja.

== .genoeg
m Maar nu moet ik gaan. De raad staat al te kuchen.
m Mijn kaars is op, en mijn hoofd ook. Laten we stoppen voor vandaag.
m Vergeef me, het volk staat te wachten met een klacht over een geit.
m Zo is het genoeg geweest. Ook een vorst moet soms eten.
e De schaduwen worden lang. Laat ons zwijgen.
e Ik ben vol van woorden, zoals een beek in de lente. Genoeg.
e Het woud roept mij. Het heeft minder geduld dan u.
e Zelfs de nachtegaal stopt voor de ochtend.
d Zo. Mijn oren zijn vol en mijn kroes is leeg. Genoeg.
d Ik heb nog een mijn te controleren. Klaar voor vandaag.
d Meer woorden zitten er niet in. Ik ben geen elf.
d Als u nu niet stopt, reken ik per uur.
o Genoeg praten! {v} hoofd is vol!
o Buik roept {v}. Buik gaat voor.
o Klaar nu. {v} moet nog iemand slaan.
o Tong moe. Hele ork moe. Genoeg.
k Oei, de taart staat nog in de oven! Ik moet rennen!
k Mijn muts gloeit van al dat luisteren. Zullen we stoppen?
k Het is tijd voor het middagdutje. Het tweede.
k Ik ben helemaal op. Kijk, ik gaap al. Zag u dat?

== .gaatu
m U gaat al? Ik begon net aan u te wennen.
m Zo plotseling? Goed. Hoe nemen goden afscheid?
m Blijf gerust nog. Nee? Dan niet.
e De wind draait. U vertrekt.
e Elk lied heeft een laatste toon. Laat horen.
e Gaat u? Dan laat ik het raam open.
d O, klaar? Dat ging vlot.
d Gaat u weg? Neem dan die tocht mee.
d Goed. Nog iets voordat ik mijn hamer pak?
o Stem weg? Nu al? {v} net wakker.
o Gaan? Goed. Zeg laatste ding. Hard.
o Hrr. Stem gaat. Wie praat dan met {v}?
k Gaat u al? Maar we hebben nog geen thee gehad!
k O. Moet u naar huis? Woont u ver?
k Wacht, wacht, ik moet nog zwaaien. Welke kant op?

== .dag_stil
m Hallo? Weg. Schrijver, noteer: vertrokken zonder groeten.
m Stil. Nu hoor ik weer hoe hard deze stoel kraakt.
e Weg, als mist. Zoals het hoort.
e De stilte sluit zich, en is niet meer dezelfde.
d Geen dag zeggen? Opvoeding van niks, daarboven.
d Weg. Eindelijk rust. Wel erg veel rust.
o Stem? Stem? Flauw.
o Weg. {v} praat verder met bijl.
k Bent u er nog? Hallo? Ik tel tot tien. Eén, twee, veel.
k O, weg. Ik zwaai toch maar even.

== .afscheid
> mild: Ik waak over je|Slaap goed vannacht|Zorg goed voor jezelf|Je doet het goed -> m1
> streng: Ik houd je in de gaten|Vergeet niet wie er kijkt|Stel me niet teleur -> ?buigt s1 s2
> raadsel: Let op de derde vogel|De maan weet meer dan je raad|Wie wacht, wordt gevonden -> r1
> plaag: Val niet van je troon|Je kroon staat scheef|Groeten aan je kok -> ?grap p1 p2
-- m1 +v2 @buigt
m En ik zal vanavond even omhoogkijken. Voor de zekerheid.
m Dan slaap ik vannacht met het raam open.
m Dat zegt nooit iemand tegen een {koning}. Dank u.
e Ga zacht. Wij laten een lantaarn branden.
e En ik over uw naam, al ken ik hem niet.
e Dan rust het woud vannacht een beetje dieper.
d Hrm. Ja. Insgelijks. Er zit iets in mijn oog. Steengruis.
d Goed zo. Kom nog eens langs. Of niet. Maar wel liever wel.
d Let u ook een beetje op uzelf, daarboven.
o Stem is goed. {v} zegt dit één keer.
o {v} waakt ook. Over vlees.
o Hrr. Warm in borst. Zeker vuur.
k Ooo. Nu moet ik bijna huilen. Mag ik u een sok breien?
k Dag dag dag! Ik zwaai tot mijn arm eraf valt!
k En ik over u! Al weet ik niet waar ik moet kijken.
-- s1 +a3
m Dat voel ik. In mijn nek. Al de hele week.
m Begrepen. Ik zal zelfs netjes eten.
e Zelfs de schaduwen gaan rechtop staan. Ik heb het gehoord.
d Ja, ja. Ik doe de luiken wel dicht.
d Duidelijk. Ik zweet, maar dat is van de oven.
o {v} snapt. {v} braaf. Beetje.
o Stem kijkt altijd? Ook bij… Hrr. Goed.
k Ook als ik in bad zit? O jee. O jee, o jee.
k Ik zal heel, heel braaf zijn. Tot dinsdag zeker.
-- s2
m Kijk gerust. Hier gebeurt niets waar ik mij voor schaam. Bijna niets.
m Dat zei mijn vader ook. Ik ben hem ontgroeid.
e De berg kijkt al duizend jaar. Wij zijn eraan gewend.
e Kijk maar. Een woud heeft geen gordijnen.
d Kijken is gratis. Aanraken kost geld.
d Mijn schoonmoeder houdt mij in de gaten. U bent de tweede.
o Kijk maar goed! {v} is mooi!
o Ha! {v} kijkt terug!
k Fijn! Kunt u dan ook even op de soep letten?
k Dat is goed hoor. Ik zwaai wel af en toe.
-- r1
m Hoe bedoelt u? Hallo? Schrijver, naar buiten, zoek uit wat dat was.
m Prachtig. Ik begrijp er niets van. Dat hoort zeker zo.
e Ja. Dat dacht ik al, vanmorgen bij de beek.
e U spreekt eindelijk zoals het woud.
d Kan dat ook gewoon in woorden? Nee? Nee.
d Die leg ik op de stapel met onzin. Naast de elfen.
o Hè? Stem weg en {v} nu hoofdpijn.
o {v} slaat gewoon alles wat vliegt. Klaar.
k Ooo, spannend! Ik schrijf het op. Wat was het ook alweer?
k Dat klinkt als iets van mijn oma. Die had ook altijd gelijk.
-- p1 +v2 @lacht
m Ha! Voor de spiegel zag het er nog goed uit. Tot de volgende keer.
m Dat krijgt u terug. Ik zeg niet wanneer.
e Zelfs een god mag plagen. Het blad kriebelt ook.
e Ik lachte. Zeg het niet tegen de eiken.
d Bwah! Eruit, voordat ik u ga mogen.
d Ha. Goed. Die mag blijven. U ook.
o HAHA! Stem grappig! Kom terug, breng meer!
o {v} valt alleen als troon eerst valt!
k Hihihi! Oeps, daar gaat hij! Nee hoor, grapje!
k Dat doe ik expres! Dat is mode!
-- p2
m Heel geestig. De nar zoekt nog een collega.
m Goedendag.
e De ekster maakt ook lawaai. Wij noemen het geen lied.
d Vindt u dat grappig? Ik niet. De deur is daar.
d Hrm. Tot nooit. Of tot de volgende keer.
o {v} lacht niet. {v} onthoudt.
o Stem grappig? Nee. Stem dun ijs.
k O. Dat vond ik eigenlijk niet zo aardig.
k Mijn muts en ik zijn een beetje beledigd.

== .zaak
m Zeg het maar. De raad hoeft het niet te weten.
m Nu wordt het ernst. Ik ga rechtop zitten.
m Ga uw gang. Ik heb erger gehoord van mijn familie.
m Een god die ter zake komt. Dat moesten priesters ook eens doen.
m Ik ben een en al oor.
e De lucht wordt dichter. U bent gekomen om iets te doen.
e Zeg het. Ik heb mijn boog al neergelegd.
e Een lied begint met één toon. Welke is de uwe?
e Laat het vallen, zoals een appel valt.
e Ik wacht. Dat kan ik goed.
d Eindelijk. Ter zake. Daar houd ik van.
d Goed. Wat kost het en wat levert het op?
d Voor de draad ermee, voordat mijn bier plat is.
d Zakelijk? Dan pak ik mijn andere bril.
d Hrm. Ik zet mijn kroes neer. Dat doe ik niet voor iedereen.
o Ja! Doen, niet kletsen!
o {v} klaar. Zeg wat Stem wil.
o Goed. Oren open. Mond dicht. Ging bijna fout.
o Stem wil iets. {v} ruikt dat altijd.
o Eindelijk echte woorden. Zeg!
k Spannend! Moet ik erbij gaan zitten of juist staan?
k Zeg het maar. Ik hou de egel zijn oren wel dicht.
k O, iets echts! Wacht, ik pak een blaadje.
k Goed, ik ben er klaar voor. De egel ook.
k Oei, u klinkt ineens zo officieel. Moet mijn sjerp om?

== .raad_vraag
m Raad is welkom. Goede raad nog meer.
m Mijn raadsheren zeggen alle vijf iets anders. Wat zegt u?
m Ik luister. Opvolgen is een ander woord.
m Wijze woorden van boven. Kom maar op.
m Goed. Wat zou u doen, als u hier zat?
e Een goede raad is een pad door hoog gras. Wijs het aan.
e Ik proef uw woorden voordat ik ze slik. Zeg het.
e De bomen geven ook raad, maar die duurt honderd jaar.
e Waarheen wijst uw wind vandaag?
e Raad is een geschenk dat je mag laten liggen. Ik luister.
d Raad is gratis. Daarom is er zoveel slechte. Nou?
d Goed, laat horen. Ik beloof niets.
d Mijn grootvader gaf ook altijd raad. Hij had meestal gelijk, de oude zeur.
d Zeg het, en leg uit wat het oplevert.
d Raad. Alweer. Vorige week kreeg ik raad van een geit.
o Stem heeft plan? {v} heeft ook plan. Kijken wie wint.
o Zeg. Kort. Met slaan erin graag.
o Raad? {v} heeft al raad. Zit daar. Slaapt.
o {v} luistert. Bijzonder. Snel praten.
o Goed plan of praatplan? Zeg.
k Ooh, goede raad! Mijn vorige goede raad kwam van een eend.
k Zeg maar! Ik doe niet alles, maar ik luister wel overal naar.
k Is het iets met taart? Nee? Ook goed.
k Ja graag. Ik verzin anders zelf wat, en dat willen we niet.
k Raad! Ik zet mijn denkmuts op. O, die heb ik al op.

== .raad_waarover
m Waar moet ik mijn hoofd op richten?
m Er is zoveel te regeren. Waar begint u?
m Welk hoofdstuk slaan we open?
e Welke tak bekijken wij?
e Het woud is groot. Waar zal ik kijken?
e Noem het blad, dan zoek ik de boom.
d Waarover dan? Ik heb maar één rekenbord.
d Zeg eerst waarover, dan weet ik of ik moet zuchten.
d Welke ellende bedoelt u precies?
o Waarover? {v} kan één ding tegelijk.
o Kies. {v} wijst straks wie moet lijden.
o Wat dan? Vechten? Eten? Baas zijn?
k Waarover? Ik heb drie mutsen: buren, volk en baas.
k Kies maar een laatje, dan kijken we wat erin zit.
k O jee, er is zoveel. Wijst u maar iets aan!

== .raad_meer
m En anders?
m Ik hoor het wel als u het weet.
m Neem uw tijd. De troon loopt niet weg.
m Bladert u rustig door.
m U aarzelt. Dat doet mijn raad ook, maar langer.
e De beek zoekt ook even haar weg.
e Nog een blad, en nog een. Welk wordt het?
e Kies. De avond wacht niet, al doet ze alsof.
e U proeft de woorden. Dat is wijs.
e Er liggen nog meer stenen in de stroom.
d En verder? Ik word er niet jonger op.
d Volgende bladzij.
d Kunt u misschien een lijstje maken?
d Eerst denken, dan bonken. Zo doen wij dat.
d Neem de tijd. Ik tel ondertussen de barsten in het plafond.
o Hrr. Wat dan?
o Stem draait rondjes. Als hond.
o Kiezen! {v} knieën doen pijn.
o Ander plan? Goed. Sneller plan?
o Nog meer? Stem heeft hoofd vol muizen.
k Hmm hmm. En wat nog meer?
k Zoekt u maar rustig. Ik eet even een nootje.
k Het ligt vast onderop. Het ligt altijd onderop.
k Is het deze? Nee? Die dan?
k Ik kan ook heel goed wachten. Kijk maar. Bent u al klaar?
* En wat nog meer?
* Zoek rustig verder.

== .raad_graag
m Daar speelde ik zelf al mee. Overtuig me.
m U treft me in een goede bui. Ga door.
m Daar zou mijn raad niet eens om hoeven vechten.
m Vreemd. Dat stond op mijn lijstje, onder het eten voor zondag.
e Dat zaad ligt al in mijn hand.
e Ik hoorde die wijs vanmorgen al. Zing verder.
e Mijn hart knikt. Mijn hoofd vraagt nog waarom.
e Zo stroomde het water al. Zeg nog één woord.
d Hrm. Daar zit ijzer in. Ga door.
d Niet eens dom. Zeg nog iets, dan ben ik om.
d Dat had ik gisteren bijna zelf bedacht. Bijna.
d Klinkt alsof het iets oplevert. En?
o Ja? Dat was al plan van {v}! Bijna!
o {v} vindt goed. Zeg mooi, dan nu.
o Hoofd zegt ja. Buik zegt ja. Bijl zegt altijd ja.
o Ha! Stem en {v} denken zelfde ding. Eng.
k Ooh, dat klinkt leuk! Zeg nog eens waarom?
k Daar krijg ik een warm gevoel van, hier, bij mijn knoop.
k Mijn tante zei dat laatst ook al. Of was het de uil?
k Ik wil bijna ja zeggen! Zal ik ja zeggen?

== .raad_aarzel
m Dat ligt gevoelig. Waarom zou ik?
m Ik weet het niet. Mijn raad zal kreunen.
m Dat hoor ik voor het eerst. Of voor het eerst van u.
m Daar kan ik twee kanten mee op. Duw eens.
e Dat blad valt nog niet. Waarom nu?
e Twee paden, en overal mist. Wat ziet u?
e Mijn hart zegt misschien. Dat zegt het vaak.
e Het woud zwijgt. Dan weet ik het ook niet.
d Hm. Wat schuift het?
d Dat moet ik eerst drie keer narekenen.
d Kan. Hoeft niet. Vertel.
d {Mijn baard/Mijn vlecht} jeukt ervan. Dat kan van alles betekenen.
o {v} weet niet. {v} haat niet weten.
o Misschien. Eerst horen waarom.
o Hmm. Half goed plan. Welke helft?
o Horde zal kijken. Zo. Met één oog.
k Hmm. Mijn linkervoet zegt ja en mijn rechter wil naar huis.
k Ik weet het niet hoor. Zullen we een muntje gooien?
k Is dat wel aardig? Voor iedereen?
k Daar moet ik een nachtje over slapen. Of een dutje.

== .raad_tegen
m Dat meent u niet. Leg uit.
m Alles in mij zegt nee. Maar een god mag het proberen.
m Mijn volk zou me uitlachen. Of erger.
m U vraagt nogal wat voor iemand zonder stoel.
e Dat is een wind waar geen boom van houdt.
e U vraagt de rivier om te keren. Waarom?
e Mijn wortels gaan er stijf van staan. Spreek.
e Er groeit niets goeds op die grond, dunkt me.
d Bent u op uw hoofd gevallen? Van zo hoog kan dat.
d Nee. Maar ga verder, ik lach graag.
d Mijn grootvader draait zich om in zijn graf, en dat is krap daar.
d Daar moet u met iets beters komen.
o Slecht plan. Stem heeft koorts?
o {v} zegt bijna nee. Laatste kans.
o Grrr. Dat ruikt naar zwak.
o {v} wil niet. {v} luistert één keer. Eén.
k O nee. O nee, nee. Of toch? Nee. Waarom dan?
k Daar krijg ik kriebels van. Geen leuke.
k Dat is een beetje een enge gedachte, vindt u niet?
k Mijn muts zakt ervan over mijn ogen.

== .raad_ja
m Bij mijn kroon, zo zal het zijn.
m Schrijver, noteer dit. Het is besloten.
m U spreekt wijs. Ik geef het bevel vanavond nog.
m Mijn raad zal morren, maar ik volg u.
m Goed. En als het misgaat, weet ik wie ik de schuld geef.
m Het gebeurt. Zeg tegen niemand dat u het zei, dan was het mijn idee.
e Zo buigt de tak, en breekt niet. Het zal zijn.
e Ik laat het zingen, van boom tot boom.
e Een goed zaad. Wij geven het grond.
e Voor het eerste licht is het gebeurd.
e Goed. Het woud heeft vandaag geen bezwaar.
e Dan zal het zo gaan. Mooi, hoe een beslissing klinkt.
d Afgesproken. Een woord is een woord.
d Goed. Maar ik doe het op mijn manier.
d We doen het. En nu niet meer aan mijn hoofd zeuren.
d Prima. Dan kan ik eindelijk mijn neus weer in de mijn steken.
d Vooruit. Het staat in het boek, bladzij negen.
d Besloten. Ik zeg wel dat ik eerst lang heb nagedacht.
o Ja! Goed plan. Was al plan van {v}.
o {v} doet. Nu. Met schreeuwen.
o Stem slim. Ork doen.
o HA! Mooi. Klaar met praten.
o Goed! {v} zegt tegen horde: idee van {v}. Stem zwijgt. Afgesproken?
o Doen we. Wie niet meedoet, krijgt klap. Wie wel, ook.
k Joepie, dat gaan we doen!
k Ik schrijf het meteen op een blaadje. Een echt blaadje.
k O, wat een fijn idee! Had ik zelf bijna bedacht.
k Doen we! Na de thee.
k Ja! Ik ga het iedereen vertellen, ook de kikkers.
k Goed! Ik zet er een kruisje bij op de kalender. O, dat is de kat.

== .raad_nee
m Nee. Mijn volk zou me van de troon trekken.
m Dat kan ik niet verantwoorden aan de raad.
m Met alle eerbied: nee.
m U vraagt veel. Te veel, vandaag.
m Dat gaat niet door. Al zegt u het nog zo mooi.
m Nee. En kijk niet zo. Ik voel het gewoon.
e Een rivier stroomt niet omhoog. Nee.
e Uw woorden vallen op steen, hemelstem.
e Dat lied zingen wij niet.
e Vraag het nog eens over honderd jaar.
e De bladeren schudden nee. En ik schud mee.
e Nee. Zacht gezegd, maar nee.
d En wat schuift het? Niks? Dan niet.
d Mijn grootvader zei nee, en die had gelijk. Nee dus.
d Zo stom zijn we niet, hieronder.
d Eerst zien, dan beitelen. Nee.
d Nee. Mooi woord. Kort.
d Ik heb erover nagedacht. Dat was snel klaar. Nee.
o Nee. Dat is plan voor zachte tenen.
o {v} lacht. Hoor je? Ha. Ha. Nee.
o Ork beslist zelf. Meestal.
o Eerst vechten met {v}. Dan misschien.
o NEE. Zo. Was dat hard genoeg?
o {v} schudt hoofd. Dat betekent nee, of vlooien. Nu nee.
k Dat is heel lief bedacht, maar liever niet.
k O jee. Daar krijg ik buikpijn van. Nee.
k Ik heb het aan de egel gevraagd en die zei nee.
k Misschien na het middagdutje. Van volgend jaar.
k Nee, sorry. Bent u nu boos? U klinkt een beetje boos.
k Hmm nee. Maar u mag wel een koekje voor de moeite.

== .raad_laat
m Dank u. Een raad die je mag weigeren, is de beste soort.
m Dat siert u. Mijn raad kan daar nog iets van leren.
m Zo praten we graag. U en ik.
e Wie niet duwt, wordt eerder binnengelaten.
e Dat is mooi. Een boom die ruimte laat.
e Uw geduld heeft diepe wortels.
d Kijk. Zo kun je met een dwerg praten.
d Fatsoenlijk van u. Dat onthoud ik.
d Goed zo. Drink iets. O nee. Nou, ik drink wel voor u.
o Stem luistert naar {v}? Raar. Fijn raar.
o Goed. Stem is niet dom. {v} blij.
o Ha! {v} wint van Stem! Trommel!
k Wat bent u aardig! Ik dacht dat goden altijd gelijk wilden.
k Oef. Ik was al bang dat er een wolkje kwam.
k Dank u wel. U krijgt een plaatsje in het liedje.

== .waarom
m[oorlog] Omdat ik al een oorlog heb. Eén ellende tegelijk.
m[honger] Omdat er eerst brood moet zijn. Daarna mooie plannen.
m[onrust] Omdat het volk buiten staat, en ik hier binnen, en de deur is van hout.
m[laf] Omdat ik bang ben. Zo, dat is eruit. Vertel het niet verder.
m[ambitie] Omdat het mij geen stap verder brengt.
m[lui] Omdat het zoveel werk is. Heeft u weleens een rijk verbouwd?
m[wijs] Omdat ik gelezen heb hoe het de vorige keer afliep.
m Omdat mijn vader het zo deed, en zijn vader ook. Slecht argument, ik weet het.
m Omdat ik morgen ook nog {koning} wil zijn.
m Omdat vijf raadsheren nee zeiden, en die zijn het nooit eens.
e[oorlog] Omdat er al te veel pijlen in de lucht zijn.
e[groen] Omdat het bos ervoor betaalt. Dat doet het altijd.
e[wijs] Omdat ik het al eens zag gebeuren, honderd jaar geleden.
e[drift] Omdat mijn bloed nee zegt, en dat is luider dan ik.
e[lui] Omdat ik net zo lekker zat.
e Omdat haast een ziekte is van korte levens.
e Omdat de oudste boom kraakte toen u het zei.
e Omdat ik het niet voel. Bij ons is dat een reden.
d[arm] Omdat het geld kost. Kijk eens in die kist. Precies.
d[zuinig] Omdat elke munt een kind van mij is.
d[oorlog] Omdat al mijn hamers bezig zijn.
d[ijver] Omdat we eerst afmaken waar we aan begonnen zijn.
d[lui] Omdat ik net zit.
d Omdat het niet in het boek staat. En het boek heeft altijd gelijk.
d Omdat de vorige die dat probeerde nu een standbeeld is. Een lelijk.
d Omdat ik een dwerg ben. Wij zeggen eerst nee, dan pas gaan we denken.
o[oorlog] Omdat al vechten! Eén hand, één bijl!
o[honger] Omdat buik leeg. Lege buik denkt niet.
o[dapper] Omdat het laf is. {v} is niet laf.
o[lui] Omdat {v} ligt. Ligt goed.
o Omdat {v} het zegt. Betere reden bestaat niet.
o Omdat vader van {v} het deed. Vader nu dood. Dus.
o Omdat horde dan lacht. Horde lacht hard. Doet zeer.
k[laf] Omdat ik het eng vind. Niet verder vertellen, alleen aan de slak.
k[honger] Omdat ik niet kan denken zonder jam.
k[oorlog] Omdat we al zo druk zijn met verstoppen.
k[gulzig] Omdat het onder etenstijd valt.
k Omdat er dan iemand verdrietig wordt, en dan moet ik weer bakken.
k Omdat ik het gisteren al droomde en toen liep het af met een geit.
k Omdat mijn muts nee zegt. Die heeft daar gevoel voor.
k Omdat, omdat, omdat. O kijk, een vlinder!

== .raad_toch
m U bent erger dan mijn moeder. Vooruit, het gebeurt.
m Goed! Goed. Schrijver, streep die nee door.
m Ik geef het op. Een {koning} mag van gedachten veranderen.
e De steen is gesleten. U was de druppel.
e Vooruit. Zelfs een eik draait naar het licht.
e U won, en ik weet niet eens wanneer.
d Bah. Goed dan. Maar ik mopper er een week over.
d U houdt vol, dat moet ik u nageven. Afgesproken.
d Vooruit, voordat mijn oren eraf vallen.
o GOED! {v} doet! Als Stem dan stil is!
o Hrrr. Stem wint. {v} zegt: gelijkspel.
o Ja ja ja! Stem erger dan hongerig kind!
k O, vooruit dan maar! Omdat u het bent!
k U kijkt zo lief. Denk ik. Goed, we doen het!
k Ik kan ook nooit nee zeggen. Zelfs tegen slakken niet.

== .raad_echtniet
m Nee blijft nee. Ook als de hemel het drie keer vraagt.
m Ik heb een kroon, geen draaimolen. Nee.
m Nu wordt het zeuren, met alle respect.
e Wie blijft kloppen op een boom, hoort alleen de specht.
e Nee. En nu laten we het rusten, u en ik.
e Mijn antwoord heeft wortel geschoten.
d Ben ik onduidelijk? Ik kan het in steen beitelen.
d Nee. En nog eens nee. Dat is dan twee keer gratis.
d U bent koppig. Ik ben een dwerg. Raad eens wie er wint.
o NEE! {v} zegt nog keer: NEE!
o Stem stopt nu. Of {v} gaat zingen.
o {v} is berg. Berg zegt nee.
k Nee hoor. Ik houd vol. Kijk, zo ziet volhouden eruit.
k Nog steeds nee. Maar wel een vriendelijke nee.
k Ik doe mijn handen voor mijn oren. La la la.

== .goud_ja
m Twintig. Ik hoor de schatkist zingen. Het gebeurt.
m Zoiets kan een {koning} niet laten liggen. Akkoord.
m Uw argumenten zijn rond en ze blinken. Goed.
e Het glanst minder dan een beukenblad. Maar goed, voor u.
e Voor het goud niet. Voor het gebaar wel.
d Kijk, dát is overtuigen. Komt voor elkaar.
d Eerlijk gewogen. Het gebeurt.
d Goud spreekt duidelijker dan hemelstemmen.
d Waarom zei u dat niet meteen? Dat scheelde een half uur.
o Glimmend! {v} houdt van glimmend. Goed. Doen.
o Goud van lucht? HA! Stem is beste Stem.
k Ooh, wat een mooie knopen! O, is het geld? Ook leuk. Goed!
k Daar kan ik een heleboel jampotten van kopen. Vooruit dan!

== .goud_nee
m Dank voor het goud. Het antwoord blijft nee. Ongemakkelijk, dit.
m Dit neem ik aan als geschenk. Niet als overtuiging.
m Mijn nee is duurder. Maar het goud staat goed in de hoek.
e Leg het maar bij de beek. De eksters zijn er blij mee.
e Een elf kopen? Dan moet u met regen komen.
d Dat is een mooi begin. Van een heel lang gesprek. Nee.
d Hrm. Voor twintig zeg ik beleefd nee. Voor honderd zeg ik het zachter.
o Dank. Goud goed. Antwoord zelfde. NEE.
o {v} houdt goud en houdt nee. Goede handel.
k O dank u! Maar het is nog steeds nee hoor. Moet ik het nu teruggeven?
k Dat is lief. Ik stop het in mijn sok. En ik zeg nog steeds nee.
`);
