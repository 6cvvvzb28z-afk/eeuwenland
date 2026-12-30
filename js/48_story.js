'use strict';
/* The memory of the world: a census of everything alive, and a written history in chapters. */

function census() {
  const race = [0, 0, 0, 0, 0], kinds = {}; for (const k of SPECK) kinds[k] = 0; for (const p of S.people) race[p.race]++; for (const a of S.animals) kinds[a.k] = (kinds[a.k] || 0) + 1;
  return { total: S.people.length + S.animals.length, people: S.people.length, animals: S.animals.length, race, kinds, towns: S.towns.length, realms: S.realms.length, faiths: S.faiths.length, born: S.born, dead: S.dead };
}

/* ---- important events are kept apart from the chronicle, which forgets small things ---- */
const KEEP2 = { kroon: 1, geloof: 1, vlag: 1, zwaard: 1, duif: 1, hart: 1, honger: 1, zegen: 1, ruine: 1, hand: 1, munt: 1, aar: 1, vuur: 1, ster: 1, boek: 1, huis: 1 };
const _addLog0 = addLog;
addLog = function (k, text, x, y, imp = 2, who = 0) {
  _addLog0(k, text, x, y, imp, who); if (!S.annals) S.annals = []; if (imp >= 3 || (imp === 2 && KEEP2[k])) { S.annals.push([Math.round(S.time), k, text, x | 0, y | 0, imp]); if (S.annals.length > 1600) { const i = S.annals.findIndex(a => a[5] < 3); S.annals.splice(i >= 0 ? i : 0, 1); } }
};

const storyTitle = () => `De kronieken van ${S.title || 'de wereld'}`;
const numWord = n => ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'][n] || fmt(n);
const lowFirst = s => /^(De|Het|Een|Een |In|Na|Oorlog|Vrede|Brand|Zendeling|Profeet|Koning|Koningin|Krijgsheer|Krijgsvrouwe|Woudheer|Woudvrouwe|Bergkoning|Bergkoningin|Oudste|Opstand|Hongersnood|Kerkscheuring|Niemand|Eerste|Vruchtbare|Vreemde)\b/.test(s) && !/^(Het [A-Z]|De [A-Z])/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;

/* Splits the years into chapters and turns the events of each chapter into running text. */
function story() {
  const A0 = S.annals || S.log.filter(l => l.imp >= 2).map(l => [l.t, l.k, l.text, l.x, l.y, l.imp]); if (!A0.length) return [];
  const yr = t => Math.floor(t / YEAR) + 1, now = yearNow(), pick1 = (a, s) => a[(hash2(s | 0, a.length * 7 + 3) * a.length) | 0];
  // chapter borders: about every 25 years, a little earlier when a new era starts
  const cuts = [1]; let last = 1; const eras = A0.filter(a => a[1] === 'boek' && / betreedt de /.test(a[2])).map(a => yr(a[0])); const step = now > 400 ? 50 : now > 150 ? 35 : 25; for (let y = 1; y <= now; y++) { if (y - last >= step || (y - last >= step * 0.6 && eras.includes(y))) { cuts.push(y); last = y; } }
  const popAt = y => { const t = (y - 1) * YEAR; let b = null; for (const h of S.hist) { if (h.t <= t + 1) b = h; else break; } return b ? b.n : 0; };
  const used = new Set(), out = [];
  for (let c = 0; c < cuts.length; c++) {
    const from = cuts[c], to = c + 1 < cuts.length ? cuts[c + 1] - 1 : now; let ev = A0.filter(a => { const y = yr(a[0]); return y >= from && y <= to; }); const big = ev.filter(a => a[5] >= 3); if (!ev.length && c < cuts.length - 1) continue;
    const n = k => ev.filter(a => a[1] === k).length, wars = ev.filter(a => /verklaart de oorlog/.test(a[2])).length, fell = ev.filter(a => /is niet meer/.test(a[2])).length, born = ev.filter(a => /is ontstaan/.test(a[2])).length, dis = ev.filter(a => /vulkaan|aardbeving|vallende ster|wervelwind|vloedgolf|draak|ziekte|droogte|spuwt|barst/i.test(a[2])).length, hung = n('honger'), faith = ev.filter(a => a[1] === 'geloof' && a[5] >= 3).length, p0 = popAt(from), p1 = to >= now ? S.people.length : popAt(to + 1);
    // a title that fits what happened
    const T1 = c === 0 ? ['De eerste vuren', 'Het begin', 'Toen de wereld nog leeg was'] : wars >= 3 ? ['Jaren van zwaard en vuur', 'De grote oorlogen', 'Bloed op de grens'] : dis >= 2 ? ['De toorn van de hemel', 'Rampjaren', 'Toen de aarde beefde'] : fell >= 1 ? ['De val van een kroon', 'Het einde van een rijk', 'Lege tronen'] : hung >= 2 ? ['De magere jaren', 'Honger in de dorpen'] : faith >= 2 ? ['De tijd van de profeten', 'Stemmen uit de hemel', 'Nieuwe goden'] : born >= 2 ? ['Nieuwe kronen', 'De rijken verdelen het land'] : p1 > p0 * 1.35 ? ['De jaren van groei', 'Volle dorpen', 'Kinderen in alle straten'] : wars === 0 ? ['De lange vrede', 'Stille jaren', 'Een tijd van rust'] : ['Kronen en karavanen', 'Tussen oorlog en handel', 'Het rad draait door']; let title = T1.find(q => !used.has(q)) || pick1(T1, from) + ' (vervolg)'; used.add(title);
    const P = [], add = (s, a) => P.push({ s, x: a ? a[3] : undefined, y: a ? a[4] : undefined, t: a ? a[0] : 0 });
    if (c === 0) add(pick1(['In het begin was er alleen water, steen en woud. Niemand die er een naam aan gaf.', 'Eerst waren er alleen de zee, de bergen en het geluid van de wind.', 'Voordat iemand de jaren telde, hoorde het land aan de dieren.'], S.seed)); else add(p0 ? `Het was het jaar ${from}. Er leefden ${fmt(p0)} zielen in de wereld${p1 > p0 * 1.3 ? ', en dat zouden er snel meer worden' : p1 < p0 * 0.85 ? ', maar niet voor lang' : ''}.` : `Het was het jaar ${from} en de wereld was leeg.`);
    // choose what is worth telling: everything big, and some of the smaller things
    let tell = big.slice(); const max = 16; if (tell.length > max) { const w = a => (/oorlog|verovert|niet meer|vulkaan|draak|Opstand|vallende ster|sticht |betreden/.test(a[2]) ? 2 : 0) + (/Eerste|eerste/.test(a[2]) ? 1 : 0) + hash2(a[0] | 0, a[3]) * 0.8; tell = tell.slice().sort((p, q) => w(q) - w(p)).slice(0, max); } else for (const a of ev.filter(q => q[5] < 3)) { if (tell.length >= Math.min(max, 9)) break; if (/kind van|gekozen tot|is de nieuwe|huwelijk|Eerste handel|ontmoet|Hongersnood|halfgod|liefdespijl|goud|oogst|akkers|vlucht/.test(a[2]) && hash2(a[0] | 0, a[4] + 1) < 0.62) tell.push(a); } tell.sort((p, q) => p[0] - q[0]);
    let prev = from, buf = '', anchor = null; const flush = () => { if (buf) add(buf, anchor); buf = ''; anchor = null; };
    tell.forEach((a, i) => {
      const y = yr(a[0]), d = y - prev; let s = a[2].replace(/\s+$/, ''); if (!/[.!?)]$/.test(s)) s += '.'; let lead = '';
      if (i === 0 || d > 6) { flush(); lead = pick1([`In het jaar ${y} gebeurde het: `, `Het jaar ${y}. `, `Jaar ${y}: `, d > 6 ? `${cap1(numWord(d))} jaar later, in ${y}: ` : `In het jaar ${y}: `], a[0]); } else if (d === 0) lead = pick1(['Nog datzelfde jaar: ', 'Kort daarna: ', '', 'En alsof dat niet genoeg was: ', '', 'Rond die tijd: '], a[0] + i); else if (d === 1) lead = pick1(['Een jaar later: ', 'Het volgende jaar: ', ''], a[0]); else lead = pick1([`${cap1(numWord(d))} jaar later: `, `In het jaar ${y}: `, `Pas in ${y}: `], a[0]);
      if (/^En alsof/.test(lead) && !/oorlog|vulkaan|aardbeving|ster|draak|ziekte|honger|brand|verlaten|stierf|sneuvelde/i.test(s)) lead = 'Kort daarna: '; buf += (buf ? ' ' : '') + (lead ? lead + lowFirst(s) : s); if (!anchor) anchor = a; prev = y; if (buf.length > 330) flush();
    }); flush();
    // smaller life between the big events
    const kids = ev.filter(a => /kind van/.test(a[2])).length, marr = ev.filter(a => /trouwd|huwelijk/.test(a[2])).length, extra = []; if (kids > 2) extra.push(`aan de hoven werden ${numWord(kids)} koningskinderen geboren`); if (marr > 1) extra.push(`er werden ${numWord(marr)} vorstelijke bruiloften gevierd`); if (n('munt')) extra.push(`de eerste karavanen trokken over de grenzen`); if (extra.length) add(`Intussen ging het gewone leven door: ${extra.join(', ').replace(/, ([^,]*)$/, ' en $1')}.`);
    if (c < cuts.length - 1) add(p1 > p0 * 1.2 ? pick1([`Toen deze jaren voorbij waren, telde de wereld ${fmt(p1)} zielen.`, `Zo groeiden de volkeren, tot er ${fmt(p1)} zielen leefden.`], from) : p1 < p0 * 0.85 ? `Aan het eind waren er nog ${fmt(p1)} zielen over.` : pick1([`En de seizoenen draaiden verder.`, `Niemand wist nog wat er komen zou.`, `De vuren bleven branden.`], from));
    else { const r = S.realms.slice().sort((a, b) => b.pop - a.pop)[0], k = r && S.pById.get(r.ruler); add(`En nu? Het is ${SEASON_NAMES[seasonNow()].toLowerCase()} in het jaar ${now}. Er leven ${fmt(S.people.length)} zielen in ${numWord(S.towns.length)} ${S.towns.length === 1 ? 'dorp' : 'dorpen'}${r ? `. Het machtigst is ${r.name}${k ? `, waar ${jobName(k)} ${k.name} regeert` : ''}` : ''}.${S.wars.length ? ` Er woedt oorlog.` : ` Er is vrede, voor nu.`}`); }
    out.push({ title, from, to, text: P });
  }
  return out;
}
