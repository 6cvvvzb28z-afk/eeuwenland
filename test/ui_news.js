// The rules for news tiles, measured with a clock of its own, so a busy machine makes no difference: node test/ui_news.js
const { open } = require('./ui_shot.js');
(async () => {
  const T = await open({ clock: true }); await T.p.clock.pauseAt(new Date(Date.now() + 5000)); T.rest = async ms => { await T.p.clock.runFor(ms); }; T.tap = async (sel, text) => { const r = await T.p.locator(sel, { hasText: text }).first().boundingBox(); await T.p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await T.p.clock.runFor(300); }; await T.grown(); await T.ev('drawFrame=()=>{}'); await T.rest(300); await T.ev('App.paused=true; App.speed=1; UI.clearNews()'); let bad = 0, n = 0;
  const log = (imp, k = 'oorlog') => T.ev(`UI.log({imp:${imp},k:'${k}',text:'Bericht ${++n} over Het Regenwoud en Jan Van Dam. Reden: een oude ruzie over de grens',t:S.time,x:0,y:0})`);
  const tel = () => T.ev(`(()=>{const a=[...document.querySelectorAll('.nw:not(.uit)')]; return {groot:a.filter(e=>e.classList.contains('groot')).length,klein:a.filter(e=>!e.classList.contains('groot')).length,tekst:a.map(e=>e.textContent)}})()`);
  const eis = (naam, ok, wat) => { if (!ok) bad++; console.log((ok ? 'goed  ' : 'FOUT  ') + naam, JSON.stringify(wat)); };
  await log(3); let a = await tel(); eis('een groot bericht', a.groot === 1 && a.klein === 0, a);
  await log(3); await log(3); a = await tel(); eis('drie snel achter elkaar: nog steeds een groot', a.groot === 1, a);
  await T.rest(1900); await log(3); a = await tel(); eis('een nieuw bericht vervangt het oude', a.groot === 1 && /Bericht 4/.test(a.tekst[0]), a);
  await T.rest(2600); a = await tel(); eis('na 2,6 s staat het er nog', a.groot === 1, a.groot); await T.rest(2300); a = await tel(); eis('na 4,9 s is het weg', a.groot === 0, a.groot);
  await T.ev(`UI.clearNews(); UI.category('leven'); UI.tool('mens')`); if (!await T.ev('!!App.tool')) await T.tap('.tt2', 'Mensen'); await log(3); a = await tel(); eis('met een volk in de hand: klein', a.groot === 0 && a.klein === 1 && !/Reden/.test(a.tekst[0]), a);
  await log(2); a = await tel(); eis('en onbelangrijk nieuws blijft weg', a.klein === 1, a.klein); await T.ev(`UI.clearNews(); App.setTool(null); UI.category('kijken')`);
  for (const v of [30, 60]) { await T.ev(`App.speed=${v}; UI.clearNews()`); await log(2); a = await tel(); eis(v + 'x: gewoon nieuws blijft weg', a.groot + a.klein === 0, a); await log(3); a = await tel(); eis(v + 'x: groot nieuws komt door', a.groot === 1, a.groot); }
  eis('lidwoord en achternaam midden in de zin', /over het Regenwoud en Jan van Dam/.test(a.tekst[0]), a.tekst[0]);
  /* a tile that appears under the finger must not catch the tap: for half a second touches go through it */
  await T.ev(`App.speed=1; UI.clearNews(); document.querySelector('.toast').hidden=true`); await log(3); const raak = () => T.ev(`(e=>{const r=e.getBoundingClientRect(), h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return !!h&&!!h.closest('.nw')})(document.querySelector('.nw'))`); await T.rest(100); eis('een verse tegel vangt nog geen tik', !(await raak()), await raak()); await T.rest(600); eis('na een halve seconde wel', await raak(), await raak());
  console.log(bad ? bad + ' fout' : 'alles goed'); await T.close();
})();
