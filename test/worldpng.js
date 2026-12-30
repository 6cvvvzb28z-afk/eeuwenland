const load = require('./load'); const fs = require('fs'); const { execSync } = require('child_process');
const E = load('29'); const seeds = process.argv.slice(2).length ? process.argv.slice(2) : ['1', '2', '3', '4'];
const imgs = [];
for (const s of seeds) {
  const t0 = Date.now();
  const [sd, kind = 'continent', W = 224, H = 320] = s.split(':').map((q, i) => i > 1 ? +q : q);
  E(`genWorld({W:${W},H:${H},seed:${sd},kind:'${kind}'})`);
  const ms = Date.now() - t0;
  const buf = Buffer.alloc(W * H * 3);
  const info = E(`(()=>{const c={};for(let i=0;i<G.N;i++){c[TERR[G.terr[i]].name]=(c[TERR[G.terr[i]].name]||0)+1}let tr=0;for(let i=0;i<G.N;i++)if(isTree(G.feat[i]))tr++;return JSON.stringify({c,tr,reg:G.regionSize.filter(x=>x>200)})})()`);
  console.log(s, ms + 'ms', info);
  const px = E(`(()=>{const o=new Uint8Array(G.N*3);const hx=s=>[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];const pal=TERR.map(t=>hx(t.map));for(let i=0;i<G.N;i++){let c=pal[G.terr[i]].slice();const x=i%G.W,y=(i/G.W)|0;if(!isWater(G.terr[i])&&x&&y){const s=1+(G.elev[i]-G.elev[i-1-G.W])*0.02;c=c.map(v=>v*Math.max(.6,Math.min(1.35,s)))}if(isTree(G.feat[i]))c=[c[0]*.62,c[1]*.72,c[2]*.6];if(G.feat[i]===F.IRON)c=[170,90,60];if(G.feat[i]===F.GOLD)c=[250,220,60];for(let k=0;k<3;k++)o[i*3+k]=Math.min(255,c[k])}return o})()`);
  for (let i = 0; i < px.length; i++) buf[i] = px[i];
  const f = `/tmp/w_${imgs.length}.ppm`; fs.writeFileSync(f, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), buf])); imgs.push(f);
}
execSync(`convert ${imgs.join(' ')} -filter point -resize 300% +append /home/claude/eeuwenland/shots/worlds.png`);
