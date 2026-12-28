# Top Parking Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** costruire Top Parking, rompicapo di parcheggio in 30 livelli, giocabile da solo nel Lab e pronto per essere aperto da Top Pop Ville.

**Architecture:** sito statico in `site/`, moduli JavaScript senza build. Regole, ricerca, tentativo, premi e salvataggio sono moduli puri, provati con Node; le schermate li usano e disegnano HTML e SVG. L'Aiuto gira in un Worker; la modalità incorporata scambia solo messaggi `postMessage`.

**Tech Stack:** HTML, CSS, JavaScript (moduli ES), SVG, Web Audio, Service Worker; `node --test`, ESLint 9.

**Spec:** `docs/superpowers/specs/2026-12-28-top-parking-design.md` (approvata il 28 dicembre 2026). Chi costruisce legge tutti e due i documenti.

Stato: approvato da Mara il 28 dicembre 2026.

## Global Constraints

- Si scrive solo in `top-parking`. `../top-pop`, `../fiori`, `../top-pet`, `../top-sports` e `../rosmarino` si leggono soltanto.
- `mockup/` si legge e si copia da lì, ma non si modifica e non si toglie. `reference/` resta fuori da git.
- Nessuna dipendenza nel gioco. Per lo sviluppo solo `eslint`, `@eslint/js` e `globals`, nelle versioni di `../rosmarino/package.json`.
- Codice, nomi dei file e identificatori in inglese; testi del gioco in italiano, "livello" e mai "tappa". Commenti solo per documentare le funzioni pubbliche. Eccezione già decisa: la cartella `integrazione/` e i suoi file si chiamano come nei giochi fratelli.
- Mai il nome "Rush Hour". Niente occhi sui mezzi, tranne il taxi del logo.
- Zone da toccare di almeno 44 px. Nessuna informazione solo con il colore o solo con il suono. "Riduci movimento" toglie le animazioni.
- Porta 5220. Non usare e non fermare 4173, 4178, 5196, 5197, 5199 e 5210. Sulla 5220 gira ancora il mockup: lo ferma solo la sessione principale, prima della prima prova.
- Prima si scrive il codice, poi i test del compito. Prima di ogni commit passano `npm test` e `npm run lint`, eseguiti una volta da `gate-runner`.
- Commit locali, senza firma di Claude. Nessun `push`: il repository GitHub, la pubblicazione, il server e il progetto sul Workspace aspettano un sì a parte.

## Review Focus

1. **Un secondo dito tocca un altro mezzo, o il sistema interrompe il trascinamento:** il primo mezzo finisce in una casella valida e l'altro resta fermo. → Compito 5
2. **Tasti o pulsanti premuti ancora a livello finito:** la vittoria conta una volta sola e niente si sposta. → Compito 2
3. **Il Worker non parte o si rompe:** l'Aiuto risponde lo stesso, calcolando nella pagina. → Compito 2
4. **Il telefono si blocca o passa a un'altra app e poi si torna:** i suoni riprendono al tocco dopo, senza errori. → Compito 8
5. **La città manda `open` due volte, o `key` prima di `open`:** il secondo `open` e il tasto si ignorano. → Compito 9

## File

| File in `site/` | Responsabilità | Da dove si parte |
|---|---|---|
| `rules.js` | griglia, mezzi, spostamenti, fine livello | `mockup/rules.js`, `mix-rules.js` |
| `search.js`, `hint-worker.js`, `hint-finder.js` | soluzione più corta, Worker, risposte vecchie scartate | `mockup/hint.js`, `fast-solve.mjs` |
| `attempt.js` | un tentativo: storia, mosse, Annulla, Ricomincia | `startMix` in `mockup/game.js` |
| `levels.js` | i 30 livelli | `mockup/boards.js` |
| `awards.js` | 24 figurine e conteggi | `mockup/awards.js` |
| `save.js` | stato, riparazione, lettura e scrittura | schema di `../rosmarino/site/save.js` |
| `art/` (`vehicles.js`, `ground.js`, `fences.js`, `stickers.js`, `scene.js`) | disegni | `mockup/art.js`, `fences.js`, `stickers.js`, `home.js` |
| `screens/` (`home.js`, `play.js`, `levels.js`, `album.js`) | una schermata ciascuno | `mockup/home.js`, `game.js`, `album.js` |
| `game.js` | avvio, passaggio fra schermate, stato condiviso | nuovo |
| `controls.js` | scelta con croce, A e B | `mockup/device.js` |
| `device.js` | cornice, schermo intero, copia senza rete | `mockup/device.js`, `../rosmarino/site/device.js` |
| `sounds.js` | suoni creati dal codice | schema di `../top-sports/mockup/sounds.js` |
| `embed.js` | messaggi con la città | schema di `../fiori/site/embed.js` |
| `index.html`, `style.css`, `home.css`, `font/`, `images/`, `icons/`, `manifest.webmanifest`, `sw.js` | pagina, aspetto, installazione | `mockup/`, `../rosmarino/site/` |

Fuori da `site/`: `test/*.test.js`, `tools/find-levels.mjs`, `trials/sounds.html`, `integrazione/`, `assets/logo-card.webp`, `publish.json`, `README.md`.

**Tipi usati ovunque**

- `Piece`: `{ id, kind, length, axis: 'h'|'v', row, col, goal?: [row, col], isOut?: true }`; `id` è uguale a `kind`.
- `Level`: `{ id, best, goal, pieces }`; `goal` è la frase.
- `State`: `{ levels: { [levelId]: { alone, exact } }, rides: { [kind]: number }, moves, longest, undos, hints, restarts, won: string[], fence, sound }`. Un livello è finito se il suo codice è in `levels`. `fence` è `hedge`, `tires`, `ducks`, `sunflowers` o `candies`.

---

### Task 1: Progetto e regole

**Files:** Create `package.json`, `eslint.config.js`, `README.md`, `site/rules.js`; Test `test/rules.test.js`

**Interfaces — Produces:** `SIZE = 5`, `EXIT_COLUMN = 2`, `VEHICLES: { [kind]: { length, hasGoal } }` (16 mezzi, nell'ordine della spec), `createPiece(kind, axis, row, col, goal?): Piece`, `cellsOf(piece): number[]`, `isSmall(piece)`, `reachableCells(pieces, piece): number[]`, `rangeOf(pieces, piece): { min, max }`, `canMoveTo(pieces, id, row, col): boolean`, `putPiece(pieces, id, row, col): Piece[]`, `isExitOpen(pieces)`, `isHome(piece)`, `isSolved(pieces)`.

- [x] `git init` con ramo `main`. Primo commit con `.gitignore`, `docs/`, `mockup/` e `logo.jpg`: `chore: add approved design and mockup`.
- [ ] `package.json`: `type: module`, `private: true`; script `test` = `node --experimental-strip-types --test`, `lint` = `eslint .`, `start` = `npx --yes serve -l 5220 site`, `start:all` = `npx --yes serve -l 5220 .`. Poi `npm install`.
- [ ] `eslint.config.js` come in `../rosmarino`, con `mockup/` fra le cartelle ignorate. Il divieto su `window`, `document`, `localStorage`, `Date` e `Math.random` vale per `rules.js`, `search.js`, `attempt.js`, `levels.js`, `awards.js` e `save.js`.
- [ ] `site/rules.js`: porta le funzioni del mockup senza siepi interne, lettere e auto con la stella. `putPiece` su un'ambulanza che arriva alla riga 0 la segna `isOut`; un mezzo uscito non occupa caselle.
- [ ] `test/rules.test.js`:
  - `long vehicles slide only along their axis`: taxi orizzontale a (2,1) con la colonna 4 occupata → `rangeOf` = `{ min: 0, max: 2 }`; `canMoveTo` a (3,1) è `false`.
  - `small vehicles turn corners but never cross`: la bici raggiunge una casella dietro l'angolo; non raggiunge una casella chiusa da mezzi.
  - `ambulance leaves and frees the board`: strada libera → `isExitOpen` è `true`; dopo `putPiece(..., 0, 2)` ha `isOut: true` e le sue caselle sono libere.
  - `level ends in any order`: ambulanza fuori e bici non a posto → `false`; tutte e due, nei due ordini → `true`.
  - `vehicle table matches the design`: 16 mezzi, lunghezze e mete della tabella nella sezione 4.
- [ ] Commit `feat: add parking rules`.

### Task 2: Soluzione, Aiuto e tentativo

**Files:** Create `site/search.js`, `site/hint-worker.js`, `site/hint-finder.js`, `site/attempt.js`; Test `test/search.test.js`, `test/hint-finder.test.js`, `test/attempt.test.js`

**Interfaces**
- Consumes: Task 1.
- Produces: `findHint(pieces): { id, row, col, isOut } | null`; `countMoves(pieces, limit?): number | null` (minimo esatto; `null` se irrisolvibile o oltre `limit` posizioni); `createHintFinder({ createWorker, findHint }): { ask(pieces): Promise<move | null | undefined>, cancel() }`, dove `undefined` vuol dire risposta vecchia; `createAttempt(level): Attempt`.
- `Attempt`: proprietà in lettura `pieces`, `moves`, `usedHint`, `hasMoves`, `isSolved`; `move(id, row, col): { hasLeft, isPlaced, hasOpened, isSolved } | null`; `undo(): boolean`; `restart(): boolean` (vero se si era spostato qualcosa); `markHint(): boolean` (vero la prima volta in quella posizione).

- [ ] `search.js`: porta `findHint` e `countMoves`, mettendo in comune maschere e mosse vicine. Una mossa è uno scorrimento di qualsiasi lunghezza, o un giro qualsiasi di un mezzo piccolo.
- [ ] `hint-worker.js` riceve `{ request, pieces }` e risponde `{ request, move }`. `hint-finder.js` numera le richieste, scarta le risposte vecchie e, se il Worker non si crea o dà errore, usa `findHint` nella pagina.
- [ ] `attempt.js`: `move` controlla `canMoveTo`; gli spostamenti di fila dello stesso mezzo valgono una mossa. A livello finito `move` risponde `null` e `undo` risponde `false`.
- [ ] `test/search.test.js`: `mockup levels need 4, 7, 9 and 11 moves` con `countMoves` e seguendo `findHint`; `solved board has no hint` → `null`; `blocked board has no solution` → `countMoves` è `null`.
- [ ] `test/hint-finder.test.js` con Worker finto: `an old answer is discarded`; `a missing worker falls back to the page`; `a worker error falls back to the page`.
- [ ] `test/attempt.test.js`:
  - `consecutive slides of one vehicle are one move`: A, A, B, A → `moves` = 3.
  - `undone moves are not counted`; `restart clears moves and the used hint`.
  - `hint is counted once per position`: `true`, `false`, e di nuovo `true` dopo uno spostamento.
  - `a finished level accepts nothing more`: `move` → `null`, `undo` → `false`, `moves` invariato.
- [ ] Commit `feat: add solver, hints and level attempts`.

### Task 3: I 30 livelli

**Files:** Create `tools/find-levels.mjs`, `site/levels.js`; Test `test/levels.test.js`

**Interfaces**
- Consumes: Task 1 e 2.
- Produces: `LEVELS: Level[]` (30, nell'ordine di gioco), `firstLevelOf: { [kind]: number }` (numeri della sezione 5; lo usano il programma di ricerca e i test).

- [ ] `tools/find-levels.mjs`: ricerca a caso con seme ripetibile, a partire da `mockup/find-new.mjs`. Uso: `node tools/find-levels.mjs --level 12 --cast ambulance,bus,... --moves 7 --seed 1 --seconds 60`; stampa candidati già accettati dalle regole, con la soluzione.
- [ ] Mosse minime, dal livello 1 al 30:
  `2 3 2 4 3 | 5 6 5 6 7 5 7 | 8 9 8 9 8 9 8 9 8 | 10 11 10 11 10 10 11 10 11`.
- [ ] Cerca e scegli i 26 livelli nuovi. I livelli 1-4 del mockup vanno al 4, 10, 18 e 28 senza modifiche. A parità di mosse si preferiscono gruppi di mezzi e soluzioni diversi da quelli del livello prima. Il livello 1 si risolve spostando un mezzo e facendo uscire l'ambulanza.
- [ ] `levels.js`: codici fissi `p001`-`p030`, dati una volta sola e slegati dall'ordine; un commento sulla costante pubblica dice di non riusarli. Ogni frase nomina tutti gli obiettivi, nello stile del mockup.
- [ ] `test/levels.test.js`:
  - `every level is valid`: pezzi dentro la griglia e mai sovrapposti; al massimo uno per tipo; lunghezza, asse e meta secondo `VEHICLES`; ambulanza verticale in colonna 2; divano orizzontale; mete senza caselle in comune e fuori dalle caselle (0,2) e (1,2).
  - `every level has its exact minimum`: `countMoves` = `best` = numero della sequenza sopra, e seguendo `findHint` si finisce in `best` mosse.
  - `every level meets the acceptance rules`: non risolto all'inizio, nessun mezzo già a posto, al massimo un mezzo fermo nella soluzione.
  - `vehicle count follows the bands`: 3-4, 5-6, 6-7, 7-8.
  - `vehicles arrive on time`: ogni mezzo compare la prima volta nel livello indicato dalla spec.
  - `one full run wins the first two pages`: autobus e bici ≥ 10; mucca, pompieri, gelati, vasca, divano, dinosauro e monopattino ≥ 5; tutti i 16 mezzi presenti.
  - `mockup levels are unchanged`: posizioni dei livelli 4, 10, 18 e 28 scritte nel test.
  - `ids and sentences`: 30 codici diversi; ogni frase nomina l'ambulanza e ogni mezzo con una meta.
- [ ] Se una combinazione non si trova, si cambiano i mezzi di quel livello, mai le regole. Se neanche così si trova, ci si ferma e lo si dice a Mara.
- [ ] Commit `feat: add the thirty levels`.

### Task 4: Premi e salvataggio

**Files:** Create `site/awards.js`, `site/save.js`; Test `test/awards.test.js`, `test/save.test.js`

**Interfaces**
- Consumes: `VEHICLES`, `LEVELS`.
- Produces (`awards.js`): `PAGES: { id, name, color, fence, awards }[]`; `isWon(state, award)`; `describe(state, award): string`; `recordWin(state, { level: Level, moves, usedHint }): State` (ricava mezzi e minimo da `level`); `collectNew(state): { state, awards }`; `isFenceWon(state, fence)`.
- Produces (`save.js`): `SAVE_KEY = 'top-parking-v1'`; `createState(): State`; `repairState(value: unknown): State`; `isLevelOpen(state, index)`; `nextLevel(state): number | null`; `createStore({ storage, onChange? }): { get(), set(state) }`, dove `storage` può essere `null`.

- [ ] `awards.js`: titoli, testi, numeri e codici di `mockup/awards.js`, senza modifiche; le funzioni leggono `State` e ne restituiscono uno nuovo. Recinti: Mezzi `tires`, Incontri `ducks`, Livelli `sunflowers`, Mosse `candies`.
- [ ] `save.js`: `repairState` controlla ogni campo da solo. I conteggi sono interi da 0 in su, altrimenti 0. I codici sconosciuti si tolgono. `won` conserva le figurine valide e aggiunge, senza annuncio, quelle già meritate. Un recinto non vinto torna `hedge`; `sound` è acceso se non è `false`.
- [ ] `test/awards.test.js`:
  - i casi di `mockup/check-awards.mjs`, adattati a `State`;
  - `a replay counts vehicles and moves but not the level twice`;
  - `a hint blocks alone and exact`, e una partita dopo senza Aiuto li dà;
  - `an award is announced once`: la seconda `collectNew` è vuota;
  - `one full run wins Mezzi and Incontri`, giocando i 30 livelli una volta sola.
- [ ] `test/save.test.js`:
  - `every damaged field is repaired alone`: `null`, testo, lista al posto di oggetto, `NaN`, `-3`, `"12"`, codici sconosciuti e `__proto__`; gli altri campi restano;
  - `a full save survives a round trip`;
  - `a blocked storage still plays`: `getItem` e `setItem` che danno errore;
  - `levels open one after the other`: all'inizio solo il primo; finito il primo, il secondo; `nextLevel` salta i finiti ed è `null` dopo 30.
- [ ] Commit `feat: add awards and saving`.

### Task 5: Disegni e schermata di gioco

**Files:** Create `site/art/vehicles.js`, `site/art/ground.js`, `site/art/fences.js`, `site/screens/play.js`, `site/index.html`, `site/style.css`, `site/game.js`, `site/font/`; Test `test/art.test.js`, `test/play.test.js`

**Interfaces**
- Consumes: Task 1-4.
- Produces (`art/`): `NAMES`, `VOICES`, `TARGETS`, `drawPiece(kind, length, axis)`, `drawGoal(piece)`, `drawBadge(piece)`, `drawGround(fence)`, `drawBarrier()`, `FENCES: { [fence]: { name, ground, side, post } }`.
- Produces (`screens/play.js`): `createDrag(attempt, id, point): { move(point), drop(): { row, col } } | null` (senza pagina); `hintText(piece, move): string`; `createPlayScreen({ root, store, hintFinder, onEvent, onOpen })` con `start(index)`, `resume()`, `stop()`. `onEvent(name, detail)` usa i nomi `pick`, `drop`, `home`, `barrier`, `leave`, `win`, `sticker`. `onOpen` riceve `home`, `levels`, `album`.

- [ ] Porta disegni, colori, proporzioni e caratteri dal mockup, con i file delle licenze. Restano fuori siepi interne, auto con la stella, vecchi esempi e "Prova: tutte vinte".
- [ ] Schermata di gioco come nella sezione 6 della spec: frase, griglia, Annulla, Aiuto, Ricomincia, Livelli, Album, casetta, fumetto, segno della meta coperta, spunta, sbarra. I pulsanti Livelli e Album restano nascosti finché le loro schermate non esistono (Task 6 e 7).
- [ ] Tastiera: Tab sceglie un mezzo o un pulsante, le frecce spostano il mezzo scelto, Invio e Spazio premono i pulsanti. Ogni mezzo ha un'etichetta con nome e posizione.
- [ ] Trascinamento con `setPointerCapture`: si segue solo il primo dito. `pointercancel` e `lostpointercapture` valgono come lasciare. Le coordinate si ricalcolano a ogni movimento, così la rotazione non sposta il mezzo.
- [ ] Fine livello: "Tutto a posto! Hai fatto N mosse." ("1 mossa" al singolare) e "Avanti"; dopo il 30 "Hai sistemato tutti i parcheggi!" e il pulsante va a Livelli. Ordine: `recordWin`, `collectNew`, salvataggio, annuncio.
- [ ] Annulla, Aiuto e Ricomincia aggiornano i loro conteggi con le regole della sezione 7, poi `collectNew`, salvataggio e annuncio, come a fine livello. Mentre l'Aiuto cerca, il pulsante lo mostra; una risposta vecchia non fa niente.
- [ ] `test/art.test.js`: ogni mezzo ha nome, fumetto e disegno senza `undefined` o `NaN`; due disegni diversi non usano mai lo stesso `id` SVG.
- [ ] `test/play.test.js`:
  - `drag stays on the free cells`, per un mezzo lungo e uno piccolo;
  - `an interrupted drag lands on a valid cell`: `drop` a metà casella dà un posto accettato da `canMoveTo`;
  - `a second pointer is ignored`, con eventi finti;
  - `arrow keys move the focused vehicle`, e una freccia verso una casella occupata non fa niente;
  - `hint text`: "Autobus: 2 caselle in giù.", "Ambulanza: fuori dal parcheggio.", "Bicicletta: 1 casella in su e 2 caselle a destra." con il nome esatto di `NAMES`.
- [ ] Commit `feat: add the playable board`.

### Task 6: Home e Livelli, poi prima prova di Mara

**Files:** Create `site/art/scene.js`, `site/screens/home.js`, `site/screens/levels.js`, `site/home.css`, `site/images/logo.webp`, `site/images/city.webp`; Modify `site/game.js`, `site/index.html`, `site/style.css`; Test `test/levels-screen.test.js`, `test/images.test.js`

**Interfaces**
- Consumes: `nextLevel`, `isLevelOpen`, `createPlayScreen`.
- Produces: `drawScene({ isLandscape }): string`; `createHomeScreen({ root, onPlay })`; `levelsHtml(state): string`; `createLevelsScreen({ root, store, onChoose, onBack })`.

- [ ] Home del mockup, uguale: città, cielo, piazzale, uno in verticale e due in orizzontale, "Gioca", "Torna al Lab" (`https://lab.maramelchiori.it/`) e schermo intero.
- [ ] Alleggerisci logo e città in WebP con `sharp`, installato in una cartella temporanea fuori dal progetto. Confronta prima e dopo alla grandezza usata nel gioco.
- [ ] Livelli: griglia di 30 pulsanti numerati, almeno 44 px. Finito = spunta e "finito" nell'etichetta; da fare = numero; chiuso = lucchetto, `aria-disabled` e "chiuso" nell'etichetta.
- [ ] "Gioca" segue `nextLevel`. Home, scelta di un livello e chiusura fanno perdere il tentativo; Livelli e poi Indietro lo conserva.
- [ ] Test: `levels show three states` (tutti chiusi tranne il primo; uno finito; tutti finiti); `images stay under 150 KB` (150 000 byte ciascuna).
- [ ] Prova con `browser` a 320x568, 375x812 e 812x375, con dito, mouse e tastiera: niente fuori dallo schermo, pulsanti di almeno 44 px, nessun errore nella console, un livello finito per ogni modo di giocare. Il telefono ruotato durante un trascinamento lascia il mezzo in una casella valida.
- [ ] Commit `feat: add home and level list`.
- [ ] **Fermata 1, Mara prova:** la sessione principale ferma il mockup, avvia `npm start` e dà l'indirizzo per il PC e per il telefono sulla stessa rete. Domande: difficoltà, schermata Livelli, trascinamento, velocità dell'Aiuto sul telefono. Le correzioni si fanno prima del Task 7.

### Task 7: Album, recinti, cornice e console

**Files:** Create `site/art/stickers.js`, `site/screens/album.js`, `site/controls.js`, `site/device.js`; Modify `site/game.js`, `site/screens/play.js`, `site/index.html`, `site/style.css`; Test `test/album.test.js`, `test/controls.test.js`, `test/device.test.js`

**Interfaces**
- Consumes: `PAGES`, `describe`, `isFenceWon`, `FENCES`.
- Produces: `drawSticker(id)`; `albumHtml(state, pageIndex): string`; `createAlbumScreen({ root, store, onFence, onBack })` con `open(pageIndex?)`; `createControls({ root, goBack }): { press(key) }`, con `key` = frecce, `a`, `b`; `nextFocus(current, targets, key)`; `readMode({ hash, isTop }): 'page' | 'console' | 'embedded'`; `FRAME_KEY = 'top-parking.frame'`; `startFrame()`; `offersFullScreen({ enabled, mode, installed, full })`.

- [ ] Album e recinti del mockup. L'annuncio apre l'album alla pagina giusta; più figurine insieme si annunciano una dopo l'altra. Tornare dall'album conserva il tentativo.
- [ ] `controls.js`: comportamento della sezione 6. Tutte e due le cornici, telefono e console, aprono `index.html#console` nell'iframe, che salva normalmente; la console disegnata chiama `press`. `goBack` risponde `false` nella home: lì B non fa niente.
- [ ] Cornice del mockup: finto telefono da 560 px, console da 1120 px, "Torna al Lab" e schermo intero fuori. Con la cornice, la pagina esterna non avvia il gioco. Se la finestra passa la soglia dei 560 px, la pagina si ricarica.
- [ ] Test: `album shows progress and locked fences`; `every award has a sticker`; `controls carry a vehicle` (A prende, freccia sposta, B lascia, B torna indietro); `mode depends on the address` (`#console` e `#incorporato` valgono solo dentro un iframe); `full screen button hides when useless`.
- [ ] Prova con `browser` a 1440x900, telefono e console, e a 1000x700, dove c'è solo il telefono.
- [ ] Commit `feat: add album, fences and console frame`.

### Task 8: Suoni, poi seconda prova di Mara

**Files:** Create `site/sounds.js`, `trials/sounds.html`; Modify, solo dopo il sì, `site/game.js`, `site/screens/home.js`, `site/screens/play.js`, `site/style.css`; Test `test/sounds.test.js`

**Interfaces — Produces:** `SOUNDS: string[]` = `pick`, `drop`, `home`, `barrier`, `leave`, `win`, `sticker`, `cow`, `duck`, `bell`; `createSounds({ createContext, isOn }): { unlock(), play(name), setOn(on), pause(on) }`; `soundOf(kind): string` (`cow`, `tub` → `duck`, `bike` → `bell`, altrimenti `pick`).

- [ ] Suoni brevi e buffi creati con Web Audio, sul modello di `../top-sports/mockup/sounds.js`: meno di 1 secondo, tranne `win` e `leave`, meno di 2. Niente file audio e niente musica.
- [ ] `trials/sounds.html`: un pulsante per suono, con il nome in italiano e quando si sente.
- [ ] `test/sounds.test.js` con un contesto finto: `nothing plays before the first touch`; `muted game plays nothing`; `an interrupted context resumes at the next touch`, con stati `suspended` e `interrupted`; `no audio support is harmless`; `every sound starts and stops`.
- [ ] Commit `feat: add sounds and their trial page`.
- [ ] **Fermata 2, Mara ascolta:** `npm run start:all`, pagina `trials/sounds.html`. Si cambiano o si tolgono i suoni che non piacciono.
- [ ] Solo dopo il sì: collega i suoni a `onEvent` e aggiungi l'altoparlante nella home e nel gioco, con etichetta "Suono acceso" o "Suono spento". Commit `feat: play sounds in the game`.

### Task 9: Dentro un altro gioco

**Files:** Create `site/embed.js`; Modify `site/game.js`, `site/device.js`, `site/screens/home.js`, `site/style.css`; Test `test/embed.test.js`

**Interfaces**
- Consumes: `repairState`, `createStore({ storage: null, onChange })`, `readMode`, `createControls`, `createSounds`.
- Produces: `startEmbedded({ host, origin, listen, catalog, startGame, timers }): void`. `startGame({ state, sound, reducedMotion, onChange, onExit }): { getState(), press(key), pause(on) }` è in `game.js`.
- `catalog`: `levels`, `vehicles`, `awards` e `fences`, quattro liste di codici.

- [ ] Messaggi, tempi ed errori della sezione 10. `open` è l'errore se `state` non è `null` né un oggetto semplice; `state` se l'avvio fallisce; `version` se la versione non è 1. Un salvataggio rovinato si ripara e non è un errore.
- [ ] Incorporato: niente `localStorage`, service worker, cornice, altoparlante e schermo intero. "Torna al Lab" diventa il pulsante "Torna in città". Il suono della città non cambia `state.sound`.
- [ ] Pausa: `inert`, animazioni ferme, suoni sospesi, tasti ignorati; alla ripresa torna il fuoco di prima. Quando la pagina si chiude parte l'ultimo `state`.
- [ ] `test/embed.test.js`, con città e orologio finti:
  - `ready repeats every 500 ms until open`, con catalogo di 30, 16, 24 e 5 codici;
  - `state is sent at most every 400 ms` e porta l'ultimo valore;
  - `close sends the final state once`;
  - `wrong version, open and state report their code`;
  - `messages from another origin or window are ignored`;
  - `a second open and an early key are ignored`;
  - `localStorage is never read or written`: un oggetto che dà errore a ogni accesso;
  - `paused game ignores keys`.
- [ ] Commit `feat: add embedded mode`.
- [ ] Revisione di sicurezza dei messaggi in arrivo, automatica per le regole di Mara. I problemi trovati si correggono qui.

### Task 10: Installazione, senza rete e scheda del Lab

**Files:** Create `site/manifest.webmanifest`, `site/sw.js`, `site/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `assets/logo-card.webp`, `publish.json`; Modify `site/index.html`, `site/device.js`, `README.md`; Test `test/offline.test.js`, `test/publish.test.js`

**Interfaces — Produces:** `saveForOffline({ mode, protocol, serviceWorker })`; `CACHE = 'top-parking-1'`.

- [ ] `sw.js` e `test/offline.test.js` come in `../rosmarino`, con prefisso `top-parking-`. L'elenco comprende `hint-worker.js`, immagini, caratteri e icone.
- [ ] Manifest con percorsi relativi, nome "Top Parking", colore `#FF6B6B`. Icone ricavate dal logo.
- [ ] `publish.json`: `output: "site"`; `card`: nome "Top Parking", `logo: "assets/logo-card.webp"`, `color: "#FF6B6B"`, `inDevelopment: true`.
- [ ] `README.md`: avvio, prove, come aggiungere un livello, alzare `CACHE` a ogni pubblicazione, licenze dei caratteri.
- [ ] Test: tutti i file di `site/` sono nell'elenco e viceversa; una versione nuova toglie solo le copie `top-parking-` vecchie; `embedded game registers nothing`; i file nominati da manifest e scheda esistono, con le misure giuste.
- [ ] Prova con `browser` su `localhost`: dopo la prima apertura, rete spenta, pagina ricaricata, un livello finito e l'Aiuto usato.
- [ ] Commit `feat: make the game installable and offline`.

### Task 11: Integrazione per Top Pop Ville

**Files:** Create `integrazione/PROTOCOLLO.md`, `integrazione/top-parking-bridge.ts`, `integrazione/sync-top-parking.mjs`, `integrazione/prova.html`, `integrazione/PROMPT-top-pop.md`; Test `test/bridge.test.js`, `test/sync.test.js`

**Interfaces**
- Consumes: messaggi del Task 9.
- Produces: `TOP_PARKING_PROTOCOL = 1`; tipi `TopParkingState`, `TopParkingCatalog`, `TopParkingOptions`, `TopParkingHandle`; `isTopParkingState(value)`; `openTopParking({ container, url, state, sound, reducedMotion, onState, onClose, onError? }): { key(key, down), pause(on), close() }`.

- [ ] Parti da `../fiori/integrazione` e `../top-pet/integrazione`, senza le parti di semi e fiori. Avvio entro 15 secondi o errore `timeout`; chiusura entro 1 secondo; `onClose` una volta sola.
- [ ] `isTopParkingState` chiede `levels` oggetto e `won` lista. `PROTOCOLLO.md` dice che la città legge solo quei due campi e conserva il resto com'è.
- [ ] Lo script copia `site/` in `public/top-parking/` e il ponte in `src/top-parking/`, con `VERSION.json`. Si rifiuta se la cartella non è Top Pop o se qui ci sono modifiche non salvate in git. Si prova solo su una cartella temporanea, mai su `../top-pop`.
- [ ] Test: `bridge answers ready with open`; `bridge closes once, also after an error or a timeout`; `bridge ignores other windows`; `sync refuses the wrong folder`; `sync copies game, bridge and version`.
- [ ] Controllo dei tipi del ponte, eseguito senza aggiungere dipendenze: `npx --yes -p typescript tsc --noEmit --strict --target es2022 --lib es2022,dom integrazione/top-parking-bridge.ts`.
- [ ] Prova `prova.html` con `npm run start:all`: apri, gioca, pausa, tasti, chiudi, riapri con lo stato salvato.
- [ ] Commit `feat: add the Top Pop Ville integration kit`.

### Task 12: Controllo finale e terza prova di Mara

- [ ] `gate-runner`: `npm test` e `npm run lint`, tutto verde.
- [ ] Revisione di tutto il lavoro contro spec e piano, con un agente nuovo; correzioni e nuovo passaggio.
- [ ] Prova completa con `browser` alle cinque misure della sezione 11, con "riduci movimento" acceso e spento e con un salvataggio rovinato.
- [ ] Aggiorna la memoria del progetto. Archivist si aggiorna quando Mara dice sì al progetto o al repository.
- [ ] **Fermata 3, Mara prova tutto** sul PC e sul telefono in rete locale. Installazione e uso senza rete sul telefono richiedono `https`: lì si provano solo dopo la pubblicazione, con la scheda ancora "in sviluppo".
- [ ] Chiedi a Mara, uno per volta: repository GitHub, renderlo pubblico, pubblicazione, progetto sul Workspace, che cosa fare di `mockup/`.

## Come si esegue

Un agente per volta, nell'ordine scritto. Lo stesso agente fa codice, controllo e correzioni di un compito e passa al successivo finché resta sotto circa 120 mila token; poi se ne apre uno nuovo con lo stato lasciato dal precedente. Le tre fermate sono obbligatorie: senza la risposta di Mara non si va avanti.
