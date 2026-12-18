# Sintesi a caldo eFM – pacchetto di trasferimento

App per i sopralluoghi Fase 5A del programma T.O. S.r.l.: checklist a semafori, sintesi a caldo (Excel, PDF), email della sera, relazione CA5A in Word sul format eFM, Strategia preliminare 6A e parcella preliminare Fase 6A (Allegato 1 rev.2).

## Contenuto

| Cartella | Cosa c'è | Per chi |
|---|---|---|
| `1_app/Sintesi a caldo eFM.html` | Versione completa: checklist, relazioni, archivio, **Fase 6**, listino | eFM |
| `2_studi_github/index.html` | Versione studi: **senza Fase 6** e senza modifica del listino; pulsante **Invia a eFM** | Studi tecnici (GitHub Pages) |
| `3_sorgenti/` | Sorgenti per rigenerare le due versioni | Chi mantiene l'app |
| `4_documenti/` | Specifiche della checklist ed esempi generati (dati di prova) | Validazione |

## 1. Pubblicare la versione completa sul Claude aziendale

1. Un amministratore attiva in **Organization settings → Capabilities** la voce *Code execution and file creation* e in **Organization settings → Artifacts** l'interruttore *Artifacts*.
2. Dal tuo account aziendale apri una nuova chat, allega `1_app/Sintesi a caldo eFM.html` e scrivi:

   > Pubblica questo file come artefatto con titolo "Sintesi a caldo". Dopo la pubblicazione dichiara le capacità `downloads` e `db` con questa regola: path `config`, read `view`, write `admin` (il listino lo modificano solo gli Editor; i sopralluoghi li salvano i Contributor).

3. Condividi dal pulsante **Share**: colleghi eFM come **Contributor** (salvano nell'archivio), referenti di fiducia come **Editor** (modificano anche il listino).
4. L'archivio non si trasferisce dall'artefatto precedente: se hai già salvato sopralluoghi, esportali in JSON dalla scheda Archivio e reimportali.

## 2. Versione studi su GitHub Pages

1. Crea un repository (es. `efm-sintesi-studi`) e carica `2_studi_github/index.html` nella radice.
2. **Settings → Pages → Build and deployment**: *Deploy from a branch*, branch `main`, cartella `/ (root)`.
3. L'indirizzo sarà `https://<utente>.github.io/efm-sintesi-studi/`: lo mandi agli studi.
4. Con un account GitHub gratuito il repository e il sito sono **pubblici**: la pagina contiene il registro dei siti (codici, indirizzi, calendario).

Gli studi compilano dal telefono o dal PC, scaricano sintesi Excel/PDF e relazione CA5A in Word, poi premono **Invia a eFM**: viene scaricato `eFM pacchetto <cod> <data>.json`, da caricare nella cartella condivisa eFM (es. una richiesta file OneDrive) o da mandare via mail.

## 3. Raccogliere i dati nell'archivio eFM

Nella versione completa: **Archivio → Importa JSON**, seleziona anche più pacchetti insieme. Ogni sopralluogo viene salvato nell'archivio condiviso (chiave `codice_data`), con semafori e giudizio ricalcolati. Da lì apri, completi e generi relazione CA5A, Strategia 6A e parcella.

## 4. Aggiornare regole, siti, calendario, listino

Serve Node.js. In `3_sorgenti/`:

- `rules.json` – domande, risposte, semafori, testi, criticità, listino prezzi, mapping voci;
- `sites.tsv` – registro siti (cod, nome, indirizzo, comune, prov, regione, lotto, superficie, cluster, priorità);
- `plan.tsv` – calendario sopralluoghi (cod, data in italiano, team);
- `index.src.html` + `engine.js` – interfaccia e motore delle regole;
- `ca5a_template.docx` – modello Word eFM usato per relazione, Strategia e parcella.

Poi esegui `node build.js`: genera `3_sorgenti/index.html` (versione completa, da ripubblicare) e `2_studi_github/index.html` (versione studi, da ricaricare su GitHub).

## Punti da validare prima dell'uso con T.O.

- Forfait Strategia preliminare impostato a **€ 2.500** (Contratto Quadro Rev04: € 3.000, scomputo € 1.500).
- PMO 6A oltre € 30.000: **€ 4.000** da Listino rev2 (parcella Vicenza: € 4.500).
- Riga A (progettazione, DL, CSE): formula DM 17/06/2016 con parametri G/Q impostati in `engine.js` (`F6DEF`), da validare.
- Prezzi del listino lavori **provvisori** finché non si inserisce il codice DEI.

## Aggiornamento del 18/12/2026

Checklist (rules.json, 66 domande):
- Anagrafica: "Data costruzione (anno)" e nuovo campo "Data ultima ristrutturazione (anno)" (`rist`).
- Struttura e involucro: ST6 Pensiline.
- Impianti elettrici: EL8 Power center / CED e relativi quadri; EL9 Torri faro.
- Meccanici, gas, idrico: ME9 AUA (non prevista / prevista e presente / scaduta / prevista ma assente / da verificare); ME10 Scaldacqua elettrici. AM2 ora riguarda solo scarichi, sollevamenti e trattamento acqua.
- Antincendio: PI13 Spegnimento automatico a bombole; PI14 Gruppi elettrogeni; PI15 Attacco di mandata VV.F.; PI16 Pulsante di sgancio.
- Obblighi locativi: CL1 sostituita da un menu a tendina per voce (CL11 colonnine, CL12 illuminazione di emergenza, CL13 layout, CL14 UPS, CL15 pompe di calore, CL16 altro); rimossa CL4 "riparto oneri sul contratto".
- Impianti speciali: SP5 solo "Portoni motorizzati"; SP8 Rulliera smista pacchi.
- Tabella DM 37/08: aggiunti power center/CED, torri faro, scaldacqua, spegnimento a bombole, gruppo elettrogeno, rulliera.
- Relazione CA5A: nuove voci nei §§ 4.7 e 5; Fase 6: EL8, PI13 e SP8 collegati alle prestazioni di listino.

Versione studi (2_studi_github): l'elenco dei siti è cifrato. Ogni studio sblocca solo i propri immobili con il codice personale (file "Codici accesso studi.xlsx", riservato eFM, non incluso). I codici non sono cambiati. Per rigenerare dopo `node build.js`: mettere `codici.json` in 3_sorgenti e lanciare `node vault_studi.mjs`.
Su GitHub caricare index.html e manuale.html.

## Aggiornamento del 18/12/2026 (2) – Cruscotto eFM e parcella rev05

- Nuova scheda **Cruscotto** (solo edizione completa): tutti gli immobili del calendario con l'ultimo sopralluogo salvato, filtri per studio/lotto/stato/giudizio, stato di avanzamento registrato (campi `stato`, `statoLog` nel documento `sopralluoghi/<id>`; Salva li conserva), Excel di riepilogo, parcelle 6A in serie.
- **Bozza di incarico allo studio** (Word): immobili e date dal calendario, anagrafica e compensi per fascia di superficie salvati in `config/studi` (scrivono solo gli Editor). Campi mancanti evidenziati in giallo.
- **Parcella 6A** allineata a Contratto Quadro 20102.22 rev05 e Allegato 1 rev.3: Strategia preliminare compresa nel PMO (nessun forfait né scomputo), PMO 2.500/3.500/4.000, spese parcella DM 25%, prestazioni DM selezionabili, fatturazione 50/50 e PMO 100% all'avvio. Formato come la parcella di Vicenza Rev02. Valore opere da CME (campo + data) o, se manca, stima dalle voci di listino dichiarata in parcella.
- Corretto: apertura della scheda Fase 6 su un sopralluogo salvato senza dati Fase 6; barra semafori a 8 ambiti.
- La versione studi non contiene cruscotto, Fase 6 né dati degli studi (build.js li toglie).

- Pulsante **Manuale** in alto a destra: nella pagina eFM apre il manuale su claude.ai, nella versione studi apre `manuale.html` (da caricare su GitHub accanto a `index.html`).
