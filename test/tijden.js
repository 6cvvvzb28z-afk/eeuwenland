// The long times and the craters, seen in the real game: node test/tijden.js   -> shots/tijden_*.png and one sheet shots/tijden.png
const shot = require('./shot'), { execSync } = require('child_process');
shot(async (p, snap) => {
  const run = js => p.evaluate(js); const hide = () => run(`document.getElementById('ui').style.display='none';document.getElementById('labels').style.display='none'`);
  await run(`App.newWorld({seed:11,W:224,H:320,peoples:[0,2]}); for(let k=0;k<9000;k++)simStep(0.5); App.paused=true; 1`); await hide();
  const t = await run(`(()=>{const t=S.towns.slice().sort((a,b)=>b.people.length-a.people.length)[0];return [t.x,t.y]})()`);
  const view = (s, dx = 0, dy = 0) => run(`View.x=${t[0] + dx};View.y=${t[1] + dy};View.s=${s};View.clampPos();1`);
  const hour = h => run(`S.time=Math.floor(S.time/DAY)*DAY+${h}*HOUR;tickClock();G.dirtyA=G.dirtyB=true;1`);
  const settle = async () => { await run(`for(let k=0;k<3;k++){GL.seasonKey=-1;} 1`); await p.waitForTimeout(1500); };
  const age = async (k, days) => { await run(`ageSet('${k}',20,true); for(let d=0;d<${days}*144;d++)simStep(0.5); 1`); };
  const names = [];
  const take = async (n) => { await settle(); await snap('tijden_' + n); names.push(n); };
  await view(14); await hour(13); await take('1_dageraad_middag');
  await age('dag', 4); await hour(0.5); await take('2_langedag_middernacht'); await hour(13); await take('3_langedag_middag');
  await age('schemer', 3); await hour(19); await take('4_schemering_avond');
  await age('winter', 4); await hour(13); await take('5_langewinter_middag'); await view(3.2); await take('5b_langewinter_ver'); await view(14);
  await age('nacht', 4); await hour(13); await take('6_langenacht_middag'); await hour(1); await take('7_langenacht_nacht');
  await age('dageraad', 4); await hour(10); await take('8_dageraad_na_winter');
  // craters: one in the plain, one in the mountains, and rain
  await run(`ageSet('dag',20,true);for(let d=0;d<300;d++)simStep(0.5);1`); await hour(13);
  const c = await run(`(()=>{landDig(${t[0]}+14.5,${t[1]}+3.5,5,60);return 1})()`); await view(14, 12, 3); await take('9_krater_droog');
  await run(`landWet(${t[0]}+14.5,${t[1]}+3.5,8,40);1`); await take('9b_krater_vol');
  const pk = await run(`(()=>{let b=-1,be=0;for(let i=0;i<G.N;i++)if(G.terr[i]===T.PEAK&&G.elev[i]>be){const x=i%G.W,y=(i/G.W)|0;if(x>30&&y>30&&x<G.W-30&&y<G.H-30){be=G.elev[i];b=i}}return [b%G.W,(b/G.W)|0]})()`);
  await run(`View.x=${pk[0]};View.y=${pk[1]};View.s=9;1`); await take('10_berg_voor'); await run(`landDig(${pk[0]}.5,${pk[1]}.5,13,110);1`); await take('10b_berg_na');
  console.log('klaar', names.length);
}, { w: 430, h: 300, dpr: 2, wait: 1200 }).then(() => { try { execSync(`python3 - <<'P'
from PIL import Image
import glob, os
fs = sorted(glob.glob('shots/tijden_*.png'), key=lambda f: (int(os.path.basename(f).split('_')[1].rstrip('b')), f))
ims = [Image.open(f).convert('RGB') for f in fs]; w, h = ims[0].size; cols = 3; rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (w * cols // 2, h * rows // 2), (0, 0, 0))
for i, im in enumerate(ims): sheet.paste(im.resize((w // 2, h // 2), Image.LANCZOS), ((i % cols) * w // 2, (i // cols) * h // 2))
sheet.save('shots/tijden.png'); print(len(ims), sheet.size)
P`, { stdio: 'inherit', cwd: require('path').join(__dirname, '..') }); } catch (e) { console.log('vel mislukt'); } });
