'use strict';
/* A town growing, as a film: a hundred years in twenty seconds.
   We know the whole world at a few moments: the empty land of the beginning (made again from the seed), the copies that Toen keeps every ten years (99_toen.js), and today. Everything near the town that
   differs between two such moments gets a moment of its own in between: a house the day it was built, a road, a felled wood or a canal somewhere along the way. That is played back on the real map.
   While the film runs S and G are a cardboard copy without people. The real world waits in Groei.real and comes back exactly as it was; nothing is saved in the meantime (App.demo).

   App.groei(town id, o)  start. o.tell(year, text, part) is called for the line of text, o.klaar(file) at the end: file = the film as mp4, or null when this phone cannot make one
   App.groeiStop()        stop and go back at once      Groei.on */
const Groei = { on: false, stop: false, real: null, secs: 20 };
const GROEIA = ['terr', 'elev', 'temp', 'moist', 'feat', 'grow', 'wear', 'road', 'scorch', 'flow', 'str', 'pit', 'kad', 'own'];
const GROEIW = ['wall', 'wall2', 'wall3', 'wall4', 'vs', 'dk', 'hv', 'hv2', 'kanaal'];

/* a world without people, in the light of a fine summer's noon, always the same moment of the day */
function groeiStil(s) {
  for (const k in s) if (Array.isArray(s[k]) && !/^(buildings|towns|realms|faiths|forts|polder|wonders|marks|scars|works|regrow|maps|annals|log|hist|boats)$/.test(k)) s[k] = [];
  s.boats = []; s.people = []; s.pById = new Map(); s.animals = []; if (s.nById) s.nById = new Map(); for (const t of s.towns) { t.n0 = t.people.length; t.people = []; t.fever = 0; t.siege = 0; } for (const b of s.buildings) { b.fire = 0; b.hp = 100; b.res = []; } s.bond = null; s.sel = null; s.eclipse = 0;
  s.age = { k: 'dag', t0: -1e9, until: 1e12, god: 0, n: 0, from: '' }; s.sky = 1; s.frost = 0; s.weather = { k: 'zon', rain: 0, snow: 0, wind: 0.25, t: 1e12 }; s.time = (Math.floor(s.time / YEAR) * 4 + 1) * DAY + HOUR * 12.6; return s;
}
const groeiTijd = s => { s.time = (Math.floor(s.time / YEAR) * 4 + 1) * DAY + HOUR * 12.6; };

/* the moments of which we know everything, oldest first: {t, get() -> [S, G]} */
async function groeiMomenten(t0) {
  const L = [], opt = S.opt, seed = S.seed || G.seed, W = G.W, H = G.H; L.push({ t: 0, get: async () => { newGame(Object.assign({}, opt || {}, { seed, W, H })); return [S, G]; } });
  if (typeof Toen !== 'undefined') for (const r of await Toen.sync()) if (!r.why && r.t > t0 - YEAR) L.push({ t: r.t, get: async () => { const q = await Toen.haal(r); loadParts(q); return [S, G]; } }); return L;
}

/* what has to change between two known moments a and b near the town, in order of time: [[t, kind, what]] */
function groeiPlan(a, b, R, tn, T0) {
  const E = [], W = a.G.W, N = R.w * R.h, near1 = new Float64Array(N).fill(Infinity), from = Math.max(a.t, T0), span = Math.max(1, b.t - from), inR = (x, y) => x >= R.x0 && y >= R.y0 && x < R.x0 + R.w && y < R.y0 + R.h, cx = tn.x, cy = tn.y, far = Math.hypot(R.w, R.h) * 0.42;
  const A0 = new Map(), B0 = new Map(); for (const q of a.S.buildings) if (inR(q.x, q.y)) A0.set(q.id, q); for (const q of b.S.buildings) if (inR(q.x, q.y)) B0.set(q.id, q);
  const mark = (q, t) => { for (let y = q.y - 1; y <= q.y + q.h; y++) for (let x = q.x - 1; x <= q.x + q.w; x++) if (inR(x, y)) { const i = (y - R.y0) * R.w + x - R.x0; if (t < near1[i]) near1[i] = t; } }, when = (q, t) => t > from && t <= b.t ? t : from + span * (0.06 + hash2(q.id, 7) * 0.88);
  for (const [id, q] of B0) { const o = A0.get(id); if (!o) { const t = when(q, q.built), up = q.type === 'house' && q.tier > 1 && q.done > t + YEAR * 2 && q.done <= b.t; mark(q, t); E.push([t, 'huis', Object.assign({}, q, { tier: up ? Math.max(1, q.tier - 1) : q.tier, prog: 1, up: 0 })]); if (up) E.push([q.done, 'huis', Object.assign({}, q, { prog: 1, up: 0 })]); } else if (o.type !== q.type || o.tier !== q.tier || o.race !== q.race || o.w !== q.w || o.sn !== q.sn || o.ry !== q.ry) E.push([when(q, q.done), 'huis', Object.assign({}, q, { prog: 1, up: 0 })]); }
  for (const [id, q] of A0) if (!B0.has(id)) { let t = from + span * (0.05 + hash2(id, 13) * 0.9); for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) if (inR(x, y)) t = Math.min(t, near1[(y - R.y0) * R.w + x - R.x0]); E.push([t - 0.01, 'weg', id]); }
  /* the land itself: beside a new house with the house, a road from the middle outwards, nature as it comes */
  const KA = GROEIA.filter(k => a.G[k] && b.G[k]), man = ['road', 'str', 'kad', 'terr']; for (let y = R.y0; y < R.y0 + R.h; y++) for (let x = R.x0; x < R.x0 + R.w; x++) {
    const i = y * W + x; let d = 0; for (const k of KA) if (a.G[k][i] !== b.G[k][i] && k !== 'grow' && k !== 'own') { d = man.includes(k) ? 2 : d || 1; if (d === 2) break; } if (!d) continue;
    const r = Math.min(1, Math.hypot(x - cx, y - cy) / far), n = near1[(y - R.y0) * R.w + x - R.x0]; let t = n < Infinity ? n - 0.02 : d === 2 ? from + span * clamp(r * 0.8 + hash2(x >> 2, y >> 2) * 0.16, 0.01, 0.99) : from + span * (0.02 + hash2(x >> 3, y >> 3) * 0.6 + hash2(x, y) * 0.36); if (t < from) t = from; E.push([t, 'grond', i]); }
  /* what belongs to the town as a whole: first the plan, later the ring, the harbour and the canal */
  const ta = a.S.tById.get(tn.id), tb = b.S.tById.get(tn.id); if (tb) { if (!ta) E.push([Math.max(from, tb.founded) - 0.03, 'stad', null]); GROEIW.forEach((k, n) => { if (tb[k] && JSON.stringify(ta && ta[k] || null).length !== JSON.stringify(tb[k]).length) E.push([from + span * (k.startsWith('wall') || k === 'vs' ? 0.34 + n * 0.13 : 0.5), 'deel', k]); }); }
  return E.sort((p, q) => p[0] - q[0]);
}

/* the film itself: a picture of the map with the year on it, for the phone to keep */
function groeiBand(canvas) {
  const MR = window.MediaRecorder; if (!MR || !canvas.captureStream) return null; const type = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => MR.isTypeSupported(t)); if (!type) return null;
  const wide = canvas.width >= canvas.height, c = document.createElement('canvas'); c.width = wide ? 1280 : 720; c.height = wide ? 720 : 1280; const x = c.getContext('2d', { alpha: false }), part = []; let rec; try { rec = new MR(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 9e6 }); } catch (e) { return null; } rec.ondataavailable = e => { if (e.data && e.data.size) part.push(e.data); };
  const font = getComputedStyle(document.documentElement).getPropertyValue('--pix') || 'monospace';
  return {
    start() { rec.start(1000); }, frame(jaar, naam, tekst) {
      const k = Math.max(c.width / canvas.width, c.height / canvas.height), w = canvas.width * k, h = canvas.height * k; x.imageSmoothingEnabled = k < 1; x.drawImage(canvas, (c.width - w) / 2, (c.height - h) / 2, w, h); const g = x.createLinearGradient(0, c.height - 200, 0, c.height); g.addColorStop(0, 'rgba(12,26,66,0)'); g.addColorStop(1, 'rgba(12,26,66,.82)'); x.fillStyle = g; x.fillRect(0, c.height - 200, c.width, 200);
      x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.font = `700 84px ${font}`; x.textAlign = 'left'; x.fillText(jaar, 44, c.height - 48); const at = 44 + x.measureText(jaar).width + 28; x.font = `700 34px ${font}`; x.fillText(naam, at, c.height - 84); x.font = '500 24px system-ui, sans-serif'; x.fillStyle = 'rgba(255,255,255,.9)'; let t = tekst || ''; while (t && x.measureText(t).width > c.width - at - 40) t = t.replace(/\s*\S*$/, ''); x.fillText(t === (tekst || '') ? t : t + '…', at, c.height - 48); x.textAlign = 'right'; x.font = `700 20px ${font}`; x.fillStyle = 'rgba(255,255,255,.6)'; x.fillText('Eeuwenland', c.width - 30, 40);
    }, stop: naam => new Promise(res => { rec.onstop = () => { const ext = type.includes('mp4') ? 'mp4' : 'webm'; res(part.length ? new File([new Blob(part, { type: type.split(';')[0] })], `${naam}.${ext}`, { type: type.split(';')[0] }) : null); }; try { rec.stop(); } catch (e) { res(null); } }),
  };
}

App.groeiStop = () => { Groei.stop = true; };
App.groei = async function (id, o = {}) {
  const tn = S.tById.get(id); if (Groei.on || !tn || App.demo || !App.started) return false; Groei.on = true; Groei.stop = false; if (App.filming) App.film(false); if (Toen && Toen.klaar) await Toen.klaar();
  const real = Groei.real = { S, G, rs: _rs, cam: [View.x, View.y, View.s], paused: App.paused, demo: App.demo }, now = real.S.time, T0 = tn.founded, years = Math.max(4, (now - T0) / YEAR), naam = tn.name, raf = () => new Promise(r => requestAnimationFrame(r)), fxo = FXON;
  /* what the camera has to see in the end */
  let ex = 9, ey = 7; for (const b of tn.blds) { if (b.type === 'field') continue; ex = Math.max(ex, Math.abs(b.x + b.w / 2 - tn.x) + 3); ey = Math.max(ey, Math.abs(b.y + b.h / 2 - tn.y) + 3); } const zoom = (x, y) => clamp(Math.min(View.w / (x * 2 + 5), View.h / (y * 2 + 5)), 5, 30), s1 = zoom(ex, ey), hw = Math.ceil(View.w / 2 / s1) + 5, hh = Math.ceil(View.h / 2 / s1) + 7, x0 = clamp(tn.x - hw, 0, G.W - 2), y0 = clamp(tn.y - hh, 0, G.H - 2), R = { x0, y0, w: Math.min(G.W, tn.x + hw) - x0, h: Math.min(G.H, tn.y + hh) - y0 };
  const news = (S.annals || []).filter(e => e[5] >= 3 && Math.hypot(e[3] - tn.x, e[4] - tn.y) < 26 && e[0] > T0 - YEAR), pop = (S.maps || []).map(m => { const q = m && m.t && m.t.find(z => z[0] === id); return q ? [m.y, q[3]] : null; }).filter(Boolean);
  let ok = false, file = null, band = null; try {
    App.paused = true; App.demo = true; App.follow(0); App.sel = null; App.busy = 1; FXON = false; FXQ.length = 0; Fx.length = 0; const M = await groeiMomenten(T0), take = async m => { const keep = [S, G, _rs]; await m.get(); const q = { S: groeiStil(S), G, t: m.t }; [S, G, _rs] = keep; return q; };
    /* today is known too, as a loose copy: the real one is never touched */
    const today = { t: now, S: null, G: real.G }, rs = Object.assign({}, real.S); rs.towns = real.S.towns.map(t => Object.assign({}, t)); rs.buildings = real.S.buildings.map(b => Object.assign({}, b)); rs.tById = new Map(rs.towns.map(t => [t.id, t])); rs.bById = new Map(rs.buildings.map(b => [b.id, b])); for (const t of rs.towns) { t.blds = t.blds.map(b => rs.bById.get(b.id)).filter(Boolean); t._i = null; } today.S = groeiStil(rs); today.S.time = now; groeiTijd(today.S);
    while (M.length > 1 && M[1].t <= T0) M.shift(); let a = await take(M[0]), n = 0; const speed = (now - T0) / Groei.secs; let T = Math.max(a.t, T0 - YEAR * 0.6), vx = 0, last = 0, said = '', sayT = 0, ni = 0, last1 = performance.now(); View.x = tn.x + 0.5; View.y = tn.y + 0.5; View.s = zoom(9, 6); View.cx = View.cy = 0; band = o.film === false ? null : groeiBand(GL.gl.canvas);
    for (const e of news) e[0] = e[0]; for (let k = 1; k <= M.length && !Groei.stop; k++) {
      const b = k < M.length ? await take(M[k]) : today; if (Groei.stop) break; const E = groeiPlan(a, b, R, tn, T0), KA = GROEIA.filter(q => a.G[q] && b.G[q]), pops = new Map(); let p = 0; S = a.S; G = a.G; for (let i = 0; i < G.N; i++) if (G.own) G.own[i] = b.G.own[i]; upAll(); G.dirtyC = true; if (k === 1) { drawFrame(performance.now() / 1000, 0.016); if (band) band.start(); } last1 = performance.now();
      const put = q => { const o0 = S.bById.get(q.id); if (o0) gone(q.id, true); S.buildings.push(q); S.bById.set(q.id, q); const t = S.tById.get(q.town); if (t) { t.blds.push(q); t._i = null; } for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const i = y * G.W + x; if (i < G.N) { G.bld[i] = q.id; if (G.feat[i]) { G.feat[i] = 0; markChunk(i); } } } if (q.type !== 'field') { q.prog = 0.05; pops.set(q.id, q); } G.dirtyB = true; }, gone = (id, stil) => { const q = S.bById.get(id); if (!q) return; S.bById.delete(id); const j = S.buildings.indexOf(q); if (j >= 0) S.buildings.splice(j, 1); const t = S.tById.get(q.town); if (t) { const z = t.blds.indexOf(q); if (z >= 0) t.blds.splice(z, 1); t._i = null; } pops.delete(id); for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) { const i = y * G.W + x; if (G.bld[i] === id) G.bld[i] = 0; } if (!stil) FXQ.length = 0; G.dirtyB = true; };
      const stad = () => { const z = b.S.tById.get(id); if (!z || S.tById.has(id)) return; const t = Object.assign({}, z, { blds: [], people: [], _i: null }); for (const q of GROEIW) if (t[q]) t[q] = Array.isArray(t[q]) ? [] : null; S.towns.push(t); S.tById.set(id, t); const r = b.S.rById.get(t.realm); if (r && !S.rById.has(r.id)) { S.realms.push(r); S.rById.set(r.id, r); } };
      while (!Groei.stop) {
        await raf(); const nu = performance.now(), dt = Math.min(0.05, (nu - last1) / 1000); last1 = nu; T = Math.min(b.t, T + speed * dt); let ga = 0; while (p < E.length && E[p][0] <= T) { const [, k2, q] = E[p++]; if (k2 === 'huis') { stad(); put(q); } else if (k2 === 'weg') gone(q); else if (k2 === 'stad') stad(); else if (k2 === 'deel') { const t = S.tById.get(id), z = b.S.tById.get(id); if (t && z) { t[q] = z[q]; t._i = null; } } else { for (const z of KA) a.G[z][q] = b.G[z][q]; markChunk(q); ga = 1; } }
        if (ga) { G.dirtyA = G.dirtyB = true; G.dirtyE = true; G.roadN = (G.roadN || 0) + 1; } for (const q of pops.values()) { q.prog = Math.min(1, q.prog + dt * 2.6); if (q.prog >= 1) pops.delete(q.id); }
        /* the camera goes back as the town grows */
        if (nu - last > 300) { last = nu; let x = 9, y = 6; const t = S.tById.get(id); if (t) for (const q of t.blds) { if (q.type === 'field') continue; x = Math.max(x, Math.abs(q.x + q.w / 2 - tn.x) + 3); y = Math.max(y, Math.abs(q.y + q.h / 2 - tn.y) + 3); } vx = zoom(x, y); } View.s += (Math.max(s1, vx || View.s) - View.s) * Math.min(1, dt * 1.5); View.x = tn.x + 0.5; View.y = tn.y + 0.5; View.f = null; View.cx = View.cy = 0;
        S.time = T; groeiTijd(S); const jaar = yearOf(Math.max(0, T)); while (ni < news.length && news[ni][0] <= T) { const e = news[ni++]; if (nu - sayT > 900) { said = e[2].split('. ')[0]; sayT = nu; } } if (said && nu - sayT > 3200) said = ''; let n2 = 0; for (const q of pop) if (q[0] <= jaar) n2 = q[1]; const regel = said || (n2 ? `${fmt(n2)} bewoners` : T < T0 ? 'Nog niemand' : '');
        drawFrame(nu / 1000, dt); if (o.tell) o.tell(jaar, naam, regel, clamp((T - T0) / (now - T0), 0, 1)); if (band) band.frame('' + jaar, naam, regel); if (T >= b.t) break;
      }
      a = b; if (b === today) break; n++;
    }
    ok = !Groei.stop; if (ok) { const t1 = performance.now(); while (performance.now() - t1 < 1600 && !Groei.stop) { await raf(); drawFrame(performance.now() / 1000, 0.016); if (band) band.frame('' + yearOf(now), naam, `${fmt(real.S.tById.get(id).people.length)} bewoners`); } }
  } catch (e) { console.error(e); ok = false; }
  /* back to the real world, exactly as it was */
  S = real.S; G = real.G; _rs = real.rs; RT.clear(); RTV++; GR.t = -1; GR.head = null; WADE.clear(); tickClock(); FXON = fxo; FXQ.length = 0; Fx.length = 0; App.demo = real.demo; App.paused = real.paused; App.busy = 0; [View.x, View.y, View.s] = real.cam; View.f = null; _look.clear(); upAll(); G.dirtyA = G.dirtyB = G.dirtyC = true; if (band) file = await band.stop(naam); Groei.real = null; Groei.on = false; if (window.UI && UI.refresh) UI.refresh(true); if (o.klaar) o.klaar(ok ? file : null, ok); return ok;
};
