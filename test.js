// Plays seasons without a browser, then checks the numbers stay sane: node test.js
const assert = require('assert'), E = require('./web/engine.js');
let goals = 0, games = 0;
for (const [me, w] of [[0, 'nordic'], [1, 'iran'], [30, 'iran'], [3, 'england'], [30, 'england'], [2, 'spain'], [9, 'germany'], [5, 'italy'], [7, 'sweden'], [1, 'saudi'], [2, 'japan']]) {
  E.newGame(me, 'Test', w); // eslint-disable-line
  if (w === 'iran') { const n = Object.values(E.S.players).map(p => p.n); for (const x of ['Alireza Beiranvand', 'Amirhossein Hosseinzadeh', 'Kasra Taheri']) assert(n.includes(x)); }
  for (let s = 0; s < 2; s++) {
    while (!E.S.over) {
      E.fixXI(); assert.equal(new Set(E.S.xi).size, 11);
      const day = E.simOthers(null); day.forEach(([, M]) => { goals += M.score[0] + M.score[1]; games++; }); E.finishDay(day);
    }
    for (const d of [0, 1]) { const t = E.table(d); assert.equal(t.length, E.S.clubs.filter(c => c.div === d).length); assert(t.every(r => r.p === t.length * 2 - 2)); }
    assert(E.S.cup.win >= 0); if (w !== 'nordic') { assert(E.S.acl.win >= 0); for (const k of [0, 1]) assert(E.aclTable(k).every(r => r.p === 8)); }
    for (const p of E.squad(me).slice(3, 7)) E.loanOut(p); const L = Object.values(E.S.players).filter(p => p.ln >= 0); assert(L.length); E.S.sacked = 0; E.endSeason(); assert(Object.values(E.S.players).every(p => p.ln < 0 && E.S.fan >= 0)); E.unpack(E.pack());
    for (const c of E.S.clubs) assert(E.squad(c.id).length >= 16, c.name);
    assert(E.pack().length < 5e5);
  }
}
const avg = goals / games; assert(avg > 2 && avg < 4, 'goals per match ' + avg);
console.log(`ok: ${games} matches, ${avg.toFixed(2)} goals each`);
// every button action in ui.js needs its own name: a second one with the same name silently replaces the first
{
  const s = require('fs').readFileSync(require('path').join(__dirname, 'web/ui.js'), 'utf8'), from = s.indexOf('const A = {'), names = [...s.slice(from).matchAll(/(?:^\s*|\}, |\), )(\w+)(?:\([\w, ]*\) \{|: set\()/gm)].map(m => m[1]).filter(n => !['if', 'for', 'while', 'function', 'catch'].includes(n));
  assert(from > 0 && names.length > 60); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), [], 'two actions share a name');
}
