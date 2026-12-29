# Giochi

Raccolta di giochi da browser pubblicata con GitHub Pages: JavaScript puro, senza dipendenze né build.

| Gioco | Cartella |
| --- | --- |
| Barena, gestionale di marea nella laguna veneta | [`barena/`](barena/) |

## Avvio in locale

```bash
npm start
```

Poi apri http://localhost:8080. I test di tutti i giochi si lanciano con `npm test` (Node 22 o successivo).

## Aggiungere un gioco

1. Crea una cartella con il suo `index.html` e usa solo percorsi relativi.
2. Dai un prefisso alle chiavi di `localStorage` (`nome-gioco:`): tutti i giochi condividono lo stesso archivio del browser.
3. Metti i test in `nome-gioco/tests/` con nome `*.test.mjs`.
4. Aggiungi una voce alla lista in `index.html`.

## Pubblicazione

GitHub Pages pubblica la radice del ramo `main` a ogni push. Il file `CNAME` contiene il dominio personalizzato: va lasciato nella radice.
