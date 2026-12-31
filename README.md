# Eeuwenland

Een godspel voor de iPhone. Je begint met een lege wereld vol bossen, bergen en rivieren en zet er zelf volkeren neer. Daarna leven ze vanzelf: ze hakken hout, bouwen huizen, leggen wegen aan, stichten rijken, drijven handel, voeren oorlog en krijgen hun eigen geloof en regering. Jij kijkt toe, of je grijpt in.

![Een mensenstad in de herfst](docs/stad.jpg)

| De Lange Nacht | De haven van de dwergen | Een vorst bedreigen |
|---|---|---|
| ![Vorstgeesten bij een dorp](docs/lange_nacht.jpg) | ![Raderboten in een baai](docs/haven.jpg) | ![Kiezen waarmee je dreigt](docs/dreigen.jpg) |

- **Versie:** zie [LOGBOEK.md](LOGBOEK.md)
- **Wat er nog komt:** zie [WENSEN.md](WENSEN.md)
- **Hoe het in elkaar zit:** zie [TECHNIEK.md](TECHNIEK.md)

## Spelen

| Waar | Hoe |
|---|---|
| In Claude | Open de pagina Eeuwenland bij je artefacten |
| Als app op het beginscherm | Open de site in Safari, tik op Deel en dan op "Zet op beginscherm". Daarna werkt het ook zonder internet |

Het spel draait helemaal op de telefoon zelf. Er is geen AI, account of internet nodig om te spelen.

## Bediening

- **Schuiven** met één vinger, **zoomen** met twee.
- **Tik** op een bewoner, dier, dorp of rijk om te zien wie of wat het is.
- Kies onderaan een **kracht** en tik op de kaart: volkeren neerzetten, dieren, land vormen, regen, vulkaan, oogst, ziekte, genezing, de gum.
- **Praat met een koning** en stuur zijn beleid, of bedreig hem met wat je kunt.
- Kies met de knop naast de klok welke **lange tijd** begint: jaren van dag, van sneeuw of van nacht.
- Bovenaan zet je de **tijd** stil, langzaam of snel.

## Zelf draaien en testen

Er is niets te installeren behalve Node 22 (en Chrome met Playwright voor de schermtests).

```
npm start          # speelt op http://localhost:8080
npm test           # alle proeven van de simulatie
npm run test:beeld # proeven in Chrome op iPhone-formaat, met schermafbeeldingen in shots/
npm run build      # maakt dist/: de versie voor het beginscherm
```

## Mappen

| Map | Wat |
|---|---|
| `js/` | het spel, in volgorde van nummer: wereld, bewoners, dorpen, rijken, geloof, krachten, tekeningen, scherm, geluid |
| `css/` | de vormgeving van knoppen en kaarten |
| `pwa/` | icoon en bouwscript voor het beginscherm |
| `test/` | proeven |
| `updates/` | korte berichten van elke maker |
| `docs/` | plaatjes voor deze pagina |
