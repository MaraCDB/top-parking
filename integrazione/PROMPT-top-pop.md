# Prompt per Top Pop Ville

Da incollare in una sessione nuova di Claude Code, aperta nella cartella `top-pop`. La cartella `top-parking` deve stare accanto. Aggiornato il 29 dicembre 2026.

```
Dobbiamo portare Top Parking, il rompicapo del parcheggio, dentro Top Pop Ville. In questa
sessione scrivi solo disegno e piano: nessun codice prima del mio sì.

STATO DI PARTENZA (29 dicembre 2026, da ricontrollare)
- Top Parking è finito e online nel Lab: ../top-parking, commit 8c1ec71 o successivo, 30 livelli,
  24 figurine. La difficoltà è approvata: i livelli non si toccano. Il kit è in
  ../top-parking/integrazione.
- In Top Pop Ville è in corso la fase F4 (TOP-10): su main ci sono commit non ancora online e file
  modificati non salvati, di un altro lavoro. Non toccarli, non annullarli e non metterli nei tuoi
  commit: usa percorsi espliciti. Se devi scrivere in un file già modificato, chiedimelo prima.
- Il vaso di Vasco è già collegato (TOP-16, gruppo 1): è il modello da seguire.

PRIMA DI TUTTO LEGGI
1. CLAUDE.md, docs/game-notes.md e MEMORY.md, se c'è; cerca su Archivist, progetto top-pop, i
   giochi ospiti.
2. ../top-parking/README.md e ../top-parking/integrazione/PROTOCOLLO.md.
3. docs/content/world-ideas.md, le parti sul parcheggio: sezione 4 e domanda 7 della sezione 9.
4. Disegno e piano dei fiori: docs/superpowers/specs/2026-12-28-flower-shop-design.md e
   docs/superpowers/plans/2026-12-28-flower-shop.md.
5. Il codice dei fiori: src/app/guests, playsGame in src/core/schema.ts, src/save,
   src/flower-shop, tools/build/flower-shop-copy.test.ts.

DECISIONI GIÀ PRESE, da non richiedere
- Top Parking entra in città: le note dicono che aspettava un altro mio sì, ed è questa richiesta.
  Aggiorna le note. Quando entra è ancora da decidere (domanda 1).
- Si apre dal parcheggio della città.
- Resta un gioco a sé, pubblicato anche nel Lab. La sua fonte è solo ../top-parking.
- Si esce con "Torna in città". Il tasto B torna indietro fino alla home del gioco, ma non lo chiude.
- Il suono lo decide la città.
- La città legge solo i livelli finiti (levels) e le figurine vinte (won); conserva il resto com'è.

COME INTEGRARLO
- La copia si fa, dalla cartella top-pop, solo dopo il sì al piano, con:
  node ../top-parking/integrazione/sync-top-parking.mjs
  Crea public/top-parking (con VERSION.json) e src/top-parking/top-parking-bridge.ts. Mai
  modificarli a mano; escludi public/top-parking da ESLint. Aggiornare la copia è sempre una
  scelta, mai automatico. Se nel gioco serve una modifica, si fa in ../top-parking e si chiede prima.
- Usa openTopParking() e isTopParkingState() del ponte, con un adattatore nel registro di
  src/app/guests accanto a quello dei fiori. L'indirizzo parte da import.meta.env.BASE_URL.
  L'iframe si crea solo quando serve e riempie lo schermo del gioco; intanto il 3D si ferma.
- I fiori si aprono toccando una cosa dentro una stanza; il parcheggio invece è all'aperto. Guarda
  se playsGame basta o se va esteso, e proponi la strada più semplice.
- Collega croce, A e B della console a handle.key(), anche il rilascio del tasto. I pulsanti della
  console non devono prendere il focus. Quando la città va in pausa o passa in secondo piano usa
  handle.pause().
- La copia pesa circa 0,9 MB; la città costruita era 2,5 MB e il limite è 5 MB: controlla con
  npm run check:dist.
- Se la città funziona senza rete, devono funzionare senza rete anche i file copiati: la copia
  arriva apposta senza il suo sw.js.

SALVATAGGI
Lo stato di Top Parking sta nel salvataggio di Top Pop Ville, conservato com'è. Salvalo a ogni
onState, non solo alla chiusura. I salvataggi già esistenti devono continuare a funzionare. Uno
stato rovinato del parcheggio non deve mai far perdere i progressi della città o dei fiori.

CONSEGNA
1. Fammi le domande qui sotto, una alla volta, con una tua proposta per ognuna:
   1) quando entra: subito dopo la F4, oppure dopo il gruppo 2 dei fiori e Top-Pet, che nelle note
      vengono prima;
   2) il parcheggio è aperto da subito, oppure si sblocca con la missione dell'insegnante rimasta
      incastrata (nel gioco c'è già l'auto arcobaleno della maestra);
   3) livelli finiti e figurine danno qualcosa in città, oppure no;
   4) chi ha già giocato nel Lab, sullo stesso browser, ritrova i suoi progressi oppure no (sono in
      localStorage, chiave top-parking-v1, solo da leggere).
2. Scrivi il disegno in docs/superpowers/specs/ e aspetta il mio sì. Poi scrivi il piano a fasi in
   docs/superpowers/plans/ e aspetta un altro sì. Il piano prevede le prove per: salvataggi vecchi,
   prima apertura, chiusura a metà livello, ricarica della pagina, gioco che non risponde, senza
   rete, telefono, tasti della console, e la misura sul Pocophone.
3. Dopo il sì aggiorna game-notes.md e world-ideas.md, poi le pagine e la scheda del progetto TOP
   sul Workspace.

PRIMA DI PUBBLICARE
Chiedimelo sempre, ogni volta: un push può mandare la città online da solo, e porterebbe online
anche i commit della F4. Un sì al piano, o a una pubblicazione precedente, non vale per quella nuova.

Commit con l'identità git di questo computer, senza firme o co-autori Claude.
```

Dopo il sì al piano, nella stessa sessione: "Piano approvato, esegui la prima fase".
