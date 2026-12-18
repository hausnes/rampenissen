# Rampenissens julehefte – digital utgave

En søkbar oversikt over de 200 idéene i *Rampenissens julehefte*, med nissehilsener og lenker til utklippsarkene i PDF-en.

- **Søk** i tittel, utstyr, fremgangsmåte og nisselapp (flere ord = alle må treffe; et tall finner idénummeret)
- **Filtrer** på type (forsøk, enkle streker, fra 12 år, voksne), riggetid og «uten ventetid»
- **Favoritter** og **brukt**-markering (lagres i nettleseren)
- **Trekk en tilfeldig idé** blant dem som passer filteret
- Kopier eller skriv ut nisselapper, og åpne riktig utklippsside i PDF-en
- Filtrene ligger i adressen, så du kan dele lenker som `?type=strek&tid=3`, og `#54` åpner idé 54

## Hvor lagres favoritter og «brukt»?

Markeringene lagres i nettleserens `localStorage`, under to nøkler:

- `rampenisse:favoritter` – nummerene på favorittene, f.eks. `[12,54,177]`
- `rampenisse:brukt` – nummerene på idéene som er gjort

Det betyr at:

- **Markeringene ligger bare i den nettleseren på den enheten.** Markerer du på mobilen, ser du det ikke på PC-en eller hos andre i familien.
- **De blir værende** når du lukker siden og når nye versjoner publiseres, så lenge adressen er den samme.
- **De forsvinner** hvis du sletter nettleserdata for siden eller bruker privat vindu. Safari kan også slette dem hvis siden ikke er besøkt på rundt sju dager.
- **Ingenting sendes noe sted.** Det finnes ingen server, så ingen andre ser hva du har markert.

## Filer

| Fil | Innhold |
| --- | --- |
| `index.html`, `style.css`, `app.js` | Selve nettsiden (ingen byggesteg) |
| `data.js` | Alle idéer og hilsener, hentet ut fra PDF-en |
| `img/` | Ett bilde per idé + forsiden |
| `*.pdf` | Originalheftet, brukes til utskrift |

## Kjøre lokalt

```sh
python3 -m http.server 8000
# åpne http://localhost:8000
```