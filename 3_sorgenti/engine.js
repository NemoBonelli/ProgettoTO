// Motore regole: dalle risposte della checklist al semaforo per ambito, criticità, costi e sintesi.
function evaluate(R, s, opt) {
  opt = opt || {};
  const RANK = { V: 1, G: 2, R: 3 };
  const W = R.when || ['Immediato', 'Breve', 'Medio', 'Lungo'];
  const ans = s.ans || {}, gate = s.gate || {}, note = s.note || {}, ovr = s.ovr || {};
  const crit = [], indag = [];
  const amb = R.ambiti.map(a => {
    const g = R.gate.opts.find(x => x.k === gate[a.id]) || R.gate.opts[0];
    const parts = [];
    let sev = 0, nv = false, answered = 0, gCount = 0;
    const take = (o, q) => {
      if (o.s && RANK[o.s]) { sev = Math.max(sev, RANK[o.s]); if (o.s === 'G') gCount++; }
      if (o.s === 'NV') nv = true;
      if (o.t && (!opt.onlyIssues || (o.s && o.s !== 'V'))) parts.push(o.t);
      if (o.c) {
        const k = q ? q.id : a.id + '-gate';
        const v = Object.assign({}, o.c, ovr[k] || {});
        const LST = opt.lst || {};
        const qo = (ovr[k] && ovr[k].qty) || {};
        const comp = (v.v || []).map(([ik, q0], j) => { const it = LST[ik] || { k: ik, desc: ik, um: '', pu: null, cat: 'L' }; const qty = qo[j] !== undefined ? Number(qo[j]) || 0 : q0; const pu = it.pu === '' || it.pu === null || it.pu === undefined ? null : Number(it.pu); return { k: ik, desc: it.desc, um: it.um, cat: it.cat, fonte: it.fonte, dei: it.dei || '', qty, pu, imp: pu !== null && qty ? qty * pu : null }; });
        const corpo = Number(ovr[k] && ovr[k].b) || 0;
        const bL = comp.filter(x => x.cat === 'L').reduce((s, x) => s + (x.imp || 0), 0), bP = comp.filter(x => x.cat === 'P').reduce((s, x) => s + (x.imp || 0), 0);
        const pend = comp.some(x => x.imp === null);
        const ap = comp.some(x => x.fonte === 'Allegato Prezzi Fase 6' && x.pu === null);
        const cc = { key: k, ok: o.k, amb: a.name, ambId: a.id, el: v.el, d: o.t, q: v.q, i: v.i, w: v.w, sev: o.s, p: v.p, comp, corpo: !!corpo, bL: corpo ? 0 : bL, bP: corpo ? 0 : bP, b: corpo || bL + bP, pend: !corpo && pend, ap: !corpo && ap, n: v.n };
        cc.f6 = f6(cc); crit.push(cc);
        if (v.n) indag.push(v.el + ': ' + v.n.charAt(0).toLowerCase() + v.n.slice(1));
      }
    };
    if (g.k === 'nv') {
      if (g.t) parts.push(g.t);
      indag.push(a.name + ': non ispezionato – escalation a eFM per chiudere il perimetro');
      return { id: a.id, n: a.n, name: a.name, sev: 'NV', text: joinT(parts, note[a.id]), az: 'Completare la verifica (escalation a eFM)', answered: 0, total: a.qs.length };
    }
    if (g.t) parts.push(g.t);
    if (g.s || g.c) take(g, null);
    a.qs.forEach(q => {
      const o = q.opts.find(x => x.k === ans[q.id]);
      if (!o) return;
      answered++;
      take(o, q);
    });
    if (opt.escal && gCount >= (opt.escalN || 3) && sev < 3) sev = 3;
    if (sev === 1 && nv) { sev = 2; parts.push('Verifica non completa su alcuni elementi: documentazione da completare.'); }
    if (!sev && !nv && answered) sev = 1;
    let lab = sev ? ['', 'V', 'G', 'R'][sev] : (nv ? 'NV' : '');
    if (nv && answered && !sev) lab = 'NV';
    const az = crit.filter(c => c.ambId === a.id && (c.sev === 'R' || c.sev === 'G')).map(c => c.i).filter((x, i, l) => l.indexOf(x) === i);
    return { id: a.id, n: a.n, name: a.name, sev: lab, text: joinT(parts, note[a.id]), az: az.length ? az.join('; ') : (lab ? 'Nessuna azione' : ''), answered, total: a.qs.length };
  });
  crit.forEach((c, i) => { c.id = 'D' + String(i + 1).padStart(2, '0'); });
  // giudizio complessivo
  const redP = crit.some(c => c.sev === 'R' && c.p !== 'C');
  const anyR = amb.some(a => a.sev === 'R'), anyG = amb.some(a => a.sev === 'G');
  const done = amb.filter(a => a.sev && a.sev !== 'NV');
  let ov = '';
  if (redP) ov = 'R'; else if (anyR || anyG) ov = 'G'; else if (done.length) ov = 'V';
  // costi
  const costs = {};
  ['P', 'P/C', 'C'].forEach(p => { costs[p] = {}; W.forEach(w => { costs[p][w] = 0; }); });
  crit.forEach(c => { if (costs[c.p] && costs[c.p][c.w] !== undefined) costs[c.p][c.w] += c.b; });
  const cat = { L: 0, P: 0, corpo: 0 }; crit.filter(c => c.p !== 'C' && c.sev !== 'B').forEach(c => { cat.L += c.bL; cat.P += c.bP; if (c.corpo) cat.corpo += c.b; });
  const uniq = [...new Set(indag)];
  return { amb, crit, cat, overall: { sev: ov, label: ov ? R.overall[ov] : 'Checklist da compilare' }, costs, indagini: uniq, exec: execText(amb, crit, ov, costs, R) };
}
function f6(c) {
  if (c.sev === 'B') return 'Competenza conduttore';
  if (c.w === 'Enquiry') return 'Indagine / approfondimento';
  if (c.ap || /Di\.Ri/.test(c.i)) return 'Di.Ri. (Allegato Prezzi Fase 6)';
  if (/VVF/.test(c.i)) return 'Cert./Dich. Imp. VVF';
  if (/Direttiva Macchine/.test(c.i)) return 'Direttiva Macchine 2006/42/CE';
  return 'Lavori / progettazione (CME DEI)';
}
function budTxt(c) { if (!c.b) return c.ap ? 'Allegato Prezzi Fase 6' : 'da quantificare'; return rng(c.b) + (c.pend ? ' + voci da quantificare' : ''); }
function dmAct(r) {
  const t = (r.tipo || '').toLowerCase(), ok = r.dico === 'Si' && r.all === 'Completi';
  if (r.brt) return 'Competenza conduttore (BRT)';
  if (ok) return 'Nessuna azione';
  if (/idranti|sprinkler|rivelazione|evacuatori|spegnimento/.test(t)) return 'Redazione Cert. Imp. (VVF)';
  if (/pedane|cancell|portoni|sbarre/.test(t)) return 'Fascicolo tecnico e dichiarazioni CE (Direttiva Macchine 2006/42/CE)';
  if (r.all === 'Da verificare') return 'Verifica degli allegati';
  const y = Number(r.anno);
  if (!y) return 'Da verificare anno di realizzazione';
  if (y < 2008) return 'Redazione Di.Ri. alla normativa in essere nell\'anno di installazione';
  if (r.dico === 'Si') return 'Integrazione allegati da parte dell\'installatore';
  return 'Verifica e adeguamento da ditta abilitata con relativa Di.Co.';
}
function dmEra(r) { const y = Number(r.anno); return !y ? '-' : y < 2008 ? 'Ante' : y === 2008 ? 'Da verificare' : 'Post'; }
function joinT(parts, n) {
  const t = parts.filter(Boolean).join(' ');
  return n && n.trim() ? (t ? t + ' ' : '') + n.trim() : t;
}
function execText(amb, crit, ov, costs, R) {
  if (!ov) return '';
  const names = s => amb.filter(a => a.sev === s).map(a => a.name.toLowerCase());
  const out = [];
  const r = names('R'), g = names('G'), nv = names('NV'), v = names('V');
  if (r.length) out.push('Ambiti in rosso: ' + r.join(', ') + '.');
  if (g.length) out.push('Ambiti in giallo: ' + g.join(', ') + '.');
  if (v.length) out.push('Ambiti in verde: ' + v.join(', ') + '.');
  if (nv.length) out.push('Non valutati (giudizio sospeso): ' + nv.join(', ') + '.');
  const rc = crit.filter(c => c.sev === 'R');
  const rP = rc.filter(c => c.p !== 'C'), rC = rc.filter(c => c.p === 'C');
  if (rP.length) out.push('Criticità rosse a carico della Proprietà: ' + rP.map(c => c.el.toLowerCase()).filter((x, i, a) => a.indexOf(x) === i).join(', ') + '.');
  if (rC.length) out.push('Criticità rosse di gestione del conduttore, da risolvere subito: ' + rC.map(c => c.el.toLowerCase()).filter((x, i, a) => a.indexOf(x) === i).join(', ') + '.');
  const brt = crit.filter(c => c.sev === 'B');
  if (brt.length) out.push('Elementi di competenza del conduttore (BRT), fuori semaforo: ' + brt.map(c => c.el.toLowerCase()).filter((x, i, a) => a.indexOf(x) === i).join(', ') + '.');
  const totP = Object.values(costs.P).reduce((a, b) => a + b, 0) + Object.values(costs['P/C']).reduce((a, b) => a + b, 0);
  if (totP) out.push('Stima indicativa a carico Proprietà (incluse voci da ripartire): € ' + rng(totP) + ' (range ±30%, IVA esclusa).');
  return out.join(' ');
}
if (typeof module !== 'undefined') module.exports = { evaluate, dmAct, budTxt };
function rng(b) { if (!b) return ''; const f = x => (Math.round(x / 100) * 100).toLocaleString('it-IT', { useGrouping: 'always' }); return f(b * 0.7) + ' – ' + f(b * 1.3); }
if (typeof module !== 'undefined') module.exports.rng = rng;
// ---------- Fase 6A: selezione, parcella preliminare (Allegato 1 rev.2 + Contratto Quadro) ----------
const F6DEF = { spese: 25, cme: 0, cmeData: '', quadri: 15, chius: 1, mac: 1, camp: 6, kw: 'b3', cse: false, pmo: [2500, 3500, 4000],
  Q: { 'QbIII.01 Relazioni, elaborati grafici e calcoli esecutivi': 0.15, 'QbIII.02 Particolari costruttivi': 0.05, 'QbIII.03 CME, quadro economico, elenco prezzi': 0.03, 'QbIII.04 Schema di contratto e capitolato': 0.01, 'QbIII.05 Piano di manutenzione': 0.03, 'QbIII.07 PSC': 0.10, 'QcI.01 Direzione Lavori': 0.32, 'QcI.09 Contabilità': 0.045, 'QcI.11 Certificato di regolare esecuzione': 0.04, 'QcI.12 CSE': 0.25 },
  Qon: { 'QbIII.01 Relazioni, elaborati grafici e calcoli esecutivi': true, 'QbIII.03 CME, quadro economico, elenco prezzi': true, 'QcI.01 Direzione Lavori': true, 'QcI.09 Contabilità': true, 'QcI.11 Certificato di regolare esecuzione': true, 'QbIII.07 PSC': true, 'QcI.12 CSE': true },
  G: { EL: ['IA.03', 1.15], IS: ['IA.03', 1.15], SP: ['IA.03', 1.15], ME: ['IA.02', 0.85], PI: ['IA.01', 0.75], ST: ['E.20', 0.95], AM: ['E.20', 0.95], CL: ['E.20', 0.95] } };
function f6Default(c) { return (c.sev === 'R' || c.sev === 'G') ? 'att' : 'rinv'; }
function supN(a) { const n = Number(String(a.sup || '').replace(/\./g, '').replace(',', '.')); return isNaN(n) ? 0 : n; }
function dmFee(V, G, Q, sp) { if (!V) return 0; const P = 0.03 + 10 / Math.pow(V, 0.4); const CP = V * G * Q * P; return CP * (1 + (sp === undefined ? 25 : Number(sp)) / 100); }
function parcella(r, S) {
  const f = Object.assign({}, F6DEF, (S.f6 || {}).par || {}); f.Qon = Object.assign({}, F6DEF.Qon, ((S.f6 || {}).par || {}).Qon || {}); const dec = (S.f6 || {}).dec || {}, ovl = (S.f6 || {}).lines || {};
  const sup = supN(S.ana || {}), band = (a, b, c, d) => sup <= a[0] ? a[1] : sup <= b[0] ? b[1] : c;
  const eligible = r.crit.filter(c => c.p !== 'C' && c.sev !== 'B');
  const D = c => dec[c.key] || f6Default(c);
  const sel = eligible.filter(c => D(c) === 'att');
  const on = re => sel.filter(c => re.test(c.key + '.' + c.ok));
  const ids = L => L.map(c => c.id).join(', ');
  const lines = [], nv = [];
  const add = (k, desc, crit, amt, refs) => { if (!refs.length && k !== 'S' && k !== 'PMO') return; const o = ovl[k] || {}; lines.push({ k, desc: desc + (refs.length ? ' (' + ids(refs) + ')' : ''), crit, auto: Math.round(amt * 100) / 100, imp: o.imp !== undefined && o.imp !== '' ? Number(o.imp) : Math.round(amt * 100) / 100, off: !!o.off, refs: refs.map(c => c.id) }); };
  // valore opere (CME DEI) per categoria
  const lav = sel.filter(c => c.bL > 0 || (c.corpo && c.b > 0));
  const Vst = lav.reduce((s, c) => s + (c.corpo ? c.b : c.bL), 0);
  const cme = Number(f.cme) || 0, V = cme || Vst, scale = Vst ? V / Vst : 0;
  const byCat = {}; lav.forEach(c => { const g = f.G[c.ambId] || ['E.20', 0.95]; const k = g[0]; byCat[k] = byCat[k] || { G: g[1], V: 0 }; byCat[k].V += (c.corpo ? c.b : c.bL) * scale; });
  if (cme && !Vst) byCat['IA.03'] = { G: 1.15, V: cme };
  const Qsel = Object.entries(f.Q).filter(([k]) => f.Qon[k] && (f.cse || !/CSE|PSC/.test(k)));
  const Qs = Qsel.reduce((s, [, v]) => s + Number(v), 0);
  const A = Object.values(byCat).reduce((s, x) => s + dmFee(x.V, x.G, Qs, f.spese), 0);
  const qCodes = Qsel.map(([k]) => k.split(' ')[0]).join(', ');
  add('A', 'Progettazione esecutiva, CME, Direzione Lavori' + (f.cse ? ', PSC e CSE' : '') + ' per gli interventi a computo. Rilievo dei manufatti escluso se già remunerato con altro incarico', '§ 11 – parametrico DM 17.06.2016 (' + Object.entries(byCat).map(([k, x]) => k).join(' + ') + '; ' + qCodes + '; spese ' + f.spese + '%)', A, lav.length ? lav : (cme ? sel.slice(0, 1) : []));
  const diriEl = on(/^(EL1|EL3|EL5|EL8|SP1|SP2|SP6)\./).filter(c => c.ap || /Di\.Ri/.test(c.i));
  const diriElAmt = sup <= 10000 ? 8500 : sup <= 20000 ? 15000 : 25000, qInc = sup <= 10000 ? 15 : sup <= 20000 ? 25 : 35;
  add('DIRI', 'DIRI unica impianto elettrico ante 2008: rilievo, schemi as-built, rete di terra, prove CEI 64-8/6', '§ 6 – impianto elettrico ' + (sup <= 10000 ? '< 10.000 m²' : sup <= 20000 ? '10.001–20.000 m²' : '> 20.000 m²') + '; fino a ' + qInc + ' quadri' + (f.quadri > qInc ? ' + ' + (f.quadri - qInc) + ' quadri × € 350' : ' compresi'), diriElAmt + Math.max(0, f.quadri - qInc) * 350, diriEl);
  const diriMe = on(/^(ME1\.ass_ante|ME5\.ante|ME8\.ass)/);
  add('DIRIM', 'DIRI impianti termico, gas, idrico (' + diriMe.length + ' impianti)', '§ 6 – 60% dell\'importo della fascia per impianto', diriMe.length * diriElAmt * 0.6, diriMe);
  const rta = on(/^(EL1\.ass_post|EL8\.ass_post|EL1\.parz_post|EL2\.sost|ME1\.ass_post|ME5\.post|ME6\.ass|IS1\.ass)/);
  const rtaU = sup <= 2000 ? 1200 : sup <= 10000 ? 1800 : 2500;
  add('RTA', 'Relazione tecnica di adeguamento impianti post 27/03/2008 privi di DICO (' + rta.length + ' impianti)', '§ 6 – relazione tecnica di adeguamento ' + (sup <= 2000 ? 'fino a 2.000 m²' : sup <= 10000 ? '2.001–10.000 m²' : 'oltre 10.000 m²'), rta.length * rtaU, rta);
  add('ILL', 'Verifica illuminotecnica illuminazione di sicurezza con misure di illuminamento e autonomia', '§ 7 – verifica illuminotecnica ' + (sup <= 2000 ? '≤ 2.000 m²' : sup <= 10000 ? '2.001–10.000 m²' : '> 10.000 m²'), sup <= 2000 ? 700 : sup <= 10000 ? 1200 : 1800, on(/^(IS1\.ass|IS3|IS5)/));
  add('IDR', 'Prova di portata e pressione rete idranti: assistenza tecnica e rapporto', '§ 7 – prova portata e pressione rete idranti', 650, on(/^(PI3\.ass|PI4\.acq)/).slice(0, 1).length ? on(/^(PI3\.ass|PI4\.acq)/) : []);
  const cert = on(/^(PI3\.|PI5\.|PI6\.|PI9\.|PI13\.)/);
  add('CERT', 'Certificazioni CERT.IMP / CERT.REI (' + cert.length + ')', '§ 10 – certificazione con metodo tabellare/sperimentale, € 400 cad.', cert.length * 400, cert);
  const ch = on(/^SP5\./); add('CHI', 'Verifica di sicurezza chiusure motorizzate con misura delle forze di impatto (' + f.chius + ')', '§ 7 – € 350 prima chiusura, € 150 ulteriori', 350 + 150 * Math.max(0, f.chius - 1), ch);
  const mac = on(/^(SP4|SP7|SP8)\./); add('MAC', 'Verifica documentale e di sicurezza pedane idrauliche e macchine (' + f.mac + ')', '§ 7 – € 400 prima unità, € 150 ulteriori', 400 + 150 * Math.max(0, f.mac - 1), mac);
  add('FUL', 'Valutazione rischio fulminazione CEI EN 62305-2', '§ 7 – ' + (sup <= 2000 ? '≤ 2.000 m²' : sup <= 10000 ? '2.001–10.000 m²' : '> 10.000 m²'), sup <= 2000 ? 1200 : sup <= 10000 ? 1800 : 2400, on(/^EL4\.ass/));
  const terra = on(/^EL3\./);
  if (terra.length && diriEl.length) terra.forEach(c => nv.push([c.id, c.el, 'Compreso nella DIRI: non viene duplicato.'])); else add('TER', 'Misura strumentale impianto di terra', '§ 7 – misura impianto di terra', { b1: 500, b2: 700, b3: 950, b4: 1250 }[f.kw] || 950, terra);
  add('VVF', 'Accesso agli atti Comando VV.F. e nota di sintesi', '§ 4 – accesso agli atti VV.F.', 450, on(/^(PI1\.parz|PI2\.sost)/));
  add('EDI', 'Accesso agli atti Edilizia privata / SUAP', '§ 4 – accesso agli atti edilizia', 750, on(/^ST5\./));
  add('RIN', 'Rinnovo periodico di conformità antincendio', '§ 10 – rinnovo periodico (art. 5)', sup <= 3000 ? 900 : sup <= 12000 ? 1200 : 1600, on(/^PI1\.scad/));
  add('PEM', 'Piano di emergenza e planimetrie di esodo', '§ 10 – piano di emergenza', sup <= 1000 ? 900 : sup <= 6000 ? 1400 : 2000, on(/^(PI2\.min|CL2\.)/));
  const mca = on(/^AM1\./); add('MCA', 'Censimento MCA con valutazione dello stato di conservazione + ' + f.camp + ' campioni', '§ 8 – censimento MCA ' + (sup <= 2000 ? '≤ 2.000 m²' : sup <= 10000 ? '2.001–10.000 m²' : '> 10.000 m²') + ' + € 120/campione', (sup <= 2000 ? 900 : sup <= 10000 ? 1400 : 2000) + f.camp * 120, mca);
  add('COP', 'Ispezione copertura e involucro con report (incl. dispositivi di ancoraggio)', '§ 8 – ispezione copertura ' + (sup <= 2000 ? '≤ 2.000 m²' : sup <= 10000 ? '2.001–10.000 m²' : '> 10.000 m²'), sup <= 2000 ? 700 : sup <= 10000 ? 1100 : 1600, on(/^(ST3|ST4\.parz)/));
  add('INA', 'Pratica INAIL impianto di riscaldamento > 35 kW (Raccolta R)', '§ 6 – pratica INAIL', 1200, on(/^ME2\.ass/));
  add('STR', 'Analisi della documentazione strutturale', '§ 9 – analisi documentazione strutturale', 1400, on(/^ST2\./));
  add('ATX', 'Valutazione rischio ATEX', 'Fuori listino – a vacazione (§ 3), 2 gg professionista senior', 1500, on(/^PI12\./));
  const doc = sel.filter(c => /Richiesta|installatrice|conduttore|documentazione/i.test(c.n + ' ' + c.i) || c.comp.some(x => x.k === 'P_DICOINT'));
  add('DOC', 'Recupero documentale: DICO e progetti presso conduttore, installatori e manutentori', '§ 3 – ricerca e recupero documentale', 350, doc);
  // lettere come in parcella
  lines.forEach((l, i) => { l.rif = String.fromCharCode(65 + i); });
  const scomp = 0;
  const prest = lines.filter(l => !l.off).reduce((s, l) => s + l.imp, 0);
  const tot6A = V + prest;
  const pmoAmt = tot6A <= 10000 ? f.pmo[0] : tot6A <= 30000 ? f.pmo[1] : f.pmo[2];
  const pmo = { rif: String.fromCharCode(65 + lines.length), k: 'PMO', desc: 'PMO Fase 6A – presidio dell\'attuazione delle misure sul singolo immobile.', crit: '§ 2 – fascia valore complessivo misure ' + (tot6A <= 10000 ? 'fino a € 10.000' : tot6A <= 30000 ? 'tra € 10.000 e € 30.000' : 'oltre € 30.000'), imp: (ovl.PMO && ovl.PMO.imp !== undefined && ovl.PMO.imp !== '') ? Number(ovl.PMO.imp) : pmoAmt, auto: pmoAmt, off: !!(ovl.PMO && ovl.PMO.off) };
  const strat = { rif: '', k: 'S', desc: 'Strategia preliminare Fase 6A: presa in carico CA5A, documentazione integrativa e DCM, riesame criticità e attribuzioni P/C, aggiornamento stime, strategia di attenuazione.', crit: 'Compresa nel PMO Fase 6A – Contratto Quadro 20102.22 rev05, art. 4.1', imp: 0, auto: 0, off: false };
  f.strat = 0;
  const lineA = lines.find(l => l.k === 'A'), profDM = lineA && !lineA.off ? lineA.imp : 0;
  // non valorizzate
  r.crit.forEach(c => { if (c.p === 'C' || c.sev === 'B') nv.push([c.id, c.el, 'A carico del conduttore secondo la TDD; da confermare il riparto.']); else if (D(c) === 'rinv') nv.push([c.id, c.el, c.w === 'Enquiry' && /5B|VV\.F/.test(c.i) ? 'Rinviata alla Fase 6B dopo acquisizione e verifica degli atti VV.F.' : 'Rinviata su decisione T.O. (Approvazione 2).']); else if (D(c) === 'escl') nv.push([c.id, c.el, 'Esclusa su decisione T.O.']); else if (!lines.some(l => l.refs.includes(c.id))) nv.push([c.id, c.el, c.bL ? 'Solo opere: valorizzata nel CME.' : 'Nessuna prestazione professionale associata a listino: da quotare se necessaria.']); });
  const profTot = prest + (pmo.off ? 0 : pmo.imp);
  return { f, sup, V, Vst, cme: !!cme, byCat, Qs, qCodes, lines, scomp, pmo, strat, nv, profTot, profDM, profLst: profTot - profDM, totale: V + profTot, totConStrat: V + profTot, sel, eligible, D };
}
if (typeof module !== 'undefined') module.exports.parcella = parcella;
