import fs from 'fs'; import {webcrypto as C} from 'crypto';
const src='../2_studi_github/index.html';
let h=fs.readFileSync(src,'utf8');
const m=h.match(/let SITES = (\[.*?\]);\n/s); const SITES=JSON.parse(m[1]);
const teams={}; SITES.forEach(s=>{const t=(s.tecnico||'').trim(); if(!t||/^\d+$/.test(t))return;(teams[t]??=[]).push(s)});
const AL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const OLD=Object.fromEntries(JSON.parse(fs.readFileSync('./codici.json','utf8')).map(r=>[r[0],r[1]]));
const code0=()=>{const r=C.getRandomValues(new Uint8Array(12));return [0,4,8].map(i=>[...r.slice(i,i+4)].map(x=>AL[x%AL.length]).join('')).join('-')};
const b64=u=>Buffer.from(u).toString('base64');
const vault=[],codes=[];
for(const [t,L] of Object.entries(teams).sort()){
  const c=OLD[t]||code0(),salt=C.getRandomValues(new Uint8Array(16)),iv=C.getRandomValues(new Uint8Array(12));
  const km=await C.subtle.importKey('raw',new TextEncoder().encode(c),'PBKDF2',false,['deriveKey']);
  const key=await C.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt']);
  const ct=await C.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(L)));
  vault.push({s:b64(salt),i:b64(iv),c:b64(new Uint8Array(ct))}); codes.push([t,c,L.length,L.map(x=>x.cod).join(', ')]);
}
// mescola l'ordine perché la posizione non riveli lo studio
vault.sort(()=>C.getRandomValues(new Uint8Array(1))[0]-128);
h=h.replace(m[0],'let SITES = [];\n').replace('const STUDIO_VAULT = [];','const STUDIO_VAULT = '+JSON.stringify(vault)+';');
fs.writeFileSync('../2_studi_github/index.html',h);
fs.writeFileSync('./codici.json',JSON.stringify(codes,null,1));
console.log(codes.map(c=>c.slice(0,3).join(' | ')).join('\n'));
console.log('VICENZA in file?',/VIA DELL'ARTIGIANATO|ARTIGIANATO 48/.test(h), 'vault',vault.length);
