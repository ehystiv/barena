# Barena

Gestionale di marea ambientato nella laguna veneta. Si parte con quattro abitanti e un casone; ogni giorno l’acqua sale e scende. Peschiere e saline ne hanno bisogno, case e botteghe la temono. Alla fine del secondo autunno arriva l’Acqua Granda, a 194 cm come quella del 1966. Da lì il mare continua a salire, fino a una seconda prova alla fine del quarto autunno.

La campagna ha 8 capitoli e dura circa 40 minuti a velocità 1×, poi si può continuare liberamente. Tre difficoltà, che si cambiano anche a partita iniziata, e ordini da Venezia a scadenza.

## Avvio in locale

I moduli JavaScript non si aprono con doppio clic su `index.html`: serve un piccolo server.

```bash
npm start
```

Poi apri http://localhost:8080. Non ci sono dipendenze da installare. I test (Node 20 o successivo) si lanciano con `npm test`.

## Pubblicazione su GitHub Pages

1. Carica il contenuto di questa cartella nella radice di un repository.
2. In **Settings → Pages** scegli **Deploy from a branch**, ramo `main`, cartella `/ (root)`.

Non c’è una fase di build e tutti i percorsi sono relativi, quindi il gioco funziona anche sotto `utente.github.io/nome-repo/`.

## Struttura

| File | Contenuto |
| --- | --- |
| `src/data.js` | Edifici, prezzi, capitoli, eventi: qui si ribilancia il gioco |
| `src/sim.js` | Regole e tempo, senza DOM; anche la validazione dei salvataggi |
| `src/render.js`, `src/art.js` | Mappa isometrica e disegni su canvas |
| `src/ui.js`, `src/main.js` | Pannelli, comandi, ciclo di gioco |
| `src/audio.js` | Suoni sintetizzati |
| `src/session.js` | Salvataggio nel browser |
| `src/cloud.js`, `src/cloud-config.js` | Salvataggio online e impostazioni Firebase |
| `tests/` | Regole e bilanciamento, con un giocatore automatico |

## Salvataggio online

Facoltativo, con lo stesso schema di Carapace: accesso con Google (Firebase Authentication) e un documento Firestore per giocatore. La copia nel browser resta la prima, quella online la segue ogni 5 minuti e quando si lascia la pagina. Se due dispositivi sono andati avanti separatamente, il gioco chiede quale isola tenere.

Per attivarlo:

1. Crea un progetto nella [console di Firebase](https://console.firebase.google.com) e aggiungi un’app web.
2. In **Authentication** abilita il provider **Google** e aggiungi `barena.ehystiv.dev` ai domini autorizzati.
3. Crea il database **Firestore** (quello predefinito) e pubblica le regole di `firestore.rules`.
4. Incolla `firebaseConfig` in `src/cloud-config.js`. Finché vale `null`, il login resta nascosto.

I valori di `firebaseConfig` sono pubblici per natura: a proteggere le partite sono le regole. `privacy.html` spiega ai giocatori quali dati vengono conservati.

Firebase 13.5.1 (Apache 2.0) è incluso in `vendor/` e si carica solo quando si usa il login.
