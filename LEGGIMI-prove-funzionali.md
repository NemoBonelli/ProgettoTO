# Verbale prove funzionali – checklist guidata eFM

Pagina web statica per compilare, sito per sito, il **verbale di esecuzione delle prove funzionali e di ripristino dei servizi** (Fase 6). La compilazione è guidata in 9 passi e alla fine la pagina genera il verbale, da scaricare in Word o stampare in PDF.

Non servono server né database. I dati restano nel browser di chi compila; per conservarli o passarli a un collega si usano **Esporta / Importa JSON**.

## Nessun conflitto con i file già presenti nel repository

Tutto il pacchetto sta in **una sola cartella con nome dedicato**, `efm-prove-funzionali/`, e nessun file si chiama `index.html`:

| File | A cosa serve |
| --- | --- |
| `prove-funzionali.html` | La pagina (nome dedicato, non sostituisce nessun `index.html`) |
| `pf-assets/pf-app.js` | Checklist, passi guidati, generazione del verbale |
| `pf-assets/pf-style.css` | Grafica eFM, chiaro/scuro, stampa |
| `pf-assets/pf-siti.js` | Registro dei 151 siti (codice, comune, provincia, studio incaricato) |
| `pf-assets/pf-logo-efm.png` | Logo |
| `pf-assets/pf-verbale-modello.docx` | Modello Word eFM (copertina, intestazione, piè di pagina) da cui la pagina genera il verbale |
| `pf-esempio/esempio-vicenza-060.json` | Verbale di esempio con dati di prova, da importare per la demo |
| `LEGGIMI-prove-funzionali.md` | Queste istruzioni |

La pagina legge solo file della propria cartella e salva i dati nel browser sotto una chiave propria (`efm.prove.v1`). Non tocca le altre pagine del repository né le loro impostazioni.

## Caricamento su GitHub, passo per passo

1. Apri il repository (ad esempio `ProgettoTO`) su github.com.
2. **Add file → Upload files** e trascina **la cartella intera** `efm-prove-funzionali`, non il suo contenuto. Così i file finiscono in `efm-prove-funzionali/…` e non si mescolano con quelli già presenti nella radice.
3. Prima di confermare, controlla nell'elenco dei file caricati che ogni percorso inizi con `efm-prove-funzionali/`. Poi **Commit changes**.
4. **Se GitHub Pages è già attivo** sul repository, non toccare le impostazioni. Dopo 1–2 minuti la pagina è a:
   `https://<utente>.github.io/<repository>/efm-prove-funzionali/prove-funzionali.html`
5. **Se GitHub Pages non è attivo:** **Settings → Pages → Source: Deploy from a branch → branch `main`, cartella `/ (root)` → Save**. L'indirizzo è lo stesso del punto 4.
6. **Prova la demo:** sulla pagina premi **Importa JSON** e scegli `pf-esempio/esempio-vicenza-060.json`.

Per aggiornare la pagina si ricarica solo il file modificato, nella stessa cartella.

**Riservatezza.** `pf-assets/pf-siti.js` contiene l'elenco dei siti con lo studio incaricato. In un repository pubblico, o con GitHub Pages pubblico, chiunque abbia il link lo può leggere. Le alternative:
- usare un repository privato, con GitHub Pages disponibile sui piani Team o Enterprise;
- svuotare l'elenco (`window.SITI = [];`): la checklist funziona lo stesso e il sito si scrive a mano.

## Come si compila

1. **Sito:** codice o comune; studio e filiale si compilano da soli.
2. **Dati generali:** data, fascia oraria (consigliata 12–14), durata massima dell'interruzione.
3. **Presenti:** almeno il tecnico e il referente della filiale.
4. **Avvisi:** filiale, vigilanza, IT, UPS, fermo dello smistamento.
5. **Prove:** esito OK / NC / Non eseguita, quadro, valore, interruzione.
6. **Ripristino:** verifica con la filiale («Tutti ripristinati ora», poi si correggono le eccezioni).
7. **Anomalie e CME:** azione immediata e responsabile; esito per impianto.
8. **Firma filiale:** conferma del ripristino.
9. **Verbale:** esito colorato, **Scarica Word (formato eFM)**, **Stampa / PDF**.

Il Word viene generato nel formato eFM: copertina con logo, intestazione con il sito, titoli arancioni e tabelle con intestazione scura. Il modello si carica dal sito, quindi questa funzione richiede che la pagina sia aperta da GitHub Pages e non dal file sul computer; in quel caso la pagina scarica un Word semplice. Per cambiare la grafica si sostituisce `pf-verbale-modello.docx`, mantenendo i segnaposto `{{SITO}}`, `{{SOTTO}}`, `{{DATE}}`, `{{STATO}}`, `{{CORPO}}`.

**Colore dell'esito:**
- **verde:** prove conformi e ripristino confermato;
- **giallo:** prove non conformi oppure conferma della filiale mancante;
- **rosso:** almeno un servizio non ripristinato.

## Modifiche frequenti

- **Voci della checklist:** elenchi `PROVE`, `SERV`, `COM`, `IMP`, `PRES` in cima a `pf-assets/pf-app.js`.
- **Siti:** una riga per sito in `pf-assets/pf-siti.js`.
