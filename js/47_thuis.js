'use strict';
/* What people do indoors. The simulation only knows 'at home', 'asleep', 'having a meal'; here the household gets a life of its own: who stirs the pot, who reads to the children, who has words
   with whom. It is worked out from the hour, the house and the people in it, without dice and without changing anything, so the card of a person, the card of the house and the open house
   (68_binnen.js) always tell the same story.

   houseLife(b) -> [{p, k, q, zin}]  everybody who is inside: k = what, q = with or to whom (a person) or null, zin = in words, without a subject
   k: slaap wieg ziek eet kook werk vuur lees hoor speel ruzie stil praat bid muziek tel schuil | tap drink | juf leer | troon raad | smeed wacht | sta */
const THUISZ = {
  kook: ['roert in de soep', 'maakt thee van jonge blaadjes', 'braadt een worst boven het vuur', 'draait aan het spit', 'bakt pannenkoeken'],
  werk: ['spint wol', 'vlecht een mand van wilgentakken', 'poetst een helm tot hij glimt', 'slijpt een bot tot een mes', 'draait aan een klokje dat steeds voorloopt'],
  vuur: ['warmt zijn handen bij de haard', 'kijkt hoe het licht beweegt', 'rookt een pijp bij het vuur', 'pookt in het vuur en kijkt tevreden', 'zit met de voeten in een teiltje warm water'],
  lees: ['leest een boek', 'leest een gedicht van duizend jaar oud', 'leest een bouwtekening alsof het een roman is', 'kijkt plaatjes in een gestolen boek', 'leest een handleiding en is het er niet mee eens'],
  speel: ['speelt met een houten paardje', 'praat zachtjes met een plantje', 'bouwt een toren van stenen', 'vecht met een opgezette rat', 'haalt een speeltje uit elkaar'],
  tel: ['telt munten', 'telt de parels van een ketting', 'telt goud, voor de derde keer vandaag', 'telt tot vijf en begint opnieuw', 'telt knopen in een potje'],
};
const thuisZin = (k, r) => THUISZ[k][r] || THUISZ[k][0], zijn = p => p.male ? 'zijn' : 'haar';
function houseLife(b, who) {
  const L = [], out = [], put = (p, k, zin, q = null) => out.push({ p, k, q, zin }); if (!b) return out;
  /* who = everybody inside, when that is known already (68_binnen.js sorts all people by house once for a whole street) */
  if (who) L.push(...who); else { if (b.res && b.res.length) for (const id of b.res) { const p = S.pById.get(id); if (p && p.inside === b.id) L.push(p); } if (b.type !== 'house' || !L.length) { L.length = 0; for (const p of S.people) if (p.inside === b.id) L.push(p); } } if (!L.length) return out; L.sort((x, y) => x.id - y.id);
  const h = hourNow(), u = Math.floor(S.time / (HOUR * 2)), home = b.type === 'house' || b.type === 'kantoor' || b.type === 'pakhuis', R = b.race, done = new Set(), say = (p, k) => { let z = thuisZin(k, R); if (!p.male) z = z.replace('zijn ', 'haar '); return z; };
  const baby = p => p.job === 'kind' && ageOf(p) < RACES[p.race].adult * 0.1, up = p => p.act !== A.SLEEP && !baby(p), big = L.filter(p => up(p) && isAdult(p)), kids = L.filter(p => up(p) && !isAdult(p)), free = p => !done.has(p.id) && p.act !== A.EAT && p.act !== A.HEAL, take = (p, k, z, q) => { done.add(p.id); put(p, k, z, q); };
  for (const p of L) if (baby(p)) take(p, 'wieg', p.act === A.SLEEP ? 'slaapt in de wieg' : 'ligt in de wieg en lacht'); else if (p.act === A.SLEEP) take(p, 'slaap', p.sick ? 'is ziek en slaapt' : 'slaapt'); else if (p.sick && home) take(p, 'ziek', 'ligt ziek in bed');
  if (!home) {
    for (const p of L) { if (done.has(p.id)) continue; const a = p.act;
      if (b.type === 'inn') { if (p.g === 'serve') take(p, 'tap', 'schenkt in'); else if (a === A.MUSIC) take(p, 'muziek', 'speelt voor de gasten'); else { const q = L.find(z => z.id > p.id && !done.has(z.id) && up(z) && z.g !== 'serve' && z.act !== A.MUSIC), r = hash2(p.id, u); if (q && r < 0.6) { take(p, 'praat', `proost met ${q.name}`, q); take(q, 'praat', `proost met ${p.name}`, p); } else take(p, 'drink', 'drinkt iets'); } }
      else if (b.type === 'school') take(p, p.g === 'teach' ? 'juf' : 'leer', p.g === 'teach' ? 'geeft les' : hash2(p.id, u) < 0.12 ? 'kijkt naar buiten' : 'zit in de klas'); else if (b.type === 'hall' || b.type === 'castle') take(p, p.job === 'vorst' ? 'troon' : 'raad', p.job === 'vorst' ? 'bestuurt het rijk' : 'zit in de raad');
      else if (b.type === 'temple') take(p, a === A.PREACH ? 'preek' : 'bid', a === A.PREACH ? 'houdt een dienst' : 'bidt'); else if (a === A.EAT) take(p, 'eet', 'eet'); else if (b.type === 'smith') take(p, 'smeed', 'smeedt'); else if (p.army || p.job === 'soldaat') take(p, 'wacht', hash2(p.id, u) < 0.5 ? 'poetst de wapens' : 'dobbelt om een klusje'); else take(p, 'sta', ''); } return out;
  }
  for (const p of L) if (!done.has(p.id) && p.act === A.EAT) take(p, 'eet', h < 10 ? 'ontbijt' : h < 15 ? 'eet tussen de middag' : 'eet'); for (const p of L) if (!done.has(p.id) && p.act === A.HEAL) { const q = p.oth && S.pById.get(p.oth); take(p, 'sta', q ? `zorgt voor ${q.name}` : 'zorgt voor een zieke', q || null); }
  for (const p of L) if (!done.has(p.id) && p.g === 'hide') take(p, 'schuil', isAdult(p) ? 'houdt de deur dicht' : 'zit onder de tafel');
  /* somebody cooks when the meal is near or others are at the table already */
  if (h > 11 && h < 12.8 || h > 16.3 && h < 18.6 || h > 6 && h < 7.4) { const c = big.filter(free), p = c[c.length ? (hash2(b.id, dayNow()) * c.length) | 0 : 0]; if (p) take(p, 'kook', say(p, 'kook')); }
  /* a couple that is not happy has words, and the children hear it */
  for (const p of big) { const q = p.spouse && big.find(z => z.id === p.spouse); if (!q || p.id > q.id || !free(p) || !free(q)) continue; const sour = (90 - p.mood - q.mood) / 90 + (has(p, 'drift') ? 0.2 : 0) + (has(q, 'drift') ? 0.2 : 0) - (has(p, 'vrede') || has(q, 'vrede') ? 0.3 : 0); if (hash2(p.id * 7 + q.id, u) < 0.03 + clamp(sour, 0, 0.6)) { take(p, 'ruzie', `heeft ruzie met ${q.name}`, q); take(q, 'ruzie', `heeft ruzie met ${p.name}`, p); for (const c of kids) if (free(c)) take(c, 'stil', 'is heel stil'); } }
  /* a story for the children, in the evening */
  const teller = h > 17.5 || h < 6 ? big.filter(free).sort((x, y) => (y.job === 'oud') - (x.job === 'oud') || x.id - y.id)[0] : null, ears = kids.filter(free); if (teller && ears.length && hash2(b.id, dayNow() + 3) < 0.75) { take(teller, 'lees', `vertelt een verhaal aan ${ears.length > 1 ? 'de kinderen' : ears[0].name}`, ears[0]); for (const c of ears) take(c, 'hoor', `luistert naar een verhaal van ${teller.name}`, teller); }
  for (const c of kids) if (free(c)) take(c, 'speel', say(c, 'speel'));
  const rest = big.filter(free); for (const p of rest) { if (done.has(p.id)) continue; const r = hash2(p.id, u + 11), q = rest.find(z => z.id !== p.id && !done.has(z.id));
    if (q && r < 0.34) { take(p, 'praat', `praat met ${q.name}`, q); take(q, 'praat', `praat met ${p.name}`, p); } else if (has(p, 'kunst') && r < 0.6 || p.job === 'bard') take(p, 'muziek', 'maakt muziek'); else if (p.faith && (has(p, 'vroom') || p.dev > 70) && r < 0.62) take(p, 'bid', 'bidt bij een kaars'); else if (has(p, 'wijs') && r < 0.8) take(p, 'lees', say(p, 'lees')); else if (p.job === 'handel' && r < 0.75) take(p, 'tel', say(p, 'tel')); else if (r < 0.7) take(p, 'werk', say(p, 'werk')); else take(p, 'vuur', say(p, 'vuur')); }
  return out;
}
/* the card of somebody who is at home says what he does there */
{ const f = doingText; doingText = function (p) { if (!p.inside || p.path || p.foe || p.foeA || p.act !== A.SIT && p.act !== A.SLEEP && p.act !== A.IDLE && p.act !== A.DRINK) return f(p); const b = S.bById.get(p.inside), q = b && (b.type === 'house' || b.type === 'kantoor' || b.type === 'inn') && houseLife(b).find(z => z.p === p); return q && q.zin ? q.zin : f(p); }; }
