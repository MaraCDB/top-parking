# Top Parking

Rompicapo di parcheggio per bambini: si spostano i mezzi finché l'ambulanza può uscire e gli altri sono al loro posto. Trenta livelli, un album di figurine e recinti da vincere.

Indirizzo: https://lab.maramelchiori.it/top-parking/

È un sito statico in `site/`, senza build. Il gioco non ha dipendenze: quelle in `package.json` servono solo a ESLint.

## Avviarlo

```
npm install
npm start            # http://localhost:5220
npm run start:open   # http://localhost:5224, tutti i livelli aperti, solo per provare
```

Aprendo `index.html` con un doppio clic i moduli non si caricano: serve un server.

Dopo la prima apertura il gioco funziona anche senza rete, e questo vale anche in locale: il browser continua a mostrare la versione salvata finché non cambia `CACHE` in `site/sw.js`. Per vedere subito le modifiche, negli strumenti del browser attivare "Bypass for network" (Application, Service workers).

Dentro un altro gioco (`#incorporato` nell'indirizzo) la copia senza rete non viene salvata. Protocollo, ponte, script di copia e pagina di prova per Top Pop Ville sono in `integrazione/`: `npm run start:all`, poi http://localhost:5220/integrazione/prova.

## Provarlo

```
npm test
npm run lint
```

## Aggiungere un livello

I livelli stanno in `site/levels.js`, nell'ordine di gioco. Ogni livello deve essere più difficile di quello prima.

1. In `tools/level-plan.mjs` aggiungere a `SEARCHES` una voce con un codice nuovo, per esempio `p053`. I codici non si riusano e non si cambiano mai: i salvataggi li ricordano. La voce dice grandezza, uscite, mezzi, mosse e difficoltà (`bits`) richieste.
2. Cercare il livello: `node tools/find-levels.mjs --id p053`. Con `--seed` e `--tries` si cambia la ricerca. Quando trova qualcosa stampa il livello già scritto.
3. Copiarlo in `LEVELS` al posto giusto per difficoltà. Se un mezzo ora compare prima, aggiornare `firstLevelOf` nello stesso file.
4. Se la ricerca è stata fatta con altri `--seed` o `--tries`, scriverli nella voce. Poi `node tools/find-levels.mjs --id p053 --check` deve rispondere `same as the shipped level`.
5. Aggiornare `test/levels.test.js`: mosse minime (`FEWEST_MOVES`), gruppi (`GROUPS`), posizioni fisse, numero dei livelli e codici ammessi.
6. Se i livelli non sono più trenta, aggiornare anche il premio "Capo parcheggio" in `site/awards.js` e le prove che contano i livelli: `npm test` le indica.

## Pubblicare

Ogni push su `main` va online da solo. A ogni pubblicazione che cambia qualcosa in `site/`:

1. **obbligatorio:** aumentare il numero di `CACHE` in `site/sw.js` (`top-parking-1`, poi `top-parking-2`, e così via), lasciando il prefisso `top-parking-`. Senza questo passo chi ha già giocato resta alla versione vecchia;
2. se si aggiunge, si toglie o si rinomina un file, aumentare il numero e aggiornare anche l'elenco `FILES` nello stesso file. `npm test` avvisa se manca qualcosa.

Chi ha già giocato scarica la versione nuova alla prima apertura con la rete e la vede a quella dopo. Le partite salvate restano.

La scheda del gioco nel Lab è `publish.json`, con il logo in `assets/`.

## Caratteri

Bagel Fat One e Lexend, licenza SIL Open Font License 1.1. I testi sono in `site/font/`.
