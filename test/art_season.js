// node test/art_season.js : one town in winter by day, winter by night, autumn and summer
const run = require('./shot'), { execSync } = require('child_process'), path = require('path'); const dir = path.join(__dirname, '..', 'shots');
run(async (p, shot) => {
  await p.evaluate(`document.body.style.margin=0; App.newWorld({seed:2}); App.paused=true; for(let k=0;k<44*YEAR/0.25;k++) simStep(0.25); FXQ.length=0; [...document.body.querySelectorAll('*')].forEach(e=>{if(e.tagName!=='CANVAS'&&!e.querySelector('canvas'))e.style.visibility='hidden'}); 0`);
  const out = []; let i = 0; for (const [d, h] of [[1, 12], [1, 12], [1, 11], [0.45, 0]]) { await p.evaluate(`{const st=S.time, want=${h}; let n=0; for(let k=0;k<${d}*DAY/0.25;k++) simStep(0.25); while(Math.abs(((S.time%DAY)/HOUR)-${h || 22.5})>0.3&&n++<400) simStep(0.25); FXQ.length=0; const t=S.towns.slice().sort((a,b)=>b.people.length-a.people.length)[0]; View.x=t.x;View.y=t.y;View.s=30; 0}`); await p.waitForTimeout(1500); await shot('art_s' + i); out.push(path.join(dir, `art_s${i++}.png`)); }
  execSync(`convert ${out.join(' ')} +append -resize 1950x ${dir}/art_seasons.png`); out.forEach(f => require('fs').unlinkSync(f));
});
