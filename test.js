// Plays seasons without a browser, then checks the numbers stay sane: node test.js
const assert = require('assert'), E = require('./web/engine.js');
let goals = 0, games = 0;
for (const [me, w] of [[0, 'nordic'], [23, 'nordic'], [1, 'iran'], [13, 'iran'], [30, 'iran']]) {
  E.newGame(me, 'Test', w); let kb = 0;
  if (w === 'iran') { const n = Object.values(E.S.players).map(p => p.n); for (const x of ['Alireza Beiranvand', 'Amirhossein Hosseinzadeh', 'Kasra Taheri']) assert(n.includes(x)); }
  for (let s = 0; s < 3; s++) {
    while (!E.S.over) {
      E.fixXI(); assert.equal(new Set(E.S.xi).size, 11);
      const day = E.simOthers(null); day.forEach(([, M]) => { goals += M.score[0] + M.score[1]; games++; }); E.finishDay(day);
    }
    for (const d of [0, 1]) { const t = E.table(d); assert.equal(t.length, w === 'iran' ? 18 : 12); assert(t.every(r => r.p === E.world().rounds)); }
    assert(E.S.cup.win >= 0); if (w === 'iran') { assert(E.S.acl.win >= 0); for (const k of [0, 1]) assert(E.aclTable(k).every(r => r.p === 8)); }
    E.S.sacked = 0; E.endSeason(); E.unpack(E.pack());
    for (const c of E.S.clubs) assert(E.squad(c.id).length >= 16, c.name);
    assert(E.pack().length < 4e5);
  }
}
const avg = goals / games; assert(avg > 2 && avg < 4, 'goals per match ' + avg);
console.log(`ok: ${games} matches, ${avg.toFixed(2)} goals each`);
