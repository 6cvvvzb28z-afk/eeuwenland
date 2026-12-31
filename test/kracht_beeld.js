// The great powers in the real game, in landscape like the player holds it.  node test/kracht_beeld.js kernbom[:reach[:zoom[:t1,t2,...]]] ...
//   env: W=874 H=402 SEED=5 JAREN=25 UUR=11 NAAM=proef
const run = require('./shot'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process'), E = process.env, SHOTS = [], SEED = +(E.SEED || 5), YRS = +(E.JAREN || 25), HOUR0 = +(E.UUR || 11), world = `/tmp/kr/wereld_${SEED}_${YRS}.json`;
run(async (p, shot) => {
  if (!fs.existsSync(world)) { fs.mkdirSync('/tmp/kr', { recursive: true }); const load = require('./load'), S0 = load('49'); S0(`newGame({W:320,H:448,seed:${SEED}}); S.title='Proefland'; globalThis.seedP=(r,n)=>{let b=-1,bs=-1e9;for(let k=0;k<900;k++){const i=rint(G.N),x=i%G.W,y=(i/G.W)|0;if(G.regionSize[Math.max(0,G.region[i])]<3000)continue;if(S.people.some(p=>dist2(p.x,p.y,x,y)<1600))continue;const s=siteScore(r,x,y);if(s>bs){bs=s;b=i}}godPeople(r,b%G.W,(b/G.W)|0,n)}; for(const r of [0,1,2,3,4,0,1,2])seedP(r,24); for(let k=0;k<${YRS}*YEAR/0.25;k++) simStep(0.25)`); fs.writeFileSync(world, S0('saveString()')); }
  const str = fs.readFileSync(world, 'utf8');
  for (const arg of process.argv.slice(2)) {
    const [k, R = '7', z = '9', ts = '0.6,1.5,3,6,10'] = arg.split(':');
    await p.evaluate(([s, h]) => { loadString(s); App.demo = false; App.slot = 'proef'; App.sel = null; App.follow(0); App.tool = null; App.mode = ''; _look.clear(); FXQ.length = 0; Blasts.length = 0; Fx.length = 0; while (Math.abs(hourNow() - h) > 0.4) simStep(0.25); S.weather.k = 'helder'; S.weather.until = S.time + DAY; S.weather.rain = 0; S.weather.cloud = 0.2; FXQ.length = 0; upAll(); App.started = true; App.speed = 1; App.paused = true; document.getElementById('ui').style.display = 'none'; }, [str, HOUR0]);
    await p.evaluate(([k, R, z, at]) => { const t = S.towns.slice().sort((a, b) => b.people.length - a.people.length)[0]; window.__t = [t.x + 0.5, t.y + 0.5]; if (at) window.__t = eval(at); View.s = z; View.x = __t[0]; View.y = __t[1]; View.f = null; }, [k, R, +z, E.OP || '']); await p.waitForTimeout(1200);
    await p.evaluate(([k, R]) => { App.paused = false; godAct(k, __t[0], __t[1], R); window.__s0 = 0; window.__c = performance.now(); }, [k, +R]);
    // software drawing is slow: the clock of the game is stepped by hand, so that every picture shows the wanted second
    await p.evaluate(() => { App.paused = true; }); let now = 0; const n = E.NAAM || 'kr_' + k;
    for (const t of ts.split(',').map(Number)) { await p.evaluate(([from, to]) => { App.paused = false; const st = 0.04; for (let q = from; q < to - 1e-6; q += st) { simStep(st); fxTake(); for (const b of Blasts) b.t += st; for (const f of Fx) { f.t += st; if (!f.fall && f.t > 0) { f.x += f.vx * st; f.y += f.vy * st; f.vz -= f.g * st; f.z = Math.max(0, f.z + f.vz * st); } } for (let i = Fx.length - 1; i >= 0; i--) if (Fx[i].t > Fx[i].d) Fx.splice(i, 1); if (View.f) { View.f.t += st / View.f.d; camera(0.0001); } if (typeof blastStep === 'function') blastStep(st); } App.paused = true; }, [now, t]); now = t; await p.waitForTimeout(+(E.WACHT || 900)); const f = `${n}_${z}_${t}`; await shot(f); SHOTS.push(f); }
    console.log(k, R, await p.evaluate(`S.people.length+' mensen, '+S.towns.length+' dorpen, vuur '+S.fires.length+', '+S.log.slice(-6).map(l=>l.text).join(' | ')`));
  }
}, { w: +(E.W || 874), h: +(E.H || 402), dpr: +(E.DPR || 1), wait: 600 }).then(() => {
  // all pictures of this run side by side in one sheet
  if (SHOTS.length < 2 || E.LOS) return; const py = `import sys,os\nfrom PIL import Image\nr=sys.argv[1]; o=sys.argv[2]; L=sys.argv[3:]\nim=[Image.open(os.path.join(r,f+'.png')).convert('RGB') for f in L]; w,h=im[0].size; c=2; S=Image.new('RGB',(c*w,-(-len(im)//c)*h))\nfor i,x in enumerate(im): S.paste(x,((i%c)*w,(i//c)*h))\nS.save(os.path.join(r,o+'.png'))\nfor f in L: os.remove(os.path.join(r,f+'.png'))`;
  const o = E.BLAD || 'kr_blad', r = spawnSync('python3', ['-c', py, path.join(__dirname, '..', 'shots'), o, ...SHOTS], { encoding: 'utf8' }); console.log(r.stderr || 'shots/' + o + '.png');
});
