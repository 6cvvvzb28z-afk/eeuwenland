// reads a .cpuprofile and prints self time per function
const fs = require('fs'); const f = process.argv[2]; const p = JSON.parse(fs.readFileSync(f)); const self = new Map(); const dt = p.timeDeltas; const byId = new Map(p.nodes.map(n => [n.id, n]));
let tot = 0; for (let i = 0; i < p.samples.length; i++) { const n = byId.get(p.samples[i]); const k = n.callFrame.functionName + ' ' + n.callFrame.lineNumber; self.set(k, (self.get(k) || 0) + dt[i]); tot += dt[i]; }
const a = [...self].sort((x, y) => y[1] - x[1]).slice(0, +(process.argv[3] || 40)); for (const [k, v] of a) console.log((v / tot * 100).toFixed(1).padStart(6) + '%  ' + (v / 1000).toFixed(0).padStart(7) + 'ms  ' + k);
