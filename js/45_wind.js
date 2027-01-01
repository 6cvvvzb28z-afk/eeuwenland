'use strict';
/* One wind for the whole world. S.windA = where it blows to (radians on the map: 0 = east, a quarter further = south), S.weather.wind = how hard: 0 still, 0.4 an ordinary day, 1.2 a storm, 2.1 what a god can do.
   It has a way of its own: every world has a direction that it likes best, every season turns away from that a little and has a strength of its own, and rough weather makes it harder.
   A sweep of the god's finger takes it over for about a season (sweepWind); after that it turns back by itself, slowly. A tap makes it lie down.
   S.wind = {b: the direction this world likes best, a: where it wants to blow this season, d: the day that belongs to, g: until when the god holds it, ga, gv: what the god wants}
   Whatever hangs in the air calls windMove, whatever sails asks windSail, whatever spreads from tile to tile takes WIND8. The pictures and the finger are in 69_wind.js. */
const WINDS = [0.36, 0.25, 0.54, 0.44];      /* an ordinary spring, summer, autumn and winter */
const windAt = () => { if (S.windA === undefined) S.windA = rnd() * 6.283; return S.windA; }, windNow = () => S.weather.wind || 0;
/* for the eight directions of DIR8: above 1 with the wind, below 1 against it */
const WIND8 = new Float32Array(8).fill(1);
/* from angle a towards angle b, the short way round, at most d */
function turnTo(a, b, d) { let c = (b - a) % 6.28319; if (c > 3.14159) c -= 6.28319; else if (c < -3.14159) c += 6.28319; return a + clamp(c, -d, d); }
function windTick(dt) {
  const w = S.weather, q = S.wind || (S.wind = { b: windAt(), a: windAt(), d: DN, g: 0, ga: 0, gv: 0 }), god = S.time < q.g; if (w.wind === undefined) w.wind = 0.3; if (q.d !== DN) { q.d = DN; q.a = q.b + rrange(-1.1, 1.1); }
  const own = Math.max(0.04, WINDS[CN] + (w.k === 'storm' ? 0.75 : w.k === 'regen' ? 0.2 : w.k === 'sneeuw' ? 0.12 : w.k === 'mist' ? -0.3 : 0) + 0.1 * Math.sin(S.time * 0.11 + q.b * 9)), v = god ? q.gv : own, u = dt * (god ? 1.9 : 0.03);
  S.windA = turnTo(windAt() % 6.28319, god ? q.ga : q.a, dt * (god ? 2.4 : 0.035)); w.wind += clamp(v - w.wind, -u, u); if (w.k === 'mist' && w.wind > 0.9) w.until = Math.min(w.until, S.time + 3);          /* a hard wind blows the mist away */
  const c = Math.cos(S.windA) * w.wind, s = Math.sin(S.windA) * w.wind; for (let k = 0; k < 8; k++) WIND8[k] = Math.max(0.12, 1 + 0.55 * (DIR8[k][0] * c + DIR8[k][1] * s) / (k < 4 ? 1 : 1.414));
}
TICKS.push(windTick);
/* what hangs in the air goes along: k = how much wind it catches, in tiles a second */
function windMove(w, k, dt) { const v = windNow() * k * dt; w.x = clamp(w.x + Math.cos(S.windA) * v, 1, G.W - 2); w.y = clamp(w.y + Math.sin(S.windA) * v, 1, G.H - 2); }

/* ---- the god ---- */
Object.assign(POWER_INFO, { waai: { n: 'Wind', uitleg: 'Veeg en de wind waait die kant op. Tik en hij gaat liggen.', reach: false, brush: true, leeg: 'De wind gaat liggen. Vlaggen en zeilen hangen slap.' } });
const Sweep = { on: 0, a: 0, v: 0 };
/* from (x0, y0) to (x1, y1) on the map, v = how hard, 0..1 */
function sweepWind(x0, y0, x1, y1, v) { Sweep.on = 1; Sweep.a = Math.atan2(y1 - y0, x1 - x0); Sweep.v = 0.3 + 1.8 * clamp(v, 0, 1); try { return godAct('waai', x1, y1, 0); } finally { Sweep.on = 0; } }
POWER.waai = (x, y) => {
  if (!S.wind) windTick(0); const q = S.wind, on = Sweep.on, was = windNow(); q.g = S.time + DAY * (0.9 + rnd() * 0.25); q.ga = on ? Sweep.a : windAt(); q.gv = on ? Sweep.v : 0; fx('waai', x, y, q.gv);
  const t = townsIn(x, y, 30)[0] || S.towns[0]; if (t && (on ? q.gv > 1.2 : was > 0.5) && fresh('godwind', 5)) addLog('wolk', on ? `De wind draait en wakkert aan. In ${t.name} klapperen alle luiken` : `De wind valt ineens weg. In ${t.name} kun je een blad horen vallen`, t.x, t.y, 1); return on ? 1 : 0;
};
const WINDNAAR = ['oosten', 'zuidoosten', 'zuiden', 'zuidwesten', 'westen', 'noordwesten', 'noorden', 'noordoosten'];
const windSay = () => { const q = S.wind, v = q.gv; return `Er waait nu een ${v < 0.7 ? 'zachte' : v < 1.2 ? 'stevige' : v < 1.75 ? 'harde' : 'stormachtige'} wind naar het ${WINDNAAR[Math.round((q.ga + 6.28319) / 0.785398) % 8]}.`; };

/* ---- who listens ---- */
/* ships: faster before the wind, slower against it, and with slack sails they have to row. The dwarfs sail by steam and hardly notice, the orcs have oars */
const SAIL = [1, 1, 0.2, 0.7, 1];
function windSail(r, dx, dy) { const v = windNow(), l = Math.sqrt(dx * dx + dy * dy); if (l < 0.01) return 1; const c = (dx * Math.cos(S.windA) + dy * Math.sin(S.windA)) / l, k = SAIL[r] === undefined ? 1 : SAIL[r]; return clamp(1 + k * (v < 0.12 ? -0.25 : v * c * (c > 0 ? 0.42 : 0.28)), 0.45, 1.9); }
{ const f = boatMove; boatMove = function (b, dt) { const P = b.path, k = b.pi; return f(b, P && k < P.length ? dt * windSail(b.r, P[k] - b.x, P[k + 1] - b.y) : dt); }; }
{ const f = fleetShip; fleetShip = function (b, dt) { const a = S.aById.get(b.vl), q = a && a.sea; if (!q || q.st !== 'vaart' || b.st !== 'vloot' || !(b.vs >= 0)) return f(b, dt); const [x, y] = wayPoint(q.w, b.vs), [X, Y] = wayPoint(q.w, Math.min(q.len, b.vs + 2)); return f(b, dt * windSail(b.r, X - x, Y - y)); }; }
/* mills grind more in a good wind, and hardly anything when it is still */
const millWind = () => clamp(0.35 + 1.7 * windNow(), 0.2, 2.2);
{ const f = harvestOf; harvestOf = function (b, t) { const n = f(b, t); return b.kind === 'graan' && doneB(t, 'mill') ? Math.max(1, Math.round(n * (1 + 0.25 * millWind()) / 1.25)) : n; }; }
