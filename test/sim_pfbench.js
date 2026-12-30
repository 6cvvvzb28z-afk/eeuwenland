// compares the old and new path finder: same reachability, cost and speed
const load = require('./load'); const E = load('49');
E(`newGame({W:224,H:320,seed:${+(process.argv[2]||1)}})`);
E(`globalThis.findPath2=${require('fs').readFileSync(process.argv[3] || '/tmp/ew/newpath.js', 'utf8')}`);
E(`globalThis.Q=[];for(let k=0;k<200000&&Q.length<20000;k++){const i=rint(G.N);if(!G.cost[i])continue;const R=k%10<8?12:45;const x=i%G.W,y=(i/G.W)|0,X=clamp(x+rint(R*2+1)-R,2,G.W-3),Y=clamp(y+rint(R*2+1)-R,2,G.H-3);if(!G.cost[Y*G.W+X]||G.region[Y*G.W+X]!==G.region[i])continue;Q.push([x,y,X,Y,k%3?0:1])}`);
E(`globalThis.pc=(s,p)=>{let c=0,o=s;for(const i of p){const d=Math.abs(i-o);c+=G.cost[i]*(d===1||d===G.W?1:1.414);o=i}return c}`);
for (let r = 0; r < 2; r++) console.log(E(`(()=>{const o={};for(const [n,f] of [['old',findPath],['new',findPath2]]){PF.nodes=0;const t=performance.now();let c=0,nul=0,len=0;const C=[];for(const q of Q){const p=f(q[0],q[1],q[2],q[3],3000,q[4]);if(!p){nul++;C.push(-1);continue}const v=pc(q[1]*G.W+q[0],p);C.push(v);c+=v;len+=p.length}o[n]={ms:+(performance.now()-t).toFixed(0),nodes:PF.nodes,nul,cost:Math.round(c),len};o[n+'C']=C}let worse=0,diffnull=0,bad=0;for(let i=0;i<Q.length;i++){if((o.oldC[i]<0)!==(o.newC[i]<0))diffnull++;if(o.newC[i]>o.oldC[i]*1.15+4)worse++;}
for(const q of Q.slice(0,4000)){const p=findPath2(q[0],q[1],q[2],q[3],3000,q[4]);if(!p)continue;let x=q[0],y=q[1];for(const i of p){const X=i%G.W,Y=(i/G.W)|0;if(Math.max(Math.abs(X-x),Math.abs(Y-y))!==1||!G.cost[i])bad++;x=X;y=Y}}
return JSON.stringify({old:o.old,new:o.new,worse,diffnull,bad,n:Q.length})})()`));
