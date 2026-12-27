// Touchline Boss: screens, match view and saving.
{
const $ = s => document.querySelector(s), app = $('#app'), sheet = $('#sheet');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const P = id => S.players[id], me = () => club(S.me);
let tab = 'home', sub1 = { league: 'table', squad: 'rating', div: null }, slot = 1, LM = null, others = null, tf = { pos: '', q: '', st: '', sort: 'rating', max: '' }, uid = 0;

/* ---------- pictures ---------- */
const lum = h => { const n = parseInt(h.slice(1), 16), f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); };
const on = h => lum(h) > .3 ? '#111d16' : '#ffffff';
function pattern(c) { // fills a 40x40 square
  const a = c.c1, b = c.c2;
  return `<path fill="${a}" d="M0 0h40v40H0z"/>` + ({ stripes: `<path fill="${b}" d="M4 0h6v40H4zM17 0h6v40h-6zM30 0h6v40h-6z"/>`, hoops: `<path fill="${b}" d="M0 5h40v6H0zM0 18h40v6H0zM0 31h40v6H0z"/>`, halves: `<path fill="${b}" d="M20 0h20v40H20z"/>`, sash: `<path fill="${b}" d="M0 4l7-6 35 36-7 8z"/>` }[c.pat] || '');
}
const SHAPES = ['M4 3h32v19c0 9-8 14-16 17C12 36 4 31 4 22z', 'M20 1a19 19 0 110 38 19 19 0 010-38z', 'M20 1l17 7v22l-17 9-17-9V8z'];
function crest(c, s = 40) {
  const i = 'c' + uid++;
  return `<svg width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><clipPath id="${i}"><path d="${SHAPES[c.cr]}"/></clipPath><g clip-path="url(#${i})">${pattern(c)}<path fill="${c.c2}" d="M0 13h40v13H0z"/><path fill="#0002" d="M20 0h20v40H20z"/></g><path d="${SHAPES[c.cr]}" fill="none" stroke="${lum(c.c1) > .75 ? c.c2 : c.c1}" stroke-width="2"/><path d="${SHAPES[c.cr]}" fill="none" stroke="#fff" stroke-width=".6"/><text x="20" y="23.4" text-anchor="middle" font-family="Sofia Sans Extra Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="13" fill="${c.c1}">${esc(c.sh)}</text></svg>`;
}
const SHIRT = 'M13 3l-11 6 4 10 5-2v21h18V17l5 2 4-10-11-6c-2 4-12 4-14 0z';
function shirt(c, s = 44, no = '', gk) {
  const i = 'k' + uid++, k = gk ? { c1: '#e8c81c', c2: '#111', pat: '' } : c;
  return `<svg width="${s}" height="${s}" viewBox="0 0 40 41" aria-hidden="true"><clipPath id="${i}"><path d="${SHIRT}"/></clipPath><g clip-path="url(#${i})">${pattern(k)}<path fill="#0002" d="M24 0h16v41H24z"/></g><path d="${SHIRT}" fill="none" stroke="#0006" stroke-width="1"/>${no === '' ? '' : `<text x="20" y="30" text-anchor="middle" font-family="Sofia Sans Extra Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="19" fill="${on(k.c1)}" stroke="${on(k.c1) === '#ffffff' ? '#0009' : '#fffb'}" stroke-width="3" paint-order="stroke">${no}</text>`}</svg>`;
}
function face(p, s = 40) {
  const h = k => hash(p.id * 5.3 + k), sk = ['#f3cfb1', '#e8b48f', '#d19a6e', '#a86f48', '#7b4a2d', '#f0c3a0'][Math.floor(h(1) * 6)], old = p.a > 32 && h(8) > .5;
  const hc = old ? '#9b9b98' : ['#2a1c14', '#5b3a1e', '#15110f', '#c99a4b', '#8a4b22', '#e0c07a'][sk === '#7b4a2d' || sk === '#a86f48' ? (h(2) > .5 ? 2 : 0) : Math.floor(h(2) * 6)];
  const hair = ['M10 17c-1-12 21-13 20 0-2-5-5-6-10-6s-8 1-10 6z', 'M9 20C6 3 34 3 31 20c-1-6-4-8-6-8-5 1-9 1-12-1-2 2-3 4-4 9z', 'M10 16c0-9 20-9 20 0-3-3-17-3-20 0z', 'M9 19C5 6 14 3 20 4c8-2 14 4 11 15l-2-6c-6 1-12-1-14-3-2 3-5 4-6 9z', ''][Math.floor(h(3) * 4.7)];
  const beard = h(4) > .62 && p.a > 20 ? `<path fill="${hc}" d="M11 21c0 14 18 14 18 0-1 4-4 4-9 4s-8 0-9-4z"/><path fill="${sk}" d="M17 26h6l-1 2h-4z"/>` : '<path d="M17 26q3 2.4 6 0" stroke="#5a2a20" stroke-width="1.3" fill="none" stroke-linecap="round"/>';
  const c = p.cl >= 0 ? club(p.cl) : { c1: '#7d8780', c2: '#fff' };
  return `<svg width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true"><path fill="${c.c1}" d="M3 40c0-8 8-9 17-9s17 1 17 9z" stroke="#0003"/><path fill="${c.c2}" d="M14 31h12l-6 6z"/><path fill="${sk}" d="M16 26h8v6l-4 3-4-3z"/><path fill="${sk}" d="M10.500 17c0-12 19-12 19 0 0 8-4 13-9.500 13s-9.500-5-9.500-13z"/><path fill="#0001" d="M21 8c9 0 10 9 7 16-2 4-5 6-8 6 6-5 5-15 1-22z"/>${beard}<path fill="${hc}" d="${hair}"/><circle cx="16.300" cy="19" r="1.300"/><circle cx="23.700" cy="19" r="1.300"/><path d="M20 20v3" stroke="#0003" stroke-width="1.300"/></svg>`;
}
const chip = v => `<span class="chip q${v >= 78 ? 4 : v >= 68 ? 3 : v >= 58 ? 2 : v >= 48 ? 1 : 0}">${v}</span>`;
const chipP = p => known(p) ? chip(ovr(p)) : `<span title="Estimate">${chip(seen(p)).replace('</', '?</')}</span>`;
const formy = c => `<span class="form" aria-label="Form ${c.form.join(' ')}">${c.form.map(x => `<i class="${x}">${x}</i>`).join('')}</span>`;
const cn = id => esc(club(id).name), nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const NUM = ['', 'one', 'two', 'three', 'four', 'five'], DIV = d => world().divs[d], place = id => club(id).div > 1 ? club(id).co : `${nth(posOf(id))}, ${world().short[club(id).div]}`;
const dayName = ([t, r]) => t === 'L' ? `League, round ${r + 1} of ${divRounds(me().div)}` : t === 'C' ? `${world().cup}, ${cupRound(r).toLowerCase()}` : `${world().cont.name}, ${aclRound(r)}`;
const mineOn = d => { const [t, r] = S.cal[d], L = t === 'L' ? S.fx[me().div][r] : t === 'C' ? S.cup.r[r] : r < 8 ? [...S.acl.fx[0][r], ...S.acl.fx[1][r]] : S.acl.ko[r - 8]; return L && L.find(f => f[0] === S.me || f[1] === S.me); };
const btn = (a, t, d = '', c = '') => `<button class="btn ${c}" data-a="${a}" ${d}>${t}</button>`;
const seg = (a, items, cur) => `<div class="seg ${items.length > 4 ? 'many' : ''}" role="group">${items.map(([v, t]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${t}</button>`).join('')}</div>`;
let tt; function toast(x) { const t = $('#toast'); t.textContent = x; if (t.showPopover) { t.popover = 'manual'; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); } t.className = 'on'; // on top of an open sheet too
  clearTimeout(tt); tt = setTimeout(() => t.className = '', 2600); }

/* ---------- saving: the server first, this browser as a spare copy ---------- */
let saveState = '', version = '';
fetch('api/version').then(r => r.ok ? r.text() : '').then(v => version = v).catch(() => { });
const local = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
async function api(m, i, body) { const r = await fetch('api/save/' + i, { method: m, body, headers: { 'X-Game': '1' } }); if (r.status === 401) { location.reload(); throw 0; } if (r.status === 404) return null; if (!r.ok) throw Error(r.status); return m === 'GET' ? r.text() : 1; }
let q = Promise.resolve();
function save() {
  if (!S) return; S.at = Date.now(); const j = pack(), i = slot; local.set('tb' + i, j);
  q = q.then(() => api('PUT', i, j)).then(() => saveState = 'Saved on your server').catch(() => { saveState = 'Server not reachable. Saved in this browser only'; toast(saveState); });
}
async function peek(i) {
  let a = null, b = null; try { a = await api('GET', i); } catch { } b = local.get('tb' + i);
  const ts = j => { try { return JSON.parse(j).at || 0; } catch { return -1; } };
  return !a && !b ? null : ts(a) >= ts(b) ? a : b;
}

/* ---------- start ---------- */
const art = `<svg class="art" viewBox="0 0 800 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#27507e"/><stop offset="1" stop-color="#f3a37a"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h800v400H0z"/><path fill="#c97a68" d="M0 190q90-50 180-15t190-20 200 20 230-30v120H0z"/>
<path fill="#5f3f55" d="M0 175l250 32v75H0z"/><path fill="#4b3047" d="M800 165l-260 42v75h260z"/><path fill="#76506a" d="M250 207h290v75H250z"/><path fill="#fff" d="M0 160l262 40v9L0 176zM800 150l-272 50v9l272-43z"/><path fill="#e9e1dc" d="M250 198h290v10H250z"/>
<g fill="#ffd9a0">${Array.from({ length: 230 }, (_, i) => { const x = hash(i) * 800, t = x < 250 ? 185 + x * .1 : x > 540 ? 213 - (x - 540) * .16 : 214; return `<circle cx="${x.toFixed(0)}" cy="${(t + hash(i + 900) * (268 - t)).toFixed(0)}" r="2.600" fill="${['#ffd9a0', '#c8102e', '#fff', '#e0a07c'][i % 4]}"/>`; }).join('')}</g>
<g stroke="#2d2540" stroke-width="6"><path d="M120 178V52M680 172V48"/></g><g fill="#2d2540"><path d="M78 26h84v34H78zM638 22h84v34h-84z"/></g><g fill="#fff8d8">${[0, 1, 2, 3].map(i => `<circle cx="${90 + i * 20}" cy="35" r="6"/><circle cx="${90 + i * 20}" cy="51" r="6"/><circle cx="${650 + i * 20}" cy="31" r="6"/><circle cx="${650 + i * 20}" cy="47" r="6"/>`).join('')}</g>
<path fill="#2c8a4b" d="M0 272h800v128H0z"/><path fill="#277e43" d="M130 272h110L120 400H-60zM350 272h100l40 128H310zM560 272h110l190 128H680z"/><g fill="none" stroke="#fff" stroke-width="3"><path d="M0 284h800M400 284v116"/><ellipse cx="400" cy="345" rx="120" ry="34"/></g><g stroke="#fff" stroke-width="3" fill="#ffffff30"><path d="M330 284v-36h140v36"/></g>
<g transform="translate(500 226)"><ellipse cx="34" cy="172" rx="52" ry="8" fill="#17613a"/><path fill="#1d2233" d="M12 84h44l2 86H40l-6-56-6 56H10z"/><path fill="#2f3850" d="M4 38c0-14 60-14 60 0l6 60H-2z"/><path fill="#232a3e" d="M36 28c14 0 28 2 28 10l6 60H36z"/><path fill="#fff" d="M26 30h16l-8 26z"/><path fill="#c8102e" d="M32 34h5l2 22-5 6-5-6z"/><path fill="#2f3850" d="M4 42l-26 30 18 26 10-8-10-18 16-14zM64 42l26 30-18 26-10-8 10-18-16-14z"/><circle cx="34" cy="12" r="17" fill="#e8b48f"/><path fill="#6b625c" d="M16 12c-2-24 38-24 36 0-5-9-30-9-36 0z"/></g>
<circle cx="318" cy="376" r="13" fill="#fff" stroke="#222" stroke-width="2"/><path fill="#222" d="M318 369l6 5-2 7h-8l-2-7z"/></svg>`;
let pickC = 1, name = '', wd = 'iran', role = 'manager';
async function start() {
  if (tour) { tour.dispose(); tour = null; } LM = null; S = null; app.innerHTML = `<div class="start">${art}<div class="in"><h1>Touchline Boss</h1><p id="ld">Looking for your careers</p></div></div>`;
  const all = await Promise.all([1, 2, 3].map(peek));
  $('.start .in').innerHTML = `<h1>Touchline Boss</h1><section><h2>Your careers</h2>${all.map((j, i) => {
    let o = null; try { o = j && JSON.parse(j); } catch { }
    return `<div class="row note">${o ? crest(o.clubs[o.me], 48) : ''}<div class="grow"><b>${o ? esc(o.name) + ', ' + esc(o.clubs[o.me].name) : 'Empty slot'}</b><br><small>${o ? `Season ${o.season}, match day ${o.day + 1}` : 'Nine leagues to choose from'}</small></div>${o ? btn('load', 'Continue', `data-v="${i + 1}"`) : btn('new', 'New career', `data-v="${i + 1}"`)}</div>`;
  }).join('')}</section>`;
  start.all = all;
}
let own = null; // a club of the player's own making
const PATS = [['plain', 'Plain'], ['stripes', 'Stripes'], ['hoops', 'Hoops'], ['halves', 'Halves'], ['sash', 'Sash']];
const ownBox = () => `<div class="own"><div class="row" id="ownpic">${ownPic()}</div><div class="opt"><label for="on">Club name</label><input id="on" data-own="name" type="text" maxlength="24" value="${esc(own.name)}"></div><div class="two"><div class="opt"><label for="os">Short name</label><input id="os" data-own="sh" type="text" maxlength="3" value="${esc(own.sh)}"></div><div class="opt"><label for="og">Stadium</label><input id="og" data-own="st" type="text" maxlength="28" value="${esc(own.st)}"></div></div>
  <div class="two"><div class="opt"><label for="o1">Main colour</label><input id="o1" data-own="c1" type="color" value="${own.c1}"></div><div class="opt"><label for="o2">Second colour</label><input id="o2" data-own="c2" type="color" value="${own.c2}"></div></div><div class="opt"><small>Shirt</small>${seg('opat', PATS, own.pat)}</div><div class="opt"><small>Badge</small>${seg('ocr', [[0, 'Shield'], [1, 'Circle'], [2, 'Hexagon']], own.cr)}</div></div>`;
const ownPic = () => crest(own, 84) + shirt(own, 92, 10);
function choose() {
  const C = (wd === 'iran' ? IR.clubs : wd === 'nordic' ? CLUBS : LG[wd]).map((c, i) => ({ id: i, name: c[0], sh: c[1], c1: c[2], c2: c[3], pat: c[4], cr: c[5], div: c[6], q: c[7] }));
  $('.start .in').innerHTML = `<h2>Choose your club</h2><div class="opt"><label for="nm">Your name</label><input id="nm" type="text" maxlength="24" value="${esc(name)}" placeholder="Manager" autocomplete="off"></div>
  <div class="opt"><label for="wd">League</label><select id="wd" data-c="wd">${[['Asia', 'Asia'], ['Europe', 'Europe'], ['South America', 'South America'], ['', 'Invented']].map(([o, t]) => `<optgroup label="${t}">${Object.entries(WORLD).filter(([, w]) => (w.cont ? w.cont.of : '') === o).map(([k, w]) => `<option value="${k}" ${k === wd ? 'selected' : ''}>${w.name}${k === 'nordic' ? '' : ', ' + w.divs[0]}</option>`).join('')}</optgroup>`).join('')}</select><small>${wd === 'nordic' ? 'Two divisions of invented clubs and a cup.' : `Real clubs, the ${WORLD[wd].cup} and the ${WORLD[wd].cont.name}. ${{ iran: 'Real squads for 14 clubs.', england: 'Real squads for the whole Premier League.', spain: 'Real players at Real Madrid, Barcelona and Atlético Madrid.', germany: 'Real squads at Bayern, Dortmund and Leverkusen.', italy: 'Real squads at Inter, Milan, Juventus and Napoli.', sweden: 'Real squads at Hammarby, Malmö FF and Västerås SK.', saudi: 'Real foreign stars at every top club.', france: 'Real squad at Paris Saint-Germain.', portugal: 'Real squad at Benfica.', netherlands: 'Real squad at Ajax.', turkey: 'Real squad at Galatasaray.', brazil: 'Real squad at Flamengo.' }[wd] || ''} Other players are invented, and all ratings are estimates.`}</small></div>
  <div class="opt"><small>Start as</small>${seg('role', [['manager', 'Manager'], ['owner', 'Owner and manager']], role)}<small>${role === 'owner' ? 'You own the club. Set your own budgets, sell the club and buy another.' : 'The board hire you. Save your salary and buy a club later.'}</small></div>
  <div class="opt"><small>Club</small>${seg('mk', [['0', 'Choose a club'], ['1', 'Create my own']], own ? 1 : 0)}</div>${own ? ownBox(C[pickC]) : ''}
  ${own ? '<h2>Take the place of</h2><small>Your club gets this club’s squad, stadium size and league place.</small>' : ''}${[0, 1].map(d => `<section><h3>${WORLD[wd].divs[d]}</h3><div class="pickc">${C.filter(c => c.div === d).map(c => `<button data-a="pick" data-v="${c.id}" aria-pressed="${c.id === pickC}">${crest(c, 58)}<b>${c.name}</b><small>${['Title favourites', 'Challengers', 'Mid-table', 'Relegation fight'][Math.floor(C.filter(x => x.div === d).indexOf(c) / C.filter(x => x.div === d).length * 4)]}</small></button>`).join('')}</div></section>`).join('')}
  <div style="position:sticky;bottom:12px">${btn('begin', own ? 'Found your club' : 'Take charge of ' + C[pickC].name, '', 'big go')}</div>`;
}

/* ---------- frame ---------- */
const IC = { home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', team: 'M3 3h18v18H3zM3 12h18M12 9a3 3 0 110 6 3 3 0 010-6M9 3v3h6V3M9 21v-3h6v3', squad: 'M9 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-6-3c-1 2-5 2-6 0z', market: 'M4 8h15l-4-4M20 16H5l4 4', league: 'M7 4h10v5a5 5 0 01-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 14v4M8 21h8l-1-3H9z', club: 'M4 21V8l8-5 8 5v13zM9 21v-6h6v6M8 10h2M14 10h2' };
const TABS = [['home', 'Home'], ['team', 'Tactics'], ['squad', 'Squad'], ['market', 'Transfers'], ['league', 'League'], ['club', 'Club']];
function draw(keep) {
  if (!S) return; const y = document.scrollingElement.scrollTop, c = me(), r = document.documentElement.style;
  r.setProperty('--c1', c.c1); r.setProperty('--c2', c.c2); r.setProperty('--on', on(c.c1));
  document.title = c.name + ' | Touchline Boss'; if (tour) { tour.dispose(); tour = null; }
  if (S.sacked) return sacked(); if (S.over) return seasonEnd();
  const n = S.mail.slice(0, 12).filter(m => !m.r || ((m.offer || m.take || m.job) && !m.done)).length;
  app.innerHTML = `<header class="top">${crest(c, 50)}<div><h1>${esc(c.name)}</h1><small>${nth(posOf(S.me))} in ${DIV(c.div)}</small></div><div class="cash">${eur(c.bal)}<br><small>Season ${S.season}</small></div></header><main>${V[tab]()}</main>
  <nav>${TABS.map(([k, t]) => `<button data-a="tab" data-v="${k}" ${tab === k ? 'aria-current="page"' : ''}>${k === 'home' && n ? `<i>${n}</i>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>${t}</button>`).join('')}</nav>`;
  document.scrollingElement.scrollTop = keep ? y : 0; mountTour();
}
function fxRow([h, a, x, y, p]) { return `<div class="fx ${h === S.me || a === S.me ? 'me' : ''}"><span>${cn(h)}</span><b>${x < 0 ? 'v' : `${x}-${y}`}</b><span>${cn(a)}${p ? ` <small>(${p[0]}-${p[1]} pens)</small>` : ''}</span></div>`; }
function tbl(div, around, asia) {
  let T = (asia ? aclTable(div) : table(div)).map((r, i) => ({ ...r, i })); const all = T.length;
  if (around) { const k = clamp(T.findIndex(r => r.id === S.me) - 2, 0, all - 5); T = T.slice(k, k + 5); }
  return `<table><thead><tr><th></th><th>Club</th><th>P</th>${around ? '' : '<th>W</th><th>D</th><th>L</th>'}<th>GD</th><th>Pts</th></tr></thead><tbody>${T.map(r => `<tr class="${r.id === S.me ? 'me' : ''} ${!around && (asia ? r.i === 8 : div ? r.i === world().pr : r.i === all - world().pr) ? 'cut' : ''}"><td>${r.i + 1}</td><td><span>${crest(club(r.id), 24)}${cn(r.id)}</span></td><td>${r.p}</td>${around ? '' : `<td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>`}<td>${r.f - r.a > 0 ? '+' : ''}${r.f - r.a}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`;
}
const fitc = f => f > 82 ? '#2f9e58' : f > 65 ? '#d08700' : '#c8372d';
function plRow(p, a, right, sm) {
  const st = p.inj ? `<span class="neg">Injured, ${p.inj} match days</span>` : p.ban ? '<span class="neg">Suspended</span>' : sm;
  return `<button class="pl" data-a="${a}" data-v="${p.id}"><span class="tag">${p.pos}</span>${face(p)}<span><span class="nm">${esc(p.n)}</span><small>${st}</small>${p.cl === S.me ? `<span class="fitb" style="display:block"><i style="width:${p.fit}%;background:${fitc(p.fit)}"></i></span>` : ''}</span><span class="r">${right}</span>${chipP(p)}</button>`;
}

/* ---------- tabs ---------- */
// the coach: odds with the current set-up, and the plan he would use instead
let planC = { k: '' };
function plan() { const f = myMatch(); if (!f) return null; const k = JSON.stringify([S.tick, S.season, S.me, S.tac, S.xi, S.roles, S.prep, S.help, S.w]); if (planC.k !== k) { fixXI(); planC = { k, b: bestPlan(f[0], f[1], isCup()) }; } return planC.b; }
const odds = (o, t) => { const p = [o.w, o.d, o.l].map(x => Math.round(x * 100)); return `<div class="odds"><small>${t}</small><div role="img" aria-label="${t}: win ${p[0]}%, draw ${p[1]}%, lose ${p[2]}%"><i style="flex:${p[0] || 1}">${p[0]}%</i><i style="flex:${p[1] || 1}">${p[1]}%</i><i style="flex:${p[2] || 1}">${p[2]}%</i></div></div>`; };
const tacText = (t, prep) => `${t.f ? t.f + ', ' : ''}${MENT[t.ment].toLowerCase()}, ${PRESS[t.press].toLowerCase()}, ${PASS[t.pass].toLowerCase()} passing${prep ? `. Prepare: ${PREP[prep][0].toLowerCase()}` : ''}`;
function coachBox() {
  const b = plan(); if (!b) return '<p>You need eleven fit players first.</p>'; const gain = b.o.pts - b.now.pts, why = [];
  why.push(b.tac.ment < 2 ? 'They are stronger, so keep it tight and take your chances.' : b.tac.ment > 2 ? 'You can hurt this side, so go for the win.' : 'An even match, so stay balanced.');
  if (b.tired.length) why.push(`Rest ${b.tired.slice(0, 3).map(i => esc(lastName(P(i)))).join(', ')}. Tired players lose a lot of their level.`);
  return `${odds(b.now, 'Win, draw, lose as you are set up now')}${gain > .04 ? `${odds(b.o, 'With the plan')}<p><b>${tacText(b.tac, b.prep)}</b></p><p>${why.join(' ')}</p><div class="row wrap">${btn('useplan', 'Use this plan', '', 'go')}${btn('tab', 'Set tactics myself', 'data-v="team"')}</div>` : `<p>Your set-up is already about as good as it gets for this match.</p>${btn('tab', 'Open tactics', 'data-v="team"')}`}
  <label class="check"><input type="checkbox" id="coach" data-c="coach" ${S.coach ? 'checked' : ''}> Let the coach prepare every match</label>`;
}
function advice(op) {
  const T = newMatch(...(myMatch() || [S.me, op.id]).slice(0, 2), isCup()), k = T.h === S.me ? 0 : 1, a = power(T.T[k], !k).z, b = power(T.T[1 - k], !!k).z, o = T.T[1 - k];
  const star = o.on.filter(Boolean).map(P).filter(p => p.pos !== 'GK').sort((x, y) => ovr(y) - ovr(x))[0], tired = S.xi.map(P).filter(p => p && p.fit < 72);
  const L = [`${T.cup ? 'A knockout match, so it goes to extra time and penalties if level. ' : ''}They line up ${o.tac.f}. ${esc(star.n)} (${POSNAME[star.pos].toLowerCase()}) is the one to watch.`];
  const d = [a[0] - b[2], a[1] - b[1], a[2] - b[0]], w = d.indexOf(Math.min(...d)), s = d.indexOf(Math.max(...d));
  if (d[w] < -4) L.push(['We may struggle to create chances. An extra forward would help.', 'They are stronger in midfield. Add a body there or go more direct.', 'Their attack beats our defence on paper. A deeper line would be safer.'][w]);
  if (d[s] > 4) L.push(['Our attack has the edge, so take the game to them.', 'We should control midfield. Short passing suits us.', 'Our defence can handle them, so we can afford some risk.'][s]);
  if (tired.length) L.push(`${tired.slice(0, 3).map(p => esc(lastName(p))).join(', ')} ${tired.length > 1 ? 'look' : 'looks'} tired. Consider a rest.`);
  return L;
}
const V = {
  home() {
    const m = myMatch(), [t, r] = S.cal[S.day], op = m && club(m[0] === S.me ? m[1] : m[0]), nx = S.cal.findIndex((x, i) => i >= S.day && x[0] === 'L');
    const side = id => `<div>${shirt(club(id), 92, '')}<h2>${cn(id)}</h2><small style="color:#fff">${esc(place(id))}</small>${formy(club(id))}</div>`;
    return `<div class="next"><p class="meta">${dayName([t, r])}${m ? `<br>${esc(club(m[0]).st)}` : ''}</p>${m ? `<div class="vs">${side(m[0])}${side(m[1])}</div>${btn('prematch', 'Go to match', '', 'big')}` : `<p class="meta">You have no match on this day.</p>${btn('skipday', 'Continue to your next match', '', 'big')}`}</div>
    <div class="cols"><div class="cols" style="grid-template-columns:minmax(0,1fr)">${op ? `<section><h2>Assistant's report</h2>${advice(op).map(x => `<p>${x}</p>`).join('')}</section><section class="note"><h2>Coach's plan</h2>${coachBox()}</section>` : ''}
    ${S.press ? `<section class="note"><h3>Press: ${S.press.q[0]}</h3><div class="row wrap">${S.press.q[1].map((a, i) => btn('answer', a[0], `data-v="${i}"`)).join('')}</div></section>` : ''}${!S.deal && S.deals.length ? `<section class="note"><h3>Choose a shirt sponsor</h3>${dealBox()}</section>` : ''}
    <section><h2>My money</h2><div class="row"><div class="grow"><b style="font-size:24px">${eur(S.cash)}</b><br><small>You earn ${eur(salary())} each match day</small></div>${btn('mymoney', 'Spend or invest')}</div></section>
    <section><h2>Inbox</h2><div>${S.mail.slice(0, 12).map(mailRow).join('')}</div></section></div>
    <div class="cols" style="grid-template-columns:minmax(0,1fr)"><section><h2>Board confidence</h2><div class="meter" role="img" aria-label="${Math.round(S.conf)} out of 100"><i style="width:${S.conf}%;${S.conf < 30 ? 'background:var(--bad)' : ''}"></i></div><p>${S.conf > 75 ? 'The board are delighted.' : S.conf > 50 ? 'The board are satisfied.' : S.conf > 28 ? 'The board want better results.' : 'Your job is at risk.'} Target: ${targetText().toLowerCase()}.</p></section>
    <section><h2>Fans</h2><div class="meter" role="img" aria-label="${Math.round(S.fan)} out of 100"><i style="width:${S.fan}%;${S.fan < 35 ? 'background:var(--bad)' : ''}"></i></div><p>${S.fan > 75 ? 'The ground is a fortress. Bigger crowds and a real home advantage.' : S.fan > 45 ? 'The fans are behind you.' : S.fan > 25 ? 'The fans are restless and fewer of them come.' : 'The fans have turned against the club.'} Wins and fair ticket prices win them over.</p></section>
    <section><h2>Season budget</h2>${budgetBox()}</section>
    <section><h2>${DIV(me().div)}</h2>${tbl(me().div, 1)}</section>
    <section><h2>Coming up</h2>${S.cal.slice(S.day + 1, S.day + 8).map((x, i) => { const f = mineOn(S.day + 1 + i); return f || x[0] === 'C' ? `<div class="kv"><span>${f ? cn(f[0] === S.me ? f[1] : f[0]) : dayName(x)}</span><small>${f ? (x[0] === 'A' ? world().cont.tab + ', ' : x[0] === 'C' ? 'Cup, ' : '') + (f[0] === S.me ? 'home' : 'away') : 'If you are still in'}</small></div>` : ''; }).join('')}</section></div></div>`;
  },
  team() {
    fixXI(); const sl = FORM[S.tac.f], c = me(), av = S.xi.filter(Boolean).map((id, i) => slotRate(P(id), sl[i][0])), b = benchFor(S.me, S.xi).map(P);
    return `<div class="cols wide"><section><div class="row"><h2 class="grow">Team</h2><b>Average ${Math.round(av.reduce((a, b) => a + b, 0) / 11)}</b></div>
    <div class="pitch"><svg class="mk" viewBox="0 0 68 88" preserveAspectRatio="none" aria-hidden="true"><path d="M0 44h68M14 0v14h40V0M25 0v5h18V0M14 88V74h40v14M25 88v-5h18v5"/><circle cx="34" cy="44" r="8.500"/></svg>
    ${sl.map(([pos, x, y], i) => { const p = P(S.xi[i]); return `<button class="slot" style="left:${x}%;top:${97 - y * .98}%" data-a="slot" data-v="${i}" aria-label="${POSNAME[pos]}: ${p ? esc(p.n) : 'empty'}">${shirt(c, 46, p ? p.no : '', !i)}<em>${p ? chip(Math.round(slotRate(p, pos))) : ''}</em><span>${p ? esc(lastName(p)) : pos}</span>${p ? `<u>${ROLES[pos][roleNow(i)][0]}</u>` : ''}</button>`; }).join('')}</div>
    <small>Tap a shirt to change the player or his role. The number shows how well he fits that position.</small>${btn('auto', 'Pick best fit eleven')}</section>
    <section><div class="opt"><small>Formation</small>${seg('form', Object.keys(FORM).map(f => [f, f]), S.tac.f)}</div>
    <div class="opt"><small>Mentality</small>${seg('ment', MENT.map((x, i) => [i, x]), S.tac.ment)}</div>
    <div class="opt"><small>Pressing</small>${seg('press', PRESS.map((x, i) => [i, x]), S.tac.press)}<small>${['Saves energy, but gives them more of the ball.', 'A steady middle ground.', 'Wins the ball higher up, but tires players faster.'][S.tac.press]}</small></div>
    <div class="opt"><small>Passing</small>${seg('pass', PASS.map((x, i) => [i, x]), S.tac.pass)}<small>${['More possession and slightly better chances.', 'A steady middle ground.', 'Less possession, more shots. Hurts teams that press high.'][S.tac.pass]}</small></div>
    <div class="opt"><small>Match preparation</small>${seg('prep', PREP.map((x, i) => [i, x[0]]), S.prep)}<small>${PREP[S.prep][1]}.</small></div>
    <div class="opt"><label for="fk"><small>Free kick taker</small></label><select id="fk" data-c="fk"><option value="0">Whoever is best placed</option>${squad(S.me).filter(p => p.pos !== 'GK').sort((a, b) => b.at[1] + b.at[2] - a.at[1] - a.at[2]).slice(0, 10).map(p => `<option value="${p.id}" ${S.fk === p.id ? 'selected' : ''}>${esc(p.n)}</option>`).join('')}</select></div>
    <div class="opt"><label for="pk"><small>Penalty taker</small></label><select id="pk" data-c="pk"><option value="0">Whoever is best placed</option>${squad(S.me).filter(p => p.pos !== 'GK').sort((a, b) => b.at[1] - a.at[1]).slice(0, 10).map(p => `<option value="${p.id}" ${S.pk === p.id ? 'selected' : ''}>${esc(p.n)} (shooting ${p.at[1]})</option>`).join('')}</select></div>
    <label class="check"><input type="checkbox" id="asub" data-c="asub" ${S.asub ? 'checked' : ''}> Assistant makes substitutions for tired or injured players</label>
    <h3>Bench</h3><div class="list">${b.map(p => plRow(p, 'player', '', `Fitness ${Math.round(p.fit)}%`)).join('')}</div></section></div>`;
  },
  squad() {
    const o = { rating: (a, b) => ovr(b) - ovr(a), position: (a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || ovr(b) - ovr(a), age: (a, b) => a.a - b.a, form: (a, b) => avgR(b) - avgR(a), contract: (a, b) => a.cy - b.cy || ovr(b) - ovr(a), value: (a, b) => value(b) - value(a) };
    const k = sub1.squad, L = squad(S.me).sort(o[k] || o.rating), away = Object.values(S.players).filter(p => p.ln === S.me);
    return `<section><div class="row"><h2 class="grow">Squad</h2><b>${L.length} players</b></div>${seg('sq', [...Object.keys(o).map(x => [x, x[0].toUpperCase() + x.slice(1)]), ['planner', 'Planner']], k)}
    ${k === 'planner' ? planner() : ''}<div class="list">${k === 'planner' ? '' : L.map(p => plRow(p, 'player', k === 'form' ? (p.ap ? avgR(p).toFixed(2) : 'None') : k === 'contract' ? (p.cy === 1 ? '<span class="neg">Ends</span>' : p.cy + ' yrs') : k === 'age' ? p.a : eur(value(p)), `${S.un[p.id] ? '<span class="neg">Wants to leave. </span>' : p.ln >= 0 ? 'On loan. ' : ''}Age ${p.a}${p.g ? `, ${p.g} ${p.g > 1 ? 'goals' : 'goal'}` : ''}${p.as && k !== 'form' ? `, ${p.as} set up` : ''}${p.gr ? `, <span class="${p.gr > 0 ? 'pos' : 'neg'}">${p.gr > 0 ? '+' : ''}${p.gr}</span>` : ''}`)).join('')}</div></section>
    ${away.length ? `<section><h2>Out on loan</h2><div class="list">${away.map(p => plRow(p, 'player', p.ap ? avgR(p).toFixed(2) : '', `At ${cn(p.cl)}, ${p.ap} played${p.gr ? `, ${p.gr > 0 ? '+' : ''}${p.gr}` : ''}`)).join('')}</div></section>` : ''}
    <section><h2>Training focus</h2>${seg('train', TRAIN.map((x, i) => [i, x]), S.trf)}<small>Young players who play often grow fastest. Rest restores fitness but slows growth.</small></section>`;
  },
  market() {
    const cap = +tf.max || Infinity;
    let L = Object.values(S.players).filter(p => p.cl !== S.me && (!tf.pos || p.pos === tf.pos) && (!tf.q || p.n.toLowerCase().includes(tf.q.toLowerCase())) && (tf.st === 'free' ? p.cl < 0 : tf.st === 'young' ? p.a <= 21 : tf.st === 'scouted' ? S.sc[p.id] !== undefined : tf.st === 'list' ? S.sl.includes(p.id) : tf.st === 'loan' ? ovr(p) <= me().q + 7 && !loanWhy(p) : tf.st === 'keen' ? !wants(p) : 1) && asking(p) <= cap);
    const n = L.length; L.sort(tf.sort === 'price' ? (a, b) => asking(a) - asking(b) : tf.sort === 'age' ? (a, b) => a.a - b.a || seen(b) - seen(a) : (a, b) => seen(b) - seen(a)); L = L.slice(0, 40);
    const s = (id, v, os) => `<select id="${id}" data-c="tf" aria-label="${os[0][1]}">${os.map(([a, b]) => `<option value="${a}" ${a == v ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
    return `<section><h2>Transfers</h2><p>${windowOpen() ? `The window is open until round ${world().win[leagueRound() < world().win[0] ? 0 : 2]}.` : 'The window is closed, so only free agents can join.'} You have ${eur(transferMoney())} for transfers. ${scoutsOut()} of ${scoutMax()} scouts are out.</p>
    <input type="search" id="q" data-c="tf" placeholder="Search by name" value="${esc(tf.q)}" aria-label="Search by name">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${s('pos', tf.pos, [['', 'Any position'], ...POS.map(p => [p, POSNAME[p]])])}${s('st', tf.st, [['', 'All players'], ['keen', 'Would join us'], ['free', 'Free agents'], ['young', '21 and under'], ['loan', 'Available on loan'], ['list', 'My shortlist'], ['scouted', 'Scouted']])}${s('max', tf.max, [['', 'Any price'], [1e5, 'Up to €100k'], [5e5, 'Up to €500k'], [1e6, 'Up to €1m'], [3e6, 'Up to €3m'], [1e7, 'Up to €10m']])}${s('sort', tf.sort, [['rating', 'Sort by rating'], ['price', 'Sort by price'], ['age', 'Sort by age']])}</div>
    <small>${n} players${n > 40 ? ', showing the first 40' : ''}. A question mark means an estimate: scout him for exact figures.</small>
    <div class="list">${L.map(p => plRow(p, 'player', p.cl < 0 ? 'Free' : eur(asking(p)), `Age ${p.a}, ${p.cl < 0 ? 'free agent' : cn(p.cl)}`)).join('') || '<p>No players match. Widen the filters.</p>'}</div></section>
    <section><h2>Latest deals</h2>${S.news.slice(0, 8).map(d => `<div class="kv"><span><b>${esc(d[1])}</b> (${d[2]}, ${d[3]})<br><small>${d[4] < 0 ? 'Free agent' : cn(d[4])} to ${cn(d[5])}</small></span><b>${d[6] ? eur(d[6]) : 'Free'}</b></div>`).join('') || '<p>No deals yet.</p>'}</section>`;
  },
  league() {
    const k = sub1.league, d = sub1.div ?? me().div; let h = '';
    const dv = seg('div', world().short.map((x, i) => [i, x]), d);
    if (k === 'table') h = dv + tbl(d) + `<small>${d ? `The top ${NUM[world().pr]} go up.` : `The bottom ${NUM[world().pr]} go down.${world().cont ? ` The top ${world().n > 1 ? NUM[world().n] : 'team'} ${world().n > 1 ? 'play' : 'plays'} in the ${world().cont.name} next season.` : ''}`}</small>`;
    if (k === 'results') { const r = clamp(sub1.r ?? Math.max(0, leagueRound() - 1), 0, divRounds(d) - 1); h = dv + `<div class="row">${btn('rnd', 'Previous', `data-v="${r - 1}" ${r ? '' : 'disabled'}`)}<b class="grow" style="text-align:center">Round ${r + 1}</b>${btn('rnd', 'Next', `data-v="${r + 1}" ${r < divRounds(d) - 1 ? '' : 'disabled'}`)}</div>` + S.fx[d][r].map(fxRow).join(''); }
    if (k === 'mine') h = S.cal.map((x, i) => { const f = mineOn(i); return f ? (x[0] === 'L' ? '' : `<small>${dayName(x)}</small>`) + fxRow(f) : ''; }).join('');
    if (k === 'cup') h = S.cup.r.map((r, i) => `<h3>${cupRound(i)}</h3>${r.map(fxRow).join('')}`).reverse().join('');
    if (k === 'asia') { const n = S.acl.fx[0].filter(r => r[0][2] >= 0).length; h = [...S.acl.ko].map((r, i) => `<h3>${aclRound(8 + i)[0].toUpperCase() + aclRound(8 + i).slice(1)}</h3>${r.map(fxRow).join('')}`).reverse().join('') + `<div class="cols">${[0, 1].map(k => `<section><h3>${world().cont.reg[k]}</h3>${tbl(k, 0, 1)}</section>`).join('')}</div><small>The top eight in each region reach the last 16.</small>` + (n && n < 8 ? `<h3>Latest results, ${world().cont.reg[world().side]}</h3>${S.acl.fx[world().side || 0][n - 1].map(fxRow).join('')}` : ''); }
    if (k === 'stats') { const L = Object.values(S.players).filter(p => p.cl >= 0 && club(p.cl).div === d && p.ap); const st = (t, f, g) => `<section><h3>${t}</h3><div class="list">${[...L].filter(g || (() => 1)).sort((a, b) => f(b) - f(a)).slice(0, 8).map(p => plRow(p, 'player', `<b>${t === 'Average rating' ? f(p).toFixed(2) : f(p)}</b>`, cn(p.cl))).join('') || '<p>Nothing yet. Play the first round.</p>'}</div></section>`; h = dv + `<div class="cols">${st('Goals', p => p.g)}${st('Assists', p => p.as)}${st('Average rating', avgR, p => p.ap >= Math.max(1, S.day * .4))}</div>`; }
    if (k === 'awards') h = `${S.totw ? `<h3>Team of the week</h3><div class="list">${S.totw.map(([id, r]) => P(id)).filter(Boolean).map((p, i) => plRow(p, 'player', `<b>${S.totw.find(x => x[0] === p.id)[1].toFixed(1)}</b>`, p.cl >= 0 ? cn(p.cl) : '')).join('')}</div>` : '<p>The first team of the week comes after round 1.</p>'}<h3>Monthly awards</h3>${S.awards.map(a => `<div class="kv"><span>Season ${a[0]}, round ${a[1]}</span><span style="text-align:right"><b>${esc(a[2])}</b> (${cn(a[3])})${a[4] ? `<br><small>Young player: ${esc(a[4])}</small>` : ''}<br><small>Manager: ${a[6] === S.me ? esc(S.name) : 'the manager of ' + cn(a[6])}</small></span></div>`).join('') || '<p>Awards are given after every fourth round.</p>'}`;
    return `<section>${seg('lg', [['table', 'Table'], ['results', 'Results'], ['mine', 'Our season'], ['cup', 'Cup'], ...(S.acl ? [['asia', world().cont.tab]] : []), ['stats', 'Stats'], ['awards', 'Awards']], k)}${h}</section>`;
  },
  club() {
    const c = me(), k = sub1.club || 'stadium', own = S.own === S.me; let h = '';
    const kv = (t, v, cls = '') => `<div class="kv"><span>${t}</span><b class="${cls}">${v}</b></div>`;
    if (k === 'stadium') {
      const L = buildList(c), row = o => `<div class="up"><div><b>${o.n}</b><br><small>${o.busy ? `Building. Ready in ${o.busy.end - S.tick} match days` : o.t}</small></div>${o.max ? '<b>Complete</b>' : o.busy ? '<b>Under way</b>' : btn('build', eur(o.cost), `data-v="${o.k}" data-i="${o.i}" aria-label="Build ${o.n} for ${eur(o.cost)}" ${c.bal < o.cost ? 'disabled' : ''}`)}</div>`;
      h = `<div class="tour"><canvas id="tour" aria-label="3D view of the stadium"></canvas><div><h2>${esc(c.st)}</h2>${c.cap.toLocaleString('en')} seats</div></div><small>Drag to look around. You have ${eur(c.bal)}. Up to three jobs can run at once.</small>
      <div class="cols"><section><h3>Stands</h3>${L.filter(o => o.k === 'stand' || o.k === 'roof').map(row).join('')}</section><section><h3>Around the ground</h3>${L.filter(o => EXTRA[o.k]).map(row).join('')}<h3>For the team</h3>${L.filter(o => o.team).map(row).join('')}</section></div>`;
    }
    if (k === 'money') {
      const wb = wageBill(S.me), day = sponsorOf(c) + (S.deal ? S.deal.d : 0) - wb - upkeep(c) - staffWage();
      h = `<div class="cols"><section><h2>Season budget</h2>${budgetBox()}<h2>Shirt sponsor</h2>${dealBox()}<h2>Ticket price</h2>${seg('price', [[.7, 'Low'], [.85, 'Friendly'], [1, 'Normal'], [1.2, 'High'], [1.45, 'Very high']], S.tp)}<small>About €${Math.round(ticket() * S.tp)} a seat. Higher prices bring in more per fan but fewer fans.</small></section>
      <section><h2>Finances</h2>${kv('In the bank', eur(c.bal))}${kv('Before gate receipts, each match day', eur(day), day < 0 ? 'neg' : 'pos')}<h3>This season</h3>${Object.entries(S.led).map(([k, v]) => kv(k, eur(v), v < 0 ? 'neg' : 'pos')).join('') || '<p>Money in and out shows here after your first match.</p>'}</section></div>`;
    }
    if (k === 'staff') h = `<section><h2>Staff</h2>${Object.entries(STAFF).map(([k, [n, t]]) => `<div class="up"><div><b>${n}</b><br><small>Level ${S.staff[k]} of 5. ${t}</small></div>${S.staff[k] > 4 ? '<b>Complete</b>' : btn('staffup', 'Improve for ' + eur(staffCost(k)), `data-v="${k}" ${c.bal < staffCost(k) ? 'disabled' : ''}`)}</div>`).join('')}<small>Staff wages are ${eur(staffWage())} each match day and rise with each level.</small></section>`;
    if (k === 'owner') {
      const val = own ? clubValue(c) : 0, w = sub1.bw && WORLD[sub1.bw] ? sub1.bw : S.w, H = S.hold, tot = H.reduce((s, h) => s + holdValue(h), val), sea = H.reduce((s, h) => s + h.sea, 0), cashOut = H.reduce((s, h) => s + Math.max(0, holdClub(h).bal), 0);
      const all = (w === S.w ? S.clubs.filter(x => x.div < 2) : homeRows(w).map((r, i) => abroadClub(w, i))).filter(x => !holdOf(w, x.id) && !(w === S.w && x.id === S.own)).map(x => [x, Math.round(worth(w, x.id) * 1.05)]).sort((a, b) => a[1] - b[1]), can = all.filter(x => x[1] <= S.cash).length, list = sub1.all ? all : all.slice(Math.max(0, can - 5), Math.max(0, can - 5) + 8);
      h = `<div class="cols"><section><h2>Clubs you own</h2>${H.length || own ? `${kv('All together worth', eur(tot))}${H.length ? kv('Earned this season', eur(sea), sea < 0 ? 'neg' : 'pos') : ''}` : '<p>None yet. Buy as many as you can afford, in any country. A hired manager runs each team while you make the big decisions, and you can coach any one of them yourself.</p>'}${kv('Your own money', eur(S.cash))}
      ${own ? `<div class="up"><div class="row">${crest(c, 44)}<div><b>${esc(c.name)}</b><br><small>You coach this club. Worth ${eur(val)}, with ${eur(c.bal)} in the bank.</small></div></div></div><div class="row wrap">${btn('invest', 'Put in ' + eur(chunk()), `data-v="1" ${S.cash < chunk() ? 'disabled' : ''}`)}${btn('invest', 'Take out ' + eur(chunk()), `data-v="-1" ${c.bal < chunk() ? 'disabled' : ''}`)}${btn('forsale', S.sale ? 'Stop the sale' : 'Put it up for sale')}</div>${S.sale ? '<small>Offers arrive in your inbox. You stay on as manager after a sale.</small>' : ''}` : ''}
      ${H.map((h, i) => { const x = holdClub(h); return `<div class="up"><div class="row">${crest(x, 44)}<div><b>${esc(x.name)}</b><br><small>${hpos(h)}, ${esc(WORLD[h.w].divs[x.div])}<br>${x.bal < 0 ? `<span class="neg">In debt: ${eur(x.bal)}</span>` : `${eur(x.bal)} in the bank`}, ${h.sea < 0 ? 'lost' : 'earned'} ${eur(Math.abs(h.sea))}</small></div></div>${btn('hold', 'Run', `data-v="${i}" aria-label="Run ${esc(x.name)}"`, 'go')}</div>`; }).join('')}
      ${H.length > 1 ? btn('holdall', `Take out all profits, ${eur(cashOut)}`, cashOut > 0 ? '' : 'disabled') : ''}</section>
      <section><h2>Buy a club</h2><div class="opt"><label for="bw">Country</label><select id="bw" data-c="bw">${Object.entries(WORLD).filter(([k]) => k === S.w || k !== 'nordic').map(([k, x]) => `<option value="${k}" ${k === w ? 'selected' : ''}>${x.name}${k === S.w ? ', where you work' : ''}</option>`).join('')}</select></div><small>${can ? `You can afford ${can} of ${all.length} clubs here.` : 'Every club here costs more than you have.'}</small>${list.map(([x, p]) => `<div class="up"><div class="row">${crest(x, 40)}<div><b>${esc(x.name)}</b><br><small>${x.id === S.me && w === S.w ? 'The club you coach' : w === S.w ? esc(place(x.id)) : esc(WORLD[w].divs[x.div])}. Level ${Math.round(x.q)}</small></div></div>${btn('buyclub', eur(p), `data-v="${x.id}" data-w="${w}" aria-label="Buy ${esc(x.name)} for ${eur(p)}" ${S.cash < p ? 'disabled' : ''}`)}</div>`).join('')}${sub1.all ? '' : btn('allclubs', 'Show all clubs')}</section></div>`;
    }
    if (k === 'life') {
      const L = S.life, own = S.own === S.me, inc = Object.entries(S.inc), step = Math.max(1000, 10 ** Math.floor(Math.log10(Math.max(S.cash, 1000)))), gain = L.fund - L.put, cant = p => S.cash < p ? 'disabled' : '';
      h = `<div class="cols"><section><h2>In your pocket</h2><p class="huge">${eur(S.cash)}</p>${kv('Salary, each match day', eur(salary()))}${own ? '' : kv('Bonus for each win', eur(winBonus()))}${own ? '' : kv('Bonus for meeting the target', eur(salary() * 8))}${inc.map(([n, v]) => kv(`${n} this season`, eur(v))).join('')}
      ${own ? '' : `<div class="row wrap">${btn('askpay', L.ask === S.season ? 'You asked for a raise this season' : 'Ask for a raise', L.ask === S.season ? 'disabled' : '')}</div><small>You can ask once a season. Ask when results are good, because a no costs you some trust.</small>`}
      <h2>Do something good</h2>${Object.keys(TREAT).map(k => `<div class="up"><div><b>${TREAT[k][0]}</b><br><small>${TREAT[k][1]}</small></div>${treatWait(k) ? `<small>Again in ${treatWait(k)} match days</small>` : btn('treat', eur(treatCost(k)), `data-v="${k}" aria-label="${TREAT[k][0]} for ${eur(treatCost(k))}" ${cant(treatCost(k))}`)}</div>`).join('')}
      <div class="up"><div><b>${L.agent ? 'You have an agent' : 'Hire an agent'}</b><br><small>Twice as many job offers, and 15% better pay in them. Costs ${eur(agentFee())} each match day.</small></div>${btn('agent', L.agent ? 'Let go' : 'Hire')}</div></section>
      <section><h2>Your life</h2>${Object.entries(LIFE).map(([k, x]) => { const i = L[k], nx = x.l[i + 1], c = lifeCost(k); return `<div class="up"><div><b>${x.n}: ${x.l[i][0].toLowerCase().replace(/^(b|a) l/, m => m.toUpperCase().replace(' L', ' l'))}</b><br><small>${x.t}${nx ? ` Next: ${nx[0]}${i && x.back ? ', with trade-in' : ''}.` : ''}</small></div><div class="row wrap">${nx ? btn('buylife', eur(c), `data-v="${k}" aria-label="Buy ${nx[0]} for ${eur(c)}" ${cant(c)}`) : '<b>The best</b>'}${i && x.back ? btn('selllife', 'Sell', `data-v="${k}" aria-label="Sell your ${x.n.toLowerCase()}"`) : ''}</div></div>`; }).join('')}
      <h2>Investments</h2><p class="huge">${eur(L.fund)}</p><small>${L.fund ? `You put in ${eur(L.put)}, so you are ${gain < 0 ? 'down' : 'up'} ${eur(Math.abs(gain))}. ` : ''}Shares grow about 4 to 5% in a normal season, but they can fall too.</small><div class="row wrap">${btn('fund', 'Invest ' + eur(step), `data-v="${step}" ${cant(step)}`)}${btn('fund', 'Invest all', `data-v="${S.cash}" ${cant(1)}`)}${btn('fund', 'Cash out', `data-v="${-L.fund}" ${L.fund ? '' : 'disabled'}`)}</div>
      <h2>The big dream</h2><p>Save enough and you can buy a club, or many, in any country. They earn money for you.</p>${btn('cl', 'See clubs for sale', 'data-v="owner"')}</section></div>`;
    }
    if (k === 'jobs') {
      if (!S.vac) vacancies(); const of = S.mail.filter(m => m.job && !m.done), ap = v => v.st === 'sent' ? '<b>Applied</b>' : v.st === 'no' ? '<b>Turned down</b>' : v.st === 'yes' ? '<b>Offer made</b>' : btn('apply', 'Apply', `data-v="${S.vac.indexOf(v)}" aria-label="Apply to ${esc(jobClub(v).name)}"`), row = v => jobRow(v, ap(v)).replace('</small>', `<br>${keen(jobClub(v))}</small>`);
      h = `<div class="cols"><section><h2>Your name in football</h2><p class="huge">${Math.round(S.rep)}</p><small>Clubs up to about this level take you seriously. Meet your targets and win trophies to raise it. ${own ? 'You own the club you coach, so clubs do not call you, but you can apply. If you leave, the club stays yours and a hired manager takes over.' : 'Offers come when the board trust you, and after good seasons.'}</small>${of.length ? `<h2>Offers</h2>${of.map(m => jobRow(m.job, btn('jobsee', 'Look', `data-v="${m.id}"`, 'go'))).join('')}` : ''}<h2>Clubs you managed</h2>${S.jobs.map(j => kv(`Season ${j[0]}`, `${esc(j[1])}, ${esc(j[2])}`)).join('')}</section>
      <section><h2>Looking for a manager</h2>${S.vac.filter(v => v.w === S.w).map(row).join('') || '<p>No club at home is looking now.</p>'}<h2>Abroad</h2>${S.vac.filter(v => v.w !== S.w).map(row).join('') || '<p>No club abroad is looking now.</p>'}<small>You get an answer after the next match day. The list changes every eight match days.</small></section></div>`;
    }
    if (k === 'career') h = `<div class="cols"><section><h2>Honours</h2>${S.trophies.length ? S.trophies.map(t => kv(t[1], 'Season ' + t[0])).join('') : '<p>The cabinet is empty for now.</p>'}<h2>Milestones</h2><div class="medals">${MEDALS.map(([k, n]) => `<span class="${S.ach.includes(k) ? 'on' : ''}">${n}</span>`).join('')}</div></section>
      <section><h2>Your record</h2>${kv('Won, drawn, lost', `${S.rec.w}, ${S.rec.d}, ${S.rec.l}`)}${kv('Players bought and sold', `${S.rec.buy} and ${S.rec.sell}`)}${S.hist.map(h => kv(`Season ${h[0]}, ${esc(h[5])}`, `${nth(h[3])}, ${h[6]}`)).join('')}
      <h2>Difficulty</h2>${seg('help', [[2, 'Relaxed'], [0, 'Normal'], [-2, 'Hard']], S.help)}<small>${S.help > 0 ? 'Your players perform 5% better than their ratings.' : S.help < 0 ? 'Your players perform 5% worse than their ratings.' : 'Both sides play by the same rules.'}</small>
      <h2>Career</h2><small>${saveState || 'Saves after every match'}</small>${version ? `<small>Game version ${esc(version)}</small>` : ''}<div class="row wrap">${btn('gfx', gfx === '3d' ? 'Use 2D matches' : 'Use 3D matches')}${btn('names', 'Edit club names')}${btn('menu', 'Switch career')}${btn('wipe', 'Delete this career', '', 'bad')}</div></section></div>`;
    return `<section>${seg('cl', [['life', 'My money'], ['stadium', 'Stadium'], ['money', 'Club money'], ['staff', 'Staff'], ['owner', 'My clubs'], ['jobs', 'Jobs'], ['career', 'Career']], k)}</section>${h}`;
  }
};
const chunk = () => { const v = Math.max(1e5, clubValue(me()) * .02); return roundMoney(v > 1e6 ? Math.round(v / 1e6) * 1e6 : Math.round(v / 1e5) * 1e5); };
function budgetBox() {
  const wb = wageBill(S.me), t = transferMoney();
  return `<div class="bud"><div><small>For transfers</small><b>${eur(t)}</b></div><div><small>Wages, each match day</small><b>${eur(wb)} of ${eur(S.bud.w)}</b><div class="meter"><i style="width:${Math.min(100, wb / S.bud.w * 100)}%;${wb > S.bud.w * .97 ? 'background:var(--bad)' : ''}"></i></div></div></div>
  <div class="row wrap">${btn('shift', 'More for wages', 'data-v="1"')}${btn('shift', 'More for transfers', 'data-v="-1"')}${S.own === S.me ? '' : btn('askb', 'Ask for more money', S.bud.asked ? 'disabled' : '')}</div>`;
}
const dealText = d => `${eur(d.d)} each match day${d.w ? `, ${eur(d.w)} for a win` : ''}${d.t ? `, and ${eur(d.t)} if you meet the target` : ''}`;
const dealBox = () => S.deal ? `<p><b>${S.deal.n}</b><br>${dealText(S.deal)}</p>` : S.deals.map((d, i) => `<div class="up"><div><b>${d.n}</b><br><small>${dealText(d)}</small></div>${btn('deal', 'Sign', `data-v="${i}" aria-label="Sign with ${d.n}"`)}</div>`).join('') || '<p>New offers arrive next season.</p>';
function mailRow(m) {
  const o = m.offer, t = m.take, j = m.job;
  return `<details class="mail ${m.r ? '' : 'new'}" data-m="${m.id}" ${(o || t || j) && !m.done ? 'open' : ''}><summary>${esc(m.t)}</summary><div><p>${esc(m.b)}</p>${o ? (m.done ? `<b>${m.done}</b>` : `<div class="row wrap">${btn('ofy', 'Accept ' + eur(o.f), `data-v="${m.id}"`, 'go')}${btn('ofc', 'Ask for more', `data-v="${m.id}"`)}${btn('ofn', 'Reject', `data-v="${m.id}"`)}</div>`) : t ? (m.done ? `<b>${m.done}</b>` : `<div class="row wrap">${btn('toy', 'Sell for ' + eur(t.f), `data-v="${m.id}"`, 'go')}${btn('ton', 'Reject', `data-v="${m.id}"`)}</div>`) : j ? (m.done ? `<b>${m.done}</b>` : `<div class="row wrap">${btn('jobsee', 'Look at the offer', `data-v="${m.id}"`, 'go')}${btn('jobno', 'Reject', `data-v="${m.id}"`)}</div>`) : ''}</div></details>`;
}
// jobs: where a club plays, and the sheet with an offer
const jobPlace = j => { const c = jobClub(j); return j.w === S.w ? place(j.id) : `${WORLD[j.w].name}, ${WORLD[j.w].divs[c.div]}`; };
const jobRow = (j, right) => { const c = jobClub(j); return `<div class="up"><div class="row">${crest(c, 44)}<div><b>${esc(c.name)}</b><br><small>${esc(jobPlace(j))}</small></div></div>${right}</div>`; };
const keen = c => { const p = jobChance(c); return p > .75 ? 'They would love to have you' : p > .45 ? 'You have a good chance' : p > .15 ? 'A long shot' : 'They want a bigger name'; };
function jobSheet(j, foot) {
  const c = jobClub(j), far = j.w !== S.w, kv = (a, b) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`;
  open(`<div class="sh"><div class="row">${crest(c, 64)}<div><h2>${esc(c.name)}</h2><small>${esc(jobPlace(j))}</small></div></div><div>${kv('Your salary each match day', S.sacked ? eur(jobPay(c)) : `${eur(salary())} now, ${eur(j.pay)} there`)}${kv('Squad level', `${Math.round(c.q)}, yours is ${Math.round(me().q)}`)}${kv('Stadium', `${c.cap.toLocaleString('en')} seats`)}${WORLD[j.w].cont ? kv('Continental cup', WORLD[j.w].cont.name) : ''}</div>
  ${far ? `<p class="note">You ${S.day > 0 ? 'start there before their next season' : 'start there now, before their season begins'}. Your trophies, money and record come with you. ${esc(world().name)} is not kept, so if you return later it starts fresh.</p>` : S.sacked ? '' : '<p class="note">You take over today and leave your current players behind.</p>'}${foot}</div>`);
}

function planner() { // depth per position with warnings
  const n = { GK: 2, CB: 4, LB: 2, RB: 2, DM: 2, CM: 3, AM: 1, LW: 2, RW: 2, ST: 3 }, q = me().q;
  return POS.map(pos => { const L = squad(S.me).filter(p => p.pos === pos).sort((a, b) => ovr(b) - ovr(a)), w = []; if (L.length < n[pos]) w.push(`Thin: ${L.length} of ${n[pos]}`); if (L[0] && ovr(L[0]) < q - 4) w.push('Below our level'); if (L[0] && L[0].a > 31) w.push('First choice is ageing'); const e = L.filter(p => p.cy <= 1 && p.ln < 0).length; if (e) w.push(`${e} ${e > 1 ? 'contracts end' : 'contract ends'}`);
    return `<div class="plan"><div class="row"><h3 class="grow">${POSNAME[pos]}</h3>${w.length ? `<small class="neg">${w.join('. ')}</small>` : '<small class="pos">Covered</small>'}${w.length ? btn('findpos', 'Find', `data-v="${pos}" aria-label="Find a ${POSNAME[pos].toLowerCase()}"`) : ''}</div><div class="row wrap">${L.map(p => `<button data-a="player" data-v="${p.id}">${chip(ovr(p))} ${esc(lastName(p))} <small>${p.a}${p.cy <= 1 ? ', ends' : ''}${p.ln >= 0 ? ', loan' : ''}</small></button>`).join('')}</div></div>`; }).join('');
}
const roleNow = i => { const p = P(S.xi[i]), pos = FORM[S.tac.f][i][0]; return S.roles[i] >= 0 && ROLES[pos][S.roles[i]] ? S.roles[i] : p ? bestRole(p, pos) : 0; };

/* ---------- player sheet ---------- */
function open(h) { sheet.innerHTML = `<button class="x" data-a="close" aria-label="Close">×</button>${h}`; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; }
const stars = p => { const v = known(p) ? p.pot : Math.max(fuzz(p, 9, ovr(p))[1], p.a > 26 ? 0 : fuzz(p, 11, p.pot)[1]); return v; };
const talks = p => `<div class="row wrap">${btn('chat', 'Praise', `data-v="${p.id}" data-k="praise"`)}${btn('chat', 'Criticise', `data-v="${p.id}" data-k="warn"`)}${btn('chat', 'Promise playing time', `data-v="${p.id}" data-k="prom" ${S.prom[p.id] ? 'disabled' : ''}`)}</div>${S.un[p.id] ? '<p class="note">He is unhappy and wants to leave.</p>' : ''}`;
function player(p, body) {
  const mine = p.cl === S.me, k = known(p), c = p.cl >= 0 ? club(p.cl) : { c1: '#59635d', c2: '#fff' };
  const w = wants(p), b = S.bids[p.id] || {};
  const lent = p.ln === S.me && !mine, star = mine || lent ? '' : btn('star', S.sl.includes(p.id) ? 'Remove from shortlist' : 'Add to shortlist', `data-v="${p.id}"`), no = !mine && !lent ? loanWhy(p) : '';
  const main = body || (lent ? `<p class="note">On loan at ${esc(c.name)} until the season ends.</p>${windowOpen() ? btn('recall', 'Call him back', `data-v="${p.id}"`) : ''}` : mine && p.ln >= 0 ? `<p class="note">On loan from ${cn(p.ln)} until the season ends.</p>${talks(p)}` : mine ? `${talks(p)}<div class="row wrap">${btn('renew', 'Offer new contract', `data-v="${p.id}"`, 'go')}${btn('list', p.lst ? 'Remove from sale' : 'Put up for sale', `data-v="${p.id}"`)}${btn('lend', 'Send on loan', `data-v="${p.id}" ${windowOpen() ? '' : 'disabled'}`)}${btn('rel', 'Release', `data-v="${p.id}"`, 'bad')}${btn('rename', 'Rename', `data-v="${p.id}"`)}</div>${p.lst ? '<p class="note">For sale. Offers arrive in your inbox while the window is open.</p>' : ''}`
    : p.ln >= 0 ? `<p class="note">He is on loan from ${cn(p.ln)}, so he can't move now.</p>${star}` : `${w ? `<p class="note">Not interested in joining. ${w}</p>` : squad(S.me).length >= 40 ? '<p class="note">Your squad is full at 40. Sell or release someone first.</p>' : b.shut ? '<p class="note">His club have ended talks for this season.</p>' : p.cl < 0 || b.ok ? btn('terms', p.cl < 0 ? 'Offer a contract' : 'Agree terms with the player', `data-v="${p.id}"`, 'go big') : windowOpen() ? btn('bid', 'Make a bid', `data-v="${p.id}"`, 'go big') : '<p class="note">You can bid when the transfer window opens.</p>'}
    ${p.cl < 0 ? '' : no ? `<small>No loan: ${no}</small>` : btn('borrow', `Borrow for the season for ${eur(loanFee(p))}`, `data-v="${p.id}" ${afford(loanFee(p), p.w) ? 'disabled' : ''}`)}${star}
    ${k ? '' : pending(p) ? '<p class="note">A scout is watching him. The report arrives after the next match day.</p>' : btn('scout', 'Send a scout', `data-v="${p.id}" ${scoutsOut() >= scoutMax() ? 'disabled' : ''}`)}`);
  open(`<div class="ph" style="--c1:${c.c1};--c2:${c.c2};--on:${on(c.c1)}">${face(p, 96)}<div><h2>${esc(p.n)}</h2>${POSNAME[p.pos]}${p.no ? `, number ${p.no}` : ''}<br>${p.cl >= 0 ? esc(c.name) : 'Free agent'}</div></div><div class="sh">
  <div class="facts"><div><small>Rating</small><b>${k ? ovr(p) : fuzz(p, 9, ovr(p)).join(' to ')}</b></div><div><small>${k ? 'Could reach' : 'Might reach'}</small><b>${stars(p)}</b></div><div><small>Age</small><b>${p.a}</b></div><div><small>Value</small><b>${eur(value(p))}</b></div><div><small>Wage</small><b>${p.cl >= 0 ? eur(p.w) : 'None'}</b></div><div><small>Contract</small><b>${p.cl < 0 ? 'None' : p.cy === 1 ? 'Final season' : p.cy + ' seasons'}</b></div></div>
  ${main}
  <div style="display:grid;gap:8px">${ATTR.map((t, i) => { if ((i === 5) !== (p.pos === 'GK') && i === 5) return ''; const v = p.at[i], f = k ? null : fuzz(p, i, v); return `<div class="at"><span>${t}</span><span class="bar"><i style="left:${f ? f[0] : 0}%;width:${f ? f[1] - f[0] : v}%"></i></span><b>${f ? f.join('–') : v}</b></div>`; }).join('')}</div>
  <div class="facts"><div><small>Played</small><b>${p.ap}</b></div><div><small>Goals</small><b>${p.g}</b></div><div><small>Assists</small><b>${p.as}</b></div><div><small>Avg rating</small><b>${p.ap ? avgR(p).toFixed(2) : 'None'}</b></div><div><small>Career games</small><b>${p.ca + p.ap}</b></div><div><small>Career goals</small><b>${p.cg + p.g}</b></div></div>
  ${mine ? `<p>Morale is ${p.mor > 75 ? 'high' : p.mor > 50 ? 'fine' : 'low'}, fitness ${Math.round(p.fit)}%. ${p.yel ? p.yel + ' yellow cards.' : ''}</p>` : ''}<small>${p.nat ? `From ${p.nat}. ` : ''}Best positions: ${[p.pos, ...Object.keys(NEAR[p.pos]).filter(x => NEAR[p.pos][x] >= .92)].map(x => POSNAME[x].toLowerCase()).join(', ')}.</small></div>`);
}
let hi = 0; // the club the owner has open
const hpos = h => h.w === S.w ? nth(holdPos(h)) : h.res.some(x => x) ? nth(holdPos(h)) : 'New season';
const starsOf = n => `${n} of 5`;
function holdSheet(i = hi) {
  hi = +i; const h = S.hold[hi]; if (!h) return sheet.close(); const c = holdClub(h), y = sheet.open ? sheet.scrollTop : 0, kv = (a, b, k = '') => `<div class="kv"><span>${a}</span><b class="${k}">${b}</b></div>`, no = n => c.bal < n ? 'disabled' : '', step = n => roundMoney(Math.max(1e5, 10 ** Math.floor(Math.log10(Math.max(n, 1e5))))), a = step(S.cash), z = step(c.bal), yr = holdIncome(h);
  const up = (t, d, b) => `<div class="up"><div><b>${t}</b><br><small>${d}</small></div>${b}</div>`;
  open(`<div class="sh"><div class="row">${crest(c, 64)}<div><h2>${esc(c.name)}</h2><small>${hpos(h)}, ${esc(WORLD[h.w].divs[c.div])}, ${WORLD[h.w].name}</small></div></div>
  <div>${kv('Worth', eur(holdValue(h)))}${kv('Team level', Math.round(c.q))}${kv('In the bank', eur(c.bal), c.bal < 0 ? 'neg' : '')}${kv('Earned this season', eur(h.sea), h.sea < 0 ? 'neg' : 'pos')}${kv('Expected over a whole season', eur(yr), yr < 0 ? 'neg' : 'pos')}${h.was ? kv('Last season', `${nth(h.was)}, ${h.last < 0 ? 'lost' : 'earned'} ${eur(Math.abs(h.last))}`) : ''}${h.cups ? kv('League titles with you', h.cups) : ''}</div>
  <div class="row wrap">${[a / 10, a].map(n => btn('hmoney', 'Put in ' + eur(n), `data-v="${n}" ${S.cash < n ? 'disabled' : ''}`)).join('')}${btn('hmoney', 'Take out ' + eur(z), `data-v="${-z}" ${no(z)}`)}${btn('hmoney', 'Take out all', `data-v="${-c.bal}" ${c.bal > 0 ? '' : 'disabled'}`)}</div>
  <label class="check"><input type="checkbox" id="hauto" data-c="hauto" ${h.auto ? 'checked' : ''}> Pay me the profit every summer</label>
  <h3>Manager</h3>${up(esc(h.man.n), `Level ${starsOf(h.man.lv)}. Earns ${eur(manWage(h, h.man.lv))} each match day`, sub1.man ? '' : btn('hman', 'Replace'))}${sub1.man ? candidates(h).map((m, j) => up(esc(m.n), `Level ${starsOf(m.lv)}. Wants ${eur(manWage(h, m.lv))} each match day`, btn('hhire', 'Hire for ' + eur(manFee(h, m)), `data-v="${j}" ${no(manFee(h, m))}`))).join('') + '<small>The price covers his signing fee and paying off the current manager. Better managers win more and improve the team.</small>' : ''}
  <h3>Orders for the season</h3>${seg('hpol', [[0, 'Balanced'], [1, 'Win now'], [2, 'Save money']], h.pol)}<small>${['Steady results and a steady profit.', 'The team improves faster, but costs more.', 'More profit, but the team slowly gets weaker.'][h.pol]}</small>
  <h3>Players</h3>${TIER.map((t, j) => { const x = target(h, j); return up(t[0], x ? x.p ? `${esc(x.p.n)}, ${POSNAME[x.p.pos].toLowerCase()}, rated ${x.o}` : `Rated about ${x.o}` : 'Nobody fits right now', x ? btn('hbuy', eur(x.fee), `data-v="${j}" aria-label="Sign a ${t[0].toLowerCase()} for ${eur(x.fee)}" ${h.buys > 3 ? 'disabled' : no(x.fee)}`) : ''); }).join('')}${up('Sell the best player', 'Brings in money, but the team gets weaker', btn('hsell', 'Sell', h.sells > 2 ? 'disabled' : ''))}<small>${4 - h.buys} of 4 signings and ${3 - h.sells} of 3 sales left this season.</small>
  <h3>Build the club</h3>${Object.entries(PROJ).map(([k, x]) => up(x.n, x.t(h, c), x.max(h, c) ? '<b>Complete</b>' : btn('hproj', eur(projCost(h, k)), `data-v="${k}" aria-label="${x.n} for ${eur(projCost(h, k))}" ${no(projCost(h, k))}`))).join('')}<small>Everything is paid from the club's bank.</small>
  <h3>Your part</h3><div class="row wrap">${btn('hcoach', 'Coach this club myself')}${btn('hsellc', `Sell the club for ${eur(Math.round(holdValue(h) * .97))}`, '', 'bad')}</div></div>`); sheet.scrollTop = y;
}
let neg = null; // the talks on screen
function talk() {
  const p = P(neg.p), v = `data-v="${p.id}"`;
  if (neg.k === 'bid') return player(p, `<section class="note"><h3>Your bid</h3><p>${neg.msg || `${cn(p.cl)} value him at around ${eur(asking(p))}.`}</p><div class="stepper">${btn('stp', '−', 'data-v="-1" aria-label="Lower"')}<b>${eur(neg.n)}</b>${btn('stp', '+', 'data-v="1" aria-label="Raise"')}</div><small>Your transfer budget is ${eur(transferMoney())}.</small>${btn('sendbid', 'Send bid', `${v} ${neg.n > transferMoney() ? 'disabled' : ''}`, 'go')}</section>`);
  const w = demand(p, neg.y), fee = p.cl === S.me || p.cl < 0 ? 0 : S.bids[p.id].ok, no = afford(fee, w, p.cl === S.me ? p.w : 0);
  player(p, `<section class="note"><h3>${p.cl === S.me ? 'New contract' : 'Contract'}</h3><p>He asks for ${eur(w)} each match day.${fee ? ` The fee is ${eur(fee)}.` : ''}</p>${seg('yrs', [1, 2, 3, 4, 5].map(y => [y, y + (y > 1 ? ' seasons' : ' season')]), neg.y)}<small>Your wage bill goes from ${eur(wageBill(S.me))} to ${eur(wageBill(S.me) + w - (p.cl === S.me ? p.w : 0))} of ${eur(S.bud.w)}.</small>${no ? `<b class="neg">${no}</b>` : ''}${btn('sign', p.cl === S.me ? 'Sign new contract' : 'Sign player', `${v} ${no ? 'disabled' : ''}`, 'go')}</section>`);
}

/* ---------- match ---------- */
function prematch() {
  if (S.coach) { const b = plan(); if (b && b.o.pts > b.now.pts + .01) { usePlan(b); toast(`The coach chose ${b.tac.f}, ${MENT[b.tac.ment].toLowerCase()}`); } }
  const out = fixXI(); if (out.length) toast(`${out.map(lastName).join(', ')} unavailable, so the team was changed`);
  const f = myMatch(), M = newMatch(f[0], f[1], isCup()); M.att = attendance(f[0], f[1], isCup());
  others = simOthers(f); LM = { M, f, sp: 1, run: 0, txt: `${M.att.toLocaleString('en')} at ${club(f[0]).st}`, k: M.h === S.me ? 0 : 1, anim: null };
  setupPitch(); drawMatch();
}
function drawMatch() {
  const M = LM.M, sd = k => `<div class="sd">${crest(club(M.T[k].c), 46)}${cn(M.T[k].c)}</div>`;
  if (!$('.match')) { const d = document.createElement('div'); d.className = 'match'; d.innerHTML = '<div><div class="board"></div><div class="cv"><canvas width="1050" height="680" aria-label="Match view"></canvas><canvas class="gl" hidden aria-label="3D match view"></canvas><span class="who"></span><span class="cond"></span><span class="rep" hidden>Replay</span><div class="tools"><button data-a="camera">Camera</button><button data-a="sound"></button></div></div><div class="say" role="status"></div><div class="pad"></div></div>'; app.append(d); LM.cv = d.querySelector('canvas'); matchStage(LM, d); document.body.style.overflow = 'hidden'; requestAnimationFrame(frame); }
  $('.match .board').innerHTML = `${sd(0)}<div class="sc">${(LM.sc || M.score).join('-')}<small>${M.done ? (M.pens ? `Pens ${M.pens.join('-')}` : 'Full time') : M.min ? M.min + "'" : 'Kick-off'}</small></div>${sd(1)}`;
  $('.match [data-a=sound]').textContent = snd.on ? 'Sound on' : 'Sound off';
  const s = $('.match .say'); s.className = 'say' + (LM.goal ? ' goal' : ''); s.textContent = LM.txt;
  const t = M.T[LM.k], st = (n, a, b, x = '') => `<b>${a}${x}</b><span>${n}</span><b>${b}${x}</b><div class="b"><i style="flex:${a * 100 || 1}"></i><i style="flex:${b * 100 || 1}"></i></div>`, ps = Math.round(100 * M.poss[0] / (M.poss[0] + M.poss[1] || 1)) || 50;
  const live = others.filter(([f]) => S.cal[S.day][0] !== 'L' || club(f[0]).div === me().div).map(([f, O]) => { const g = O.ev.filter(e => e.t === 'goal' && e.m <= M.min); return `<div class="fx"><span>${cn(f[0])}</span><b>${g.filter(e => !e.k).length}-${g.filter(e => e.k).length}</b><span>${cn(f[1])}</span></div>`; }).join('');
  $('.match .pad').innerHTML = `${M.done ? btn('endmatch', 'Finish', '', 'big go" style="background:#fff;color:#123') : LM.half ? `<section><h3>Half-time team talk</h3><div class="row wrap">${btn('talk', 'Encourage them', 'data-v="0"')}${btn('talk', 'Demand more', 'data-v="1"')}${btn('talk', 'Praise them', 'data-v="2"')}</div>${btn('subs', `Substitutions (${t.subs} left)`)}</section>` : `<div class="ctl">${btn('play', LM.run ? 'Pause' : M.min ? 'Resume' : 'Kick off')}${btn('speed', `Speed ${LM.sp}×`)}${btn('subs', `Subs (${t.subs})`, M.min ? '' : 'disabled')}${btn('ffwd', 'To the end')}</div>${seg('lment', MENT.map((x, i) => [i, x]), t.tac.ment)}${M.min ? `<div class="opt">${btn('ask', 'Ask the coach')}<small>${M.min < t.next ? `You can shout again in ${t.next - M.min} minutes` : 'Shout from the touchline'}</small><div class="seg">${Object.entries(SHOUTS).map(([k, s]) => `<button data-a="shout" data-v="${k}" title="${s[1]}" ${M.min < t.next ? 'disabled' : ''}>${s[0]}</button>`).join('')}</div></div>` : ''}`}${M.done ? report(M) : ''}
  <div class="cols"><section><div class="st">${st('Possession', ps, 100 - ps, '%')}${st('Shots', ...M.shots)}${st('On target', ...M.ot)}${st('Expected goals', ...M.xg.map(x => +x.toFixed(1)))}${st('Corners', ...M.cor)}${st('Fouls', ...M.fouls)}</div>
  <h3>Our ratings</h3>${t.on.concat(t.off).filter(Boolean).map(id => [P(id), t.rt[id], t.fit[id]]).map(([p, r, f]) => `<div class="kv" style="padding:5px 0"><span>${p.no} ${esc(lastName(p))}</span><span><small>${Math.round(f)}% fit</small> <b>${clamp(r, 3, 10).toFixed(1)}</b></span></div>`).join('')}</section>
  <section><h3>What happened</h3><div>${M.ev.filter(e => e.t !== 'miss' && e.t !== 'save' && (!LM.cur || e !== LM.cur)).slice().reverse().map(e => `<div class="ev"><b>${e.m}'</b>${e.t === 'yel' ? '<i style="background:#ffd43b"></i>' : e.t === 'red' ? '<i style="background:#ff4d4d"></i>' : e.k === undefined ? '<span></span>' : crest(club(M.T[e.k].c), 20)}<span>${e.t === 'goal' ? `<b>Goal, ${e.s.join('-')}.</b> ${esc(P(e.p).n)}${e.pen ? ' (penalty)' : e.set === 'c' ? ' (corner)' : e.set === 'f' ? ' (free kick)' : ''}${e.a ? `, from ${esc(lastName(P(e.a)))}` : ''}` : esc(e.x)}</span></div>`).join('') || '<p>Nothing yet.</p>'}</div>${live ? `<h3>Elsewhere</h3><div>${live}</div>` : ''}</section></div>`;
}
// where a chance was taken from, in pitch metres
const spot = e => { const G = e.k ? 0 : 105, s = e.k ? 1 : -1; return [G + s * (e.pen ? 11 : e.set === 'f' ? 22 : e.set === 'c' ? 7.5 : 7 + hash(e.p * 3 + e.m * 7) * 17 * (1 - Math.min(.8, e.xg * 2.2))), 34 + (hash(e.p + e.m * 5) - .5) * (e.set === 'c' ? 9 : e.set === 'f' ? 20 : 30) * !e.pen]; };
function report(M) { // momentum, shot map and the best player
  const n = M.mm.length, w = 340, sm = M.mm.map((_, i) => { const a = M.mm.slice(Math.max(0, i - 3), i + 4); return a.reduce((x, y) => x + y, 0) / a.length; }), C = [club(M.h), colours(club(M.h)), awayKit(club(M.h), club(M.a))], col = c => lum(c) < .04 ? '#8fa69a' : c, best = M.T.flatMap((t, k) => Object.keys(t.rt).map(id => [t.rt[id], +id, k])).sort((a, b) => b[0] - a[0])[0];
  const les = lessons(M, LM.k), lost = M.score[LM.k] < M.score[1 - LM.k]; return `${les.length ? `<section class="note"><h3>${lost ? 'Why you lost' : 'What the coach saw'}</h3>${les.map(x => `<p>${esc(x)}</p>`).join('')}</section>` : ''}<section><h3>Match report</h3><p>Player of the match: <b>${esc(P(best[1]).n)}</b>, ${clamp(best[0], 3, 10).toFixed(1)} (${cn(M.T[best[2]].c)})</p><small>Momentum. ${cn(M.h)} above the line, ${cn(M.a)} below</small><svg viewBox="0 0 ${w} 84" width="100%" role="img" aria-label="Momentum over the match"><path d="M0 42h${w}" stroke="#ffffff66"/>${sm.map((v, i) => `<rect x="${(i * w / n).toFixed(1)}" y="${(v > 0 ? 42 - v * 46 : 42).toFixed(1)}" width="${(w / n - .8).toFixed(1)}" height="${Math.max(.5, Math.abs(v) * 46).toFixed(1)}" fill="${col(C[v > 0 ? 1 : 2].c1)}"/>`).join('')}${M.ev.filter(e => e.t === 'goal').map(e => `<circle cx="${((e.m - .5) * w / n).toFixed(1)}" cy="${e.k ? 78 : 6}" r="4.500" fill="#fff"/>`).join('')}</svg>
  <small>Shots. Bigger means a better chance, filled means a goal</small><svg viewBox="-2 -2 109 72" width="100%" role="img" aria-label="Shot map"><rect width="105" height="68" fill="#2b7f41"/><g fill="none" stroke="#ffffffa0" stroke-width=".4"><path d="M0 0h105v68H0zM52.500 0v68M0 13.800h16.500v40.400H0M105 13.800H88.500v40.400H105M0 24.800h5.500v18.400H0M105 24.800h-5.500v18.400h5.500"/><circle cx="52.500" cy="34" r="9.150"/></g>${M.ev.filter(e => e.xg).map(e => { const [x, y] = spot(e), c = col(C[e.k + 1].c1); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(1 + Math.sqrt(e.xg) * 3.2).toFixed(1)}" fill="${c}" fill-opacity="${e.t === 'goal' ? 1 : .25}" stroke="${e.t === 'goal' ? '#fff' : c}" stroke-width=".6"/>`; }).join('')}</svg></section>`;
}

/* ---------- sound: everything is made in the browser, no files ---------- */
const snd = { on: local.get('tbsnd') !== '0', cx: null };
function soundStart() {
  if (!snd.on || snd.cx) return; const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
  try { const c = snd.cx = new X(), b = snd.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .96 + (Math.random() * 2 - 1) * .04; d[i] = l * 6; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = snd.crowd = c.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .5; g.gain.value = 0; s.connect(f).connect(g).connect(c.destination); s.start(); g.gain.linearRampToValueAtTime(.09, c.currentTime + 1.5); } catch { snd.cx = null; }
}
const soundStop = () => { if (snd.cx) { snd.cx.close().catch(() => { }); snd.cx = null; } };
function crowdTo(v, up, hold, down) { const c = snd.cx; if (!c) return; const g = snd.crowd.gain, t = c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + up); g.setValueAtTime(v, t + up + hold); g.linearRampToValueAtTime(.09, t + up + hold + down); }
function whistle(n = 1) { const c = snd.cx; if (!c) return; for (let i = 0; i < n; i++) { const t = c.currentTime + i * .38, o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(); o.frequency.value = 2350; m.frequency.value = 32; mg.gain.value = 130; m.connect(mg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .03); g.gain.setValueAtTime(.05, t + (i === n - 1 ? .5 : .2)); g.gain.linearRampToValueAtTime(0, t + (i === n - 1 ? .6 : .27)); o.connect(g).connect(c.destination); o.start(t); m.start(t); o.stop(t + .7); m.stop(t + .7); } }
function thud(v = .12) { const c = snd.cx; if (!c) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(55, t + .09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .12); o.connect(g).connect(c.destination); o.start(t); o.stop(t + .13); }

let timer = 0;
const wait = ms => new Promise(r => { clearTimeout(timer); timer = setTimeout(r, ms); });
async function run() {
  if (LM.busy) return; LM.busy = 1; const L = LM, M = L.M;
  while (L === LM && L.run && !M.done) {
    const ev = step(M); L.sc = null;
    const shots = ev.filter(e => e.pre);
    if (ev.some(e => e.t === 'yel' || e.t === 'red')) whistle();
    for (const e of shots) {
      if (e.set || e.pen) whistle(); crowdTo(.17, .8, .4, 1.2); if (e.t === 'goal') { L.sc = [...M.score]; L.sc[e.k]--; } L.cur = e; L.txt = e.pre + '…'; L.goal = 0; L.anim = { e, ph: 0 }; drawMatch(); await wait(1500 / L.sp ** .8); if (L !== LM) return;
      L.anim = { e, ph: 1 }; thud(.3); await wait(450 / L.sp ** .6); if (L !== LM) return; L.sc = null; L.cur = null; L.txt = e.t === 'goal' ? `Goal for ${club(M.T[e.k].c).name}! ${e.x}` : e.x; L.goal = e.t === 'goal'; const film = F.rec.slice(); if (L.goal) crowdTo(e.k === (M.T[0].c === M.h ? 0 : 1) ? .42 : .2, .15, 1.6, 3); drawMatch(); await wait((L.goal ? 2300 : 950) / L.sp ** .7); if (L !== LM) return;
      if (L.goal && L.stage && L.sp < 3 && L.run && film.length > 40) { L.rep = { f: film, t: 0 }; $('.match .rep').hidden = false; await wait(film.reduce((s, x) => s + x.d, 0) * 1000 / .55); if (L !== LM) return; L.rep = null; $('.match .rep').hidden = true; }
      L.anim = null; L.goal = 0; F.rec = [];
    }
    if (!shots.length && ev.length) { L.txt = ev[ev.length - 1].x; }
    const hurt = ev.find(e => e.t === 'inj' && e.k === L.k && M.T[L.k].subs > 0 && !M.T[L.k].on[e.i]);
    if (M.min === 45 && !L.ht) { L.ht = 1; L.run = 0; L.half = 1; whistle(2); L.txt = `Half-time: ${M.score.join('-')}`; }
    if (M.done) { L.run = 0; whistle(3); L.txt = M.pens ? M.ev[M.ev.length - 1].x : 'The referee blows for full time'; L.goal = 0; }
    drawMatch(); if (hurt) { L.run = 0; drawMatch(); subs(hurt.i); }
    if (L.run) await wait(560 / L.sp);
  }
  L.busy = 0;
}
// pitch figures: everyone holds shape around the ball, one side passes it about
let F = null;
function setupPitch() { F = { h: 0, rec: [], kick: null, p: [0, 1].map(() => Array.from({ length: 11 }, () => [52, 34])), b: [52, 34], c: [0, 9], t: 0, l: 0 }; F.p.forEach((t, k) => t.forEach((q, i) => { const h = home(k, i); q[0] = h[0]; q[1] = h[1]; })); }
function home(k, i) { const s = FORM[LM.M.T[k].tac.f][i], bx = F ? F.b[0] : 52, by = F ? F.b[1] : 34, d = k ? 105 - bx : bx; let x = i ? clamp(8 + s[2] / 100 * 66 + (d - 52) * .5, 6, 99) : 4 + d * .06, y = s[1] * .68; y += i ? (k ? 34 - (by - 34) - y : by - y) * .13 : 0; return k ? [105 - x, 68 - y] : [x, y]; }
function frame(ts) {
  if (!LM || !LM.cv.isConnected) return; const M = LM.M, dt = Math.min(.05, (ts - (F.l || ts)) / 1000); F.l = ts;
  const v = LM.run ? Math.sqrt(LM.sp) : 0, an = LM.anim, G = k => k ? 0 : 105;
  if (v) {
    F.t -= dt * v;
    if (an) F.c = [an.e.k, an.e.si];
    else if (F.t <= 0) {
      const k = M.k ?? 0, from = F.c, on = M.T[k].on.map((x, i) => i).filter(i => M.T[k].on[i] && !(from[0] === k && i === from[1]));
      const sc = i => { const q = F.p[k][i], fw = (k ? -1 : 1) * (q[0] - F.b[0]); return Math.hypot(q[0] - F.b[0], q[1] - F.b[1]) - (from[0] === k ? fw * .5 : 0) + Math.random() * 16; };
      if (on.length) { F.kick = { i: F.c[0] * 11 + F.c[1] }; if (LM.sp < 3) thud(); F.c = [k, on.sort((a, b) => sc(a) - sc(b))[0]]; } F.t = .55 + Math.random() * .6;
    }
    F.p.forEach((t, k) => t.forEach((q, i) => {
      let h = home(k, i); const car = F.c[0] === k && F.c[1] === i;
      if (an && k === an.e.k && i === an.e.si && !LM.goal) h = spot(an.e);
      else if (LM.goal && an && k === an.e.k && i) { const c = [G(k) + (k ? 7 : -7), hash(an.e.m) > .5 ? 6 : 62], me1 = i === an.e.si; h = me1 ? c : i > 4 ? [c[0] + (k ? 3 : -3) + Math.sin(i * 2.4) * 2.6, c[1] + (c[1] > 34 ? -3 : 3) + Math.cos(i * 2.4) * 2.6] : h; }
      else if (an && an.ph && !i && k !== an.e.k && an.e.t !== 'miss' && !LM.goal) { const s = hash(an.e.m * 3) > .5 ? 1 : -1; h = [G(an.e.k) + (an.e.k ? 1.2 : -1.2), 34 + s * 1.900]; }
      else if (an && an.e.set === 'c' && i > 1 && i < 10 && !LM.goal) h = [G(an.e.k) + (an.e.k ? 1 : -1) * (6 + (i * 7 % 9)), 25 + (i * 5 + k * 3) % 18];
      else if (car) h = [h[0] + (k ? -7 : 7), h[1]];
      else if (F.c[0] !== k && i && Math.hypot(q[0] - F.b[0], q[1] - F.b[1]) < 11) h = [F.b[0] + (k ? 2.500 : -2.500), F.b[1] + (i % 2 ? 1.500 : -1.500)];
      const a = 1 - Math.exp(-dt * v * (an && an.ph && !i ? 7 : car ? 3.200 : 1.900)); q[0] += (h[0] - q[0]) * a; q[1] += (h[1] - q[1]) * a;
    }));
    const q = F.p[F.c[0]][F.c[1]]; let to = [q[0] + (F.c[0] ? -1.200 : 1.200), q[1] + .8], sp = 8;
    if (an && an.ph) { const g = G(an.e.k), o = g ? 1 : -1, side = hash(an.e.m * 3) > .5 ? 1 : -1; to = an.e.t === 'goal' ? [g + o * 1.600, 34 + side * 2.300] : an.e.t === 'save' ? [g - o * 2.500, F.p[1 - an.e.k][0][1]] : [g + o * 2.500, 34 + side * 6.500]; sp = 13; }
    const far = Math.hypot(to[0] - F.b[0], to[1] - F.b[1]), high = an && an.ph ? (an.e.t === 'goal' ? .9 + hash(an.e.m) * 1.1 : an.e.t === 'miss' ? 2.4 + hash(an.e.m * 5) * 2.5 : 1) * Math.max(0, 1 - far / 30) : far > 9 ? Math.min(3.4, far * .16) : 0; F.h += (high - F.h) * Math.min(1, dt * v * 6);
    if (an && an.ph && F.last !== an) { F.last = an; F.kick = { i: an.e.k * 11 + an.e.si }; }
    const a = 1 - Math.exp(-dt * v * sp); F.b[0] += (to[0] - F.b[0]) * a; F.b[1] += (to[1] - F.b[1]) * a;
  }
  F.dive = an && an.ph && an.e.t !== 'miss' ? { k: 1 - an.e.k, d: hash(an.e.m * 3) > .5 ? 1 : -1, a: F.da = Math.min(1, (F.da || 0) + dt * 5) } : (F.da = 0, null);
  if (v && !LM.rep && LM.stage && !LM.goal) { F.rec.push({ d: dt, p: F.p.map(t => t.map(q => [q[0], q[1]])), b: [F.b[0], F.b[1]], h: F.h, dive: F.dive, kick: F.kick }); let s = 0, i = F.rec.length; while (i && s < 3.2) s += F.rec[--i].d; if (i) F.rec.splice(0, i); }
  if (LM.stage) { draw3d(ts, dt, an); return requestAnimationFrame(frame); }
  const g = LM.cv.getContext('2d'); g.setTransform(9.400, 0, 0, 9.400, 31.500, 20.400);
  g.fillStyle = '#1f6b38'; g.fillRect(-4, -4, 114, 78); for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2c8a4b' : '#277e43'; g.fillRect(i * 10.500, 0, 10.600, 68); }
  g.strokeStyle = '#ffffffc0'; g.lineWidth = .35; g.beginPath(); g.rect(0, 0, 105, 68); g.moveTo(52.500, 0); g.lineTo(52.500, 68); g.moveTo(61.600, 34); g.arc(52.500, 34, 9.100, 0, 7); for (const s of [0, 1]) { const x = w => s ? 105 - w : 0; g.rect(x(16.500), 13.800, 16.500, 40.300); g.rect(x(5.500), 24.800, 5.500, 18.300); } g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = .5; g.fillStyle = '#ffffff40'; for (const x of [-2.500, 105]) { g.fillRect(x, 30.300, 2.500, 7.400); g.strokeRect(x, 30.300, 2.500, 7.400); }
  const C = M.T.map(t => club(t.c)), cl = (a, b) => { const d = i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16); return Math.hypot(d(1), d(3), d(5)) < 95; }, away = cl(C[0].c1, C[1].c1) ? { c1: cl(C[0].c1, C[1].c2) ? '#f7f7f7' : C[1].c2, c2: C[1].c1 } : C[1], K = [C[0], away];
  const all = []; F.p.forEach((t, k) => t.forEach((q, i) => M.T[k].on[i] && all.push([q, k, i]))); all.sort((a, b) => a[0][1] - b[0][1]);
  for (const [q, k, i] of all) {
    const c = i ? K[k] : { c1: k ? '#f08c00' : '#e8c81c', c2: '#111' }, [x, y] = q;
    g.fillStyle = '#0b301880'; g.beginPath(); g.ellipse(x + .5, y + 1.700, 2.300, .9, 0, 0, 7); g.fill();
    g.fillStyle = c.c2; g.fillRect(x - 1, y - .1, .85, 1.700); g.fillRect(x + .15, y - .1, .85, 1.700);
    g.fillStyle = c.c1; g.strokeStyle = '#0007'; g.lineWidth = .16; g.beginPath(); g.moveTo(x - 1.900, y - 1.300); g.lineTo(x - 1, y - 2.900); g.lineTo(x + 1, y - 2.900); g.lineTo(x + 1.900, y - 1.300); g.lineTo(x + 1.150, y - 1.100); g.lineTo(x + 1.150, y + .35); g.lineTo(x - 1.150, y + .35); g.lineTo(x - 1.150, y - 1.100); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = ['#f3cfb1', '#d19a6e', '#7b4a2d'][M.T[k].on[i] % 3]; g.beginPath(); g.arc(x, y - 3.700, .95, 0, 7); g.fill(); g.fillStyle = '#2a1c14'; g.beginPath(); g.arc(x, y - 3.900, .95, Math.PI, 0); g.fill();
    if (F.c[0] === k && F.c[1] === i && M.min && !M.done) { g.fillStyle = '#fff'; g.strokeStyle = '#0b3018'; g.lineWidth = .7; g.font = '700 3.2px "Sofia Sans",sans-serif'; g.textAlign = 'center'; const n = lastName(P(M.T[k].on[i])), nx = clamp(x, 9, 96); g.strokeText(n, nx, y - 5.600); g.fillText(n, nx, y - 5.600); }
  }
  g.fillStyle = '#0b301880'; g.beginPath(); g.ellipse(F.b[0] + .4, F.b[1] + 1.300, .9, .4, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = .2; g.beginPath(); g.arc(F.b[0], F.b[1] + .5, .85, 0, 7); g.fill(); g.stroke();
  requestAnimationFrame(frame);
}
/* ---------- 3D: loaded only when needed, with the flat pitch as the fallback ---------- */
let camN = +local.get('tbcam') || 0;
let gfx = local.get('tbgfx') || '3d', stageMod = null, tour = null, tourAng = .7;
const loadStage = () => stageMod = stageMod || import('./stage.js').catch(e => { stageMod = null; throw e; });
const colours = c => ({ c1: c.c1, c2: c.c2, pat: c.pat, on: on(c.c1) });
function awayKit(h, a) { const d = (x, y) => { const f = i => parseInt(x.slice(i, i + 2), 16) - parseInt(y.slice(i, i + 2), 16); return Math.hypot(f(1), f(3), f(5)); }; return d(h.c1, a.c1) > 110 ? colours(a) : d(h.c1, a.c2) > 110 ? { c1: a.c2, c2: a.c1 } : { c1: d(h.c1, '#ffffff') > 150 ? '#f4f4f4' : '#22272b', c2: a.c1 }; }
async function matchStage(L, d) {
  if (gfx !== '3d') return;
  try {
    const mod = await loadStage(); if (L !== LM) return;
    const M = L.M, h = club(M.h), a = club(M.a), n = M.h * 7 + S.tick * 13 + S.season, r = hash(n), cv = d.querySelector('.gl'), x = stad(h); cv.hidden = false;
    L.time = !x.lights ? 'day' : ['day', 'evening', 'night'][Math.floor(hash(n + 1) * 3)]; L.wx = r > .87 ? (hash(n + 2) > .5 && !['Iran', 'Saudi Arabia', 'UAE', 'Qatar'].includes(h.co) ? 'snow' : 'rain') : r > .72 ? 'rain' : '';
    L.stage = mod.createStage(cv, { sx: x, home: colours(h), kits: [colours(h), awayKit(h, a)], fill: M.att / h.cap, time: L.time, weather: L.wx, sponsor: M.h === S.me && S.deal ? S.deal.n : h.name });
    L.cv.hidden = true; L.ids = ''; d.querySelector('.cond').textContent = `${{ day: 'Afternoon', evening: 'Evening', night: 'Night' }[L.time]}${L.wx ? `, ${L.wx}` : ''}`;
  } catch (e) { console.warn('3D is not available, using the flat pitch', e.message); const c = d.querySelector('.gl'); if (c) c.hidden = true; L.stage = null; L.cv.hidden = false; }
}
function draw3d(ts, dt, an) {
  const M = LM.M, ids = [...M.T[0].on, ...M.T[1].on], key = ids.join(); if (key !== LM.ids) { LM.ids = key; LM.stage.dress(ids.map(x => x || 0), ids.map(x => x ? P(x).no || 0 : 0)); }
  if (LM.rep) { const r = LM.rep; r.t += dt * .55; let s = 0, j = 0; while (j < r.f.length - 1 && s + r.f[j].d < r.t) s += r.f[j++].d; const x = r.f[j], w = $('.match .who'); if (w) w.hidden = true; LM.stage.render(dt * .55, { ...x, on: ids.map(Boolean), car: -1, goal: -1, replay: 1 }); return; }
  const goal = LM.goal && an ? an.e.k : -1, car = M.min && !M.done ? F.c[0] * 11 + F.c[1] : -1;
  LM.stage.screen((LM.sc || M.score).join(' - '), `${club(M.h).sh} v ${club(M.a).sh}`);
  LM.stage.render(dt, { p: F.p, b: F.b, h: F.h, on: ids.map(Boolean), car: goal < 0 ? car : -1, zoom: !!an, dive: F.dive, kick: F.kick, cam: camN, goal, sc: goal >= 0 ? F.p[goal][an.e.si] : null });
  const w = $('.match .who'), id = car >= 0 && ids[car]; if (!w) return;
  if (id) { const q = F.p[F.c[0]][F.c[1]], p = LM.stage.project(q[0] - 52.5, 3, q[1] - 34); w.textContent = lastName(P(id)); w.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-100%)`; w.hidden = goal >= 0 || !p[2]; } else w.hidden = true;
}
async function mountTour() {
  const cv = $('#tour'); if (!cv) return;
  try { const mod = await loadStage(); if (!cv.isConnected) return; const c = me(), st = tour = mod.createStage(cv, { tour: 1, sx: stad(c), home: colours(c), fill: .8, time: stad(c).lights ? 'evening' : 'day', sponsor: S.deal ? S.deal.n : c.name, building: S.build, angle: tourAng }); let l = 0; const f = t => { if (tour !== st || !cv.isConnected) return; st.render(Math.min(.05, (t - (l || t)) / 1000)); l = t; tourAng = st.angle; requestAnimationFrame(f); }; requestAnimationFrame(f); }
  catch (e) { console.warn(e.message); const d = cv.closest('.tour'); if (d) cv.replaceWith(Object.assign(document.createElement('p'), { textContent: '3D is not available in this browser.' })); }
}
function subs(i) { // choose who goes off, then who comes on
  LM.run = 0; drawMatch(); const t = LM.M.T[LM.k], sl = FORM[t.tac.f], head = `<h2>Substitutions</h2><p>${t.subs} left.</p>`;
  const row = (id, a, v, pos) => { const p = P(id); return `<button class="pl" data-a="${a}" ${v}><span class="tag">${pos}</span>${face(p)}<span><span class="nm">${esc(p.n)}</span><small>${Math.round(t.fit[id] ?? p.fit)}% fit${t.rt[id] ? `, playing at ${t.rt[id].toFixed(1)}` : ''}${t.yc[id] ? ', booked' : ''}</small></span><span></span>${chip(Math.round(slotRate(p, pos)))}</button>`; };
  if (i === undefined) return open(`<div class="sh">${head}<p>Who comes off?</p><div class="list">${sl.map(([pos], i) => t.on[i] ? row(t.on[i], 'subo', `data-v="${i}"`, pos) : t.off.length && LM.M.T[LM.k].inj.length > 0 && t.on.filter(Boolean).length + reds(t) < 11 ? `<button class="pl" data-a="subo" data-v="${i}"><span class="tag">${pos}</span><span></span><span class="nm">Empty position</span><span></span><span></span></button>` : '').join('')}</div></div>`);
  const pos = sl[i][0];
  open(`<div class="sh">${head}<p>Who comes on ${t.on[i] ? 'for ' + esc(P(t.on[i]).n) : 'for the injured player'}?</p><div class="list">${t.subs ? [...t.bench].sort((a, b) => slotRate(P(b), pos) - slotRate(P(a), pos)).map(id => row(id, 'subi', `data-v="${id}" data-i="${i}"`, pos)).join('') : '<p>No substitutions left.</p>'}</div></div>`);
}
const reds = t => t.off.length - t.inj.length;
function closeMatch() { soundStop(); if (LM && LM.stage) LM.stage.dispose(); clearTimeout(timer); LM = null; others = null; document.body.style.overflow = ''; }

/* ---------- season end and sacking ---------- */
function seasonEnd() {
  const T = table(me().div), p = T.findIndex(r => r.id === S.me) + 1;
  app.innerHTML = `<header class="top">${crest(me(), 50)}<div><h1>Season ${S.season} is over</h1><small>${esc(me().name)}</small></div></header><main><section><h2>${p === 1 ? 'Champions of the ' + DIV(me().div) : `You finished ${nth(p)} in the ${DIV(me().div)}`}</h2><p>The board's target was to ${targetText().toLowerCase()}. ${p <= S.target ? 'You did it.' : 'You fell short.'}</p>${tbl(me().div)}</section><section><p>Players with expiring contracts leave when the new season starts. ${squad(S.me).filter(p => p.cy <= 1).length} of yours have not signed.</p>${squad(S.me).filter(p => p.cy <= 1).map(p => plRow(p, 'player', eur(p.w), 'Contract ends')).join('')}${btn('nextseason', 'Start season ' + (S.season + 1), '', 'big go')}</section></main>`;
}
function review(o) {
  const L = (t, a) => a.length ? `<div class="kv"><span style="flex:none;max-width:38%">${t}</span><span style="text-align:right">${a.map(esc).join(', ')}</span></div>` : '';
  open(`<div class="sh"><h2>Season ${o.season} review</h2><div>${L('Champions', [club(o.champ).name])}${o.cup >= 0 ? L(world().cup, [club(o.cup).name]) : ''}${o.acl >= 0 ? L('Champions of ' + world().cont.of, [club(o.acl).name]) : ''}${L('Promoted', o.up.map(i => club(i).name))}${L('Relegated', o.down.map(i => club(i).name))}${L('Top scorer', [`${o.boot[0]} (${o.boot[2]})`])}${o.best ? L('Your best player', [`${o.best[0]} (${o.best[1]})`]) : ''}${o.pots ? L('Player of the season', [`${o.pots[0]}, ${club(o.pots[1]).name} (${o.pots[2]})`]) : ''}${L('Prize money', [eur(o.prize)])}${o.back ? L('Back from loan', o.back) : ''}${L('Left at the end of their contracts', o.left)}${L('Retired', o.ret)}</div><h3>New from the academy</h3><div class="list">${o.youth.map(y => P(y[0])).filter(Boolean).map(p => plRow(p, 'player', 'Could reach ' + p.pot, 'Age ' + p.a)).join('')}</div>${btn('close', 'Get to work', '', 'go big')}</div>`);
}
function sacked() {
  const J = hiring(), row = j => jobRow(j, btn('hire', 'Take the job', `data-v="${J.indexOf(j)}" aria-label="Take the job at ${esc(jobClub(j).name)}"`));
  app.innerHTML = `<header class="top">${crest(me(), 50)}<div><h1>You have been sacked</h1><small>${esc(me().name)}</small></div></header><main><section><p>The board lost patience after ${S.over ? 'the season' : `${S.day} match days`}. These clubs would hire you.</p><h2>In ${esc(world().name)}</h2>${J.filter(j => j.w === S.w).map(row).join('')}<h2>Abroad</h2>${J.filter(j => j.w !== S.w).map(row).join('')}</section></main>`;
}

/* ---------- actions ---------- */
const hdone = t => { save(); draw(1); holdSheet(); if (t) toast(t); };
const M_ = id => S.mail.find(m => m.id === +id);
const set = (o, k, num = 1) => v => { o()[k] = num ? +v : v; save(); draw(1); };
const A = {
  tab(v) { tab = v; draw(); }, close() { sheet.close(); },
  new(v) { slot = +v; choose(); scrollTo(0, 0); }, pick(v) { name = $('#nm').value; pickC = +v; const y = scrollY; choose(); scrollTo(0, y); },
  mk(v) { name = $('#nm').value; own = +v ? own || { name: 'My Club', sh: 'MYC', st: 'Home Park', c1: '#0b5fa5', c2: '#ffffff', pat: 'stripes', cr: 0 } : null; const y = scrollY; choose(); scrollTo(0, y); }, opat(v) { own.pat = v; name = $('#nm').value; const y = scrollY; choose(); scrollTo(0, y); }, ocr(v) { own.cr = +v; name = $('#nm').value; const y = scrollY; choose(); scrollTo(0, y); },
  role(v) { name = $('#nm').value; role = v; const y = scrollY; choose(); scrollTo(0, y); },
  begin() { name = $('#nm').value.trim() || 'Manager'; newGame(pickC, name, wd, role === 'owner', own && { ...own, name: own.name.trim() || 'My Club', sh: (own.sh.trim() || own.name.trim().slice(0, 3) || 'MYC').toUpperCase(), st: own.st.trim() || 'Home Park' }); sub1.div = null; sub1.league = 'table'; tab = 'home'; save(); draw(); },
  load(v) { slot = +v; try { unpack(start.all[v - 1]); tab = 'home'; sub1.div = null; sub1.league = 'table'; draw(); } catch { toast('This save could not be opened'); } },
  menu() { save(); q.then(start); },
  wipe(v, e) { if (!e.dataset.sure) { e.dataset.sure = 1; e.textContent = 'Tap again to delete for good'; return; } S = null; try { localStorage.removeItem('tb' + slot); } catch { } q = q.then(() => api('DELETE', slot)).catch(() => toast('The server copy could not be deleted')); q.then(start); },
  slot(v) { const i = +v, pos = FORM[S.tac.f][i][0], L = squad(S.me).filter(avail).sort((a, b) => slotRate(b, pos) - slotRate(a, pos)); const r = ROLES[pos][roleNow(i)]; open(`<div class="sh"><h2>${POSNAME[pos]}</h2><div class="opt"><small>Role</small>${seg('role2', [['-1', 'Assistant decides'], ...ROLES[pos].map((r, j) => [j, r[0]])], S.roles[i]).replace(/data-a="role2"/g, `data-a="role2" data-i="${i}"`)}<small><b>${r[0]}.</b> ${r[1]}. Needs ${r[3].map(a => ATTR[a].toLowerCase()).join(' and ')}.</small></div><h3>Player</h3><div class="list">${L.map(p => { const at = S.xi.indexOf(p.id); return `<button class="pl" data-a="put" data-v="${p.id}" data-i="${i}" ${at === i ? 'disabled' : ''}><span class="tag">${p.pos}</span>${face(p)}<span><span class="nm">${esc(p.n)}</span><small>${at === i ? 'Playing here' : at >= 0 ? 'Starting at ' + FORM[S.tac.f][at][0] + ', will swap' : `Fitness ${Math.round(p.fit)}%`}</small></span><span></span>${chip(Math.round(slotRate(p, pos)))}</button>`; }).join('')}</div></div>`); },
  role2(v, e) { const i = e.dataset.i; S.roles[i] = +v; save(); A.slot(i); draw(1); }, prep: set(() => S, 'prep'),
  put(v, e) { const i = +e.dataset.i, at = S.xi.indexOf(+v), old = S.xi[i]; if (at >= 0) S.xi[at] = old; S.xi[i] = +v; sheet.close(); save(); draw(1); },
  auto() { S.xi = autoXI(S.me, S.tac.f); save(); draw(1); toast('Best available eleven picked'); },
  form(v) { S.tac.f = v; S.roles = Array(11).fill(-1); S.xi = autoXI(S.me, v); save(); draw(1); }, ment: set(() => S.tac, 'ment'), press: set(() => S.tac, 'press'), pass: set(() => S.tac, 'pass'), train: set(() => S, 'trf'),
  sq(v) { sub1.squad = v; draw(1); }, lg(v) { sub1.league = v; draw(); }, div(v) { sub1.div = +v; draw(1); }, rnd(v) { sub1.r = +v; draw(1); },
  player(v) { neg = null; player(P(v)); },
  chat(v, e) { const r = talkTo(P(v), e.dataset.k); save(); player(P(v)); draw(1); toast(r); },
  star(v) { v = +v; S.sl = S.sl.includes(v) ? S.sl.filter(x => x !== v) : [...S.sl, v]; save(); player(P(v)); toast(S.sl.includes(v) ? 'Added to your shortlist' : 'Removed from your shortlist'); },
  borrow(v) { const p = P(v), w = loanWhy(p) || afford(loanFee(p), p.w); if (w) return toast(w); loanIn(p); sheet.close(); save(); draw(1); toast(`${p.n} joins on loan`); },
  lend(v) { const p = P(v); if (squad(S.me).length <= 16) return toast('You need at least 16 players'); const c = loanOut(p); if (!c) return toast('No club wants him on loan right now'); sheet.close(); save(); draw(1); toast(`${p.n} goes to ${c.name} on loan`); },
  recall(v) { recall(P(v)); sheet.close(); save(); draw(1); toast(`${P(v).n} is back`); }, findpos(v) { tf = { ...tf, pos: v, st: 'keen', q: '', max: '' }; tab = 'market'; draw(); },
  scout(v) { S.sc[v] = S.tick + 1; save(); player(P(v)); draw(1); toast('Scout sent'); },
  bid(v) { neg = { p: +v, k: 'bid', n: roundMoney(value(P(v))) }; talk(); },
  stp(v) { const u = neg.n > 5e6 ? 25e4 : neg.n > 1e6 ? 5e4 : neg.n > 2e5 ? 1e4 : 5e3; neg.n = Math.max(1000, neg.n + v * u); talk(); },
  sendbid(v) { const r = bid(P(v), neg.n); save(); if (r[0] === 'yes') { toast(r[1]); neg = { p: +v, k: 'terms', y: 3 }; talk(); } else if (r[0] === 'shut') { toast(r[1]); player(P(v)); } else { neg.msg = esc(r[1]); if (r[2]) neg.n = r[2]; talk(); } },
  terms(v) { neg = { p: +v, k: 'terms', y: 3 }; talk(); }, renew(v) { neg = { p: +v, k: 'terms', y: 3 }; talk(); }, yrs(v) { neg.y = +v; talk(); },
  sign(v) { const p = P(v), w = demand(p, neg.y); if (p.cl === S.me) { p.w = w; p.cy = neg.y; p.mor = Math.min(100, p.mor + 10); toast(`${p.n} signs a new contract`); } else { sign(p, p.cl < 0 ? 0 : S.bids[p.id].ok, w, neg.y); toast(`${p.n} joins ${me().name}`); } sheet.close(); save(); draw(1); },
  list(v) { P(v).lst ^= 1; save(); player(P(v)); draw(1); },
  rel(v, e) { const p = P(v); if (squad(S.me).length <= 16) return toast('You need at least 16 players'); if (!e.dataset.sure) { e.dataset.sure = 1; e.textContent = `Pay ${eur(p.w * 8)} and release`; return; } release(p); sheet.close(); save(); draw(1); toast(`${p.n} released`); },
  rename(v) { open(`<div class="sh"><h2>Rename player</h2><input id="rn" type="text" maxlength="32" value="${esc(P(v).n)}" aria-label="Player name">${btn('dorename', 'Save name', `data-v="${v}"`, 'go')}</div>`); },
  dorename(v) { const n = $('#rn').value.trim().replace(/\s+/g, ' '); if (!n) return toast('Type a name first'); P(v).n = n.includes(' ') ? n : n[0] + '. ' + n; save(); player(P(v)); draw(1); },
  names() { open(`<div class="sh"><h2>Club names</h2><p>Use any names you like. Each badge shows the short name.</p>${S.clubs.map(c => `<div class="row">${crest(c, 34)}<input id="cn${c.id}" type="text" maxlength="24" value="${esc(c.name)}" aria-label="Name of ${esc(c.name)}"><input id="cs${c.id}" type="text" maxlength="3" value="${esc(c.sh)}" style="width:76px;flex:none" aria-label="Short name"></div>`).join('')}${btn('donames', 'Save names', '', 'go')}</div>`); },
  donames() { S.clubs.forEach(c => { c.name = $('#cn' + c.id).value.trim() || c.name; c.sh = $('#cs' + c.id).value.trim().toUpperCase() || c.sh; }); sheet.close(); save(); draw(1); toast('Club names saved'); },
  build(v, e) { const r = startBuild(v, +e.dataset.i); if (r) return toast(r); save(); draw(1); toast('The builders have started'); },
  cl(v) { sub1.club = v; draw(); }, allclubs() { sub1.all = 1; draw(1); }, price: set(() => S, 'tp'),
  shift(v) { if (!shiftBudget(+v)) return toast(+v > 0 ? 'Not enough transfer money to move' : 'Your wages are too close to the limit'); save(); draw(1); }, askb() { const r = askBoard(); save(); draw(1); toast(r); },
  deal(v) { S.deal = S.deals[v]; save(); draw(1); toast(`${S.deal.n} will be on the shirts`); }, staffup(v) { const k = staffCost(v); if (me().bal < k) return; money(-k, 'Staff'); S.staff[v]++; save(); draw(1); toast(`${STAFF[v][0]} improved`); },
  invest(v) { if (!invest(v * chunk())) return toast('There is not enough money for that'); save(); draw(1); }, forsale() { S.sale ^= 1; save(); draw(1); },
  buyclub(v, e) { if (!e.dataset.sure) { e.dataset.sure = 1; e.textContent = 'Tap again to buy'; return; } const w = e.dataset.w, r = buyClub(w, +v); if (r) return toast(r); save(); draw(1); toast(`You own ${me().name}`); },
  toy(v, e) { const m = M_(v); if (S.own !== S.me) return; if (!e.dataset.sure) { e.dataset.sure = 1; e.textContent = 'Tap again to sell the club'; return; } m.done = 'Sold'; m.r = 1; sellClub(m.take.f); save(); draw(1); }, ton(v) { const m = M_(v); m.done = 'Rejected'; m.r = 1; save(); draw(1); },
  answer(v) { const a = S.press.q[1][v]; for (const p of squad(S.me)) p.mor = clamp(p.mor + a[1], 15, 100); S.conf = clamp(S.conf + a[2], 0, 100); S.press = null; save(); draw(1); toast(a[1] > 0 ? 'The players liked that' : a[1] < 0 ? 'The players did not like that' : 'The board noticed'); },
  gfx() { gfx = gfx === '3d' ? '2d' : '3d'; local.set('tbgfx', gfx); draw(1); },
  ofy(v) { const m = M_(v), o = m.offer, p = P(o.p); if (!p || p.cl !== S.me) return; if (squad(S.me).length <= 16) return toast('You need at least 16 players'); m.done = `Sold for ${eur(o.f)}`; m.r = 1; sell(p, o.c, o.f); save(); draw(1); toast(`${p.n} sold`); },
  ofc(v) { const m = M_(v), o = m.offer; if (o.asked) { m.done = 'They walked away'; } else if (o.max > o.f * 1.04) { o.f = o.max; o.asked = 1; m.b = `They have raised their offer to ${eur(o.f)}. This is final.`; } else { o.asked = 1; m.b = `They won't go above ${eur(o.f)}.`; } save(); draw(1); },
  ofn(v) { const m = M_(v); m.done = 'Rejected'; m.r = 1; if (P(m.offer.p)) P(m.offer.p).nx = S.day + 4; save(); draw(1); },
  prematch, skipday() { const n = S.mail.filter(m => (m.offer || m.job) && !m.done).length; do finishDay(simOthers(null)); while (!S.over && !S.sacked && !myMatch() && S.mail.filter(m => (m.offer || m.job) && !m.done).length <= n); save(); draw(); },
  help: set(() => S, 'help'), useplan() { const b = plan(); if (!b) return; usePlan(b); save(); draw(1); toast('The plan is set for the next match'); },
  ask() {
    if (LM.busy && LM.anim) return toast('Wait for the attack to finish'); LM.run = 0; drawMatch(); const M = LM.M, t = M.T[LM.k], H = LM.H = matchHelp(M, LM.k), x = H.sub;
    open(`<div class="sh"><h2>The coach's advice</h2>${odds(H.now, 'Win, draw, lose from here')}${H.change || x ? odds(H.best, 'If you follow the advice') : '<p>Keep going. You are set up well for this score.</p>'}${H.change ? `<p><b>Switch to ${tacText({ ...H.tac, f: '' })}.</b></p>` : ''}${x ? `<p><b>Bring on ${esc(P(x.in).n)} for ${esc(P(x.out).n)}</b>, who is at ${Math.round(t.fit[x.out])}% fitness.</p>` : ''}${H.change || x ? btn('follow', 'Do it', '', 'go big') : btn('close', 'Back to the match', '', 'go big')}</div>`);
  },
  follow() { const M = LM.M, t = M.T[LM.k], H = LM.H; if (H.change) Object.assign(t.tac, { ment: H.tac.ment, press: H.tac.press, pass: H.tac.pass }); if (H.sub && t.on[H.sub.i] === H.sub.out) sub(M, LM.k, H.sub.i, H.sub.in); sheet.close(); LM.txt = 'Your changes are on the pitch'; drawMatch(); toast('Press Resume to play on'); },
  hold(v) { sub1.man = 0; if (sheet.open) sheet.close(); holdSheet(v); }, hman() { sub1.man = 1; holdSheet(); },
  hmoney(v) { const n = moveMoney(S.hold[hi], +v); hdone(n > 0 ? `${eur(n)} paid in` : `${eur(-n)} is now yours`); },
  hhire(v) { const h = S.hold[hi]; if (hireMan(h, +v)) { sub1.man = 0; hdone(`${h.man.n} is the new manager`); } },
  hpol(v) { S.hold[hi].pol = +v; hdone(''); }, hproj(v) { if (project(S.hold[hi], v)) hdone('Done'); },
  hbuy(v) { const n = strengthen(S.hold[hi], +v); if (n) hdone(`${n} has signed`); }, hsell() { const r = cashIn(S.hold[hi]); if (r) hdone(`${r.n} sold for ${eur(r.fee)}`); },
  hsellc(v, e) { if (!e.dataset.sure) { e.dataset.sure = 1; e.textContent = 'Tap again to sell'; return; } const f = sellHold(S.hold[hi]); sheet.close(); save(); draw(1); toast(`Sold for ${eur(f)}`); },
  hcoach() { const h = S.hold[hi], c = holdClub(h), far = h.w !== S.w; open(`<div class="sh"><h2>Coach ${esc(c.name)}?</h2><p>${S.own === S.me ? `${esc(me().name)} stays yours, and a hired manager takes over the team.` : `You leave your job at ${esc(me().name)}.`}${far ? ` You move to ${esc(WORLD[h.w].name)} ${S.day > 0 ? 'and start before their next season' : 'before their season begins'}. All your clubs stay yours, but the ${esc(world().name)} league itself starts fresh if you ever return.` : ' You take over today.'}</p>${btn('hcoachgo', 'Take over', '', 'go big')}${btn('hold', 'Back', `data-v="${hi}"`)}</div>`); },
  hcoachgo() { const h = S.hold[hi]; sheet.close(); acceptJob({ w: h.w, id: h.id }); save(); tab = 'home'; draw(); toast(`You now coach ${me().name}`); },
  holdall() { let n = 0; for (const h of S.hold) if (holdClub(h).bal > 0) n -= moveMoney(h, -holdClub(h).bal); save(); draw(1); toast(`${eur(n)} is now yours`); },
  apply(v) { const j = S.vac[v]; if (j.st) return; j.st = 'sent'; save(); draw(1); toast('Application sent'); },
  jobsee(v) { const m = M_(v), j = m && m.job; if (!j || m.done) return; m.r = 1; jobSheet(j, `${btn('jobyes', 'Take the job', `data-v="${v}"`, 'go big')}<div class="row wrap">${btn('raise', 'Ask your board for a raise', `data-v="${v}"`)}${btn('jobno', 'Reject', `data-v="${v}"`)}</div>`); },
  jobyes(v) { const m = M_(v); if (!m || m.done) return; m.done = 'Accepted'; sheet.close(); acceptJob(m.job); save(); tab = 'home'; draw(); toast(`Welcome to ${me().name}`); },
  jobno(v) { const m = M_(v); if (m.done) return; m.done = 'Rejected'; m.r = 1; S.fan = Math.min(100, S.fan + 3); S.conf = Math.min(100, S.conf + 2); if (sheet.open) sheet.close(); save(); draw(1); toast('The board and fans like your loyalty'); },
  raise(v) { const m = M_(v); if (m.done) return; if (m.asked) return toast('They have already answered'); m.asked = 1; const ok = askRaise(); if (ok) { m.done = 'You stayed for a better salary'; sheet.close(); draw(1); } save(); toast(ok ? `You stay, and now earn ${eur(salary())}` : 'The board say no. The offer still stands'); },
  hire(v) { const j = hiring()[v]; if (j.w === S.w) { acceptJob(j); save(); tab = 'home'; return draw(); } jobSheet(j, btn('hirego', 'Take the job', `data-v="${v}"`, 'go big')); },
  hirego(v) { sheet.close(); acceptJob(hiring()[v]); save(); tab = 'home'; draw(); },
  buylife(v) { if (!buyLife(v)) return toast('You can\'t afford that yet'); save(); draw(1); toast(`${LIFE[v].l[S.life[v]][0]}: it is yours`); }, selllife(v) { const n = sellLife(v); save(); draw(1); toast(`Sold for ${eur(n)}`); },
  treat(v) { if (!treat(v)) return; save(); draw(1); toast(v === 'din' ? 'A great evening. The players are smiling' : 'The town is grateful'); },
  agent() { if (!S.life.agent && S.cash < agentFee()) return toast('You can\'t afford an agent yet'); S.life.agent ^= 1; save(); draw(1); toast(S.life.agent ? 'Your agent is making calls' : 'Your agent has left'); },
  fund(v) { const n = fund(+v); save(); draw(1); toast(n > 0 ? `${eur(n)} invested` : `${eur(-n)} back in your pocket`); },
  askpay() { const r = askPay(); save(); draw(1); toast(r > 0 ? `The board agree. You now earn ${eur(salary())}` : 'The board say no this time'); },
  mymoney() { sub1.club = 'life'; tab = 'club'; draw(); },
  camera() { camN = (camN + 1) % 3; local.set('tbcam', camN); toast(['Broadcast camera', 'Close camera', 'Tactical camera'][camN]); }, sound() { snd.on = !snd.on; local.set('tbsnd', snd.on ? '1' : '0'); snd.on ? soundStart() : soundStop(); drawMatch(); },
  shout(v) { const x = shout(LM.M, LM.k, v); if (x) { LM.txt = x; drawMatch(); } },
  play() { soundStart(); if (!LM.M.min) whistle(); LM.run ^= 1; drawMatch(); if (LM.run) run(); }, speed() { LM.sp = { 1: 2, 2: 5, 5: 1 }[LM.sp]; drawMatch(); },
  lment(v) { LM.M.T[LM.k].tac.ment = +v; drawMatch(); },
  talk(v) { const M = LM.M, k = LM.k, d = M.score[k] - M.score[1 - k], good = v === '0' ? .6 : v === '1' ? (d < 0 ? .7 : d === 0 ? .55 : .3) : (d > 0 ? .7 : .25), r = Math.random() < good; M.T[k].talk = r ? .025 : -.015; LM.half = 0; LM.txt = r ? 'The players look fired up' : 'The talk falls flat'; LM.run = 1; drawMatch(); run(); },
  ffwd() { const L = LM; clearTimeout(timer); L.run = 0; L.anim = L.rep = null; $('.match .rep').hidden = true; L.sc = L.cur = null; L.goal = L.half = 0; LM = { ...L, busy: 0 }; playOut(LM.M, true); LM.txt = LM.M.pens ? LM.M.ev[LM.M.ev.length - 1].x : 'The referee blows for full time'; drawMatch(); },
  subs() { if (LM.busy && LM.anim) { return toast('Wait for the attack to finish'); } subs(); }, subo(v) { subs(+v); }, subi(v, e) { LM.M.T[LM.k].hand = 1; sub(LM.M, LM.k, +e.dataset.i, +v); sheet.close(); LM.txt = LM.M.ev[LM.M.ev.length - 1].x; drawMatch(); },
  endmatch() { const { M, f } = LM; const r = finishDay([[f, M], ...others]); closeMatch(); save(); tab = 'home'; draw(); if (r.gate && !S.sacked) toast(`Gate receipts: ${eur(r.gate)}`); },
  nextseason() { const o = endSeason(); save(); tab = 'home'; draw(); if (!S.sacked) review(o); }, job(v) { takeJob(+v); save(); tab = 'home'; draw(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (e.target === sheet) return sheet.close(); if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('change', e => { const c = e.target.dataset.c; if (c === 'bw') { sub1.bw = e.target.value; sub1.all = 0; draw(1); } if (c === 'hauto') { S.hold[hi].auto = e.target.checked ? 1 : 0; save(); } if (c === 'tf') { tf[e.target.id] = e.target.value; draw(1); } if (c === 'wd') { name = $('#nm').value; wd = e.target.value; pickC = wd === 'iran' ? 1 : wd === 'nordic' ? 6 : wd === 'sweden' ? 7 : 0; const y = scrollY; choose(); scrollTo(0, y); } if (c === 'coach' || c === 'asub') { S[c] = e.target.checked ? 1 : 0; save(); } if (c === 'pk' || c === 'fk') { S[c] = +e.target.value; save(); } });
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.own; if (k) { own[k] = e.target.value; $('#ownpic').innerHTML = ownPic(); } });
document.addEventListener('toggle', e => { const id = e.target.dataset && e.target.dataset.m; if (id && e.target.open) { const m = M_(id); if (m && !m.r) { m.r = 1; e.target.classList.remove('new'); save(); } } }, true);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
start();
}
