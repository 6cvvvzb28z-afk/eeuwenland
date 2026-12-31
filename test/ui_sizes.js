// Every iPhone width, upright and lying down: is anything cut off, too small, outside the screen or under the round corners?   node test/ui_sizes.js [402]
const want = process.argv.slice(2).map(Number), ALL = [[375, 667], [375, 812], [393, 852], [402, 874], [430, 932], [440, 956]].filter(q => !want.length || want.includes(q[0]));
const { open } = require('./ui_shot.js');
(async () => {
  const T = await open(); await T.grown(); await T.ev('AGES_LIVE=true'); let bad = 0, n = 0; const S = {
    hud: `UI.category('kijken')`, leven: `UI.category('leven')`, elfen: `UI.category('leven');UI.tool('elf')`, toorn: `UI.category('toorn');UI.tool('bliksem')`, land: `UI.category('land');UI.tool('bos')`, volken: `UI.category('volken')`, tempo: `UI.category('kijken');document.querySelector('.sp.vnu').click()`,
    persoon: `App.select({k:'person',id:S.towns[0].people[0].id})`, persoonvol: `App.select({k:'person',id:S.towns[0].people[0].id});Sheet.snap('full')`, dorp: `App.select({k:'town',id:S.towns[0].id})`, rijk: `App.select({k:'realm',id:S.realms[0].id})`, wezens: `UI.census()`, menu: `UI.menu()`, verhaal: `UI.overview('verhaal')`, relaties: `UI.overview('relaties')`, audientie: `UI.audience(S.realms[0].id)`, nieuw: `UI.newWorld()`, tijden: `AGES_LIVE=true;App.setAge('winter',0);UI.times()`, tempokaart: `App.select({k:'person',id:S.towns[0].people[0].id});document.querySelector('.sp.vnu').click()`, kaal: `UI.clean(true)`,
  };
  for (const [a, b] of ALL) for (const [w, h] of [[a, b], [b, a]]) {
    await T.p.setViewportSize({ width: w, height: h }); await T.ev(`for(const k of ['--vt','--vb','--vz']) document.documentElement.style[${b === 667} ? 'setProperty' : 'removeProperty'](k,'0px'); const g=document.getElementById('glas'); if(g) g.hidden=${b === 667}; dispatchEvent(new Event('resize'))`); await T.rest(900); let out = [];
    for (const k in S) { await T.ev(`App.paused=${k !== 'tempo'}; App.select(null); if(UI.bare) UI.clean(false); if(Sheet.state!=='dicht') Sheet.close(); UI.category('kijken'); UI.clearNews(); ${S[k]}; UI.refresh(true)`); await T.rest(520); n++; const s = await T.small(), c = await T.cut(), r = b === 667 ? [] : await T.corners(); if (s.length) out.push(`${k} te klein: ${s.slice(0, 3).join(' | ')}`); if (c.length) out.push(`${k} afgekapt: ${c.slice(0, 4).join(' | ')}`); if (r.length) out.push(`${k} onder de hoek: ${r.slice(0, 3).join(' | ')}`); if (process.env.FOTO || k === 'hud' && a === 402) await T.p.screenshot({ path: `${__dirname}/../shots/ui_m${w}_${k}.png` }); }
    bad += out.length; console.log(`${w}x${h}: ${out.length ? '\n   ' + out.join('\n   ') : 'goed'}`);
  }
  console.log(`${n} schermen bekeken, ${bad ? bad + ' keer iets mis' : 'alles past'}`); await T.close(); process.exit(bad ? 1 : 0);
})();
