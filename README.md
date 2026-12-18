# Rampenissens julehefte – digital utgave

En søkbar oversikt over de 200 idéene i *Rampenissens julehefte*, med nissehilsener og lenker til utklippsarkene i PDF-en.

- **Søk** i tittel, utstyr, fremgangsmåte og nisselapp (flere ord = alle må treffe; et tall finner idénummeret)
- **Filtrer** på type (forsøk, enkle streker, fra 12 år, voksne), riggetid og «uten ventetid»
- **Favoritter** og **brukt**-markering (lagres i nettleseren)
- **Trekk en tilfeldig idé** blant dem som passer filteret
- Kopier eller skriv ut nisselapper, og åpne riktig utklippsside i PDF-en
- Filtrene ligger i adressen, så du kan dele lenker som `?type=strek&tid=3`, og `#54` åpner idé 54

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

## Publisere på GitHub Pages

```sh
git init && git add . && git commit -m "Rampenissens julehefte"
gh repo create rampenissen --public --source=. --push
```

Deretter: **Settings → Pages → Deploy from a branch → `main` / `(root)`**. Siden dukker opp på `https://<brukernavn>.github.io/rampenissen/`.
