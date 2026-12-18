const fs=require('fs');const D=__dirname+'/';
const R=JSON.parse(fs.readFileSync(D+'rules.json','utf8'));
const M={gennaio:1,febbraio:2,marzo:3,aprile:4,maggio:5,giugno:6,luglio:7,agosto:8,settembre:9,ottobre:10,novembre:11,dicembre:12};
const plan={};fs.readFileSync(D+'plan.tsv','utf8').trim().split('\n').forEach(l=>{const c=l.split('\t').map(x=>x.trim());let d='';const m=(c[1]||'').match(/(\d+)\s+(\w+)\s+(\d{4})/);if(m)d=m[3]+'-'+String(M[m[2]]).padStart(2,'0')+'-'+m[1].padStart(2,'0');plan[c[0]]={data:d,tecnico:c[2]||''};});
const sites=fs.readFileSync(D+'sites.tsv','utf8').trim().split('\n').map(l=>{const c=l.split('\t').map(x=>x.trim());const s={cod:c[0],nome:c[1],indirizzo:c[2],comune:c[3],prov:c[4],regione:c[5],lotto:c[6],sup:c[7],cluster:c[8]==='—'?'':c[8],prio:c[9]};s.conduttore='BRT S.p.A.';const p=plan[c[0]];if(p){if(p.data)s.data=p.data;if(p.tecnico)s.tecnico=p.tecnico;}return s;});
const miss=Object.keys(plan).filter(k=>!sites.find(s=>s.cod===k));console.error('sites',sites.length,'plan',Object.keys(plan).length,'plan senza sito',miss,'senza piano',sites.filter(s=>!plan[s.cod]).map(s=>s.cod));
const j=o=>JSON.stringify(o).replace(/</g,'\\u003c');
let h=fs.readFileSync(D+'index.src.html','utf8');
const eng=fs.readFileSync(D+'engine.js','utf8').replace(/if \(typeof module[^\n]*\n/g,'');
h=h.replace('/*LOGO*/','data:image/png;base64,'+fs.readFileSync(D+'logo.png').toString('base64'));h=h.replace('/*TPL*/',fs.readFileSync(D+'ca5a_template.docx').toString('base64'));h=h.replace('/*RULES*/',()=>j(R)).replace('/*SITES*/',()=>j(sites)).replace('/*ENGINE*/',()=>eng);
fs.writeFileSync(D+'index.html',h);
// ---- edizione completa e edizione studi ----
{
const full=fs.readFileSync(D+'index.html','utf8').replace("'/*EDITION*/'","'full'").replace('/*VAULT*/','[]');
fs.writeFileSync(D+'index.html',full);
let st=full.replace("const EDITION = 'full';","const EDITION = 'studio';");
const cut=(a,b,keepB)=>{const i=st.indexOf(a),j=st.indexOf(b,i+a.length);if(i<0||j<0)throw new Error('cut '+a);st=st.slice(0,i)+st.slice(keepB?j:j+b.length);};
cut('// ---------- Fase 6A: selezione','</script>',true);
cut('// ---------- Cruscotto eFM','// ---------- Fase 6A: UI ----------',true);
cut('// ---------- Fase 6A: UI ----------','function plainText() {',true);
cut('<section id="v-dash"','<section id="v-arc"',true);
st=st.replace('<button role="tab" data-tab="dash" aria-selected="false">Cruscotto</button>','').replace("if (t==='dash') renderDash();",'').replace("if (!$('#v-dash').hidden) renderDash();",'').replace(/  db\.doc\('config\/studi'\)[^\n]*\n/,'');
cut('<section id="v-f6"','</section>');
st=st.replace('<button role="tab" data-tab="f6" aria-selected="false">Fase 6</button>','');
st=st.replace("if (t==='f6') renderF6();","");
st=st.replace('href="https://claude.ai/artifact/SkGPsuAUNGyAt4VntYU4dj"','href="manuale.html"');
st=st.replace("<title>Sintesi a caldo</title>","<title>Sintesi a caldo – Studi</title>");
if(/parcella\(|Allegato 1 rev\.2|PMO Fase 6A/.test(st.replace(/Allegato Prezzi Fase 6/g,''))) console.error('ATTENZIONE: residui Fase 6');
fs.mkdirSync(D+'../2_studi_github',{recursive:true});fs.writeFileSync(D+'../2_studi_github/index.html',st);
console.error('studi', st.length);
}
