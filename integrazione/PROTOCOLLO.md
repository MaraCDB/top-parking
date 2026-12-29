# Top Parking dentro un altro gioco: protocollo versione 1

Il gioco si apre in un `iframe` dello stesso sito, con `index.html#incorporato`. I messaggi passano con `postMessage` e hanno sempre `type` e `version: 1`. Ognuno dei due controlla origine e mittente. È lo stesso schema di Top-Pet e di Il vaso di Vasco, con il prefisso `top-parking:`.

## Dal gioco alla città

| `type` | Contenuto | Quando |
|---|---|---|
| `top-parking:ready` | `catalog`: `levels`, `vehicles`, `awards`, `fences` (elenchi di id) | è pronto; si ripete ogni 500 ms finché non riceve `open` |
| `top-parking:state` | `state` | a ogni cambiamento, al massimo ogni 400 ms, e quando la pagina si nasconde per sempre (`pagehide`) |
| `top-parking:close` | `state` finale | si torna in città: togliere l'`iframe` |
| `top-parking:error` | `code`: `version`, `open`, `state` | il messaggio ha un'altra versione, `open` non è valido, il gioco non è partito |

## Dalla città al gioco

| `type` | Contenuto |
|---|---|
| `top-parking:open` | `state` (o `null` la prima volta), `sound`, `reducedMotion` |
| `top-parking:key` | `key`: `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `a`, `b`; `down`: premuto o rilasciato |
| `top-parking:pause` | `on`: `true` ferma, `false` riprende |
| `top-parking:close` | chiede di salvare e chiudere |

## Lo stato

La città legge **solo** `levels` e `won`. Tutto il resto lo conserva com'è, anche i campi che non conosce.

| Campo | Contenuto | La città lo legge? |
|---|---|---|
| `levels` | i livelli finiti: per ogni id, `alone` (senza Aiuto) ed `exact` (con il minor numero di mosse, senza Aiuto) | sì |
| `won` | elenco degli id delle figurine vinte | sì |
| `rides` | quante volte è stato sistemato ogni mezzo | no |
| `moves`, `longest` | mosse in tutto, livello finito con più mosse | no |
| `undos`, `hints`, `restarts` | quante volte sono stati usati Annulla, Aiuto e Ricomincia | no |
| `fence` | recinto scelto | no |
| `sound` | altoparlante del gioco da solo; qui non conta | no |

Un livello è finito se il suo id è in `levels`. Quanti sono i livelli lo dice `catalog.levels`.

## Regole

- In questa modalità il gioco non usa mai `localStorage` e non installa la copia senza rete. Se la città non conserva `state`, i progressi si perdono.
- Uno stato rovinato viene corretto e il gioco si apre comunque. Lo stato corretto all'apertura **non** viene rimandato subito: arriva con il cambiamento successivo, con `close` o con `pagehide`.
- Il suono lo decide la città con `sound`, solo all'apertura: l'altoparlante nel gioco non si vede.
- `b` torna indietro fino alla home e lì si ferma: **non chiude il gioco**. Si esce con "Torna in città" o con `top-parking:close`.
- Conta solo il tasto premuto: con `down: false` non succede niente. La città manda comunque anche il rilascio.
- La pausa ferma suoni, animazioni e comandi. Alla ripresa la partita è dov'era.
- Se il focus esce dall'`iframe`, per esempio perché si apre un menu della città, la scelta fatta con i tasti si perde: il primo tasto dopo sceglie di nuovo il primo mezzo o pulsante. I pulsanti della console non devono quindi prendere il focus.
- Prima di `open` il gioco ignora tasti, pausa e chiusura.
- Gli identificativi non si rinominano e non si riusano.

Identificativi attuali:

- **livelli:** elenco `catalog.levels`, 30, nell'ordine di gioco; il numero nell'id non è il numero del livello
- **mezzi:** `ambulance`, `bus`, `fire`, `gelato`, `bike`, `scooter`, `cart`, `cow`, `car`, `teacher`, `taxi`, `tub`, `sofa`, `dino`, `hotdog`, `banana`, `penguin`
- **figurine (`won`):** elenco `catalog.awards`, 24
- **recinti:** `hedge` (c'è dall'inizio), `tires`, `ducks`, `sunflowers`, `candies`

## Il ponte

`top-parking-bridge.ts` fa tutto questo al posto della città:

- `openTopParking({ container, url, state, sound, reducedMotion, onState, onClose, onError? })` crea l'`iframe` e restituisce `{ key(key, down), pause(on), close() }`;
- `isTopParkingState(value)` dice se un valore si può conservare come stato: `levels` è un oggetto e `won` è un elenco.

Come si comporta:

- se il gioco non è pronto entro 15 secondi arriva l'errore `timeout`. Un gioco con un'altra versione del protocollo viene ignorato, quindi finisce anche lui in `timeout`;
- dopo ogni errore il gioco si chiude;
- `close()` chiude entro 1 secondo, anche se il gioco non risponde;
- `onClose` arriva sempre, una volta sola, con l'ultimo stato conosciuto: se il gioco non ne ha mandati, è quello dato all'apertura;
- una pausa chiesta mentre il gioco si sta aprendo vale appena è aperto.

## Copiarlo in Top Pop Ville

Dalla cartella `top-pop`:

```
node ../top-parking/integrazione/sync-top-parking.mjs
```

| Percorso creato | Contenuto |
|---|---|
| `public/top-parking/` | il gioco senza `sw.js`, con `VERSION.json` |
| `src/top-parking/top-parking-bridge.ts` | il ponte con i tipi |

Lo script si ferma, senza toccare niente, se la cartella non è Top Pop Ville o se in `site` o `integrazione` ci sono modifiche non salvate in git. A ogni copia `public/top-parking/` viene cancellata e rifatta.

## Provarlo

Dalla cartella `top-parking`: `npm run start:all`, poi aprire `http://localhost:5220/integrazione/prova`. Simula il parcheggio della città, le misure dello schermo e i tasti della console. La pagina parla con il gioco direttamente con i messaggi, senza passare dal ponte: il ponte è TypeScript e si prova con `npm test`.
