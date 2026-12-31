'use strict';
/* The long times. Eeuwenland has no ordinary years by nature: the sun has moods that last for years, and nobody in the world knows for how long.
     dageraad (a spring of a year or two)  ->  dag (the Long Day: the sun hardly sets, everything grows)  ->  schemer (an autumn)
     ->  winter (the Long Winter: years of snow and ice)  ->  now and then nacht (the Long Night: the sun does not rise)  ->  dageraad ...
   'gewoon' = ordinary years with four seasons and day and night: when a god wants it, or when the world was made that way (option ages: 0).
   A god can start any of them, for a number of years or until he says otherwise.

   State (saved with the world): S.age = {k, t0, until, god, n, from}, S.sky, S.frost, S.ageLog = [[k, time, god]].
   For everybody:
     ageNow()        the key of the time we live in
     CN              what the land is like now: 0 spring, 1 summer, 2 autumn, 3 winter (SN stays the quarter of the calendar year)
     DARK            how dark it is right now, 0 day .. 1 night (in the Long Night it is almost always 1, in the Long Day never)
     S.frost         how deep the winter is: 0 none, 1 an ordinary midwinter, 1.12 the Long Winter, 1.4 the Long Night
     S.sky           -1 the sun stays away .. 0 ordinary days .. 1 the sun stays
     iceAt(i)        is the water on this tile frozen (thick enough to walk on)?
     ageSet(k, years, god)   start a time; years undefined: nature decides how long, 0: until someone says otherwise
   If a function ageBegan(k, before, god) exists it is called when a time begins (the simulation can let its people react). */
const AGES = {
  gewoon: { n: 'Gewone jaren', kort: 'gewone jaren', s: -1, sky: 0, frost: -1, yrs: [0, 0], next: 'dageraad', icon: 'zon', uitleg: 'Vier seizoenen per jaar, dag en nacht wisselen elkaar af.' },
  dageraad: { n: 'De Dageraad', kort: 'de Dageraad', s: 0, sky: 0.12, frost: 0, yrs: [1, 2], next: 'dag', icon: 'zon', uitleg: 'De sneeuw smelt en alles loopt uit. Dag en nacht wisselen.' },
  dag: { n: 'De Lange Dag', kort: 'de Lange Dag', s: 1, sky: 1, frost: 0, yrs: [4, 8], next: 'schemer', icon: 'zon', uitleg: 'De zon gaat bijna niet onder. Jarenlang groeit alles.' },
  schemer: { n: 'De Schemering', kort: 'de Schemering', s: 2, sky: -0.1, frost: 0.1, yrs: [1, 2], next: 'winter', icon: 'zon', uitleg: 'De zon zakt. De laatste oogsten, de bladeren kleuren.' },
  winter: { n: 'De Lange Winter', kort: 'de Lange Winter', s: 3, sky: -0.36, frost: 1.12, yrs: [2, 4], next: 'dageraad', icon: 'sneeuw', uitleg: 'Jaren van sneeuw en ijs. De volken leven van hun voorraad.' },
  nacht: { n: 'De Lange Nacht', kort: 'de Lange Nacht', s: 3, sky: -1, frost: 1.4, yrs: [1, 2], next: 'dageraad', icon: 'ster', uitleg: 'De zon komt niet op. Koud en donker, en de wolven komen.' },
};
const AGE_KEYS = ['dageraad', 'dag', 'schemer', 'winter', 'nacht', 'gewoon'];
const AGE_NEWS = {
  gewoon: 'De jaren krijgen weer hun gewone gang: lente, zomer, herfst en winter',
  dageraad: 'De zon keert terug en het ijs breekt. De Dageraad is begonnen',
  dag: 'De zon wil niet meer ondergaan. De Lange Dag is begonnen',
  schemer: 'De zon zakt weer achter de heuvels. De Schemering is begonnen, en de ouden zeggen: de winter komt',
  winter: 'De eerste sneeuw blijft liggen. De Lange Winter is begonnen',
  nacht: 'De zon komt niet meer op. De Lange Nacht is begonnen',
};
let CN = 0, DARK = 0, _ageT = -1;
const ageNow = () => S && S.age ? S.age.k : 'gewoon';
let AGES_LIVE = true;                                        // the peoples know how to live through a Long Winter (since 0.5.0); a world made with option ages: 0 keeps ordinary years
const agesOn = () => AGES_LIVE && !(S && S.opt && S.opt.ages === 0);
/* how wintry an ordinary year is at this moment: 0 .. 1 */
function yearFrost() { const d = dayNow() % 4 + (S.time % DAY) / DAY; return d < 0.45 ? 1 - d / 0.45 : d > 2.72 ? Math.min(1, (d - 2.72) / 0.5) : 0; }
/* how light an hour is, 0 dark .. 1 full day, for a sky between -1 and 1 */
function dayLight(h, sky) {
  if (sky >= 0) { const d = h < 4.6 || h >= 22.5 ? 0 : h < 7.4 ? (h - 4.6) / 2.8 : h < 18.2 ? 1 : (22.5 - h) / 4.3; return d + (1 - d) * sky; }
  const sh = -sky * 8; return Math.min(clamp((h - 4.6 - sh) / 2.8, 0, 1), clamp((22.5 - sh - h) / 4.3, 0, 1));
}
/* how much winter lies on a tile: above 0 there is snow. An ordinary winter whitens the land up to the middle of the world, a Long Winter all but the warmest south, the Long Night everything. The ground (62_gl.js) uses the same numbers */
const snowAt = (i, w = S.frost || 0) => w * 0.6 + Math.max(0, w - 1) * 0.6 - G.temp[i] / 255 + (G.elev[i] - 150) * 0.0011;
function iceAt(i) { const f = S.frost || 0; return G.temp[i] / 255 - f * 0.24 - Math.max(0, f - 1) * 2.6 < 0.03; }
function ageInit() {
  if (S.age) return; const t = S.time;
  if (!agesOn()) S.age = { k: 'gewoon', t0: t, until: 1e12, god: 0, n: 0, from: '' };
  else if (t < YEAR * 0.5) S.age = { k: 'dageraad', t0: t, until: YEAR * (1.5 + rnd() * 0.5), god: 0, n: 0, from: '' };          // a new world wakes up in a spring; the first Long Day follows
  else S.age = { k: 'gewoon', t0: t, until: (Math.floor(t / YEAR) + 1) * YEAR, god: 0, n: 0, from: '', old: 1 };                 // a world from before the long times: after this year its first Dageraad begins
  S.sky = AGES[S.age.k].sky; S.frost = S.age.k === 'gewoon' ? yearFrost() : AGES[S.age.k].frost; if (!S.ageLog) S.ageLog = [[S.age.k, t, 0]];
}
function ageSet(k, years, god) {
  const A = AGES[k]; if (!A || !S) return false; if (!S.age) ageInit(); const before = S.age.k, n = S.age.n + 1;
  const len = years > 0 ? years : years === 0 ? 1e9 : k === 'gewoon' ? 1e9 : A.yrs[0] + rnd() * (A.yrs[1] - A.yrs[0]);
  if (before === k && S.age.t0 > 0) { S.age.until = S.time + len * YEAR; S.age.god = god ? 1 : 0; return true; }       // the same time, only for longer or shorter: it did not begin again
  S.age = { k, t0: S.time, until: S.time + len * YEAR, god: god ? 1 : 0, n, from: before };
  S.ageLog.push([k, S.time, god ? 1 : 0]); if (S.ageLog.length > 80) S.ageLog.shift();
  if (before !== k && S.weather) { const snow = k === 'winter' || k === 'nacht'; if (snow || k === 'dag') { S.weather.k = snow ? 'sneeuw' : 'helder'; S.weather.until = S.time + DAY * (0.9 + rnd() * 0.6); if (snow) S.weather.snow = Math.max(S.weather.snow || 0, 0.55); } }       /* it shows from the first moment: snow falls, or the sun breaks through */
  if (before !== k) { addLog(A.icon, AGE_NEWS[k], 0, 0, BIG(9)); fx('age', G.W / 2, G.H / 2, AGE_KEYS.indexOf(k)); if (typeof ageBegan === 'function') ageBegan(k, before, !!god); }
  return true;
}
/* which time follows by itself */
function ageNext() {
  const a = S.age; if (!agesOn()) return 'gewoon'; let nx = AGES[a.k].next;
  if (a.k === 'winter' && (S.ageLog || []).filter(q => q[0] === 'winter').length > 1 && rnd() < 0.4) nx = 'nacht';                // the first winter of a world never brings the Long Night
  return nx;
}
function agesClock() {
  if (!S) return; if (!S.age) ageInit(); let a = S.age; if (a.k === 'gewoon' && !a.god && a.until > 1e11 && agesOn()) a.until = (Math.floor(S.time / YEAR) + 1) * YEAR; if (S.time >= a.until) { const nx = ageNext(); ageSet(nx, nx === 'dag' && a.n < 2 ? 3 + rnd() : undefined); a = S.age; }       /* the first Long Day of a world is short: three to four years */
  const A = AGES[a.k], dt = (_ageT < 0 || S.time < _ageT ? 0 : Math.min(DAY, S.time - _ageT)) * (a.god ? 4 : 1); _ageT = S.time;       // when a god asks for it the sky obeys quickly, by nature it takes days
  if (S.sky === undefined) S.sky = A.sky; if (S.frost === undefined) S.frost = 0;
  S.sky += clamp(A.sky - S.sky, -dt / (DAY * 1.5), dt / (DAY * 1.5));
  if (A.frost < 0) { const y = yearFrost(); S.frost += clamp(y - S.frost, -dt / (DAY * 0.3), dt / (DAY * 0.3)); } else S.frost += clamp(A.frost - S.frost, -dt / (DAY * 2.2), dt / (DAY * (S.frost < 0.85 ? 0.8 : 1.7)));
  CN = A.s < 0 ? SN : A.s; DARK = 1 - dayLight(HN, S.sky);
}
/* how long this time has lasted, in whole years, starting at 1 */
const ageYear = () => S && S.age ? Math.floor((S.time - S.age.t0) / YEAR) + 1 : 1;
{ const f = tickClock; tickClock = function () { f(); agesClock(); }; }
/* for the painter: [season to draw, how far the change from the season before has come (0 .. 1.5), a number that changes whenever plants must be drawn again] */
function seasonLook() {
  const a = S.age, f = (S.time % DAY) / DAY; if (!a || a.k === 'gewoon') return [dayNow() % 4, f * 1.5, dayNow() * 7 + (f * 7 | 0)];
  const pr = clamp((S.time - a.t0) / DAY * (a.god ? 2.6 : 0.8), 0, 1.5); return [AGES[a.k].s, pr, 1e6 + a.n * 4096 + Math.round((S.frost || 0) * 12) * 16 + Math.min(8, pr * 6 | 0)];
}
/* where we are in the round of the seasons, as a number from 0 (spring) to 4, for the colour of the grass */
function seasonTurnAt() { const a = S.age; if (!a || a.k === 'gewoon') return dayNow() % 4 + (S.time % DAY) / DAY; const s = AGES[a.k].s, p = clamp((S.time - a.t0) / (DAY * 1.2), 0, 1); return p < 1 ? (s + 3 + 0.35 + p * 0.65) % 4 : s + 0.2; }
