'use strict';
/* Conversations inside a challenge (49_doel.js): the night that is coming. Flags: donkerkomt = the sun will go out and there is still time, spaart = this country saves its grain, zonmag = the god may move the sun, gavenmag = the god may give things. */
Praat.lees(`
== nachtkomt | fam=nu | w=12 | zw=7 | ic=maan | als=donkerkomt,!spaart
? Over die sterrenkijker|De zon gaat doven. Luister|Hoeveel ligt er in je schuren?
m[twijfel] Een man met een buis en zes katten zegt dat de zon ophoudt. Ik heb hem soep laten brengen.
m Mijn raad lacht om de sterrenkijker. Ik lachte mee. Vannacht ging ik toch maar de zakken tellen.
e De bomen zetten dit jaar twee ringen tegelijk. Alsof zij haast hebben.
d Geen zon. Mij best, ik zit toch binnen. Al groeit brood ook niet in het donker.
o Zon gaat WEG? Waarheen? {v} haalt zon terug! {v} heeft TOUW!
k Gaat de zon dicht? Voor hoe lang? Moeten we hem geen eten meegeven voor onderweg?
> streng: Spaar graan. Bouw schuren -> ?wil:graan ja nee
> mild: Doe het voor de kinderen. Spaar -> ?wil:graan ja nee +v2
> raadsel: De eekhoorn weet het al -> ?wil:graan ja nee
> vraag: Hoe lang houden jullie het uit? -> lang
-- zelf
m Zeg het mij maar eerlijk, van die nacht. Dan hoef ik het niet te horen van een man met zes katten.
e De uilen worden vroeger wakker. Elke avond een beetje. Waarvoor oefenen zij?
d Die sterrenkijker stond weer voor de poort. Met een berekening. Ik kan rekenen. Dat is het vervelende.
o Gekke man zegt: zon gaat DOOD. {v} keek naar zon. Lang. {v} ziet nu overal VLEKKEN.
k Ik droomde dat iemand de zon uitblies. Als een kaarsje. Was u jarig?
-- lang
m Tot de lente. Als er een lente komt. … U zegt niets. Dat is ook een antwoord.
e Tot de laatste noot. En dan nog één lied lang.
d Nou, {eten}. Ik heb het net geteld. Dat is niet veel, hè?
o Tot Grok honger krijgt! Dus tot MIDDAG!
k Tot de pot leeg is! En dan nog eentje, want die heb ik verstopt!
> streng: Spaar graan. Bouw schuren -> ?wil:graan ja nee
> mild: Begin klein. Elke dag een zak -> ?wil:graan ja nee +v2
> plaag: Dan wordt het een kort verhaal -> ?wil:graan ja nee
-- ja !beleid:graan @knikt +v3
m Goed. Vanaf vandaag eet het hof soep en gaat de rest de schuur in. Ik hoop dat die man ongelijk heeft. Maar met volle schuren hoop ik rustiger.
e Dan verzamelen wij als de eekhoorn, en zwijgen wij als de winter.
d Schuren. Dikke muren, dubbel slot. Eindelijk iets waar ik verstand van heb.
o {v} zegt: NIET ALLES OPETEN! Horde HUILT! Goed!
k Potjes! Overal potjes! We doen alles in potjes! Ook de soep! Ook de taart!
-- nee @schudt
m Ik kan mijn volk niet laten vasten om een praatje over sterren. Ze hebben al zo weinig leuks.
e Een boom legt geen blad opzij. Hij vertrouwt. Dat doe ik ook.
d Minder eten? Voor een verhaaltje? Nee. Kom terug met bewijs.
o Minder eten? {v} zegt NEE. Buik zegt ook NEE. Twee tegen één!
k Bewaren is zo sip. Dan kijk je er de hele tijd naar en dan mag je niet.
> streng: Dan sterven ze, en jij kijkt toe -> ?wil:graan ja echtniet
> mild: Eén zak per week. Meer niet -> ?wil:graan ja echtniet +v3
> geef: Ik vul je akkers, jij je schuren -> ?wil:graan ja echtniet !geef:oogst
-- echtniet
m Ik zal erover nadenken. Dat zeg ik vaak en dan meen ik het niet. Nu wel. Kom nog eens langs.
e Vraag het mij opnieuw als de bladeren vallen. Dan luister ik beter.
d Nee is nee. Tot het ja wordt. Dat duurt bij mij een seizoen of twee.
o {v} denkt na. Met VOLLE buik. Kom later.
k Ik moet het eerst aan de potjes vragen.

== nachtspaart | fam=nu | w=5 | zw=1.6 | ic=aar | als=donkerkomt,spaart
? Hoe staan je schuren ervoor?|Lukt het sparen een beetje?
m We hebben voor {eten}. Ze mopperen om de dunne soep. Maar gisteren zag ik iemand zelf een zak naar de schuur brengen.
e Voor {eten}. Elke avond leggen wij er een noot bij, en zingen wij zachtjes het getal.
d {eten}. Gestapeld op grootte. Ik ga er soms even naar kijken. Gewoon kijken.
o Schuur is VOL! Beetje vol! {eten}! Grok mag er niet meer in!
k {eten}! En we hebben alle potjes een naam gegeven! Dat maakt het straks wel moeilijk.
> mild: Ik ben trots op jullie -> trots +v6
> streng: Het is nog niet genoeg -> meer +a2
> geef[gavenmag]: Hier, een volle oogst erbij -> oogst !geef:oogst +v6 +g4
> plaag: En jij? Snoep jij er niet van? -> snoep
-- trots %hart
m Dat zeg ik ze. Dan smaakt de soep meteen naar iets.
e Dan brandt er straks in het donker in elk geval één ding: dat zinnetje.
d Hrm. Ja. Het is ook een mooie stapel.
o Stem TROTS! Horde TROTS! Iedereen TROTS! … Nu honger.
k O! Dan zetten we dat op het grootste potje!
-- meer
m Dat vreesde ik. Goed. Dan gaat ook mijn eigen kelder erbij. Dag, lieve kaas.
e Dan zoeken wij ook onder de sneeuw van vorig jaar.
d Niet genoeg? … Nee. Je hebt gelijk. Nog een schuur dan.
o MEER? {v} gaat jagen! {v} gaat VISSEN! {v} haat vissen!
k Nog meer potjes? Dan moeten we in de gang gaan slapen!
-- oogst ~zon @juicht
m De velden staan vol! In één ochtend! Alle handen naar buiten, ook die van de raad!
e Het graan buigt al voor wij de sikkel pakken. Wij dragen het naar binnen, met twee armen vol dank.
d Kijk nou. Kijk nou toch. Waar laat ik het allemaal? … Ik weet het al. Overal.
o ETEN OVERAL! NIET OPETEN! … EEN BEETJE OPETEN!
k Joepie! Meer potjes! MEER POTJES!
-- snoep @lacht
m[grap] Eén stukje kaas. Het was een heel klein stukje. Het was een hele kaas.
m Ik at vandaag een halve wortel. Met mes en vork, om het lang te laten duren.
e Ik ruik er alleen aan. Dat is ook een maaltijd, als men goed ademt.
d Er mist één kaas. Ik heb een onderzoek ingesteld. Ik leid het zelf.
o {v} snoept NIET! Dat is… dat is BAARD met kruimels!
k Ik? Snoepen? Hmpf. Nee. Hmpf. Even doorslikken.
`);
