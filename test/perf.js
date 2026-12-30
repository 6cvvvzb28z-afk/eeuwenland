// CPU cost of drawing and simulating with many people (GPU is software here, so only JS time counts)
const run = require('./shot');
run(async (p) => {
  const r = await p.evaluate(async () => {
    App.newWorld({ seed: 2 }); App.paused = true; for (const z of [0, 1, 2, 3, 4]) seedPeoples([z], 220); const out = {}; out.pop = S.people.length;
    for (let k = 0; k < 4 * DAY / 0.25; k++) simStep(0.25);
    const t0 = performance.now(); for (let k = 0; k < 200; k++) simStep(0.1); out.simPerSecAt01 = (performance.now() - t0) / 20; const t1 = performance.now(); for (let k = 0; k < 120; k++) simStep(0.5); out.simPerSecAt05 = (performance.now() - t1) / 60;
    const gl = GL.gl, tm = (s, x, y) => { View.s = s; View.x = x; View.y = y; chunksUpdate(999); const a = performance.now(); for (let k = 0; k < 40; k++) buildScene(k * 0.016, 0.016); const b = performance.now(); return +((b - a) / 40).toFixed(2); }; Spr = GL.atlas.R; SprM = GL.atlas.M; const t = S.towns.slice().sort((a, b) => b.people.length - a.people.length)[0]; out.sceneFar = tm(2, 112, 160); out.sceneMid = tm(8, t.x, t.y); out.sceneNear = tm(20, t.x, t.y);
    const c = performance.now(); for (let i = 0; i < G.cw * G.ch; i++) buildChunk(i, _cb.B); out.allChunks = +(performance.now() - c).toFixed(1); const d = performance.now(); upB(); out.upB = +(performance.now() - d).toFixed(2); const e = performance.now(); upC(); out.upC = +(performance.now() - e).toFixed(2); const f = performance.now(); labelsUpdate(1); out.labels = +(performance.now() - f).toFixed(2); out.town = t.people.length; return out;
  }); console.log(r);
});
