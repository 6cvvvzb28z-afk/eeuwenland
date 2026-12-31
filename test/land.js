// the land with real heights: craters, pits and their water, mountains that go away, land that is heaped up
const E = require('./load')('49'); let bad = 0; const ok = (c, m) => { console.log((c ? 'goed  ' : 'FOUT  ') + m); if (!c) bad++; };
E(`newGame({W:224,H:320,seed:5})`);
const cnt = `(t=>{let n=0;for(let i=0;i<G.N;i++)if(G.terr[i]===t)n++;return n})`;
// 1. a crater in the plain, far from water
const spot = E(`(()=>{for(let k=0;k<90000;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(x<20||y<20||x>G.W-20||y>G.H-20)continue;let good=true;for(let dy=-12;dy<=12&&good;dy++)for(let dx=-12;dx<=12;dx++){const t=G.terr[i+dx+dy*G.W];if(isWater(t)||t>=T.HILL){good=false;break}}if(good&&x+40<G.W-10&&!isWater(G.terr[i+40]))return [x,y]}return null})()`);
ok(!!spot, 'een vlakte gevonden ' + spot);
const [x, y] = spot, i0 = y * 224 + x; const e0 = E(`G.elev[${i0}]`);
const ch = E(`landDig(${x}.5,${y}.5,5,40)`); const e1 = E(`G.elev[${i0}]`);
ok(ch > 60, 'krater verandert tegels: ' + ch); ok(e1 < e0 - 30, `midden is lager: ${e0} -> ${e1}`); ok(E(`G.terr[${i0}]===T.ASH`), 'bodem is as'); ok(E(`G.pit[${i0}]===1`), 'gegraven grond gemarkeerd');
ok(E(`S.pits.length===1&&S.pits[0].w===S.pits[0].f`), 'kuil onthouden en droog: ' + E(`JSON.stringify(S.pits[0])`));
ok(E(`G.elev[${i0 + 6}]>=${e0}`), 'rand is opgeworpen');
// 2. rain does not fill it: the ground drinks it (the player's wish; see kraterwater.js for the water that does come in)
E(`S.weather.k='regen';S.weather.until=S.time+9e9;S.weather.rain=0.7;for(let k=0;k<1200;k++)simStep(0.25)`);
const nLake = `(()=>{let n=0;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++)if(G.terr[${i0}+dx+dy*G.W]===T.LAKE)n++;return n})()`, lake1 = E(nLake);
ok(lake1 === 0, `na vier dagen regen is de krater nog droog: ${lake1} tegels water`);
// 3. what a god pours in stays for a while, and drought does not take it at once
E(`S.weather.k='helder';S.weather.rain=0;landWet(${x}.5,${y}.5,2,30);for(let k=0;k<400;k++)simStep(0.25)`); const lake2 = E(nLake); ok(lake2 > 10, `een god giet er water in: ${lake2} tegels, vol ${E(`pitFull(S.pits[0]).toFixed(2)`)}`);
E(`for(let k=0;k<${Math.round(288 * 4 / 0.5)};k++)simStep(0.5)`); const lake3 = E(nLake); ok(lake3 === 0, `vier jaar later is dat weggezakt: ${lake3}`); E(`S.weather.until=0`);
// 4. a mountain really goes away
const pk = E(`(()=>{let b=-1,be=0;for(let i=0;i<G.N;i++)if(G.terr[i]===T.PEAK&&G.elev[i]>be){const x=i%G.W,y=(i/G.W)|0;if(x>20&&y>20&&x<G.W-20&&y<G.H-20){be=G.elev[i];b=i}}return [b%G.W,(b/G.W)|0,be]})()`);
const pc0 = E(`(()=>{let n=0;for(let dy=-13;dy<=13;dy++)for(let dx=-13;dx<=13;dx++){const t=G.terr[${pk[1] * 224 + pk[0]}+dx+dy*G.W];if(t===T.PEAK||t===T.MOUNTAIN)n++}return n})()`);
E(`landDig(${pk[0]}.5,${pk[1]}.5,13,110)`);
const pc1 = E(`(()=>{let n=0;for(let dy=-13;dy<=13;dy++)for(let dx=-13;dx<=13;dx++){const t=G.terr[${pk[1] * 224 + pk[0]}+dx+dy*G.W];if(t===T.PEAK||t===T.MOUNTAIN)n++}return n})()`);
ok(pc1 < pc0 * 0.4, `berg weggeslagen: ${pc0} bergtegels -> ${pc1}, hoogte ${pk[2]} -> ${E(`G.elev[${pk[1] * 224 + pk[0]}]`)}`);
// 5. next to a river the hole fills within two days
let rivN = 0, rivOk = 0; for (let z = 0; z < 12; z++) {   // twelve places: about one in seven lies too high above its river to run full
  const rv = E(`(()=>{for(let k=0;k<90000;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(x<20||y<20||x>G.W-20||y>G.H-20||G.terr[i]!==T.RIVER)continue;return [x,y]}return null})()`); if (!rv) break;
  E(`landDig(${rv[0] + 3}.5,${rv[1]}.5,4,30); for(let k=0;k<600;k++)simStep(0.25)`); const n = E(`(()=>{let n=0;for(let dy=-5;dy<=5;dy++)for(let dx=-2;dx<=8;dx++)if(G.terr[${rv[1] * 224 + rv[0]}+dx+dy*G.W]===T.LAKE)n++;return n})()`); rivN++; if (n > 10) rivOk++; }
ok(rivOk >= rivN * 0.6, `naast een rivier loopt de kuil vol: ${rivOk} van de ${rivN} plekken`);
// 6. heaping up makes a mountain, also in the sea
const pm0 = E(`G.terr[${i0 + 40}]`); E(`landRaise(${x + 40}.5,${y}.5,7,90)`); ok(E(`G.terr[${i0 + 40}]>=T.MOUNTAIN`), `ophogen maakt een berg (was ${pm0}, is ${E(`G.terr[${i0 + 40}]`)}, hoogte ${E(`G.elev[${i0 + 40}]`)})`);
const sea = E(`(()=>{for(let k=0;k<90000;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(x<20||y<20||x>G.W-20||y>G.H-20||G.terr[i]!==T.SEA)continue;return i}return -1})()`);
E(`landRaise(${sea % 224}.5,${(sea / 224) | 0}.5,5,120)`); ok(E(`!isWater(G.terr[${sea}])`), 'ophogen in zee maakt een eiland: ' + E(`TERR[G.terr[${sea}]].name`));
// 7. a fissure
const cr = E(`landCrack(${x - 30},${y + 20},${x - 8},${y + 30},1.2,18)`); ok(cr > 20, 'scheur verandert tegels: ' + cr);
// 8. a village in the way: houses go, the world keeps running; save and load keep the pits
E(`{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;const s=siteScore(0,x,y);if(s>bs){bs=s;b=i}}godPeople(0,b%G.W,(b/G.W)|0,8)}; for(let k=0;k<9000;k++)simStep(0.5)`);
const t0 = E(`S.towns.length?[S.towns[0].x,S.towns[0].y,S.towns[0].blds.length,S.people.length]:null`); ok(!!t0, 'dorp gesticht ' + t0);
if (t0) { E(`landDig(${t0[0]}+3.5,${t0[1]}+2.5,3,25); for(let k=0;k<2000;k++)simStep(0.5)`); ok(E(`S.people.length`) > 0, 'dorp leeft door na een krater ernaast: ' + E(`S.people.length+' mensen, '+S.towns.length+' dorpen'`)); }
const nPit = 'G.pit.reduce((a,b)=>a+(b===1?1:0),0)', pit0 = E(nPit); ok(E(`G.pit[${i0}]!==1&&G.elev[${i0}]<${e0}-20`), 'na vele jaren is gegraven grond weer gewone grond, en de kuil blijft in het land staan'); const s = E('saveString()'); E(`loadString(${JSON.stringify(s)})`); ok(E('S.pits.length') >= 3 && pit0 > 20 && E(nPit) === pit0, `opslaan en laden bewaart de kuilen: ${E('S.pits.length')} kuilen, ${pit0} tegels`);
E(`for(let k=0;k<400;k++)simStep(0.25)`); const p = E('saveParts()'); ok(!!p.a.pit, 'kuilen zitten ook in de snelle opslag');
console.log(bad ? `${bad} FOUT` : 'alles goed'); process.exit(bad ? 1 : 0);
