# Prompt per Top Pop Ville

Da incollare in Claude Code, aperto nella cartella `top-pop`, quando Mara decide di portare il gioco in città. La cartella `top-parking` deve stare accanto.

```
Dobbiamo integrare Top Parking, il rompicapo del parcheggio, in Top Pop Ville. È nel repository
accanto, ../top-parking, già pronto per essere incorporato: leggi README.md e
integrazione/PROTOCOLLO.md.

PRIMA DI TUTTO
Leggi CLAUDE.md, docs/game-notes.md, docs/content/world-ideas.md (le parti sul parcheggio), il
design doc, il piano e, su Archivist, le voci del progetto top-pop che riguardano i giochi ospiti.
Guarda come è collegato Il vaso di Vasco (src/app/guests, src/core/flower-shop.ts, src/save):
Top Parking segue la stessa strada.
Le note della città dicono che l'ingresso di Top Parking aspetta un altro sì di Mara: chiediglielo.
In questa sessione scrivi solo documenti e piano: nessun codice prima del sì di Mara.

DECISIONI GIÀ PRESE, da non richiedere
- Il gioco si apre dal parcheggio della città.
- Resta un gioco a sé, pubblicato anche nel Lab. La sua fonte è solo ../top-parking.
- Si esce con "Torna in città". Il tasto B torna indietro fino alla home del gioco, ma non lo chiude.
- Il suono lo decide la città.
- La città legge solo i livelli finiti (levels) e le figurine vinte (won); conserva il resto com'è.

COME INTEGRARLO
- La copia si fa, dalla cartella top-pop, con:
  node ../top-parking/integrazione/sync-top-parking.mjs
  Crea public/top-parking (con VERSION.json) e src/top-parking/top-parking-bridge.ts. Mai
  modificarli a mano; escludi public/top-parking da ESLint. Aggiornare la copia è sempre una
  scelta, mai automatico. Se nel gioco serve una modifica, si fa in ../top-parking e si chiede prima.
- Usa openTopParking() e isTopParkingState() del ponte. L'indirizzo parte da
  import.meta.env.BASE_URL. L'iframe si crea solo quando serve e riempie lo schermo del gioco;
  intanto il 3D si ferma.
- Collega croce, A e B della console a handle.key(), anche il rilascio del tasto. Quando la città
  va in pausa o passa in secondo piano usa handle.pause().
- La copia pesa circa 0,8 MB: controlla il limite di peso della città con npm run check:dist.
- Se la città funziona senza rete, devono funzionare senza rete anche i file copiati: la copia
  arriva apposta senza il suo sw.js.

SALVATAGGI
Lo stato di Top Parking sta nel salvataggio di Top Pop Ville, conservato com'è. Salvalo a ogni
onState, non solo alla chiusura. I salvataggi già esistenti devono continuare a funzionare. Uno
stato rovinato del parcheggio non deve mai far perdere i progressi della città.

CONSEGNA
1. Aggiorna i documenti nel repository, poi le pagine del progetto TOP sul Workspace.
2. Scrivi design e piano a fasi, con test: salvataggi vecchi, prima apertura, chiusura a metà
   livello, ricarica della pagina, gioco che non risponde, senza rete, telefono, tasti della
   console. Prevedi la misura sul Pocophone.
3. Elenca le domande per Mara, con una tua proposta per ognuna. Almeno: in quale uscita arriva; se
   il parcheggio è aperto da subito o si sblocca con la missione dell'insegnante incastrata; se
   livelli finiti e figurine danno qualcosa in città; se chi ha già giocato nel Lab, sullo stesso
   browser, ritrova i suoi progressi (sono in localStorage, chiave top-parking-v1, solo da leggere).
4. Fermati e aspetta il sì di Mara.

PRIMA DI PUBBLICARE
Chiedi sempre a Mara, ogni volta: un push può mandare la città online da solo. Un sì al piano, o a
una pubblicazione precedente, non vale per quella nuova.

Commit con l'identità git di questo computer, senza firme o co-autori Claude.
```

Dopo il sì, nella stessa sessione: "Mara ha approvato, esegui la prima fase del piano".
