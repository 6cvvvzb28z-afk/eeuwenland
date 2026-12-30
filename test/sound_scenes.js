// node test/sound_scenes.js [regex] : renders scenes offline to shots/sound_*.wav (then run sound_check.py on them)
const L = require('./sound_lib'), re = new RegExp(process.argv[2] || '.');
const base = `{zoom:24,x:0,y:0,hour:10,season:0,rain:0,snow:0,storm:0,paused:false,speed:1,water:0,forest:0,hills:0,desert:0,snowland:0,village:0,people:0,acts:{},animals:{},war:false,fire:0,feast:false,race:0}`;
const I = o => `t=>Object.assign(${base},${o})`;
const S = [
  { name: 'wereld', sec: 60, info: I('{zoom:1.6,water:.5,forest:.2,hour:9+t/6}') },                                             // the whole empty world, spring
  { name: 'lentebos', sec: 45, info: I('{zoom:30,forest:.75,hour:6+t/12}') }, { name: 'zomerbos', sec: 45, info: I('{zoom:26,forest:.7,season:1,hour:12}') },
  { name: 'herfstbos', sec: 45, info: I('{zoom:20,forest:.6,hills:.1,season:2,hour:9+t/9}') }, { name: 'weide', sec: 40, info: I('{zoom:34,forest:.05,season:1,hour:11,animals:{schaap:4,koe:2}}') },
  { name: 'zomernacht', sec: 45, info: I('{zoom:30,forest:.35,season:1,hour:23.5,lake:.08,water:.08}') }, { name: 'lentenacht', sec: 45, info: I('{zoom:30,forest:.5,season:0,hour:23}') },
  { name: 'winternacht', sec: 45, info: I('{zoom:22,forest:.5,hills:.2,snowland:.5,season:3,hour:23,animals:{wolf:3},snow:.6}') },
  { name: 'kust', sec: 45, info: I('{zoom:24,water:.45,sea:.45,river:0,season:1,hour:12}') }, { name: 'beek', sec: 30, info: I('{zoom:34,water:.12,sea:0,river:.12,forest:.4,hour:10}') },
  { name: 'woestijn', sec: 45, info: I('{zoom:20,desert:.8,season:1,hour:14}') }, { name: 'gebergte', sec: 40, info: I('{zoom:14,hills:.8,season:0,hour:12}') },
  { name: 'regen', sec: 40, info: I('{zoom:26,forest:.4,rain:.7*Math.min(1,t/6),hour:12}') }, { name: 'onweer', sec: 50, info: I('{zoom:20,forest:.3,rain:1,storm:1,hour:16}'), fx: [[8, 'bolt', 0.8, 1], [20, 'bolt', 0.15, 1], [34, 'bolt', 0.5, 1]] },
  { name: 'sneeuw', sec: 40, info: I('{zoom:30,snowland:.8,season:3,snow:1,hour:12}') },
  { name: 'dorp', sec: 60, info: I('{zoom:32,village:.55,forest:.15,people:26,season:1,hour:9+t/12,acts:{chop:2,build:3,smith:1,farm:2,play:3},animals:{schaap:3}}') },
  { name: 'dorpver', sec: 40, info: I('{zoom:10,village:.3,forest:.3,people:90,season:0,hour:10,acts:{chop:8,build:6,smith:2,farm:9,mine:4,play:7}}') },
  { name: 'eenling', sec: 30, info: I('{zoom:58,forest:.6,people:1,hour:10,acts:{chop:1}}') }, { name: 'gebed', sec: 40, info: I('{zoom:36,village:.6,people:20,hour:17.2+t/30,acts:{pray:t>3?8:0}}') },
  { name: 'oorlog', sec: 60, info: I('{zoom:28,village:.2,people:40,hour:14,war:t>12&&t<42,acts:{fight:t>12&&t<42?24:0},fire:t>25?6:0}'), fx: Array.from({ length: 180 }, (_, i) => [12 + i / 6, i % 9 ? 'hit' : 'slain', (i * 37 % 100) / 130, 1]) },
  { name: 'feest', sec: 60, info: I('{zoom:36,village:.6,people:30,season:2,hour:18+t/12,feast:true,acts:{dance:t>10&&t<45?14:0}}') },
  { name: 'brand', sec: 30, info: I('{zoom:26,forest:.5,fire:t<20?20:0,hour:15,season:1}') },
  { name: 'snel', sec: 40, info: I('{zoom:26,village:.4,forest:.3,people:40,speed:30,hour:(t*10)%24,season:Math.floor(t/2.4)%4,acts:{chop:3,build:5,smith:1,farm:3,play:4},animals:{schaap:3}}'), fx: Array.from({ length: 300 }, (_, i) => [i / 8, ['fall', 'done', 'coin', 'hit', 'holy', 'soul'][i % 6], .3, 1]) },
  { name: 'pauze', sec: 40, info: I('{zoom:30,forest:.5,water:.1,river:.1,sea:0,village:.3,people:12,hour:9,acts:{chop:2},paused:t>12&&t<28}') },
  { name: 'schakel', sec: 24, info: I('{zoom:30,forest:.5,water:.2,sea:.2,hour:9}'), set: [12, 0, 0] },
  { name: 'reis', sec: 70, info: I('{zoom:1.6*Math.pow(36,Math.min(1,Math.max(0,(t-8)/40))),water:.35,sea:.35,forest:.45,village:t>45?.4:0,people:t>45?14:0,hour:7+t/12,acts:t>45?{chop:1,play:3}:{}}') },   // zooming in from the whole world
];
S.push({ name: 'demo_ochtend', sec: 48, wait: 0.3, seed: 11, info: I('{zoom:2.2*Math.pow(15,Math.min(1,Math.max(0,(t-6)/16))),water:.12,sea:t<20?.12:.03,forest:.55,season:0,hour:5+t/11,village:t>18?.3:0,people:t>18?12:0,acts:t>23?{chop:1,build:2,play:t>34?3:0}:{},animals:t>20?{schaap:3}:{}}') },
  { name: 'demo_bosnacht', sec: 40, wait: 9, seed: 4, info: I('{zoom:28,forest:.65,season:t<22?0:2,hour:23+t/60,water:.03,sea:0,river:.03,animals:t>18?{wolf:3}:{}}') });
const K = ['tap', 'open', 'close', 'error', 'news', 'war', 'alarm', 'peace', 'crown', 'mourn', 'faith', 'era', 'wedding', 'hero', 'pick', 'drop', 'spawn', 'bless', 'whisper', 'love', 'holy', 'heart', 'coin', 'gold', 'splash', 'fall', 'done', 'arrow', 'hit', 'slain', 'soul', 'dust', 'leaf', 'chip', 'clear', 'bolt', 'boom', 'quake', 'meteor', 'volcano', 'lava', 'lavaball', 'boomje', 'steam', 'wave', 'plague', 'dragon', 'flame', 'eclipse'];
const LONG = { mourn: 7, faith: 6, era: 5, wedding: 5, alarm: 4, volcano: 12, eclipse: 12, quake: 6, wave: 9, bolt: 7, boom: 6, plague: 5, dragon: 5, war: 5, peace: 5, bless: 5, crown: 5, hero: 5, whisper: 5 };
for (const k of K) S.push({ name: 'fx_' + k, sec: LONG[k] || 3, music: 0, info: I('{zoom:40,paused:true}'), fx: k === 'spawn' ? Array.from({ length: 10 }, () => [0.2, k, 0, 1]) : k === 'paint' ? [] : [[0.2, k, 0, 1]], fxOnly: 1 });
S.push({ name: 'fx_paint', sec: 3, music: 0, info: I('{zoom:40,paused:true}'), fx: Array.from({ length: 14 }, (_, i) => [0.2 + i * 0.1, 'paint', 0, 1]) }, { name: 'fx_erase', sec: 3, music: 0, info: I('{zoom:40,paused:true}'), fx: Array.from({ length: 14 }, (_, i) => [0.2 + i * 0.1, 'erase', 0, 1]) });
for (const [n, o] of [['lente', '{season:0,hour:10}'], ['zomer', '{season:1,hour:12}'], ['herfst', '{season:2,hour:12}'], ['winter', '{season:3,hour:12}'], ['nacht', '{season:1,hour:24}'], ['woestijn', '{desert:.8,season:1,hour:12}'], ['oorlog', '{zoom:30,war:true,acts:{fight:9}}'], ['feest', '{zoom:40,feast:true,acts:{dance:9}}']]) S.push({ name: 'muziek_' + n, sec: n === 'oorlog' || n === 'feest' ? 45 : 180, sound: 0, wait: 0.2, seed: 3, info: I(o) });
/* destruction: [kind, seconds, how often it is called]; the world lives on underneath in 'stilte' */
for (const [k, sec, every] of [['nukefall', 4], ['nuke', 14], ['laser', 5, 0.1], ['sinkhole', 6], ['blackhole', 6], ['locusts', 7, 0.3], ['sandstorm', 8, 0.3], ['freeze', 5], ['crumble', 8], ['crater', 9], ['pour', 6, 0.1], ['fav', 4], ['favdead', 6]]) S.push({ name: 'fx_' + k, sec, music: 0, info: I('{zoom:40,paused:true}'), fx: every ? Array.from({ length: Math.round((sec - 3) / every) }, (_, i) => [0.2 + i * every, k === 'pour' ? 'splash' : k, 0, 1]) : [[0.2, k, 0, 1]] });
S.push({ name: 'stilte', sec: 36, wait: 0.2, seed: 8, info: I('{zoom:26,forest:.6,village:.3,people:15,hour:9,acts:{chop:2,play:3}}'), fx: [[4, 'nukefall', 0, 1], [6.4, 'nuke', 0.1, 1]] });
S.push({ name: 'demo_vernieling', sec: 42, wait: 0.2, seed: 21, info: I('{zoom:28,forest:.55,water:.03,sea:0,river:t>30?.05:0,season:0,hour:9.5+t/40,fire:t>6?6*Math.max(0,1-(t-6)/9):0}'), fx: [[2.4, 'nukefall', 0, 1], [4.8, 'nuke', 0.05, 1], ...Array.from({ length: 34 }, (_, i) => [15.4 + i * 0.1 + (i > 20 ? 0.9 : 0), 'laser', 0, 1]), [22, 'blackhole', 0, 1], [27.4, 'crater', 0, 1]].sort((a, b) => a[0] - b[0]) });
(async () => {
  const T = await L.open(); let bad = 0; for (const s of S) { if (!re.test(s.name)) continue; const r = await T.render(s); console.log(r.name.padEnd(18), (r.sec + 's').padStart(5), 'render', String(r.renderMs).padStart(6) + 'ms = ' + (r.renderMs / r.sec / 10).toFixed(1) + '%', '| js', (r.jsMs / r.ticks).toFixed(2) + 'ms/tick, slowest', r.slowestTick, '| voices max', r.maxV, 'nodes made', r.stats.made, '|', r.stats.beds.length, 'beds', r.stats.cast.join(',') || '-'); if (r.err.length) { bad++; console.log('   ERROR', r.err.join('\n')); } }
  if (T.log.length) { bad++; console.log(T.log.slice(0, 8).join('\n')); } await T.close(); process.exit(bad ? 1 : 0);
})();
module.exports = {};
