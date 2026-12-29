# Top Parking: design

Data: 28 dicembre 2026. Stato: approvato da Mara il 28 dicembre 2026.

Le parti segnate **[proposta]** le ha scelte Claude; Mara le ha approvate con il documento e può ancora cambiarle provando. Il resto lo ha deciso o approvato provando il mockup.

## 1. Che cos'è e perché

Un rompicapo di parcheggio per il Lab: in un piazzale pieno si spostano i mezzi finché l'ambulanza esce e ognuno arriva al suo posto. La particolarità è il misto: mezzi veri, bici, monopattini e cose assurde (una vasca con la papera, un hot dog gigante, un divano con il gatto).

È un gioco a sé, pubblicato nel Lab come Ristorante Rosmarino, Top-Pet e Il vaso di Vasco. Più avanti Top Pop Ville lo aprirà dal parcheggio della città; quel collegamento lo farà Top Pop.

Riuscito vuol dire: un bambino di 7 anni capisce da solo che cosa fare, non resta mai bloccato e ha voglia di aprire il livello dopo.

### Obiettivi

- 30 livelli risolvibili, dal più facile al più difficile.
- 17 mezzi, un album di 24 figurine e 4 recinti premio.
- Si gioca con dito, mouse, tastiera e tasti della console disegnata.
- Funziona sul telefono, sul computer e senza rete.
- È pronto per essere aperto da un altro gioco dello stesso sito.

### Fuori da questo lavoro

- Il codice dentro `../top-pop`. Qui si preparano solo il protocollo, il ponte e lo script di copia.
- Livelli creati da chi gioca, classifiche, account, altre lingue.
- Musica.

### Da evitare

- Ostacoli fissi in mezzo alla griglia: Mara li ha provati e scartati, "è frustrante".
- Sconfitte, tempo, monete, attese, pubblicità, voti. Sulle mosse l’unico confronto è con il minimo, a livello finito.
- Occhi sui mezzi. Il taxi del logo li ha e resta così.
- Il nome "Rush Hour" e livelli o disegni copiati da altri giochi.

## 2. Vincoli

- Età: da 7 anni. Testi in italiano, brevi. Si dice "livello", mai "tappa".
- Codice e nomi dei file in inglese. Commenti solo per le funzioni pubbliche.
- Nessuna informazione affidata solo al colore o solo al suono.
- Zone da toccare di almeno 44 px. Rispetto di "riduci movimento".
- Non si modificano `../top-pop`, `../fiori`, `../top-pet`, `../top-sports` e `../rosmarino`.
- `reference/` resta fuori da git. Nei commit nessuna firma di Claude.
- Si chiede a Mara prima di creare il repository GitHub, renderlo pubblico, pubblicare, aggiornare il server o creare il progetto sul Workspace.
- Porte da non usare né fermare: 4173, 4178, 5196, 5197, 5199, 5210. Per questo gioco: 5220.

## 3. Modi di costruirlo

1. **Sito semplice, come i giochi fratelli: scelto da Mara** ("devi farlo come il ristorante, top pet e il vaso poi sarà top-pop ad implementarlo"). Pagine e moduli JavaScript senza build. Si riusa ciò che nel mockup funziona già e la manutenzione è uguale a quella degli altri giochi.
2. **TypeScript, Vite e Preact, come Top Pop Ville.** Controlli dei tipi, ma tutto da riscrivere e riprovare, con strumenti da mantenere per un gioco piccolo.
3. **Direttamente dentro Top Pop Ville.** Niente protocollo, ma il gioco non esisterebbe da solo nel Lab, e Mara lo vuole a sé.

## 4. Regole del gioco

- Griglia quadrata, circondata da un recinto. Ogni livello dice quanto è grande: 5x5, se non dice niente, oppure 6x6.
- Le uscite stanno in alto e sono al massimo due, ognuna con la sua sbarra e la sua strada fino alla via. Quella blu con la croce è dell'ambulanza, nella colonna 2 (contando da 0); quella rossa con la fiamma è dei pompieri, nella colonna 4. Ogni mezzo esce solo dalla sua: per tutti gli altri è un muro. La rossa c'è solo nei livelli in cui i pompieri devono uscire. (Deciso da Mara il 2026-12-29.)
- Nei dati del livello il mezzo che deve uscire ha per meta `EXIT`; l'ambulanza esce sempre, anche senza scriverlo.
- I mezzi lunghi 2 o 3 caselle scorrono solo nella loro direzione. Quelli da 1 casella vanno ovunque, attraverso caselle libere vicine per lato.
- Nessuno passa sopra un altro.
- Chi deve uscire è verticale e sta nella colonna della sua uscita. Quando può arrivare alla riga 0 la sua sbarra si alza; se ci arriva, esce e libera la griglia.
- I mezzi con un posto hanno una meta disegnata a terra. Arrivati, mostrano una spunta, ma si possono ancora spostare.
- Il livello finisce quando chi deve uscire è uscito e ogni mezzo con una meta è sulla sua meta, in qualsiasi ordine.
- In un livello c'è al massimo un mezzo per tipo **[proposta]**. L'ambulanza c'è sempre.
- Non esistono vicoli ciechi: ogni spostamento si può rifare al contrario, e l'uscita di un mezzo libera soltanto spazio.

### I 17 mezzi

| Codice | Mezzo | Caselle | Meta |
|---|---|---|---|
| `ambulance` | ambulanza | 2 | fuori dalla sbarra blu |
| `bus` | autobus | 3 | fermata |
| `fire` | camion dei pompieri | 3 | idranti, oppure fuori dalla sbarra rossa |
| `gelato` | furgone dei gelati | 2 | ombrelloni |
| `bike` | bicicletta | 1 | rastrelliera |
| `scooter` | monopattino | 1 | il suo posto |
| `cart` | carrello della spesa | 1 | posto dei carrelli |
| `cow` | mucca | 1 | prato |
| `car` | auto blu | 2 | nessuna |
| `carGreen` | auto verde, uguale a quella blu | 2 | nessuna |
| `teacher` | auto della maestra, arcobaleno con una mela sul tetto | 2 | nessuna |
| `taxi` | taxi | 2 | nessuna |
| `tub` | vasca con la papera | 2 | nessuna |
| `sofa` | divano con il gatto, sempre orizzontale | 2 | nessuna |
| `dino` | dinosauro | 2 | nessuna |
| `hotdog` | hot dog gigante | 3 | nessuna |
| `banana` | banana | 3 | nessuna |
| `penguin` | pinguino | 1 | nessuna |

I mezzi restano 17: l'auto verde serve ai livelli affollati e nei premi conta come auto, quindi "Ci siamo tutti" non cambia **[proposta]**.

Nomi, frasi dei fumetti e disegni sono quelli di `mockup/art.js`, già approvati. Il carrello non è nel mockup: disegno e cartello approvati da Mara il 2026-12-29.

### Conteggio delle mosse

- Durante il gioco non si vede nessun contatore. Alla fine, nel cartello del risultato: "Tutto a posto! Hai fatto 12 mosse. Si può fare in 9." Con il minor numero di mosse e senza Aiuto: "Hai fatto 9 mosse: neanche una di troppo!" Con il minimo ma usando Aiuto: "Hai fatto 9 mosse. Per il bersaglio riprova senza Aiuto.", a meno che il bersaglio di quel livello sia già vinto. Non c’è un record personale. (Deciso da Mara il 2026-12-29.)
- Spostamenti di fila dello stesso mezzo valgono una mossa sola, quindi dito e frecce danno lo stesso numero.
- Le mosse annullate non si contano. "Ricomincia" riporta il conto a zero.
- Il minimo di ogni livello usa lo stesso conteggio ed è calcolato dal programma che risolve i livelli.

### Aiuti, sempre gratis e senza limite

- **Annulla:** torna indietro di uno spostamento.
- **Ricomincia:** rimette il livello com'era.
- **Aiuto:** illumina il mezzo giusto e la sua destinazione e lo dice a parole ("Autobus: 2 caselle in giù."). È la prima mossa di una soluzione più corta da quella posizione.
- Sul PC la ricerca dell'Aiuto ha impiegato al massimo circa 150 ms; sul telefono non è misurata. Gira in un Worker, così non blocca mai la pagina. Se nel frattempo la posizione cambia, la risposta si scarta **[proposta]**.

## 5. I 30 livelli

| Livelli | Griglia | Uscite | Mosse minime | Difficoltà | Mezzi | Caselle libere |
|---|---|---|---|---|---|---|
| 1-5 | 5x5 | una | da 2 a 5 | da 2,3 a 11,7 | da 3 a 5 | da 19 a 15 |
| 6-10 | 5x5 | una | 6 o 7 | da 14,2 a 20,4 | da 5 a 7 | da 14 a 12 |
| 11-14 | 5x5 | una | 8 o 9 | da 23,2 a 29,8 | 7 | da 11 a 9 |
| 15 | 5x5 | una | 10 | 31,1 | 8 | 9 |
| 16-20 | 6x6 | una | da 14 a 19 | da 40,4 a 53,7 | 12 o 13 | da 7 a 9 |
| 21-24 | 6x6 | una | 19 o 20 | da 57,5 a 64,4 | 12 o 13 | 8 o 9 |
| 25-29 | 6x6 | due | da 20 a 28 | da 66,7 a 86,8 | 12 o 13 | da 7 a 9 |
| 30 | 6x6 | due | 28 | 89,8 | 13 | 7 |

- **Difficoltà.** Ogni livello è più difficile di quello prima, senza livelli facili messi a riposo dopo uno difficile. La difficoltà non è il numero di mosse: a ogni passo della soluzione si guarda quante mosse sono possibili e quante tengono la strada più corta, si prende il logaritmo in base 2 del rapporto e si somma. Più il numero è alto, più è facile sbagliare strada. Il 30 della prova è il più difficile di tutti. (Deciso da Mara il 2026-12-29.)
- **Affollamento.** I livelli 6x6 hanno almeno 12 mezzi e al massimo 9 caselle libere, così non sembrano mai più vuoti di quelli 5x5. (Deciso da Mara il 2026-12-29.)
- **Due uscite** dal livello 25 in poi: ambulanza dal blu, pompieri dal rosso. (Deciso da Mara il 2026-12-29.)
- Dal 16 in poi né l'ambulanza né i pompieri possono uscire nelle prime mosse: servono almeno 5 mosse, qualunque strada si prenda. Fa eccezione il 16, già approvato nella prova: lì si potrebbe uscire dopo 3, ma non è la strada più corta **[proposta]**.
- I livelli 16, 20, 25 e 30 sono quelli della prova; il 15 è il più difficile dei vecchi 5x5. Dei quattro livelli del mockup nessuno è rimasto, perché non stanno nella salita **[proposta]**.
- Anche le mosse minime non scendono mai da un livello al successivo **[proposta]**.
- Primo arrivo dei mezzi **[proposta]**: ambulanza, taxi e auto blu 1, vasca 2, bicicletta 3, hot dog 4, autobus 5, mucca e divano 6, carrello 7, monopattino e auto della maestra 9, pompieri e dinosauro 11, furgone dei gelati 12, banana 14, pinguino 15, auto verde 16. Un mezzo non compare mai prima del suo livello.
- Giocando ogni livello una volta sola si vincono tutte le figurine delle pagine Mezzi e Incontri. Quindi, nei 30 livelli: autobus e bici almeno 10 volte; mucca, pompieri, gelati, vasca, divano, dinosauro, monopattino e carrello almeno 5 **[proposta]**. I pompieri che escono dal rosso contano come sistemati.
- Ogni livello ha un codice fisso, che non si riusa, e una frase con i suoi obiettivi ("Ambulanza fuori, bici alla rastrelliera, autobus alla fermata."). Un livello che resta tiene il suo codice anche se cambia posto: chi l'ha finito lo ritrova finito. I livelli nuovi partono da `p031`.
- I livelli nuovi si cercano con `tools/find-levels.mjs`, che parte dalle posizioni risolte e torna indietro fino alle più lontane; `tools/level-plan.mjs` dice che cosa si è chiesto per ognuno e lo stesso comando ridà lo stesso livello. Il gioco non ne crea al momento.
- Un livello nuovo si accetta se all'inizio non è già risolto, se nessun mezzo con una meta parte già a posto e se tutti i mezzi si muovono nella soluzione trovata; nei livelli da 1 a 15 al massimo uno può restare fermo **[proposta]**.
- Un test ricontrolla ogni livello: posizioni valide, minimo esatto, difficoltà che sale, tabella, prime uscite, livelli vicini diversi fra loro, primo arrivo dei mezzi, quantità per le figurine.

### Passaggio da un livello all'altro **[proposta]**

- Finire un livello apre il successivo. Quelli già aperti si rigiocano quando si vuole.
- "Gioca" apre sempre la schermata Livelli. Il primo livello non finito è giallo; si sceglie lì. Dalla schermata Livelli il pulsante porta sempre alla home. (Deciso da Mara il 2026-12-29.)
- La schermata Livelli mostra 30 caselle numerate: finito (spunta), da fare, chiuso (lucchetto). Ogni gruppo di cinque ha il suo colore, più chiaro nei livelli chiusi; il giallo resta al prossimo da giocare. I livelli finiti con il minor numero di mosse e senza Aiuto hanno anche un piccolo bersaglio, in basso a sinistra. Nessuna stella e nessun numero di mosse. (Bersaglio deciso da Mara il 2026-12-29.)
- A livello finito il cartello del risultato viene avanti da solo, al centro sopra la plancia scurita, con la frase, le eventuali figurine nuove, "Avanti" e "Ricomincia". Compare circa 1,1 secondi dopo l’ultima mossa, così si vede partire l’ambulanza, o subito con "riduci movimento". Finché c’è, la plancia e i pulsanti dietro non rispondono. (Deciso da Mara il 2026-12-29.) Dopo il 30 il titolo è "Hai sistemato tutti i parcheggi!", seguito dalle mosse come negli altri livelli, e il pulsante porta alla schermata Livelli.
- Un livello lasciato a metà ricomincia da capo se si va alla home, si sceglie un altro livello o si chiude il gioco. Un livello lasciato a metà riprende se lo si sceglie di nuovo dalla schermata Livelli aperta da lì **[proposta]**; è a metà quando c’è almeno uno spostamento, non annullato, e il livello non è finito. Aprire l’album e tornare indietro non fa perdere niente.

## 6. Schermate

- **Home**, approvata: logo sopra il pezzo di città con il cielo, piazzale visto dall'alto, "Gioca" e, in alto, "Torna al Lab" e schermo intero. In verticale un parcheggio, in orizzontale due ai lati di "Gioca". Le auto parcheggiate sono solo decorazione. C'è sempre anche "Ricomincia da capo", sotto "Gioca" in ogni formato, nascosto solo se il gioco è dentro un altro gioco. Sugli schermi orizzontali bassi i due tasti sono un po' più piccoli. Apre il riquadro "Vuoi davvero ricominciare?" con "Perdi i livelli finiti, le figurine e i recinti. Non si può tornare indietro!", "No, continuo" (il principale, già scelto; vale anche Esc) e "Sì, da capo". Dopo il sì la home torna come alla prima visita. (Aggiunto il 2026-12-29.)
- **Gioco**: frase in alto, griglia, e in basso Annulla, Aiuto, Ricomincia, Livelli e Album. Una casetta porta alla home. Quando si prende un mezzo compare il suo fumetto. Se una meta è coperta da un altro mezzo, un segno la ricorda. La frase sta in un riquadro bianco come i pulsanti e comincia sempre con il numero del livello ("LIVELLO 3: …"). Dopo gli obiettivi, nei livelli da 1 a 15 resta quella del mockup: "I mezzi lunghi scorrono, i piccoli vanno dappertutto." Dal 16 non c'è più **[proposta]**. Il primo livello con due uscite comincia con "Ora le uscite sono due: ambulanza al blu, pompieri al rosso." seguito solo dagli altri obiettivi e, quando le uscite sono due, frase, Aiuto e fumetti dicono quale. La plancia non tocca mai i bordi dello schermo: fra il recinto e il lato restano circa 16 px a 320 px di larghezza, almeno 24 px a 375 e almeno l'8% per lato sugli schermi verticali più larghi. In orizzontale resta un margine anche sopra e sotto. La plancia con il recinto è larga al massimo circa 560 px. (Deciso da Mara il 2026-12-29.)
- **Sfondo del gioco**: lo stesso mondo della home e dei Livelli. In alto cielo e città, poi la siepe e la via, dove arrivano le strade delle uscite; intorno al parcheggio un prato con pochi alberi, cespugli e fiori, fermi e sempre lontani da mezzi, frase e pulsanti. Con il telefono in orizzontale l'altezza basta per la via e un filo di siepe: cielo e città non si vedono. (Sfondo deciso da Mara il 2026-12-29.)
- **Livelli**: vedi sopra. È l'unica schermata senza mockup, quindi Mara la prova appena esiste. Ha lo stesso mondo della home: cielo, città, siepe e strada, e sotto un grande parcheggio dove ogni livello è un posto numerato, con prato, alberi e fiori intorno. (Deciso da Mara il 2026-12-29.)
- **Album**: 4 pagine da 6 figurine, quanto manca a ognuna, e il recinto della pagina. Si apre dal gioco e dalla schermata Livelli, che ha il suo pulsante "Album"; tornando indietro si ritrova la schermata da cui si è partiti, con il livello lasciato a metà. (Aggiunto il 2026-12-29.)
- **Tasto indietro del telefono** (e del browser): torna alla schermata precedente, cioè dall'album a dove lo si era aperto, dal gioco ai Livelli, dai Livelli alla home. Con il riquadro "Vuoi davvero ricominciare?" aperto lo chiude. Solo dalla home esce dal gioco. Dentro un altro gioco non cambia niente: il tasto resta di chi lo ospita. (Chiesto da Mara il 2026-12-29.)
- **Suono**: un altoparlante nella home e nel gioco.

I mezzi sono piatti, visti dall'alto; solo il recinto è in rilievo. Aspetto, colori e proporzioni sono quelli del mockup. Il pulsante "Prova: tutte vinte" e i vecchi esempi scartati non passano nel gioco.

### Telefono e computer

- Sul telefono la pagina è piena, in verticale e in orizzontale.
- Sul computer si sceglie fra finto telefono e console con croce, A e B, come nel mockup. "Torna al Lab" e schermo intero stanno fuori dalla cornice. La console si può scegliere da 1120 px di larghezza, sotto c’è solo il finto telefono; la scelta si ricorda.
- Console: la croce sceglie; A prende o lascia un mezzo e preme i pulsanti; con un mezzo in mano la croce lo sposta; B lascia il mezzo, chiude la schermata aperta o torna alla home.
- Tastiera: Tab sceglie, le frecce spostano, Invio e Spazio premono i pulsanti.
- Lo schermo intero è nascosto se il gioco è installato, aperto da un altro gioco o se il browser non lo permette.

## 7. Premi

Le 24 figurine, con titoli, testi e numeri, sono quelle di `mockup/awards.js`, approvate, tranne "Giro turistico", che passa da 40 a 60 mosse perché adesso un livello ne chiede fino a 28 **[proposta]**:

- **Mezzi:** 20 ambulanze, 10 autobus, 10 bici, 5 mucche, 5 camion dei pompieri, 5 furgoni dei gelati.
- **Incontri:** auto della maestra una volta, 5 vasche, 5 divani, 5 dinosauri, 5 monopattini, tutti i 17 mezzi.
- **Livelli:** 5, 15 e 30 livelli; 10 senza Aiuto; 1 e 10 con il minor numero di mosse e senza Aiuto.
- **Mosse:** 100 e 1000 in tutto; un livello con almeno 60 **[proposta]**; Annulla 25 volte; Aiuto 10 volte; Ricomincia 10 volte.

Regole:

- Un livello rigiocato conta di nuovo per i mezzi e per le mosse, una volta sola per la pagina Livelli.
- Mezzi e mosse si aggiungono solo quando il livello è finito.
- "Senza Aiuto" vale per il tentativo in corso: "Ricomincia" lo azzera.
- Ricomincia conta solo se si era già spostato qualcosa. Aiuto premuto due volte sulla stessa posizione conta una volta.
- Ogni figurina si annuncia una volta sola, con un cartellino che apre l'album alla pagina giusta.
- Una pagina completa regala un recinto, che cambia solo l'aspetto: Mezzi gomme colorate, Incontri paperelle, Livelli girasoli, Mosse caramelle. All'inizio c'è la siepe, e si può sempre rimettere.

## 8. Suoni

Come in Top Sports: effetti brevi e buffi creati dal codice, niente musica. Uno per: mezzo preso, mezzo al suo posto, sbarra che si alza, ambulanza che parte, livello finito, figurina vinta. Alcuni mezzi hanno il loro verso (mucca, papera, campanello). Il suono è acceso all'inizio e parte solo dopo il primo tocco. Nessun file audio.

I nove suoni, tutti scelti e approvati da Mara a orecchio il 2026-12-29:

| Quando | Suono |
|---|---|
| Mezzo preso | un "pop" che sale |
| Mezzo al suo posto | fischietto a scivolo e uno scatto |
| Sbarra che si alza | una molla |
| Ambulanza o pompieri che partono | carillon a due note che si allontana |
| Livello finito | carillon |
| Figurina vinta | si stacca e si attacca |
| Mucca presa | campanaccio |
| Vasca presa | paperella di gomma |
| Bici presa | campanello piccolo e squillante |

Chiesto da Mara il 2026-12-29: il "pop" si sente appena e lasciare un mezzo non ha suono. Come si sentono **[proposta]**: "mezzo preso" suona subito; gli altri aspettano il loro turno, così quando arrivano insieme si sentono tutti. Con i tasti suona solo la presa, non i passi. Annulla, Aiuto e Ricomincia non hanno suono. "Riduci movimento" non toglie i suoni. Quando la pagina è nascosta i suoni si fermano. L'altoparlante, con le onde o con una croce, è in alto a destra nella home e accanto ad "Album" nel gioco.

## 9. Costruzione

- Sito statico in `site/`, moduli JavaScript, nessuna dipendenza nel gioco. `npm test` usa `node --test`; ESLint come in `../rosmarino`; `npm start` sulla porta 5220.
- Parti separate: regole e ricerca dell'Aiuto senza pagina, livelli, premi, salvataggio, disegni, schermate, cornice, suoni, modalità incorporata. Regole, premi e salvataggio si provano senza browser.
- Il codice del mockup si può riusare, ripulito e con i test. La cartella `mockup/` resta com'è finché Mara non dice di toglierla.
- Caratteri Bagel Fat One e Lexend, con i file delle licenze.
- Logo e città vanno alleggeriti: oggi 487 KB e 737 KB, obiettivo sotto 150 KB ciascuno senza differenze visibili **[proposta]**.
- `publish.json`: `output: "site"`, nome "Top Parking", `logo: "assets/logo-card.webp"`, colore `#FF6B6B` **[proposta]**, `inDevelopment: true`. Slug e repository `top-parking`.
- Installabile: manifest, icone 192, 512 e 512 maskable, percorsi relativi.
- Senza rete: `sw.js` come in `../rosmarino`, con un numero di versione da alzare a ogni pubblicazione e un test che controlla l'elenco dei file.

### Salvataggio

- Chiave `top-parking-v1`; la cornice sta a parte, in `top-parking.frame`.
- Contenuto: livelli finiti, con "senza Aiuto" e "minimo" per ognuno; conteggi per mezzo; mosse totali e record; usi di Annulla, Aiuto e Ricomincia; codici delle figurine vinte, già annunciate; recinto scelto; suono.
- Si salva a ogni cambiamento. I campi si aggiungono, non si rinominano e non si tolgono.
- "Ricomincia da capo" cancella livelli finiti, conteggi, figurine, recinti e il livello lasciato a metà. Resta solo la scelta del suono; la cornice sta a parte e non cambia.
- Un salvataggio rovinato si ripara campo per campo. Codici sconosciuti si ignorano, un recinto non vinto torna siepe. Se il browser non permette di salvare, si gioca lo stesso.

## 10. Dentro un altro gioco

Stesso schema di Il vaso di Vasco e Top-Pet: `iframe` dello stesso sito con `index.html#incorporato`, messaggi `postMessage` con prefisso `top-parking:` e `version: 1`. Ognuno dei due controlla origine e mittente. La cornice del gioco stesso usa invece `#console` e salva normalmente.

| Verso | Messaggio | Contenuto |
|---|---|---|
| gioco → città | `ready` | `catalog`: `levels`, `vehicles`, `awards`, `fences`; ripetuto ogni 500 ms finché non arriva `open` |
| gioco → città | `state` | `state`, a ogni cambiamento, al massimo ogni 400 ms |
| gioco → città | `close` | `state` finale |
| gioco → città | `error` | `code`: `version`, `open`, `state` |
| città → gioco | `open` | `state` o `null`, `sound`, `reducedMotion` |
| città → gioco | `key` | `key`: frecce, `a`, `b`; `down` |
| città → gioco | `pause` | `on` |
| città → gioco | `close` | salva e chiude |

- Incorporato, il gioco non usa mai `localStorage`, non installa la copia senza rete e non mostra cornice, altoparlante e schermo intero. Il suono lo decide la città.
- "Torna al Lab" diventa "Torna in città". B torna indietro fino alla home, ma non chiude il gioco.
- La città conserva `state` com'è. Le parti che può leggere sono i livelli finiti e le figurine vinte, elencate nel protocollo.
- In pausa si fermano suoni, animazioni e comandi.
- `integrazione/` si scrive per ultima: `PROTOCOLLO.md`, `top-parking-bridge.ts`, `sync-top-parking.mjs`, `prova.html` e `PROMPT-top-pop.md`, come nei giochi fratelli.

## 11. Prove

- **Automatiche:** regole, conteggio delle mosse, Aiuto (seguendolo si finisce ogni livello nel minimo), 30 livelli, premi, salvataggio e riparazione, griglia 6x6 e due uscite, elenco dei file senza rete, messaggi della modalità incorporata.
- **Nel browser:** 320x568, 375x812, 768x1024, 812x375, finto telefono e console a 1440x900; dito, mouse, tastiera e tasti della console.
- **Di Mara, su un telefono vero:** trascinamento, velocità dell'Aiuto, installazione e uso senza rete. Finora niente è stato provato su un telefono vero.

Per provare c'è `npm run start:open`: il gioco sulla porta 5224 con tutti i livelli già aperti, senza toccare i file del gioco.

La costruzione si ferma tre volte per farla provare a Mara: gioco con i 30 livelli, suoni, gioco completo prima di pubblicare.

## 12. Lasciato a chi costruisce

- Nomi dei file e divisione esatta dei moduli.
- Come cercare e scegliere i livelli, dentro le regole della sezione 5.
- Aspetto della schermata Livelli e dell'altoparlante, nello stile del mockup.
- Animazioni, entro "riduci movimento".
- Forma esatta del salvataggio, entro la sezione 9.
