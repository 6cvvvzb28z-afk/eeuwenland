// War over the water: an army goes on board, lands on another island, fights and comes home. And everything that can go wrong on the way.
// node test/vloot.js [years before the war] [seed] [name of one blow]
const E = require('./load')('49'); if (E('typeof seaArmy') !== 'function') { console.log('js/37_vloot.js is er niet: niets te proeven'); process.exit(0); }
const A = process.argv.slice(2), years = +(A[0] || 24), seed = +(A[1] || 5), only = A[2] || ''; let bad = 0; const fout = m => { if (bad++ < 25) console.log('  FOUT  ' + m); };
E(`newGame({W:320,H:448,seed:${seed},kind:'eilanden'}); { const L=[]; for(let q=1;q<G.regionSize.length;q++) if(G.regionSize[q]>3000) L.push(q); L.sort((a,b)=>G.regionSize[b]-G.regionSize[a]); globalThis.LAND=L;
  const put=(r,reg,n)=>{ let b=-1,bs=-1e9; for(let k=0;k<4000;k++){ const i=rint(G.N),x=i%G.W,y=(i/G.W)|0; if(G.region[i]!==reg||S.people.some(p=>dist2(p.x,p.y,x,y)<1200)) continue; const s=siteScore(r,x,y)+(bySea(x,y)?30:0); if(s>bs){bs=s;b=i} } if(b>=0) godPeople(r,b%G.W,(b/G.W)|0,n); };
  put(0,L[0],14); put(1,L[0],10); put(3,L[1]||L[0],14); put(2,L[1]||L[0],10); }`);
if (E('LAND.length') < 2) { console.log('deze wereld heeft maar één groot eiland'); process.exit(0); }
const fs = require('fs'), bak = process.env.WERELD || '', oud = bak && fs.existsSync(bak);      /* WERELD=file keeps the grown world for a next time, LUID=1 tells the news of every story */
const steps = (d, dt = 0.5) => { for (let k = 0; k < d * 72 / dt; k += 8) E(`for(let k=0;k<8;k++)simStep(${dt})`); };
if (oud) E('(s=>{loadString(s)})')(fs.readFileSync(bak, 'utf8')); else for (let y = 0; y < years; y++) steps(4);
/* two peoples with a harbour on different islands; A gets ships and soldiers, so that the test does not have to wait for them */
E(`globalThis.zoek=()=>{ const H=S.realms.filter(r=>!r.mini&&r.alive&&warPort(r)); for(const a of H) for(const b of S.realms) if(b!==a&&!b.mini&&b.alive&&landNo(S.tById.get(b.cap))!==landNo(warPort(a).t)) return [a.id,b.id]; return null; }`); let q = null; for (let k = 0; k < 40 && !(q = E('zoek()')); k++) steps(4); if (!q) { console.log('geen twee volken met een haven'); process.exit(1); }
if (!oud) E(`{ const a=S.rById.get(${q[0]}), P=warPort(a), t=P.t; t.wood=200; t.food=400; for(let k=fleet(t.id).filter(b=>b.k==='oorlog').length;k<3;k++){ const b=newBoat(t,'oorlog',P.h); b.t=S.time; } let n=0; for(const p of t.people) if(isAdult(p)&&!isOld(p)&&!p.preg&&n<22&&!['vorst','leider','priest'].includes(p.job)){ p.job='soldaat'; p.skill=0.7; n++; } }`); if (!oud) steps(0.2);
const wereld = oud ? fs.readFileSync(bak, 'utf8') : E('saveString()'); if (bak && !oud) fs.writeFileSync(bak, wereld); console.log(E(`'jaar '+yearNow()+': '+S.rById.get(${q[0]}).name+' ('+S.rById.get(${q[0]}).pop+' mensen, '+S.boats.filter(b=>b.realm===${q[0]}&&b.k==='oorlog').length+' oorlogsschepen) tegen '+S.rById.get(${q[1]}).name+' op een ander eiland'`));
/* is everybody and everything where it belongs? */
E(`globalThis.kijk=()=>{ const o=[]; for(const p of S.people){ if(p.army&&!S.aById.has(p.army)) o.push('iemand hoort bij een leger dat er niet is'); const k=p.trip&&p.trip.boat; if(k){ const b=S.boats.find(b=>b.id===k); if(!b) o.push('iemand vaart op een schip dat er niet is'); else if(!b.crew.includes(p.id)&&!b.pier.includes(p.id)) o.push('iemand vaart, maar staat niet op de lijst van zijn schip'); } else if(p.inside&&S.boats.some(b=>b.id===p.inside)){ p._los=(p._los||0)+1; if(p._los>2) o.push('iemand zit in een schip zonder reis'); } else p._los=0; const i=(p.y|0)*G.W+(p.x|0); if(!p.inside&&!k&&!p.held&&!G.regionDirty&&p.army&&shipWater(i)&&G.road[i]!==3&&!iceAt(i)){ p._nat=(p._nat||0)+1; if(p._nat>8) o.push('een strijder staat in zee'); } else p._nat=0; }
  for(const b of S.boats){ if(b.vl&&!S.aById.has(b.vl)){ b._v=(b._v||0)+1; if(b._v>3) o.push('een schip vaart voor een leger dat er niet is ('+b.st+')'); } else b._v=0; if(!b.dry&&!b.hid&&!G.regionDirty&&!shipWater((b.y|0)*G.W+(b.x|0))){ b._land=(b._land||0)+1; if(b._land>1) o.push('een schip ('+b.st+') ligt op het land'); } else b._land=0; for(const id of b.crew){ const p=S.pById.get(id); if(p&&p.army&&!S.aById.has(p.army)) o.push('een strijder aan boord heeft geen leger'); } if(b.st==='vloot'&&!b.vl) o.push('een schip wacht op niemand'); }
  for(const a of S.armies) if(a.sea&&S.time-a.sea.t>DAY*14) o.push('een vloot doet al veertien dagen hetzelfde: '+a.sea.st+'/'+a.state); return [...new Set(o)]; };
  globalThis.AO=()=>S.armies.find(a=>a.sea); globalThis.nieuws=[]; { const f=addLog; addLog=function(k,t,...r){ nieuws.push(t); return f(k,t,...r); }; }`);
const luid = () => { if (!process.env.LUID) return; for (const t of JSON.parse(E('JSON.stringify(nieuws)'))) if (/vloot|schip|landt|leger|strijders|lag |verover|belegert|stand/.test(t)) console.log('      ' + t); console.log('      gestorven in de hele wereld: ' + E(`JSON.stringify(S.why)`)); };
/* one story: load the world, declare war, wait until the army is in state st, do something, and see what becomes of everybody */
function proef(naam, st, doe, na, dagen = 16) {
  if (only && !naam.includes(only)) return; E('(s=>{loadString(s)})')(wereld); E(`nieuws.length=0; for(const r of S.realms) r.seaT=0; { const a=S.rById.get(${q[0]}), b=S.rById.get(${q[1]}); const L=relIf(a.id,b.id); if(!(L&&L.war)) declareWar(a,b,'grensgeschillen'); const w=S.wars.find(w=>w.a===a.id&&w.b===b.id||w.a===b.id&&w.b===a.id); globalThis.W1=w.id; if(!AO()) { a.seaT=0; seaArmy(a,b,w,{k:'leger',sky:1}); } }`);
  const kijk = () => { for (const m of E('kijk()')) fout(naam + ': ' + m); }, is = s => E(`(()=>{const a=AO();return !!a&&(${s})})()`); let n = 0; while (!is(st) && n++ < 144 * 12) { E('simStep(0.5)'); if (n % 6 === 0) kijk(); } if (n >= 144 * 12) { fout(naam + ': zover is het niet gekomen, ' + E(`(a=>a?a.sea.st+'/'+a.state+' '+a.n:'geen vloot')(AO())`)); luid(); return; }
  E(`{const a=AO(); globalThis.A0=a.id; globalThis.N0=a.ppl.slice(); globalThis.B0=a.sea.sh.slice(); ${doe}}`); for (let k = 0; k < dagen * 144; k++) { E('simStep(0.5)'); if (k % 6 === 0) kijk(); }
  luid();
  const r = JSON.parse(E(`JSON.stringify({leeft:N0.filter(id=>S.pById.has(id)).length,weg:N0.filter(id=>{const p=S.pById.get(id);return p&&(p.army||p.trip)}).length,thuis:N0.filter(id=>{const p=S.pById.get(id),t=p&&p.town&&S.tById.get(p.town);return t&&t.realm===${q[0]}}).length,schepen:B0.filter(id=>S.boats.some(b=>b.id===id)).length,vloot:S.armies.filter(a=>a.sea).map(a=>a.sea.st+'/'+a.state).join()})`));
  console.log(`  ${naam.padEnd(44)} ${String(E('N0.length')).padStart(2)} man: ${r.leeft} leven nog, ${r.thuis} horen bij een eigen dorp, ${r.weg} nog onderweg | schepen ${r.schepen} van ${E('B0.length')}${r.vloot ? ' | vloot ' + r.vloot : ''}`); if (na) { const m = E(na); if (m) fout(naam + ': ' + m); }
}
const land = "a.sea.st==='land'&&a.state==='march'", zee = "a.sea.st==='vaart'&&a.sea.s>a.sea.len*0.4";
proef('gewoon', land, '1', "nieuws.some(t=>/landt bij/.test(t))?'':'niemand vertelde van de landing'", 22);
proef('vrede terwijl ze op de kade staan', "a.sea.st==='kade'", 'endWar(S.wars.find(w=>w.id===W1),0)', "AO()?'er is nog een vloot':''", 5);
proef('vrede terwijl ze aan boord gaan', "a.sea.st==='boord'&&S.boats.some(b=>b.vl===a.id&&b.crew.length>1)", 'endWar(S.wars.find(w=>w.id===W1),0)', "AO()?'er is nog een vloot':''", 5);
proef('vrede halverwege', zee, 'endWar(S.wars.find(w=>w.id===W1),0)', '', 10);
proef('vrede tijdens de landing', "a.sea.st==='aanloop'", 'endWar(S.wars.find(w=>w.id===W1),0)', '', 10);
proef('vrede als ze aan land zijn', land, 'endWar(S.wars.find(w=>w.id===W1),0)', '', 10);
proef('opslaan en laden op zee', zee, "{const s=saveString();loadString(s)}", '', 20);
proef('opslaan en laden bij het beleg', "a.sea.st==='land'&&a.state==='siege'", "{const s=saveString();loadString(s)}", '', 16);
proef('een eiland rijst op voor de boeg', zee, "{const b=S.boats.find(b=>b.id===B0[0]),q=wayPoint(a.sea.w,a.sea.s+14);godAct('eiland',q[0],q[1],7)}", '', 14);
proef('een vallende ster op het voorste schip', zee, "{const b=S.boats.find(b=>b.id===B0[0]);godAct('meteoor',b.x,b.y,3)}", '', 14);
proef('de schepen zijn weg als ze aan land zijn', land, 'for(const id of B0){const b=S.boats.find(b=>b.id===id);if(b)dropBoat(b)}', '', 16);
proef('het thuisdorp verdwijnt', zee, '{const t=S.tById.get(a.src);lostTown(t,t.x,t.y)}', '', 14);
proef('de haven wordt volgestort', "a.sea.st==='boord'", '{const h=harbour(S.tById.get(a.sea.ht));landRaise(h.i%G.W,(h.i/G.W)|0,9,70)}', '', 10);
proef('de vijand is al verslagen', zee, "{const t=S.tById.get(a.tgt),r=S.rById.get(a.realm);t.realm=r.id}", '', 14);
proef('de Lange Winter begint', land, "ageSet('winter',1,true)", '', 12);
proef('iemand wordt van boord getild', zee, '{const p=S.pById.get(S.boats.find(b=>b.id===B0[0]).crew[0]),t=S.tById.get(a.src);p.held=1;simStep(0.5);p.held=0;p.x=t.x+0.5;p.y=t.y+1.5}', '', 14);
console.log(bad ? `FOUT: ${bad} meldingen` : 'alles goed: elke vloot komt ergens aan'); process.exit(bad ? 1 : 0);
