// npm test : runs every simulation test one after the other and says in one line each whether it is fine.
// node test/all.js [--snel] [--beeld]   --snel = short runs, --beeld = also the tests in Chrome
const { spawnSync } = require('child_process'), path = require('path'), fs = require('fs');
const snel = process.argv.includes('--snel'), beeld = process.argv.includes('--beeld');
const T = [
  ['namen botsen niet', 'sim_names.js', []],
  ['velden hebben één betekenis', 'sim_fields.js', []],
  ['alle namen bestaan', 'sim_undef.js', []],
  ['rivieren', 'sim_river.js', []],
  ['wereld 1, continent', 'run.js', ['5', snel ? '20' : '60']],
  ['wereld 2, eilanden', 'run.js', ['11', snel ? '10' : '40', 'eilanden']],
  ['wereld 3, pangea, grove stappen', 'run.js', ['8', snel ? '10' : '40', 'pangea', '0.5']],
  ['krachten', 'powers.js', []],
  ['gesprekken', 'audience.js', []],
  ['regeringen', 'gov.js', ['3', snel ? '15' : '60']],
  ['verhaal', 'story.js', ['5', snel ? '20' : '60']],
  ['verhaal kent al het nieuws', 'story_lines.js', ['7', '10']],
  ['bruggen', 'sim_bridges.js', ['1', snel ? '15' : '40']],
  ['land met hoogte', 'land.js', []],
  ['gebeden', 'pleas.js', ['40']],
  ['soorten soldaten', 'sim_units.js', []],
  ['veldslagen', 'sim_battle.js', []],
  ['belegeringen', 'sim_siege.js', []],
  ['veroverde steden', 'sim_spoils.js', []],
  ['koningshuizen', 'sim_huizen.js', []],
  ['bruiloften', 'sim_bruiloft.js', []],
  ['strijd om de troon', 'sim_troon.js', []],
  ['vetes', 'sim_vetes.js', []],
  ['polders', 'polder.js', ['5']],
  ['handelssteden', 'hanze.js', []],
  ['samen wonen', 'sim_samen.js', ['kort']],
  ['vloten en landingen', 'vloot.js', ['kort']],
  ['zeeslagen', 'zeeslag.js', []],
  ['koloniën', 'kolonie.js', []],
  ['oceaan en vrijheid', 'oceaan.js', []],
  ['burchten', 'burcht.js', ['5']],
  ['kanalen', 'kanaal.js', ['5']],
  ['rivieren verleggen', 'rivier.js', ['5']],
  ['de zee', 'zee.js', ['12', '5', '0.5', '320', '448', 'eilanden', 'kort']],
];
if (beeld) T.push(['volk neerzetten met snelle tikken', 'ui_plaats.js', []], ['terug in de tijd', 'ui_terug.js', []], ['snelle tweede start', 'start_snel.js', []], ['wereld als bestand', 'export.js', []], ['opslaan', 'save.js', []], ['tekensnelheid', 'perf.js', []], ['zoomen', 'zoom.js', ['14', '5']]);
let bad = 0;
for (const [name, file, args] of T) {
  if (!fs.existsSync(path.join(__dirname, file))) continue; const t = Date.now(), r = spawnSync(process.execPath, [path.join(__dirname, file), ...args], { encoding: 'utf8', timeout: 600000, maxBuffer: 1 << 26 }), out = (r.stdout || '') + (r.stderr || '');
  const err = r.status !== 0 || /ERROR in year|PAGEERROR|TypeError|ReferenceError|SyntaxError|AssertionError|RangeError/.test(out) || (file === 'sim_names.js' && !/ 0 botsingen/.test(out)); if (err) bad++;
  console.log((err ? 'FOUT  ' : 'goed  ') + name.padEnd(34) + ((Date.now() - t) / 1000).toFixed(1) + ' s'); if (err) console.log(out.split('\n').filter(l => /Error|ERROR|FOUT|assert|at /.test(l)).slice(0, 14).map(l => '      ' + l.slice(0, 220)).join('\n'));
}
console.log(bad ? `\n${bad} van ${T.length} proeven gaan fout` : `\nAlle ${T.length} proeven goed`); process.exit(bad ? 1 : 0);
