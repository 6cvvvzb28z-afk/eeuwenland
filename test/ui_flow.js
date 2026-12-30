// Plays the game the way the player does, only by touching: start screen, new world, placing peoples, tapping around.  node test/ui_flow.js
const { open, W, H } = require('./ui_shot.js');
(async () => {
  const T = await open({ hash: '' }), step = async (n, f) => { try { await f(); await T.shot('f_' + n); const s = await T.small(), c = await T.cut(); if (s.length) console.log('   te klein:', s.join(' | ')); if (c.length) console.log('   afgekapt:', c.join(' | ')); } catch (e) { console.log(n, 'MISLUKT', e.message.split('\n')[0]); await T.shot('f_' + n + '_fout'); } };
  await T.rest(1500);
  await step('01start', async () => { }); await step('02nieuw', async () => { await T.tap('.startk .knop', 'Nieuwe wereld'); await T.rest(1500); }); await step('03opties', async () => { await T.tap('.seg button', 'Eilanden'); await T.tap('.kaartrij .knop', 'Andere kaart'); await T.rest(1300); });
  await step('04leeg', async () => { await T.tap('.seg button', 'Vasteland'); await T.tap('.ft .knop', 'Schep'); await T.rest(2500); });
  const land = () => T.ev(`(()=>{let b=-1,bs=-1e9;for(let k=0;k<4000;k++){const i=(Math.random()*G.N)|0,x=i%G.W,y=(i/G.W)|0;const sx=View.sx(x),sy=View.sy(y);if(sx<40||sx>${W}-40||sy<140||sy>${H}-330||G.region[i]<1||G.regionSize[G.region[i]]<900)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<900))continue;const s=siteScore(0,x,y);if(s>bs){bs=s;b=[sx,sy]}}return b})()`);
  await step('05mensen', async () => { await T.tap('.tt2', 'Mensen'); const q = await land(); await T.at(q[0], q[1]); await T.rest(500); console.log('   mensen op de kaart:', await T.ev('S.people.length')); });
  await step('06elfen', async () => { await T.tap('.tt2', 'Elfen'); const q = await land(); await T.at(q[0], q[1]); await T.rest(400); console.log('   bewoners:', await T.ev('S.people.length')); await T.tap('button.klaar'); });
  await step('07snel', async () => { await T.tap('.sp', '60'); await T.rest(9000); console.log('   jaar', await T.ev('yearNow()'), 'dorpen', await T.ev('S.towns.length'), 'snelheid', await T.ev('App.eff.toFixed(1)')); await T.tap('.sp', '1'); });
  await step('08dorp', async () => { const q = await T.ev(`(()=>{const t=S.towns[0]; return t?[View.sx(t.x+.5),View.sy(t.y)]:null})()`); if (!q) throw new Error('geen dorp'); await T.at(q[0], q[1]); await T.rest(700); });
  await step('09omhoog', async () => { const g = await T.p.locator('.grab').boundingBox(); await T.drag(g.x + 20, g.y + 8, g.x + 20, 130, 260); console.log('   stand:', await T.ev('Sheet.state')); });
  await step('10omlaag', async () => { const g = await T.p.locator('.grab').boundingBox(); await T.drag(g.x + 20, g.y + 8, g.x + 20, g.y + 380, 500, 200); console.log('   stand:', await T.ev('Sheet.state')); });
  await step('11inhoud', async () => { await T.drag(W / 2, H - 150, W / 2, H - 330, 300); console.log('   gescrold:', await T.ev('Sheet.bd.scrollTop')); await T.ev('Sheet.bd.scrollTop=0'); await T.drag(W / 2, H - 250, W / 2, H - 40, 200); console.log('   stand na omlaag trekken:', await T.ev('Sheet.state')); });
  await step('12inzoomen', async () => { await T.ev(`{const t=S.towns[0]; App.flyTo(t.x,t.y,34)}`); await T.rest(1300); const q = await T.ev(`(()=>{const p=S.people.find(p=>!p.inside&&View.sx(p.x)>50&&View.sx(p.x)<${W}-50&&View.sy(p.y)>180&&View.sy(p.y)<${H}-200); return p?[View.sx(p.x),View.sy(p.y-.4)]:null})()`); if (!q) throw new Error('niemand buiten'); await T.at(q[0], q[1]); await T.rest(600); console.log('   kaart:', await T.ev('Sheet.view&&Sheet.view.key')); });
  await step('13volg', async () => { await T.tap('.act', 'Volg'); await T.rest(300); await T.tap('.hd .rb:last-child'); await T.rest(500); console.log('   volgen:', await T.ev('App.followId')); });
  await step('14los', async () => { await T.tap('.chip .x'); await T.rest(300); await T.tap('.count'); await T.rest(500); });
  await step('15dicht', async () => { await T.at(W / 2, 250); await T.rest(400); console.log('   stand:', await T.ev('Sheet.state')); });
  await step('16menu', async () => { await T.tap('.top .sq'); await T.rest(300); await T.tap('.rij.wis', 'Geluid'); await T.tap('.act', 'Bewaar nu'); await T.rest(900); });
  await step('17werelden', async () => { await T.tap('.act', 'Werelden'); await T.rest(700); }); await step('18uitleg', async () => { await T.tap('.hd .back'); await T.rest(400); await T.tap('.act', 'Zo werkt het'); await T.rest(400); });
  await step('19verder', async () => { await T.tap('.hd .rb:last-child'); await T.rest(400); await T.tap('.top .sq'); await T.tap('.act', 'Beginscherm'); await T.rest(1500); });
  await step('20geladen', async () => { await T.tap('.startk .knop', 'Verder spelen'); await T.rest(1800); console.log('   bewoners na laden:', await T.ev('S.people.length')); });
  await T.close();
})();
