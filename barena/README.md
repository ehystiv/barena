# Barena

Gestionale di marea ambientato nella laguna veneta. Si parte con quattro abitanti e un casone; ogni giorno l’acqua sale e scende. Peschiere e saline ne hanno bisogno, case e botteghe la temono. Alla fine del secondo autunno arriva l’Acqua Granda, a 194 cm come quella del 1966.

Una partita dura circa 20 minuti a velocità 1×, poi si può continuare liberamente.

Per avviarlo, provarlo e pubblicarlo vedi il [README della raccolta](../README.md).

## Struttura

| File | Contenuto |
| --- | --- |
| `src/data.js` | Edifici, prezzi, capitoli, eventi: qui si ribilancia il gioco |
| `src/sim.js` | Regole e tempo, senza DOM; anche la validazione dei salvataggi |
| `src/render.js`, `src/art.js` | Mappa isometrica e disegni su canvas |
| `src/ui.js`, `src/main.js` | Pannelli, comandi, ciclo di gioco |
| `src/audio.js` | Suoni sintetizzati |
| `src/session.js` | Chi gioca e dove si salva |
| `tests/` | Regole e bilanciamento, con un giocatore automatico |

## Login con Google, in futuro

GitHub Pages ospita solo file statici: per salvare le partite nel cloud serve un servizio esterno, per esempio Firebase (Authentication e Firestore).

Il gioco conosce solo `openSession()` in `src/session.js`, che restituisce `{ user, store }`. Lo `store` ha tre metodi asincroni: `load()`, `save(stato)` e `clear()`. I passi sono:

1. creare un `CloudStore` con gli stessi metodi, che scrive in un documento per utente;
2. fare in modo che `openSession()` lo usi quando c’è un utente collegato, e `LocalStore` altrimenti;
3. aggiungere il pulsante di accesso in copertina e ricaricare la sessione dopo il login;
4. al primo accesso, proporre di copiare nel cloud la partita locale.

Lo stato è JSON puro e passa sempre da `restore()`, che scarta i dati non validi. Le regole del database devono permettere a ogni utente di leggere e scrivere solo il proprio documento. Il dominio del sito va aggiunto a quelli autorizzati.
