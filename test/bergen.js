// Mountains as part of the land: node test/bergen.js [seed]  -> shots/bergen.png (far, middle, near, crater, winter, a village at the foot)
const shot = require('./shot'), seed = +process.argv[2] || 11, { execSync } = require('child_process');
shot(async (p, snap) => {
  const run = js => p.evaluate(js); await run(`App.newWorld({seed:${seed},W:224,H:320,peoples:[0,2]}); for(let k=0;k<5000;k++)simStep(0.5); S.age={k:'dag',t0:S.time-9000,until:1e12,n:5,from:''}; S.sky=1;S.frost=0; S.time=Math.floor(S.time/DAY)*DAY+13*HOUR; S.weather={k:'helder',until:1e12,rain:0,wind:.2,cloud:.1}; tickClock(); App.paused=true; document.getElementById('ui').style.display='none'; 1`);
  const pk = await run(`(()=>{let b=-1,be=0;for(let i=0;i<G.N;i++)if(G.terr[i]===T.PEAK&&G.elev[i]>be){const x=i%G.W,y=(i/G.W)|0;if(x>30&&y>30&&x<G.W-30&&y<G.H-30){be=G.elev[i];b=i}}return [b%G.W,(b/G.W)|0]})()`);
  const names = [], take = async n => { await p.waitForTimeout(1300); await snap('bergen_' + n); names.push(n); };
  const view = (x, y, s) => run(`View.f=null;View.x=${x};View.y=${y};View.s=${s};View.clampPos();1`);
  await view(pk[0], pk[1], 2.6); await take('1'); await view(pk[0], pk[1], 7); await take('2'); await view(pk[0], pk[1] + 3, 16); await take('3'); await view(pk[0], pk[1] + 5, 34); await take('4');
  const t = await run(`(()=>{let b=null,bd=1e9;for(const t of S.towns)for(let i=0;i<G.N;i+=3)if(G.terr[i]>=T.MOUNTAIN&&G.terr[i]<=T.PEAK){const d=dist2(i%G.W,(i/G.W)|0,t.x,t.y);if(d<bd){bd=d;b=t}}return [b.x,b.y]})()`); await view(t[0], t[1], 12); await take('5');
  await run(`landDig(${pk[0]}.5,${pk[1]}.5,9,90);1`); await view(pk[0], pk[1], 9); await take('6');
  await run(`S.age.k='winter';S.frost=1.12;S.sky=-.36;tickClock();GL.seasonKey=-1;1`); await view(pk[0], pk[1], 7); await take('7');
  // a tap on a mountain must find the land that is seen there
  console.log('tik', await run(`(()=>{View.x=${pk[0]}+14;View.y=${pk[1]};View.s=12;let m=0,n=0;for(let k=0;k<400;k++){const x=${pk[0]}+14+(hash2(k,3)-.5)*30,y=${pk[1]}+(hash2(k,9)-.5)*20,sx=View.sx(x),sy=View.ly(x,y),g=View.gy(sx,sy);const vis=g<=y+.4;if(vis){n++;m=Math.max(m,Math.abs(g-y))}}return n+' van 400 plekken zichtbaar, grootste fout '+m.toFixed(2)+' tegel'})()`));
}, { w: 560, h: 330, dpr: 2, wait: 1200 }).then(() => { try { execSync(`python3 - <<'P'
from PIL import Image
import glob
fs = sorted(glob.glob('shots/bergen_*.png')); ims = [Image.open(f).convert('RGB') for f in fs]; w, h = ims[0].size; cols = 2; rows = (len(ims) + 1) // 2
sh = Image.new('RGB', (w * cols, h * rows))
for i, im in enumerate(ims): sh.paste(im, ((i % cols) * w, (i // cols) * h))
sh.resize((w * cols * 3 // 4, h * rows * 3 // 4), Image.LANCZOS).save('shots/bergen.png')
P`, { stdio: 'inherit', cwd: require('path').join(__dirname, '..') }); } catch (e) { console.log('vel mislukt'); } });
