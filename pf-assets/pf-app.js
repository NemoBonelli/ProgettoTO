/* Verbale prove funzionali e ripristino servizi – checklist guidata
   eFM · nessun server: i dati restano nel localStorage del browser. */
(function () {
'use strict';

/* ---------- Contenuti della checklist (modificabili) ---------- */
const PRES = [
  ['tec', 'Tecnico incaricato delle prove', ''],
  ['imp', 'Impresa / global service esecutore', ''],
  ['efm', 'Coordinamento progetto', 'eFM S.p.A.'],
  ['brt', 'Referente della filiale del conduttore', 'BRT S.p.A.'],
  ['pro', 'Referente tecnico della proprietà', 'T.O. S.r.l.']
];
const COM = [
  ['c1', 'Avviso inviato alla filiale', 'Data, mezzo e destinatario nelle note'],
  ['c2', 'Avviso alla centrale di vigilanza / gestione allarmi', ''],
  ['c3', 'Avviso al servizio IT (CED, rete dati, Wi-Fi, centralino)', ''],
  ['c4', 'UPS presente sui sistemi critici', 'Indica i sistemi coperti nelle note'],
  ['c5', 'Smistamento e movimentazione fermi durante le prove', '']
];
const PROVE = [
  ['p1', 'Esame a vista di quadri e linee', 'CEI 64-8 parte 6', ''],
  ['p2', 'Continuità dei conduttori di protezione', 'CEI 64-8 parte 6', 'Ω'],
  ['p3', 'Resistenza di isolamento', 'CEI 64-8 parte 6', 'MΩ'],
  ['p4', 'Interruttori differenziali (tempo e corrente di intervento)', 'CEI 64-8 parte 6', 'ms / mA'],
  ['p5', 'Interruzione automatica (impedenza dell\'anello di guasto)', 'CEI 64-8 parte 6', 'Ω'],
  ['p6', 'Pulsante di sgancio di emergenza (VVF)', 'Progetto VVF / CPI', ''],
  ['p7', 'Illuminazione di sicurezza (intervento, autonomia, illuminamento)', 'Norme UNI indicate dal tecnico', 'min / lx'],
  ['p8', 'Rete idranti (pressione e portata)', 'Norme UNI di settore', 'bar'],
  ['p9', 'Cancelli motorizzati (dispositivi di sicurezza)', 'Norme di prodotto', ''],
  ['p10', 'Pedane / baie di carico', 'Norme di prodotto', '']
];
const SERV = [
  ['s1', 'Alimentazione generale e quadri'], ['s2', 'CED, rete dati e Wi-Fi'],
  ['s3', 'Centralino e assistenza clienti'], ['s4', 'Antintrusione e collegamento alla vigilanza'],
  ['s5', 'Rivelazione e allarme incendio'], ['s6', 'Smistamento e movimentazione merci'],
  ['s7', 'Impianti termici e di climatizzazione'], ['s8', 'Cancelli, portoni e baie di carico'],
  ['s9', 'Illuminazione ordinaria e di sicurezza'], ['s10', 'Colonnine di ricarica']
];
const IMP = [['e1', 'Impianto elettrico'], ['e2', 'Illuminazione di sicurezza'], ['e3', 'Impianti antincendio'], ['e4', 'Altri impianti']];
const STEPS = [
  ['sito', 'Sito'], ['dati', 'Dati generali'], ['pres', 'Presenti'], ['com', 'Avvisi'],
  ['prove', 'Prove'], ['serv', 'Ripristino'], ['cme', 'Anomalie e CME'], ['dich', 'Firma filiale'], ['out', 'Verbale']
];

/* ---------- Stato ---------- */
const KEY = 'efm.prove.v1';
const SITI = Array.isArray(window.SITI) ? window.SITI : [];
let DB = {};
try { DB = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { DB = {}; }
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };
let curId = null, step = 0;
const blank = () => ({ id: 'v' + Date.now(), sito: {}, data: '', dalle: '12:00', alle: '14:00', durata: '', rif: '',
  pres: {}, com: {}, prove: {}, extra: [], serv: {}, anom: [], cme: {}, minor: '', dich: {}, agg: '' });
const V = () => DB[curId];

/* ---------- Utilità ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const dIT = d => d ? new Date(d + 'T12:00').toLocaleDateString('it-IT') : '…… / …… / ………';
const get = k => k.split('.').reduce((o, x) => o == null ? o : o[x], V());
function set(k, val) { const ks = k.split('.'); let o = V(); ks.slice(0, -1).forEach(x => { if (o[x] == null) o[x] = /^\d+$/.test(x) ? {} : {}; o = o[x]; }); o[ks[ks.length - 1]] = val; V().agg = new Date().toISOString(); persist(); }
const inp = (k, ph, type) => '<input ' + (type ? 'type="' + type + '" ' : '') + 'data-k="' + k + '" value="' + esc(get(k) || '') + '"' + (ph ? ' placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '"' : '') + '>';
const seg = (k, vals) => '<div class="seg" role="group">' + vals.map(v => '<button type="button" data-seg="' + k + '" data-v="' + esc(v) + '" aria-pressed="' + (get(k) === v) + '">' + esc(v) + '</button>').join('') + '</div>';
const allProve = () => PROVE.concat((V().extra || []).map((x, i) => ['x' + i, x.l || 'Altra prova richiesta dallo studio', x.rif || '', '']));

function stato(v) {
  v = v || V(); if (!v) return ['NV', 'Da compilare'];
  const nc = Object.values(v.prove || {}).filter(p => p && p.e === 'NC').length;
  const done = Object.values(v.prove || {}).filter(p => p && p.e).length;
  const ko = Object.values(v.serv || {}).filter(s => s && s.v === 'No').length;
  if (ko) return ['R', ko + (ko === 1 ? ' servizio non ripristinato' : ' servizi non ripristinati')];
  if (!done) return ['NV', 'Prove non ancora registrate'];
  if (nc) return ['G', nc + (nc === 1 ? ' prova non conforme' : ' prove non conformi') + (v.dich && v.dich.ok ? '' : ' · manca la conferma della filiale')];
  if (!(v.dich && v.dich.ok)) return ['G', 'Prove conformi · manca la conferma della filiale'];
  return ['V', 'Prove conformi e ripristino confermato dalla filiale'];
}
function stepDone(i) {
  const v = V(); if (!v) return false;
  switch (STEPS[i][0]) {
    case 'sito': return !!(v.sito && v.sito.cod);
    case 'dati': return !!v.data;
    case 'pres': return !!((v.pres.tec || {}).nome && (v.pres.brt || {}).nome);
    case 'com': return COM.every(([k]) => (v.com[k] || {}).v);
    case 'prove': return Object.values(v.prove).some(p => p && p.e);
    case 'serv': return SERV.every(([k]) => (v.serv[k] || {}).v);
    case 'cme': return IMP.some(([k]) => (v.cme[k] || {}).v);
    case 'dich': return !!(v.dich && v.dich.ok && v.dich.nome);
    default: return false;
  }
}

/* ---------- Schermata elenco ---------- */
function home() {
  curId = null;
  const L = Object.values(DB).sort((a, b) => (b.agg || '').localeCompare(a.agg || ''));
  $('#app').innerHTML =
    '<div class="card"><h2 style="font-size:22px">Verbali prove funzionali</h2>' +
    '<p class="hint">Per ogni sito: comunicazione alla filiale, prove strumentali, verifica con la filiale del ripristino dei servizi ed esito per il CME. Il verbale si compone da solo.</p>' +
    '<div class="acts"><button class="btn pri" data-a="new">Nuovo verbale</button>' +
    '<button class="btn" data-a="exp">Esporta tutti (JSON)</button>' +
    '<label class="btn">Importa JSON<input type="file" id="imp" accept=".json,application/json" hidden></label>' +
    '<span class="msg" id="msg"></span></div></div>' +
    '<div class="card"><h2 style="font-size:18px">Verbali in questo browser (' + L.length + ')</h2>' +
    (L.length ? '<div class="scroll"><table class="list"><thead><tr><th>Sito</th><th>Data prove</th><th>Stato</th><th></th></tr></thead><tbody>' +
      L.map(v => { const [s, t] = stato(v); return '<tr data-open="' + esc(v.id) + '"><td><b>' + esc((v.sito.cod || '–') + ' ' + (v.sito.comune || '')) + '</b><br><small class="hint">' + esc(v.sito.nome || v.sito.indirizzo || '') + '</small></td><td>' + esc(v.data ? dIT(v.data) : '') + '</td><td><span class="dot" data-s="' + s + '"></span>' + esc(t) + '</td><td><button class="btn sm" data-del="' + esc(v.id) + '">Elimina</button></td></tr>'; }).join('') +
      '</tbody></table></div>' : '<p class="hint">Nessun verbale ancora. Premi «Nuovo verbale» per iniziare.</p>') + '</div>';
  $('#imp').onchange = importa;
  nav(false);
}

/* ---------- Passi guidati ---------- */
function open(id, s) { curId = id; step = s || 0; render(); }
function render() {
  const v = V(); if (!v) return home();
  const st = STEPS[step][0];
  let h = '<div class="card noprint"><div class="steps" role="tablist">' + STEPS.map((x, i) =>
    '<button data-step="' + i + '" class="' + (stepDone(i) ? 'done' : '') + '" aria-current="' + (i === step) + '">' + (i + 1) + '<span>. ' + esc(x[1]) + '</span></button>').join('') + '</div>' +
    '<p class="hint">' + esc(v.sito.cod ? v.sito.cod + ' – ' + (v.sito.comune || '') + (v.sito.nome ? ' · ' + v.sito.nome : '') : 'Nessun sito scelto') + '</p></div>';
  h += '<div class="card">' + VIEWS[st]() + '</div>';
  $('#app').innerHTML = h;
  bind();
  nav(true);
  window.scrollTo(0, 0);
}
const head = (t, d) => '<h2 style="font-size:22px">' + esc(t) + '</h2>' + (d ? '<p class="hint">' + d + '</p>' : '');
const VIEWS = {
  sito() {
    const v = V();
    return head('1. Sito di riferimento', 'Scegli il sito dall\'elenco: comune, indirizzo e studio incaricato si compilano da soli e restano modificabili.') +
      '<label class="f" style="margin-top:12px">Cerca per codice o comune<input id="q" list="siti" placeholder="es. 060 o Vicenza" value="' + esc(v.sito.cod ? v.sito.cod + ' – ' + (v.sito.comune || '') : '') + '"></label>' +
      '<datalist id="siti">' + SITI.map(s => '<option value="' + esc(s.cod + ' – ' + s.comune) + '">' + esc(s.nome || s.indirizzo || '') + '</option>').join('') + '</datalist>' +
      '<div class="grid" style="margin-top:12px">' +
      '<label class="f">Codice' + inp('sito.cod', 'Codice') + '</label><label class="f">Comune' + inp('sito.comune', 'Comune') + '</label>' +
      '<label class="f">Indirizzo' + inp('sito.indirizzo', 'Indirizzo') + '</label><label class="f">Nome filiale' + inp('sito.nome', 'Nome filiale') + '</label>' +
      '<label class="f">Studio incaricato' + inp('sito.studio', 'Studio incaricato') + '</label><label class="f">Provincia' + inp('sito.prov', 'Provincia') + '</label></div>';
  },
  dati() {
    return head('2. Dati generali', 'La fascia consigliata è a cavallo della pausa pranzo, quando la filiale ha meno operatività.') +
      '<div class="grid" style="margin-top:12px"><label class="f">Data delle prove' + inp('data', '', 'date') + '</label>' +
      '<label class="f">Durata massima di interruzione stimata (minuti)' + inp('durata', 'es. 40', 'number') + '</label>' +
      '<label class="f">Dalle' + inp('dalle', '', 'time') + '</label><label class="f">Alle' + inp('alle', '', 'time') + '</label></div>' +
      '<label class="f" style="margin-top:12px">Riferimenti documentali' + inp('rif', 'Sintesi a caldo · Relazione Fase 5A · CME del …') + '</label>';
  },
  pres() {
    return head('3. Presenti', 'Servono almeno il tecnico incaricato e il referente della filiale: firmano il verbale.') +
      PRES.map(([k, l]) => '<div class="it"><div><b>' + esc(l) + '</b></div><div class="row" style="margin-top:0">' + inp('pres.' + k + '.soc', 'Società') + inp('pres.' + k + '.nome', 'Nominativo') + '</div></div>').join('');
  },
  com() {
    return head('4. Comunicazione preventiva al conduttore', 'Da fare prima delle prove: evita allarmi alla vigilanza e fermi imprevisti di CED e smistamento.') +
      COM.map(([k, l, s]) => '<div class="it"><div><b>' + esc(l) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</div><div>' + seg('com.' + k + '.v', ['Sì', 'No', 'N.A.']) + '<div class="row">' + inp('com.' + k + '.n', 'Note') + '</div></div></div>').join('');
  },
  prove() {
    return head('5. Prove eseguite', 'Per ogni prova: esito, quadro o impianto, valore misurato e durata dell\'interruzione. I riferimenti normativi sono indicativi e li conferma il tecnico.') +
      allProve().map(([k, l, rf, u]) => {
        const ex = k[0] === 'x';
        return '<div class="it"><div>' + (ex ? inp('extra.' + k.slice(1) + '.l', 'Descrizione della prova') + inp('extra.' + k.slice(1) + '.rif', 'Riferimento') : '<b>' + esc(l) + '</b><small>' + esc(rf) + '</small>') + '</div><div>' +
          seg('prove.' + k + '.e', ['OK', 'NC', 'Non eseguita']) + '<div class="row">' + inp('prove.' + k + '.q', 'Quadro / impianto') + inp('prove.' + k + '.val', u ? 'Valore (' + u + ')' : 'Valore') + inp('prove.' + k + '.int', 'Interruzione dalle–alle') + '</div></div></div>';
      }).join('') + '<div class="acts"><button class="btn" data-a="addp">+ Altra prova richiesta dallo studio</button></div>';
  },
  serv() {
    return head('6. Ripristino dei servizi', 'Da verificare insieme al referente della filiale al termine delle prove. Con «Tutti ripristinati ora» segni tutto come ripristinato con l\'ora attuale, poi correggi le eccezioni.') +
      '<div class="acts"><button class="btn" data-a="allok">Tutti ripristinati ora</button></div>' +
      SERV.map(([k, l]) => '<div class="it"><div><b>' + esc(l) + '</b></div><div>' + seg('serv.' + k + '.v', ['Sì', 'No', 'Non presente']) + '<div class="row">' + inp('serv.' + k + '.ora', 'Ora', 'time') + inp('serv.' + k + '.n', 'Note') + '</div></div></div>').join('');
  },
  cme() {
    const v = V();
    return head('7. Anomalie ed esito per il CME', 'Le anomalie vanno sempre con un\'azione immediata e un responsabile.') +
      (v.anom.map((a, i) => '<div class="it"><div><b>Anomalia ' + (i + 1) + '</b> <button class="btn sm" data-dela="' + i + '">Elimina</button></div><div class="row" style="margin-top:0">' +
        inp('anom.' + i + '.d', 'Anomalia') + inp('anom.' + i + '.q', 'Impianto / quadro') + inp('anom.' + i + '.a', 'Azione immediata') + inp('anom.' + i + '.r', 'Responsabile') + '</div></div>').join('') || '<p class="hint">Nessuna anomalia registrata.</p>') +
      '<div class="acts"><button class="btn" data-a="adda">+ Aggiungi anomalia</button></div>' +
      '<h3 style="font-size:18px;margin-top:18px">Esito per impianto</h3>' +
      IMP.map(([k, l]) => '<div class="it"><div><b>' + esc(l) + '</b></div><div>' + seg('cme.' + k + '.v', ['Conforme', 'Da sistemare in parte', 'Da rifare']) + '<div class="row">' + inp('cme.' + k + '.n', 'Indicazione per il CME') + '</div></div></div>').join('') +
      '<label class="f" style="margin-top:12px">Interventi a minor costo che consentono la certificazione<textarea data-k="minor" placeholder="es. manutenzione straordinaria del quadro con schemi unifilari aggiornati e dichiarazione dell\'impresa, invece della sostituzione">' + esc(v.minor) + '</textarea></label>';
  },
  dich() {
    const v = V();
    return head('8. Dichiarazione del referente della filiale', 'Il referente conferma che tutti i servizi funzionano di nuovo: è la tutela contro segnalazioni successive di disservizi.') +
      '<label style="display:flex;gap:12px;align-items:center;min-height:52px;margin-top:10px"><input type="checkbox" data-k="dich.ok" style="width:24px;height:24px;min-height:0"' + (v.dich.ok ? ' checked' : '') + '> <span>Confermo che al termine delle prove tutti i servizi sono stati ripristinati e funzionano regolarmente, salvo le anomalie indicate.</span></label>' +
      '<div class="grid" style="margin-top:8px"><label class="f">Nominativo del referente' + inp('dich.nome', 'Nome e cognome') + '</label><label class="f">Ora della conferma' + inp('dich.ora', '', 'time') + '</label></div>';
  },
  out() {
    const [s, t] = stato();
    const miss = STEPS.slice(0, -1).map((x, i) => stepDone(i) ? null : x[1]).filter(Boolean);
    return '<div class="noprint">' + head('9. Verbale', 'Generato dai dati inseriti. Scaricalo in Word per firmarlo o allegarlo, oppure stampalo in PDF.') +
      (miss.length ? '<p class="esito" data-s="G" style="margin-top:12px">Da completare: ' + esc(miss.join(', ')) + '.</p>' : '') +
      '<div class="acts"><button class="btn pri" data-a="word">Scarica Word (formato eFM)</button><button class="btn" data-a="print">Stampa / PDF</button><button class="btn" data-a="exp1">Esporta (JSON)</button><span class="msg" id="msg"></span></div></div>' +
      '<div class="paper" style="margin-top:14px">' + verbale(true) + '</div>';
  }
};

/* ---------- Verbale ---------- */
const COL = { R: '#c62828', G: '#c98a00', V: '#2e7d32', NV: '#777' };
function verbale(full) {
  const v = V(), S = v.sito, [s, t] = stato();
  const TB = 'style="border-collapse:collapse;width:100%;margin:4px 0"', D = 'style="border:1px solid #bfbfbf;padding:5px 7px;text-align:left;vertical-align:top;font-size:12px"', H = 'style="border:1px solid #bfbfbf;padding:5px 7px;text-align:left;background:#3C3C3B;color:#fff;font-size:12px"';
  const tr = (c, th) => '<tr>' + c.map(x => th ? '<th ' + H + '>' + x + '</th>' : '<td ' + D + '>' + x + '</td>').join('') + '</tr>';
  const sec = (n, x) => '<h2 style="font:bold 15px Arial;color:#E07B00;margin:18px 0 6px">' + n + '. ' + x + '</h2>';
  let n = 0, h = '';
  h += '<table style="width:100%;border-collapse:collapse"><tr><td style="vertical-align:middle"><h1 style="font:bold 20px Arial;color:#3C3C3B;margin:0;padding-bottom:6px;border-bottom:3px solid #E07B00">Verbale di esecuzione prove funzionali e di ripristino dei servizi</h1><div style="font:12px Arial;color:#555">Fase 6 · prove strumentali e verifica con la filiale</div></td><td style="text-align:right;width:80px"><img src="pf-assets/pf-logo-efm.png" alt="eFM" style="height:56px"></td></tr></table>';
  h += sec(++n, 'Dati generali') + '<table ' + TB + '>' +
    tr(['Sito', '<b>' + esc((S.cod || '') + ' – ' + (S.comune || '') + (S.prov ? ' (' + S.prov + ')' : '') + (S.nome && S.nome.toLowerCase() !== String(S.comune || '').toLowerCase() ? ' · ' + S.nome : '')) + '</b>']) +
    tr(['Indirizzo', esc(S.indirizzo || '')]) + tr(['Proprietà', 'T.O. S.r.l.']) + tr(['Conduttore', esc((v.pres.brt || {}).soc || 'BRT S.p.A.')]) +
    tr(['Studio incaricato', esc(S.studio || (v.pres.tec || {}).soc || '')]) +
    tr(['Data e fascia oraria', esc(dIT(v.data) + ' · dalle ' + (v.dalle || '……') + ' alle ' + (v.alle || '……')) + (v.durata ? ' · interruzione massima stimata ' + esc(v.durata) + ' min' : '')]) +
    (v.rif ? tr(['Riferimenti documentali', esc(v.rif)]) : '') + '</table>';
  h += '<p style="margin:10px 0;padding:8px 10px;border-left:6px solid ' + COL[s] + ';background:#f3f5f7;font:12px Arial"><b>Esito: ' + esc(t) + '.</b></p>';
  h += sec(++n, 'Presenti') + '<table ' + TB + '>' + tr(['Ruolo', 'Società', 'Nominativo', 'Firma'], 1) + PRES.map(([k, l, d]) => tr([esc(l), esc((v.pres[k] || {}).soc || d), esc((v.pres[k] || {}).nome || ''), '&nbsp;'])).join('') + '</table>';
  h += sec(++n, 'Comunicazione preventiva al conduttore') + '<table ' + TB + '>' + tr(['Voce', 'Esito', 'Note'], 1) + COM.map(([k, l]) => tr([esc(l), esc((v.com[k] || {}).v || '–'), esc((v.com[k] || {}).n || '')])).join('') + '</table>';
  const pr = allProve().filter(([k]) => v.prove[k] && (v.prove[k].e || v.prove[k].val || v.prove[k].q));
  h += sec(++n, 'Prove eseguite') + (pr.length ? '<table ' + TB + '>' + tr(['Prova', 'Quadro / impianto', 'Riferimento', 'Valore misurato', 'Esito', 'Interruzione'], 1) +
    pr.map(([k, l, rf]) => { const p = v.prove[k]; return tr([esc(l), esc(p.q), esc(rf), esc(p.val), '<b style="color:' + (p.e === 'NC' ? COL.R : p.e === 'OK' ? COL.V : '#555') + '">' + esc(p.e || '') + '</b>', esc(p.int)]); }).join('') + '</table>' : '<p style="font:12px Arial">Nessuna prova registrata.</p>') +
    '<p style="font:11px Arial;color:#555">I riferimenti normativi sono indicativi e vanno confermati dal tecnico incaricato. Ai valori misurati si allegano i rapporti degli strumenti.</p>';
  h += sec(++n, 'Ripristino dei servizi e verifica con la filiale') + '<table ' + TB + '>' + tr(['Servizio', 'Ripristinato alle', 'Verificato dalla filiale', 'Note'], 1) +
    SERV.map(([k, l]) => { const x = v.serv[k] || {}; return tr([esc(l), esc(x.ora || ''), x.v === 'No' ? '<b style="color:' + COL.R + '">No</b>' : esc(x.v || '–'), esc(x.n || '')]); }).join('') + '</table>';
  const an = v.anom.filter(a => a && a.d);
  h += sec(++n, 'Anomalie riscontrate e azioni immediate') + (an.length ? '<table ' + TB + '>' + tr(['N.', 'Anomalia', 'Impianto / quadro', 'Azione immediata', 'Responsabile'], 1) + an.map((a, i) => tr([i + 1, esc(a.d), esc(a.q), esc(a.a), esc(a.r)])).join('') + '</table>' : '<p style="font:12px Arial">Nessuna anomalia riscontrata.</p>');
  h += sec(++n, 'Esito per il CME e la progettazione') + '<table ' + TB + '>' + tr(['Impianto', 'Esito sintetico', 'Indicazione per il CME'], 1) + IMP.map(([k, l]) => tr([esc(l), esc((v.cme[k] || {}).v || '–'), esc((v.cme[k] || {}).n || '')])).join('') + '</table>' +
    (v.minor ? '<p style="font:12px Arial"><b>Interventi a minor costo che consentono la certificazione:</b> ' + esc(v.minor) + '</p>' : '');
  h += sec(++n, 'Dichiarazione del referente della filiale') + '<p style="font:12px Arial">' + (v.dich.ok ?
    'Il sottoscritto <b>' + esc(v.dich.nome || '………………') + '</b>, referente della filiale, dichiara che al termine delle prove <b>tutti i servizi elencati al punto 5 sono stati ripristinati e funzionano regolarmente</b>, salvo quanto indicato al punto 6.' :
    '<i>Conferma del ripristino da parte della filiale non ancora resa.</i>') + '</p>';
  if (full) h += '<p style="font:12px Arial;margin-top:22px">Data ' + esc(dIT(v.data)) + ' &nbsp;&nbsp; Ora ' + esc(v.dich.ora || '……') + '</p>' +
    '<table ' + TB + '>' + tr(['Tecnico incaricato', 'Impresa esecutrice', 'Referente filiale'], 1) + tr(['<br><br><br>', '', '']) + '</table>' +
    '<p style="font:11px Arial;color:#555;margin-top:10px">Allegati: rapporti delle prove strumentali · documentazione fotografica · schemi unifilari aggiornati, se disponibili · copia dell\'avviso alla filiale.</p>';
  return h;
}

/* ---------- Download ---------- */
function scarica(nome, testo, tipo) {
  const b = new Blob([testo], { type: tipo }); const a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = nome; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}
const nomeFile = () => { const S = V().sito; return ('Verbale prove funzionali ' + (S.cod || '') + ' ' + (S.comune || '') + ' ' + (V().data || '')).replace(/[^\w\sàèéìòù.-]/gi, '').replace(/\s+/g, ' ').trim(); };
function word() {
  const html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>Verbale</title>' +
    '<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->' +
    '<style>@page{size:21cm 29.7cm;margin:2cm 1.8cm}body{font-family:Arial;font-size:11pt}</style></head><body>' + verbale(true) + '</body></html>';
  scarica(nomeFile() + '.doc', '\ufeff' + html, 'application/msword');
  const m = $('#msg'); if (m) m.textContent = 'Word scaricato: apri il file e salvalo come .docx se serve.';
}

/* ---------- Word in formato eFM (modello pf-verbale-modello.docx) ---------- */
const X = s => String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[m]));
const run = (t, o) => { o = o || {}; return '<w:r><w:rPr>' + (o.b ? '<w:b/><w:bCs/>' : '') + (o.i ? '<w:i/><w:iCs/>' : '') + (o.c ? '<w:color w:val="' + o.c + '"/>' : '') + '<w:sz w:val="' + (o.sz || 20) + '"/><w:szCs w:val="' + (o.sz || 20) + '"/></w:rPr><w:t xml:space="preserve">' + X(t) + '</w:t></w:r>'; };
const para = (runs, o) => { o = o || {}; return '<w:p><w:pPr>' + (o.keep ? '<w:keepNext/>' : '') + '<w:spacing w:before="' + (o.before || 0) + '" w:after="' + (o.after == null ? 100 : o.after) + '"/>' + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '') + '</w:pPr>' + (Array.isArray(runs) ? runs.join('') : run(runs, o)) + '</w:p>'; };
const H1 = t => '<w:p><w:pPr><w:pStyle w:val="Titolo1"/><w:pageBreakBefore/><w:spacing w:before="0" w:after="100"/></w:pPr><w:r><w:t xml:space="preserve">' + X(t) + '</w:t></w:r></w:p>';
const H2 = t => '<w:p><w:pPr><w:pStyle w:val="Titolo2"/><w:keepNext/><w:spacing w:before="200" w:after="100"/></w:pPr><w:r><w:t xml:space="preserve">' + X(t) + '</w:t></w:r></w:p>';
const BRD = c => '<w:tcBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="' + c + '"/><w:left w:val="single" w:sz="4" w:space="0" w:color="' + c + '"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="' + c + '"/><w:right w:val="single" w:sz="4" w:space="0" w:color="' + c + '"/></w:tcBorders>';
const MAR = '<w:tcMar><w:top w:w="40" w:type="dxa"/><w:left w:w="70" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tcMar>';
function cell(w, content, o) {
  o = o || {};
  const runs = (Array.isArray(content) ? content : [content]).map(x => typeof x === 'string' ? run(x, { sz: 16, b: o.head || o.b, c: o.head ? 'FFFFFF' : o.c }) : run(x.t, Object.assign({ sz: 16 }, x))).join('');
  return '<w:tc><w:tcPr><w:tcW w:w="' + w + '" w:type="dxa"/>' + BRD('BFBFBF') + (o.head ? '<w:shd w:val="clear" w:color="auto" w:fill="3C3C3B"/>' : o.fill ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fill + '"/>' : '') + MAR + '<w:vAlign w:val="' + (o.head ? 'center' : 'top') + '"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0"/></w:pPr>' + runs + '</w:p></w:tc>';
}
function table(widths, head, rows, o) {
  o = o || {};
  const tot = widths.reduce((a, b) => a + b, 0);
  let x = '<w:tbl><w:tblPr><w:tblW w:w="' + tot + '" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblLook w:val="04A0"/></w:tblPr><w:tblGrid>' + widths.map(w => '<w:gridCol w:w="' + w + '"/>').join('') + '</w:tblGrid>';
  if (head) x += '<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>' + head.map((h, i) => cell(widths[i], h, { head: 1 })).join('') + '</w:tr>';
  rows.forEach(r => { x += '<w:tr><w:trPr><w:cantSplit/>' + (o.tall ? '<w:trHeight w:val="900"/>' : '') + '</w:trPr>' + r.map((c, i) => cell(widths[i], c, { b: o.firstBold && i === 0, fill: o.firstFill && i === 0 ? 'F2F2F2' : '' })).join('') + '</w:tr>'; });
  return x + '</w:tbl>' + para('', { after: 60 });
}
const WCOL = { R: 'C62828', G: 'C98A00', V: '2E7D32', NV: '7F7F7F' };
function esitoBox(s, t) {
  return '<w:tbl><w:tblPr><w:tblW w:w="10200" w:type="dxa"/><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="10200"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="10200" w:type="dxa"/><w:tcBorders><w:top w:val="nil"/><w:left w:val="single" w:sz="36" w:space="0" w:color="' + WCOL[s] + '"/><w:bottom w:val="nil"/><w:right w:val="nil"/></w:tcBorders><w:shd w:val="clear" w:color="auto" w:fill="F3F5F7"/><w:tcMar><w:top w:w="100" w:type="dxa"/><w:left w:w="160" w:type="dxa"/><w:bottom w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tcMar></w:tcPr>' +
    para([run('Esito: ', { b: 1, sz: 22, c: WCOL[s] }), run(t, { b: 1, sz: 22 })], { after: 0 }) + '</w:tc></w:tr></w:tbl>' + para('', { after: 60 });
}
function corpoDocx() {
  const v = V(), S = v.sito, [s, t] = stato();
  const e = (x) => x == null || x === '' ? '–' : x;
  let n = 0, b = '';
  b += H1('Verbale prove funzionali');
  b += esitoBox(s, t);
  b += H2(++n + '. Dati generali') + table([3200, 7000], ['Voce', 'Dato'], [
    ['Sito', (S.cod || '') + ' – ' + (S.comune || '') + (S.prov ? ' (' + S.prov + ')' : '') + (S.nome && S.nome.toLowerCase() !== String(S.comune || '').toLowerCase() ? ' · ' + S.nome : '')],
    ['Indirizzo', e(S.indirizzo)], ['Proprietà', 'T.O. S.r.l.'], ['Conduttore', e((v.pres.brt || {}).soc || 'BRT S.p.A.')],
    ['Studio incaricato', e(S.studio || (v.pres.tec || {}).soc)],
    ['Data e fascia oraria', dIT(v.data) + ' · dalle ' + (v.dalle || '……') + ' alle ' + (v.alle || '……') + (v.durata ? ' · interruzione massima stimata ' + v.durata + ' min' : '')]
  ].concat(v.rif ? [['Riferimenti documentali', v.rif]] : []), { firstFill: 1 });
  b += H2(++n + '. Presenti') + table([3000, 2700, 2500, 2000], ['Ruolo', 'Società', 'Nominativo', 'Firma'], PRES.map(([k, l, d]) => [l, e((v.pres[k] || {}).soc || d), e((v.pres[k] || {}).nome), '']), { tall: 0 });
  b += H2(++n + '. Comunicazione preventiva al conduttore') + table([4600, 1400, 4200], ['Voce', 'Esito', 'Note'], COM.map(([k, l]) => [l, e((v.com[k] || {}).v), e((v.com[k] || {}).n)]));
  const pr = allProve().filter(([k]) => v.prove[k] && (v.prove[k].e || v.prove[k].val || v.prove[k].q));
  b += H2(++n + '. Prove eseguite') + (pr.length ? table([2900, 1500, 1600, 1500, 1100, 1600], ['Prova', 'Quadro / impianto', 'Riferimento', 'Valore misurato', 'Esito', 'Interruzione'],
    pr.map(([k, l, rf]) => { const p = v.prove[k]; return [l, e(p.q), e(rf), e(p.val), [{ t: p.e || '–', b: 1, c: p.e === 'NC' ? WCOL.R : p.e === 'OK' ? WCOL.V : '595959' }], e(p.int)]; })) : para('Nessuna prova registrata.')) +
    para([run('I riferimenti normativi sono indicativi e vanno confermati dal tecnico incaricato. Ai valori misurati si allegano i rapporti degli strumenti.', { sz: 16, i: 1, c: '595959' })]);
  b += H2(++n + '. Ripristino dei servizi e verifica con la filiale') + table([3600, 1700, 1900, 3000], ['Servizio', 'Ripristinato alle', 'Verificato dalla filiale', 'Note'],
    SERV.map(([k, l]) => { const x = v.serv[k] || {}; return [l, e(x.ora), [{ t: x.v || '–', b: x.v === 'No', c: x.v === 'No' ? WCOL.R : '' }], e(x.n)]; }));
  const an = v.anom.filter(a => a && a.d);
  b += H2(++n + '. Anomalie riscontrate e azioni immediate') + (an.length ? table([500, 3200, 1900, 2900, 1700], ['N.', 'Anomalia', 'Impianto / quadro', 'Azione immediata', 'Responsabile'], an.map((a, i) => [String(i + 1), e(a.d), e(a.q), e(a.a), e(a.r)])) : para('Nessuna anomalia riscontrata.'));
  b += H2(++n + '. Esito per il CME e la progettazione') + table([2600, 2600, 5000], ['Impianto', 'Esito sintetico', 'Indicazione per il CME'], IMP.map(([k, l]) => [l, e((v.cme[k] || {}).v), e((v.cme[k] || {}).n)]));
  if (v.minor) b += para([run('Interventi a minor costo che consentono la certificazione: ', { b: 1 }), run(v.minor)], { jc: 'both' });
  b += H2(++n + '. Dichiarazione del referente della filiale') + (v.dich.ok ?
    para([run('Il sottoscritto '), run(v.dich.nome || '………………', { b: 1 }), run(', referente della filiale, dichiara che al termine delle prove '), run('tutti i servizi elencati al punto 5 sono stati ripristinati e funzionano regolarmente', { b: 1 }), run(', salvo quanto indicato al punto 6.')], { jc: 'both' }) :
    para([run('Conferma del ripristino da parte della filiale non ancora resa.', { i: 1 })]));
  b += para([run('Data ' + dIT(v.data) + '      Ora ' + (v.dich.ora || '……'))], { before: 200 });
  b += table([3400, 3400, 3400], ['Tecnico incaricato', 'Impresa esecutrice', 'Referente filiale'], [['', '', '']], { tall: 1 });
  b += H2('Allegati') + ['Rapporti delle prove strumentali (stampe o file degli strumenti)', 'Documentazione fotografica dei quadri e delle prove', 'Schemi unifilari aggiornati, se disponibili', 'Copia dell\'avviso inviato alla filiale'].map(x => '<w:p><w:pPr><w:pStyle w:val="Paragrafoelenco"/><w:numPr><w:ilvl w:val="0"/><w:numId w:val="3"/></w:numPr><w:spacing w:before="0" w:after="60"/></w:pPr>' + run(x) + '</w:p>').join('');
  return b;
}
let ZIPP = null;
function loadJSZip() {
  if (window.JSZip) return Promise.resolve(window.JSZip);
  return ZIPP || (ZIPP = new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; sc.onload = () => ok(window.JSZip); sc.onerror = ko; document.head.appendChild(sc); }));
}
async function wordDocx() {
  const m = $('#msg'); if (m) m.textContent = 'Preparo il Word…';
  try {
    const JSZip = await loadJSZip();
    const r = await fetch('pf-assets/pf-verbale-modello.docx'); if (!r.ok) throw new Error('modello');
    const zip = await JSZip.loadAsync(await r.arrayBuffer());
    const v = V(), S = v.sito, [s, t] = stato();
    const oggi = new Date().toLocaleDateString('it-IT');
    let doc = await zip.file('word/document.xml').async('string');
    doc = doc.replace('{{SITO}}', X('Sito ' + (S.cod || '') + ' – ' + (S.comune || '') + (S.nome && S.nome.toLowerCase() !== String(S.comune || '').toLowerCase() ? ' · ' + S.nome : '')))
      .replace('{{SOTTO}}', X('Prove strumentali e funzionali sugli impianti, con verifica del ripristino dei servizi del conduttore'))
      .replace('{{DATE}}', X(dIT(v.data) + ' · ' + oggi))
      .replace('{{STATO}}', X(s === 'V' ? 'DEFINITIVO' : 'DA COMPLETARE – ' + t))
      .replace('{{CORPO}}', corpoDocx());
    zip.file('word/document.xml', doc);
    let hd = await zip.file('word/header2.xml').async('string');
    hd = hd.replace('{{HSITO}}', X('Sito ' + (S.cod || ''))).replace('{{HSUB}}', X(S.comune || '')).replace('{{HREV}}', X('Rev. 00 ' + (s === 'V' ? '' : 'BOZZA')).trim());
    zip.file('word/header2.xml', hd);
    const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nomeFile() + '.docx'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    if (m) m.textContent = 'Word scaricato in formato eFM.';
  } catch (err) {
    word();
    if (m) m.textContent = 'Modello eFM non raggiungibile (pagina aperta dal computer?): scaricato il Word semplice.';
  }
}
function importa(e) {
  const f = e.target.files[0]; if (!f) return;
  f.text().then(t => {
    const o = JSON.parse(t); const arr = Array.isArray(o) ? o : (o.id ? [o] : Object.values(o));
    arr.forEach(v => { if (v && v.id) DB[v.id] = Object.assign(blank(), v); }); persist(); home();
    $('#msg').textContent = 'Importati ' + arr.length + ' verbali.';
  }).catch(() => { $('#msg').textContent = 'File non valido.'; });
}

/* ---------- Navigazione ---------- */
function nav(on) {
  let n = $('#nav'); if (!n) { n = document.createElement('div'); n.id = 'nav'; n.className = 'nav noprint'; document.body.appendChild(n); }
  if (!on) { n.innerHTML = '<span class="where">Verbali prove funzionali</span>'; return; }
  n.innerHTML = '<button class="btn" data-a="back">' + (step ? '‹ Indietro' : '‹ Elenco') + '</button><span class="where">Passo ' + (step + 1) + ' di ' + STEPS.length + ' · ' + esc(STEPS[step][1]) + '</span>' +
    (step < STEPS.length - 1 ? '<button class="btn pri" data-a="next">Avanti ›</button>' : '<button class="btn pri" data-a="home">Fine</button>');
}
function bind() {
  document.querySelectorAll('#app [data-k]').forEach(el => {
    el.addEventListener('change', () => {
      set(el.dataset.k, el.type === 'checkbox' ? el.checked : el.value);
      if (el.dataset.k === 'dich.ok' && el.checked && !get('dich.ora')) { set('dich.ora', new Date().toTimeString().slice(0, 5)); render(); }
      refreshSteps();
    });
  });
  const q = $('#q');
  if (q) q.addEventListener('change', () => {
    const c = q.value.split(/\s|–/)[0].trim(); const s = SITI.find(x => x.cod === c);
    if (!s) return; const v = V(); v.sito = Object.assign({}, s);
    if (!(v.pres.tec || {}).soc && s.studio) set('pres.tec.soc', s.studio);
    if (!(v.pres.brt || {}).soc || /^BRT S\.p\.A\.$/.test((v.pres.brt || {}).soc)) set('pres.brt.soc', 'BRT S.p.A. – filiale di ' + (s.nome || s.comune));
    persist(); render();
  });
}
function refreshSteps() { document.querySelectorAll('.steps [data-step]').forEach(b => b.classList.toggle('done', stepDone(+b.dataset.step))); }

document.addEventListener('click', e => {
  const t = e.target.closest('button,[data-open],tr[data-open]'); if (!t) return;
  if (t.dataset.del) { e.stopPropagation(); if (window.confirm('Eliminare questo verbale dal browser?')) { delete DB[t.dataset.del]; persist(); home(); } return; }
  if (t.dataset.open) return open(t.dataset.open, 0);
  if (t.dataset.step) { step = +t.dataset.step; return render(); }
  if (t.dataset.seg) { const k = t.dataset.seg; set(k, get(k) === t.dataset.v ? '' : t.dataset.v); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  if (t.dataset.dela) { V().anom.splice(+t.dataset.dela, 1); persist(); return render(); }
  const a = t.dataset.a; if (!a) return;
  if (a === 'new') { const v = blank(); DB[v.id] = v; persist(); return open(v.id, 0); }
  if (a === 'next') { step = Math.min(step + 1, STEPS.length - 1); return render(); }
  if (a === 'back') { if (step) { step--; return render(); } return home(); }
  if (a === 'home') return home();
  if (a === 'addp') { V().extra.push({ l: '' }); persist(); return render(); }
  if (a === 'adda') { V().anom.push({}); persist(); return render(); }
  if (a === 'allok') { const now = new Date().toTimeString().slice(0, 5); SERV.forEach(([k]) => { const x = V().serv[k] = V().serv[k] || {}; if (!x.v) x.v = 'Sì'; if (x.v === 'Sì' && !x.ora) x.ora = now; }); persist(); return render(); }
  if (a === 'word') return wordDocx();
  if (a === 'print') return window.print();
  if (a === 'exp1') return scarica(nomeFile() + '.json', JSON.stringify(V(), null, 1), 'application/json');
  if (a === 'exp') return scarica('verbali-prove-funzionali.json', JSON.stringify(DB, null, 1), 'application/json');
});

home();
})();
