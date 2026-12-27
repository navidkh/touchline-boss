// Touchline Boss: game rules and simulation. No page code in here.
const R = () => Math.random();
const ri = (a, b) => a + Math.floor(R() * (b - a + 1));
const pick = a => a[Math.floor(R() * a.length)];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const gauss = () => (R() + R() + R() + R() - 2) * 1.0;
const hash = n => { let x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const POS = ['GK', 'LB', 'CB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'];
const POSNAME = { GK: 'Goalkeeper', LB: 'Left back', CB: 'Centre back', RB: 'Right back', DM: 'Defensive midfielder', CM: 'Central midfielder', AM: 'Attacking midfielder', LW: 'Left winger', RW: 'Right winger', ST: 'Striker' };
const ATTR = ['Pace', 'Shooting', 'Passing', 'Defending', 'Physical', 'Keeping'];
// how much each attribute counts in each position
const W = {
  GK: [.03, 0, .07, 0, .1, .8], LB: [.27, .03, .22, .33, .15, 0], RB: [.27, .03, .22, .33, .15, 0], CB: [.12, 0, .13, .47, .28, 0],
  DM: [.08, .05, .3, .35, .22, 0], CM: [.12, .15, .4, .17, .16, 0], AM: [.18, .27, .43, .03, .09, 0],
  LW: [.35, .24, .28, .05, .08, 0], RW: [.35, .24, .28, .05, .08, 0], ST: [.24, .47, .1, .02, .17, 0]
};
const SHAPE = {
  GK: [-15, -30, -8, -30, 5, 0], LB: [8, -18, 2, 2, 0, -50], RB: [8, -18, 2, 2, 0, -50], CB: [-6, -25, -8, 5, 6, -50],
  DM: [-6, -10, 2, 3, 4, -50], CM: [0, -4, 5, -5, 0, -50], AM: [2, 0, 6, -22, -8, -50], LW: [9, -1, 1, -25, -8, -50], RW: [9, -1, 1, -25, -8, -50], ST: [4, 5, -8, -32, 4, -50]
};
const NEAR = {
  LB: { RB: .92, CB: .88, LW: .88, DM: .85 }, RB: { LB: .92, CB: .88, RW: .88, DM: .85 }, CB: { DM: .92, LB: .88, RB: .88 },
  DM: { CM: .96, CB: .9 }, CM: { DM: .95, AM: .95, LW: .85, RW: .85 }, AM: { CM: .95, LW: .93, RW: .93, ST: .9 },
  LW: { RW: .95, AM: .92, ST: .88, LB: .8 }, RW: { LW: .95, AM: .92, ST: .88, RB: .8 }, ST: { AM: .9, LW: .88, RW: .88 }, GK: {}
};
// contribution of a slot to [attack, midfield, defence]
const ZONE = { GK: [0, 0, 0], CB: [.1, .2, 1], LB: [.35, .4, .8], RB: [.35, .4, .8], DM: [.2, .9, .6], CM: [.5, 1, .35], AM: [.9, .8, .1], LW: [.9, .5, .15], RW: [.9, .5, .15], ST: [1, .2, .05] };
// slot, x across (0-100), y up the pitch (0-100)
const FORM = {
  '4-4-2': [['GK', 50, 6], ['LB', 14, 26], ['CB', 37, 22], ['CB', 63, 22], ['RB', 86, 26], ['LW', 14, 55], ['CM', 37, 49], ['CM', 63, 49], ['RW', 86, 55], ['ST', 36, 80], ['ST', 64, 80]],
  '4-3-3': [['GK', 50, 6], ['LB', 14, 26], ['CB', 37, 22], ['CB', 63, 22], ['RB', 86, 26], ['DM', 50, 41], ['CM', 27, 52], ['CM', 73, 52], ['LW', 17, 75], ['RW', 83, 75], ['ST', 50, 83]],
  '4-2-3-1': [['GK', 50, 6], ['LB', 14, 26], ['CB', 37, 22], ['CB', 63, 22], ['RB', 86, 26], ['DM', 35, 42], ['CM', 65, 44], ['LW', 16, 64], ['AM', 50, 63], ['RW', 84, 64], ['ST', 50, 83]],
  '3-5-2': [['GK', 50, 6], ['CB', 25, 23], ['CB', 50, 20], ['CB', 75, 23], ['LW', 12, 50], ['DM', 50, 39], ['CM', 32, 53], ['CM', 68, 53], ['RW', 88, 50], ['ST', 36, 80], ['ST', 64, 80]],
  '5-3-2': [['GK', 50, 6], ['LB', 11, 30], ['CB', 30, 21], ['CB', 50, 19], ['CB', 70, 21], ['RB', 89, 30], ['CM', 25, 50], ['DM', 50, 44], ['CM', 75, 50], ['ST', 36, 78], ['ST', 64, 78]],
  '4-1-4-1': [['GK', 50, 6], ['LB', 14, 26], ['CB', 37, 22], ['CB', 63, 22], ['RB', 86, 26], ['DM', 50, 39], ['LW', 14, 60], ['CM', 37, 56], ['CM', 63, 56], ['RW', 86, 60], ['ST', 50, 82]]
};
// roles per position: name, what it does, [attack, midfield, defence] shift, key attributes, shooting and assist weight
const ROLES = {
  GK: [['Goalkeeper', 'Stays home and makes saves', [0, 0, 0], [5], 1, 1], ['Sweeper keeper', 'Starts attacks and covers behind', [0, .12, 0], [5, 2, 0], 1, 1.5]],
  CB: [['Central defender', 'Marks and clears', [0, 0, 0], [3, 4], 1, 1], ['Ball-playing defender', 'Passes out from the back', [.03, .12, -.08], [3, 2], .8, 1.8], ['Stopper', 'Steps out to win the ball early', [0, .05, .05], [4, 3], 1, .7]],
  LB: [['Full back', 'Defends first, supports attacks', [0, 0, 0], [3, 0], 1, 1], ['Wing back', 'Runs the whole flank', [.2, .05, -.15], [0, 4, 2], 1.3, 1.6], ['Inverted full back', 'Moves inside as an extra midfielder', [-.05, .25, -.08], [2, 3], .8, 1.1]],
  DM: [['Anchor', 'Shields the defence', [-.05, -.05, .15], [3, 4], .6, .7], ['Deep playmaker', 'Sets the tempo', [.05, .15, -.12], [2], .8, 1.7], ['Ball winner', 'Hunts the ball', [0, .08, .02], [3, 4, 0], .7, .8]],
  CM: [['Central midfielder', 'Does a bit of everything', [0, 0, 0], [2, 4], 1, 1], ['Box to box', 'Arrives late in both boxes', [.12, -.02, .06], [4, 0, 1], 1.5, 1], ['Playmaker', 'Everything goes through him', [.02, .16, -.1], [2], .8, 1.7]],
  AM: [['Attacking midfielder', 'Links midfield and attack', [0, 0, 0], [2, 1], 1, 1], ['Number ten', 'Creates for others', [-.02, .14, -.02], [2], .7, 1.6], ['Shadow striker', 'Runs beyond the striker', [.14, -.15, 0], [1, 0], 1.35, .8]],
  LW: [['Winger', 'Beats his man and crosses', [0, 0, 0], [0, 2], .8, 1.4], ['Inside forward', 'Cuts in to shoot', [.12, -.1, -.02], [1, 0], 1.35, .8], ['Wide playmaker', 'Drifts inside to create', [-.06, .18, 0], [2], .7, 1.6]],
  ST: [['Striker', 'Leads the line', [0, 0, 0], [1, 0], 1, 1], ['Target man', 'Holds the ball up', [-.03, .1, .02], [4, 1], .9, 1.7], ['Poacher', 'Lives in the box', [.08, -.08, -.02], [1], 1.15, .6], ['False nine', 'Drops deep to create', [-.08, .22, 0], [2, 1], .7, 2]]
};
ROLES.RB = ROLES.LB; ROLES.RW = ROLES.LW;
const keyAvg = (p, r) => r[3].reduce((s, i) => s + p.at[i], 0) / r[3].length;
const bestRole = (p, slot) => ROLES[slot].map((r, i) => [keyAvg(p, r) - (i ? 3 : 0), i]).sort((a, b) => b[0] - a[0])[0][1]; // the assistant's choice
const roleEdge = (p, slot, r) => clamp((keyAvg(p, ROLES[slot][r]) - rate(p.at, slot)) * .1, -2.5, 2.5);
const roleOf = (t, i) => { const id = t.on[i], slot = FORM[t.tac.f][i][0], k = i + ':' + id; if (t.mine && S.roles[i] >= 0 && ROLES[slot][S.roles[i]]) return S.roles[i]; return t.rc[k] ??= bestRole(S.players[id], slot); };
const PREP = [['Nothing special', 'A normal week'], ['Attacking', 'Better going forward in the next match'], ['Defending', 'Harder to break down in the next match'], ['Set pieces', 'More dangerous corners and free kicks'], ['Light week', 'Fresher legs, less improvement']];
const SHOUTS = { go: ['Encourage', 'Lifts a team that is behind'], more: ['Demand more', 'Can fire them up or annoy them'], push: ['Push up', 'More attack, less cover', [.05, 0, -.04]], tight: ['Stay tight', 'More cover, less attack', [-.05, 0, .06]], calm: ['Keep the ball', 'More control in midfield', [0, .05, 0]] };
const MENT = ['Park the bus', 'Cautious', 'Balanced', 'Positive', 'All out attack'];
const PRESS = ['Drop off', 'Mid block', 'High press'];
const PASS = ['Short', 'Mixed', 'Direct'];
const TRAIN = ['Balanced', 'Attacking', 'Defending', 'Physical', 'Rest and recovery'];

const NAMES = {
  Sweden: ['Elias Oskar Viktor Anton Hampus Linus Axel Melker Nils Albin Isak Theo Gustav Arvid', 'Lindqvist Sjögren Ekdahl Nordin Wallin Holmgren Åkesson Blomberg Hedman Rosén Sandell Törnqvist Ström Nyberg Dahlin Fransson'],
  Norway: ['Sander Henrik Jonas Magnus Emil Tobias Kristian Sindre Eirik Marius', 'Haugland Bakken Solheim Nygård Lien Moen Strand Fossum Tveit Aune Myhre Brekke'],
  Denmark: ['Mikkel Rasmus Frederik Asger Mads Jeppe Anders Villads Oliver Lasse', 'Kjær-Holm Mortensen Bruun Thygesen Lauridsen Dalgaard Winther Bech Overgaard Friis Skov-Lund'],
  Finland: ['Eetu Joonas Aleksi Onni Ville Santeri Mikko Rasmus', 'Lehtonen Koskela Virtala Heikkinen Salmela Rantanen Niskala Ojala'],
  England: ['Callum Reece Harvey Tyler Jordan Alfie Marcus Lewis Connor Declan', 'Whitlock Ashby Pembroke Hollis Cartwright Thorne Redfern Bexley Marlowe Dunmore Oakes'],
  Spain: ['Álvaro Iker Sergio Mateo Rubén Hugo Adrián Pablo Unai Dani', 'Carmona Ibarra Vidal-Ruiz Montero Quintana Salcedo Pastor Lozano Arrieta Bravo-León'],
  Brazil: ['Thiago Caio Renan Wesley Luan Davi Igor Murilo Everton Matheus', 'Barreto Nogueira Teixeira Farias Moura Campelo Rezende Siqueira Bastos Peixoto'],
  France: ['Lucas Enzo Yanis Théo Mathis Killian Hugo Rayan Baptiste Nolan', 'Delacour Marchand Benali Fournet Rousselle Garnier-Diop Lemaire Chevrel Aubry Traoré-Blin'],
  Germany: ['Leon Finn Jannik Moritz Lukas Fabian Niklas Till Felix Jonas', 'Brandt-Heil Vogelsang Kessler Reinhardt Hofer Lindemann Steinbach Kuhnert Albrecht Dietz'],
  Croatia: ['Luka Ivan Marko Filip Ante Josip Dino Petar', 'Horvatić Babić-Kos Marušić Jurčić Vuković Perković Radman Božić'],
  Nigeria: ['Chidi Emeka Tunde Kelechi Samuel Ifeanyi Obinna Victor', 'Okonjo Adeyemi-Cole Eze-Nwosu Balogun Ogundipe Nwachukwu Akande Olatunji'],
  Iran: ['Arman Kian Navid Reza Milad Sina Omid Saeid', 'Karimian Rostami Daryaei Farhadi Shahbazi Moradian Parsa Golzar'],
  Japan: ['Haruto Ren Sota Yuto Kaito Daiki Riku Takumi', 'Morikawa Hayashida Fujisawa Nakahara Okabe Shimura Kuroda Tachibana']
};
const IR = typeof module !== 'undefined' ? require('./iran.js') : IRAN, LG = typeof module !== 'undefined' ? require('./leagues.js') : LEAGUES;
const HOMEN = Object.keys(NAMES); // nations of players in the invented league
Object.assign(NAMES, LG.names, IR.names);
for (const k in NAMES) NAMES[k] = NAMES[k].map(s => s.split(' '));
const NATS = ['Sweden', 'Sweden', 'Sweden', 'Sweden', 'Sweden', 'Sweden', ...HOMEN];

// name, short, main colour, second colour, shirt pattern, crest shape, division, quality, stadium, capacity
const CLUBS = [
  ['Norrhamn FC', 'NOR', '#0b3d91', '#ffffff', 'stripes', 0, 0, 77, 'Hamnvallen', 38000],
  ['Silverfors IF', 'SIL', '#c8102e', '#f2f2f2', 'plain', 1, 0, 75, 'Forsen Arena', 34000],
  ['Kronsund SK', 'KRO', '#5b2a86', '#ffd23f', 'sash', 2, 0, 73, 'Kronborg Park', 30000],
  ['Stormvik BK', 'STO', '#111111', '#ffcc00', 'stripes', 0, 0, 72, 'Stormvallen', 27000],
  ['Ekvalla FF', 'EKV', '#00693e', '#ffffff', 'hoops', 1, 0, 70, 'Ekvalla Stadion', 24000],
  ['Järnboda GIF', 'JÄR', '#7a1f1f', '#f3c6a5', 'halves', 2, 0, 69, 'Masugnen', 21000],
  ['Väderö IK', 'VÄD', '#4aa8d8', '#ffffff', 'plain', 0, 0, 68, 'Fyrplatsen', 19000],
  ['Björkhaga IF', 'BJÖ', '#f4f4f0', '#b3123a', 'sash', 1, 0, 67, 'Björkhaga IP', 17000],
  ['Tallmora AIF', 'TAL', '#e8590c', '#1a1a1a', 'plain', 2, 0, 66, 'Tallmovallen', 16000],
  ['Granholmen FC', 'GRA', '#12355b', '#f26b5b', 'halves', 0, 0, 65, 'Holmens IP', 15000],
  ['Solbacken BK', 'SOL', '#f6b800', '#1d3a8a', 'plain', 1, 0, 64, 'Solvallen Park', 14000],
  ['Lindesjö United', 'LIN', '#d6336c', '#ffffff', 'stripes', 2, 0, 63, 'Sjöängen', 13000],
  ['Rosenvik IF', 'ROS', '#e64980', '#23202b', 'hoops', 0, 1, 63, 'Rosenparken', 12500],
  ['Hedlunda FF', 'HED', '#6a994e', '#fff3b0', 'halves', 1, 1, 62, 'Hedvallen', 11000],
  ['Frostnäs SK', 'FRO', '#e9f5fb', '#0077b6', 'hoops', 2, 1, 60, 'Isbryggan', 10000],
  ['Dimfors BK', 'DIM', '#495057', '#ff922b', 'plain', 0, 1, 59, 'Dimvallen', 9500],
  ['Måsholm IK', 'MÅS', '#ffffff', '#111111', 'stripes', 1, 1, 58, 'Måsberget', 9000],
  ['Stenhaga AIF', 'STE', '#8d6e4a', '#ffffff', 'sash', 2, 1, 57, 'Stenbrottet', 8000],
  ['Vinterby GIF', 'VIN', '#1971c2', '#ffe066', 'halves', 0, 1, 56, 'Vinterby IP', 7500],
  ['Mörkdala IF', 'MÖR', '#2b2d42', '#ef233c', 'hoops', 1, 1, 55, 'Dalens IP', 7000],
  ['Sandrevet FC', 'SAN', '#f2cc8f', '#3d405b', 'sash', 2, 1, 54, 'Revet', 6500],
  ['Ulvsta BK', 'ULV', '#343a40', '#a5d8ff', 'stripes', 0, 1, 53, 'Vargens Lya', 6000],
  ['Åskeby FF', 'ÅSK', '#7048e8', '#ffffff', 'plain', 1, 1, 52, 'Åskvallen', 5500],
  ['Kvarnnäs IK', 'KVA', '#9d0208', '#ffba08', 'halves', 2, 1, 51, 'Kvarnplan', 5000]
];
const TEMPLATE = ['GK', 'GK', 'CB', 'CB', 'CB', 'CB', 'LB', 'LB', 'RB', 'RB', 'DM', 'DM', 'CM', 'CM', 'CM', 'AM', 'AM', 'LW', 'LW', 'RW', 'RW', 'ST', 'ST', 'ST'];

// the two game worlds. win: rounds when the transfer window shuts, opens and shuts again
const WORLD = {
  iran: { divs: ['Persian Gulf Pro League', 'Azadegan League'], short: ['Pro League', 'Azadegan'], cup: 'Hazfi Cup', pr: 4, rounds: 34, win: [5, 17, 21], cupAt: [1, 6, 11, 16, 22, 30], aclAt: [2, 4, 7, 9, 12, 14, 18, 20, 24, 27, 29, 32] },
  nordic: { divs: ['First Division', 'Second Division'], short: ['First Division', 'Second Division'], cup: 'Crown Cup', pr: 2, rounds: 22, win: [5, 10, 14], cupAt: [2, 6, 11, 15, 19], aclAt: [] }
};
const ASIA = { name: 'Champions League Elite', of: 'Asia', tab: 'Asia', reg: ['West', 'East'] }, EURO = { name: 'Champions League', of: 'Europe', tab: 'Europe', reg: ['Group A', 'Group B'] }, LIBERTA = { name: 'Copa Libertadores', of: 'South America', tab: 'Libertadores', reg: ['Group A', 'Group B'] };
Object.assign(WORLD.iran, { name: 'Iran', ticket: 13, cont: ASIA, n: 3, start: IR.start });
Object.assign(WORLD.nordic, { name: 'Invented Nordic league', ticket: 13 });
{ // the other leagues share one calendar pattern. side: which half of the continental draw the home clubs are in
  const add = (k, name, divs, short, cup, pr, sizes, ticket, cont, n, side = 0, start) => {
    const rounds = Math.max(...sizes) * 2 - 2, R0 = sizes[0] * 2 - 2, all = sizes[0] + sizes[1], full = 2 ** Math.floor(Math.log2(all)), cr = Math.log2(full) + (all > full ? 1 : 0), at = (n, a, b) => Array.from({ length: n }, (_, i) => Math.round(R0 * (a + (b - a) * i / (n - 1))));
    WORLD[k] = { name, divs, short, cup, pr, rounds, ticket, cont, n, side, start, win: [5, Math.round(R0 / 2), Math.round(R0 / 2) + 4], cupAt: at(cr, .04, .9), aclAt: [...at(8, .08, .6), ...at(4, .7, .97)] };
  };
  add('england', 'England', ['Premier League', 'Championship'], ['Premier', 'Championship'], 'FA Cup', 3, [20, 24], 27, EURO, 5);
  add('spain', 'Spain', ['La Liga', 'Segunda División'], ['La Liga', 'Segunda'], 'Copa del Rey', 3, [20, 20], 24, EURO, 5);
  add('germany', 'Germany', ['Bundesliga', '2. Bundesliga'], ['Bundesliga', '2. Liga'], 'DFB-Pokal', 2, [18, 18], 21, EURO, 4);
  add('italy', 'Italy', ['Serie A', 'Serie B'], ['Serie A', 'Serie B'], 'Coppa Italia', 3, [20, 20], 22, EURO, 4);
  add('france', 'France', ['Ligue 1', 'Ligue 2'], ['Ligue 1', 'Ligue 2'], 'Coupe de France', 2, [18, 18], 20, EURO, 4);
  add('portugal', 'Portugal', ['Primeira Liga', 'Liga Portugal 2'], ['Primeira', 'Liga 2'], 'Taça de Portugal', 2, [18, 18], 18, EURO, 3);
  add('netherlands', 'Netherlands', ['Eredivisie', 'Eerste Divisie'], ['Eredivisie', 'Eerste'], 'KNVB Cup', 2, [18, 20], 20, EURO, 3);
  add('turkey', 'Turkey', ['Süper Lig', '1. Lig'], ['Süper Lig', '1. Lig'], 'Turkish Cup', 3, [18, 20], 16, EURO, 2);
  add('belgium', 'Belgium', ['Pro League', 'Challenger Pro League'], ['Pro League', 'Challenger'], 'Belgian Cup', 2, [18, 15], 18, EURO, 2);
  add('scotland', 'Scotland', ['Premiership', 'Championship'], ['Premiership', 'Championship'], 'Scottish Cup', 1, [12, 10], 20, EURO, 2);
  add('norway', 'Norway', ['Eliteserien', 'First Division'], ['Eliteserien', 'First Division'], 'Norwegian Cup', 2, [16, 16], 18, EURO, 1);
  add('brazil', 'Brazil', ['Série A', 'Série B'], ['Série A', 'Série B'], 'Copa do Brasil', 4, [20, 20], 14, LIBERTA, 6);
  add('korea', 'South Korea', ['K League 1', 'K League 2'], ['K League 1', 'K League 2'], 'Korean Cup', 2, [12, 17], 15, ASIA, 3, 1, ['Jeonbuk Hyundai Motors', 'Daejeon Hana Citizen', 'Pohang Steelers']);
  add('uae', 'UAE', ['UAE Pro League', 'First Division League'], ['Pro League', 'First Division'], "President's Cup", 2, [14, 14], 14, ASIA, 3, 0, ['Al Ain', 'Shabab Al Ahli', 'Al Wasl']);
  add('qatar', 'Qatar', ['Qatar Stars League', 'Second Division'], ['Stars League', 'Second Division'], 'Emir Cup', 1, [12, 8], 14, ASIA, 3, 0, ['Al Sadd', 'Al-Gharafa', 'Al-Shamal']);
  add('sweden', 'Sweden', ['Allsvenskan', 'Superettan'], ['Allsvenskan', 'Superettan'], 'Svenska Cupen', 2, [16, 16], 18, EURO, 1);
  add('saudi', 'Saudi Arabia', ['Saudi Pro League', 'First Division League'], ['Pro League', 'First Division'], "King's Cup", 3, [18, 18], 16, ASIA, 5, 0, ['Al-Ahli', 'Al-Nassr', 'Al-Hilal', 'Al-Qadsiah', 'Al-Ittihad']);
  add('japan', 'Japan', ['J1 League', 'J2 League'], ['J1', 'J2'], "Emperor's Cup", 3, [20, 20], 22, ASIA, 5, 1, ['Kashima Antlers', 'Kashiwa Reysol', 'Kyoto Sanga', 'Vissel Kobe', 'Gamba Osaka']);
}
const homeRows = w => w === 'nordic' ? CLUBS : w === 'iran' ? IR.clubs : LG[w];
// every club row of a world: the home leagues, then the foreign clubs met in the continental cup
function clubRows(w) {
  if (w === 'nordic') return CLUBS;
  const W = WORLD[w], home = homeRows(w); let pool;
  if (W.cont === ASIA) { const have = new Set(home.map(c => c[0])); pool = [...IR.asia, ...IR.clubs.slice(0, 4).filter(c => IR.start.includes(c[0])).map(c => { const r = [...c]; r[6] = 2; r[11] = 'Iran'; return r; })].filter(c => !have.has(c[0])); }
  else {
    const have = new Set(home.map(c => c[0]));
    pool = (W.cont === LIBERTA ? [...LG.liberta] : [...['england', 'spain', 'germany', 'italy'].filter(k => k !== w).flatMap(k => LG[k].slice(0).filter(c => c[6] === 0).sort((a, b) => b[7] - a[7]).slice(0, 5)), ...LG.euro.filter(c => !have.has(c[0]))]).sort((a, b) => b[7] - a[7]).slice(0, 32 - W.n);
    let a = 16 - W.n, b = 16; pool = pool.map((c, i) => { const r = [...c]; r[6] = (i % 2 && b) || !a ? (b--, 3) : (a--, 2); return r; });
  }
  return [...home, ...pool];
}
const KNOWN = { ...IR.known, ...LG.known }, SQUADS = { ...IR.squads, ...LG.squads }, NATIONS = { ...IR.nations, ...LG.nations };
const SHORT = ['GK', 'GK', 'CB', 'CB', 'CB', 'LB', 'RB', 'DM', 'DM', 'CM', 'CM', 'CM', 'AM', 'LW', 'RW', 'ST', 'ST', 'LB'];
const full = c => c.div > 1 ? SHORT : TEMPLATE; // squad size: foreign clubs carry fewer

let S = null; // the whole career
const world = () => WORLD[S.w || 'nordic'];
const divSize = d => S.clubs.filter(c => c.div === d).length, divRounds = d => (divSize(d) + divSize(d) % 2) * 2 - 2;

/* ---------- players ---------- */
const rate = (at, pos) => { let s = 0; const w = W[pos]; for (let i = 0; i < 6; i++) s += w[i] * at[i]; return s; };
const ovr = p => Math.round(rate(p.at, p.pos));
function makePlayer(pos, q, age, cl) {
  const co = cl >= 0 ? club(cl).co : S.w !== 'nordic' && S.clubs[0] ? S.clubs[0].co : '', away = { Iran: .07, 'Saudi Arabia': .2, UAE: .35, Qatar: .35, England: .55, Italy: .5, Spain: .4, Germany: .45, Sweden: .22, Japan: .12, France: .45, Portugal: .5, Netherlands: .35, Turkey: .4, Belgium: .5, Scotland: .45, Norway: .22, Brazil: .1, 'South Korea': .1 }[co] ?? .25;
  const nat = co && R() > away ? co : pick(co ? HOMEN.slice(4) : NATS), nm = NAMES[nat];
  const at = SHAPE[pos].map(d => q + d + gauss() * 7);
  const fix = q - rate(at, pos);
  for (let i = 0; i < 6; i++) at[i] = clamp(Math.round(at[i] + fix), 5, 97);
  const p = { id: S.nid++, n: pick(nm[0]) + ' ' + pick(nm[1]), nat, a: age, pos, at, pot: 0, cl, w: 0, cy: ri(1, 4), fit: 100, mor: ri(60, 80), inj: 0, ban: 0, yel: 0, g: 0, as: 0, ap: 0, rs: 0, cg: 0, ca: 0, lst: 0, no: 0, gr: 0, nx: 0, ln: -1 };
  p.pot = clamp(Math.round(ovr(p) + Math.max(0, (27 - age)) * (0.4 + R() * 1.35)), ovr(p), 94);
  p.w = wageFor(p);
  S.players[p.id] = p;
  return p;
}
const wageFor = p => Math.round(150 * Math.exp((ovr(p) - 40) * .125) / 50) * 50;
function value(p) {
  const o = ovr(p), base = 25000 * Math.exp((o - 40) * .158);
  const age = p.a < 22 ? 1.15 : p.a < 28 ? 1.1 : p.a < 30 ? .9 : p.a < 32 ? .6 : p.a < 34 ? .35 : .15;
  const v = base * age * (1 + Math.max(0, p.pot - o) * .045) * (p.cy <= 1 ? .7 : 1);
  return roundMoney(v);
}
const roundMoney = v => { const k = v > 5e6 ? 1e5 : v > 1e6 ? 5e4 : v > 1e5 ? 1e4 : 1e3; return Math.round(v / k) * k; };
const squad = cid => Object.values(S.players).filter(p => p.cl === cid);
const avail = p => !p.inj && !p.ban;
const shortName = p => { const i = p.n.indexOf(' '); return p.n[0] + '. ' + p.n.slice(i + 1); };
const lastName = p => { const w = p.n.split(' '); return w.length > 2 ? w[w.length - 1] : w[1] || w[0]; };
const club = id => S.clubs[id];
const fam = (p, slot) => p.pos === slot ? 1 : (p.pos === 'GK') !== (slot === 'GK') ? .35 : (NEAR[p.pos][slot] || .74);
const slotRate = (p, slot) => rate(p.at, slot) * fam(p, slot);
const avgR = p => p.ap ? p.rs / p.ap : 0;
function numberSquad(cid) {
  const sq = squad(cid), used = new Set(sq.map(p => p.no).filter(Boolean));
  const want = { GK: [1, 13], LB: [3], CB: [4, 5], RB: [2], DM: [6], CM: [8, 14], AM: [10], LW: [11], RW: [7], ST: [9, 19] };
  sq.sort((a, b) => ovr(b) - ovr(a)).forEach(p => {
    if (p.no) return;
    let n = want[p.pos].find(x => !used.has(x));
    if (!n) { n = 12; while (used.has(n)) n++; }
    p.no = n; used.add(n);
  });
}

/* ---------- picking a side ---------- */
function autoXI(cid, form) {
  const slots = FORM[form], pl = squad(cid).filter(avail), pairs = [];
  slots.forEach((s, i) => pl.forEach(p => pairs.push([slotRate(p, s[0]) * (.7 + .3 * p.fit / 100), i, p.id])));
  pairs.sort((a, b) => b[0] - a[0]);
  const xi = Array(11).fill(null), used = new Set();
  for (const [, i, id] of pairs) if (!xi[i] && !used.has(id)) { xi[i] = id; used.add(id); }
  return xi;
}
function bestForm(cid) {
  let b = null;
  for (const f in FORM) {
    const xi = autoXI(cid, f), s = xi.reduce((t, id, i) => t + (id ? slotRate(S.players[id], FORM[f][i][0]) : 0), 0);
    if (!b || s > b[0]) b = [s, f];
  }
  return b[1];
}
function fixXI() { // drop players who can no longer play and fill the gaps
  const xi = S.xi, slots = FORM[S.tac.f];
  const ok = id => id && S.players[id] && S.players[id].cl === S.me && avail(S.players[id]);
  const out = [];
  for (let i = 0; i < 11; i++) if (!ok(xi[i])) { if (xi[i]) out.push(S.players[xi[i]]); xi[i] = null; }
  for (let i = 0; i < 11; i++) if (!xi[i]) {
    const c = squad(S.me).filter(p => avail(p) && !xi.includes(p.id)).sort((a, b) => slotRate(b, slots[i][0]) - slotRate(a, slots[i][0]))[0];
    xi[i] = c ? c.id : null;
  }
  return out.filter(Boolean);
}
function benchFor(cid, xi) {
  const r = squad(cid).filter(p => avail(p) && !xi.includes(p.id)).sort((a, b) => ovr(b) - ovr(a));
  const gk = r.find(p => p.pos === 'GK'), out = r.filter(p => p.pos !== 'GK').slice(0, gk ? 8 : 9);
  return (gk ? [gk, ...out] : out).map(p => p.id);
}

/* ---------- match engine ---------- */
function newMatch(h, a, cup) {
  const M = { h, a, cup: !!cup, min: 0, score: [0, 0], ev: [], shots: [0, 0], ot: [0, 0], xg: [0, 0], poss: [0, 0], fouls: [0, 0], cor: [0, 0], mm: [], done: false, pens: null, len: 90, T: [] };
  [h, a].forEach((c, k) => {
    const mine = c === S.me, tac = mine ? { ...S.tac } : { ...club(c).tac };
    const on = mine ? [...S.xi] : autoXI(c, tac.f);
    M.T.push({ c, tac, on, bench: benchFor(c, on), subs: 5, fit: {}, rt: {}, min: {}, yc: {}, off: [], inj: [], talk: 0, mine, rc: {}, sh: null, next: 0, prep: mine ? S.prep : 0 });
    on.forEach(id => { if (id) enter(M.T[k], id); }); M.T[k].fit0 = { ...M.T[k].fit };
  });
  return M;
}
function enter(t, id) { t.fit[id] = S.players[id].fit; t.rt[id] = 6.2 + gauss() * .25; t.min[id] = 0; }
function power(t, home) {
  const sl = FORM[t.tac.f]; let s = [0, 0, 0], w = [0, 0, 0], gk = 12;
  for (let i = 0; i < 11; i++) {
    const id = t.on[i]; if (!id) continue;
    const p = S.players[id], e0 = slotRate(p, sl[i][0]) * (.68 + .32 * t.fit[id] / 100) * (.95 + p.mor / 1000), rn = roleOf(t, i), role = ROLES[sl[i][0]][rn], e = e0 + roleEdge(p, sl[i][0], rn);
    if (i === 0) { gk = e; continue; }
    const z = ZONE[sl[i][0]];
    for (let j = 0; j < 3; j++) { const y = Math.max(0, z[j] + role[2][j]); s[j] += y * e; w[j] += y; }
  }
  const norm = [5.7, 4.6, 4.7], b = (home ? 1.03 + (t.mine ? (S.fan - 50) * .0005 : 0) : 1) * (1 + t.talk) * (t.mine ? 1 + S.help * .025 : 1), x = t.sh ? t.sh.z : [0, 0, 0], y = [t.prep === 1 ? .02 : 0, 0, t.prep === 2 ? .02 : 0];
  return { z: s.map((v, j) => (w[j] ? v / w[j] : 0) * Math.pow(w[j] / norm[j], .45) * b * (1 + x[j] + y[j])), gk: gk * (1 + t.talk) * (t.mine ? 1 + S.help * .025 : 1) };
}
const say = {
  build: ['{p} picks it up and drives at the defence', '{a} slips {p} in behind', '{p} finds space on the edge of the box', 'A cross comes in towards {p}', '{p} breaks clear', 'A loose ball falls to {p}'],
  goal: ['{p} buries it in the bottom corner', '{p} makes no mistake', 'In off the post from {p}', '{p} lifts it over the keeper', 'A thumping finish from {p}'],
  save: ['{k} gets down well to save', '{k} tips it over the bar', 'Straight at {k}', 'A strong hand from {k}'],
  miss: ['{p} drags it wide', 'Over the bar from {p}', '{p} hits the side netting', 'Blocked at the last moment', '{p} strikes the post']
};
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k]);
function wpick(arr) { let t = arr.reduce((s, x) => s + x[1], 0) * R(); for (const [v, w] of arr) if ((t -= w) <= 0) return v; return arr[arr.length - 1][0]; }

// touchline shouts last twelve minutes
function shout(M, k, key) {
  const t = M.T[k], d = M.score[k] - M.score[1 - k], s = SHOUTS[key]; if (M.min < t.next) return '';
  let z = s[2], x = `You shout: ${s[0].toLowerCase()}`;
  if (key === 'go') { const ok = R() < (d < 0 ? .75 : .5); z = ok ? [.03, .03, .03] : [0, 0, 0]; x = ok ? 'The players respond to your encouragement' : 'No visible reaction from the players'; }
  if (key === 'more') { const ok = R() < (d > 0 ? .35 : .62); z = ok ? [.045, .045, .02] : [-.03, -.03, -.02]; x = ok ? 'The players step it up' : 'The players look annoyed'; }
  t.sh = { z, until: M.min + 12 }; t.next = M.min + 12; M.ev.push({ m: M.min, k, t: 'shout', x }); return x;
}
function shot(M, k, pen, set) { // set: 'c' for a corner, 'f' for a direct free kick
  const t = M.T[k], o = M.T[1 - k], sl = FORM[t.tac.f];
  const SH = { GK: 0, CB: .35, LB: .3, RB: .3, DM: .4, CM: .9, AM: 1.7, LW: 1.7, RW: 1.7, ST: 2.15 }, AS = { GK: .05, CB: .3, LB: 1, RB: 1, DM: .8, CM: 1.4, AM: 2.2, LW: 2, RW: 2, ST: 1.1 };
  const idx = t.on.map((id, i) => i).filter(i => t.on[i] && i > 0);
  if (!idx.length) return;
  const rw = (i, n) => ROLES[sl[i][0]][roleOf(t, i)][n], pk = t.mine && (pen || set === 'f') ? t.on.indexOf(pen ? S.pk : S.fk) : -1;
  const si = pk > 0 ? pk : set === 'f' ? idx.map(i => [S.players[t.on[i]].at[1] + S.players[t.on[i]].at[2], i]).sort((a, b) => b[0] - a[0])[0][1] : set === 'c' ? wpick(idx.map(i => [i, ({ CB: 2.2, ST: 2.4, DM: 1.3 }[sl[i][0]] || .8) * (S.players[t.on[i]].at[4] / 60) ** 2])) : wpick(idx.map(i => [i, SH[sl[i][0]] * rw(i, 4) * S.players[t.on[i]].at[1] / 55])), p = S.players[t.on[si]];
  const oth = idx.filter(i => i !== si), ai = oth.length ? wpick(oth.map(i => [i, AS[sl[i][0]] * rw(i, 5) * S.players[t.on[i]].at[2] / 60])) : si, a = S.players[t.on[ai]];
  const kp = o.on[0] && S.players[o.on[0]], gk = power(o, k === 1).gk;
  const open = o.tac.press === 2 && t.tac.pass === 2 ? 1.12 : 1;
  const xg = pen ? .76 : set ? (set === 'c' ? .03 + .09 * R() : .045 + .05 * R()) * (t.prep === 3 ? 1.4 : 1) : clamp((.03 + .3 * R() ** 2.6) * open * (t.tac.pass === 0 ? 1.05 : 1), .02, .6);
  const pg = clamp(xg * Math.exp((p.at[1] * (.7 + .3 * t.fit[p.id] / 100) - gk) / 42), .01, .92);
  M.shots[k]++; M.xg[k] += xg;
  const nm = { p: lastName(p), a: lastName(a), k: kp ? lastName(kp) : 'The keeper' };
  const e = { m: M.min, k, p: p.id, si, xg, set, pre: set === 'c' ? `Corner. ${nm.a} swings it in towards ${nm.p}` : set === 'f' ? `Free kick in a good position. ${nm.p} stands over it` : pen ? `Penalty! ${nm.p} steps up` : fill(pick(say.build), nm) };
  if (R() < pg) {
    M.score[k]++; M.ot[k]++; e.t = 'goal'; e.pen = pen; e.a = !pen && set !== 'f' && a !== p && R() < .75 ? a.id : 0; e.s = [...M.score];
    e.x = fill(pick(say.goal), nm); t.rt[p.id] += 1.05; if (e.a) t.rt[a.id] += .65;
    for (const id of t.on) if (id) t.rt[id] += .07;
    o.on.forEach((id, i) => { if (id) o.rt[id] -= i < 5 ? .17 : .07; });
  } else if (R() < .42) { M.ot[k]++; e.t = 'save'; e.x = fill(pick(say.save), nm); if (kp) o.rt[kp.id] += .16; t.rt[p.id] += .04; }
  else { e.t = 'miss'; e.x = fill(pick(say.miss), nm); t.rt[p.id] -= .05; }
  M.ev.push(e); return e;
}
function sendOff(M, k, i, two) {
  const t = M.T[k], id = t.on[i];
  t.on[i] = null; t.off.push(id); t.rt[id] -= 1.4;
  M.ev.push({ m: M.min, k, p: id, t: 'red', x: `${lastName(S.players[id])} is sent off${two ? ' for a second yellow' : ''}` });
}
function sub(M, k, i, inId) {
  const t = M.T[k], out = t.on[i];
  if (t.subs < 1 || !t.bench.includes(inId)) return false;
  t.on[i] = inId; t.bench = t.bench.filter(x => x !== inId); t.subs--; enter(t, inId);
  t.fit[inId] = Math.min(100, t.fit[inId] + 4);
  M.ev.push({ m: M.min, k, p: inId, o: out || 0, t: 'sub', x: `${lastName(S.players[inId])} comes on${out ? ' for ' + lastName(S.players[out]) : ''}` });
  return true;
}
function bestSub(t, i) { const sl = FORM[t.tac.f][i][0]; return t.bench.map(id => [slotRate(S.players[id], sl), id]).sort((a, b) => b[0] - a[0])[0]; }
// chance of having the ball and of creating a shot each minute, shared by the match and the coach's forecast
const PRESSMID = [-.05, 0, .09], PASSMID = [.05, 0, -.05], RISK = [.68, .86, 1, 1.15, 1.32], GAPS = [.68, .85, 1, 1.13, 1.38];
const holdBall = (M, P) => { const mid = k => P[k].z[1] ** 2.6 * (1 + PRESSMID[M.T[k].tac.press] + PASSMID[M.T[k].tac.pass]); return mid(0) / (mid(0) + mid(1)); };
const makeChance = (M, P, k) => { const t = M.T[k], o = M.T[1 - k]; return .226 * Math.exp((P[k].z[0] - P[1 - k].z[2]) / 29) * RISK[t.tac.ment] * GAPS[o.tac.ment] * (o.tac.press === 0 ? .97 : 1) * (t.tac.press === 2 ? 1.05 : 1) * (t.tac.pass === 2 ? 1.05 : 1); };
const tiring = (p, i, press) => (i ? .24 : .07) * [.88, 1, 1.22][press] * (1.35 - p.at[4] / 190);
function step(M, autoMine) {
  if (M.done) return []; autoMine = autoMine || S.asub;
  const from = M.ev.length; M.min++;
  const P = [power(M.T[0], true), power(M.T[1], false)];
  const k = R() < holdBall(M, P) ? 0 : 1, t = M.T[k], o = M.T[1 - k];
  M.poss[k]++; M.k = k;
  M.T.forEach(t => { if (t.sh && M.min > t.sh.until) t.sh = null; });
  const pc = makeChance(M, P, k);
  const e0 = R() < clamp(pc, .03, .7) ? shot(M, k, R() < .012) : null;
  if (e0 && e0.t !== 'goal' && R() < .42) { M.cor[k]++; if (R() < .4) shot(M, k, false, 'c'); } else if (!e0 && R() < .03) { M.cor[k]++; if (R() < .3) shot(M, k, false, 'c'); }
  // fouls, cards, injuries
  if (R() < .24) {
    const f = 1 - k, ft = M.T[f], on = ft.on.map((id, i) => i).filter(i => i && ft.on[i]); M.fouls[f]++; if (!e0 && R() < .055) shot(M, k, false, 'f');
    if (on.length && R() < .16 + ft.tac.press * .02) {
      const i = pick(on), id = ft.on[i], nm = lastName(S.players[id]);
      if (R() < .025) sendOff(M, f, i);
      else if (ft.yc[id]) { if (R() < .55) sendOff(M, f, i, 1); }
      else { ft.yc[id] = 1; ft.rt[id] -= .15; M.ev.push({ m: M.min, k: f, p: id, t: 'yel', x: `${nm} goes into the book` }); }
    }
  }
  M.mm.push((k ? -1 : 1) * clamp(.2 + pc * .6 + M.ev.slice(from).reduce((s, e) => s + (e.xg || 0) * 2 + (e.t === 'goal' ? .6 : 0), 0), 0, 1.6));
  M.T.forEach((t, k) => {
    t.on.forEach((id, i) => {
      if (!id) return;
      const p = S.players[id]; t.min[id]++;
      t.fit[id] = Math.max(20, t.fit[id] - tiring(p, i, t.tac.press));
      if (R() < .00022 * (1 + (100 - t.fit[id]) / 40)) {
        t.on[i] = null; t.inj.push(id); t.off.push(id);
        M.ev.push({ m: M.min, k, p: id, i, t: 'inj', x: `${lastName(p)} is hurt and can't carry on` });
        if (!t.mine || autoMine) { const b = bestSub(t, i); if (b) sub(M, k, i, b[1]); }
      }
    });
    if (!t.mine || autoMine) {
      if ([58, 67, 76, 82].includes(M.min) && t.subs > 1 && !(t.mine && t.hand)) {
        const c = t.on.map((id, i) => [id ? t.fit[id] : 999, i]).filter(x => x[1]).sort((a, b) => a[0] - b[0])[0], b = c[0] < 999 && bestSub(t, c[1]);
        if (b && b[0] > 0.86 * slotRate(S.players[t.on[c[1]]], FORM[t.tac.f][c[1]][0])) sub(M, k, c[1], b[1]);
      }
      if (!t.mine && M.min > 65) { const d = M.score[k] - M.score[1 - k]; t.tac.ment = d <= -1 ? (M.min > 80 ? 4 : 3) : d >= 1 ? (M.min > 80 ? 1 : 2) : club(t.c).tac.ment; }
    }
  });
  if (M.min >= M.len) {
    if (M.cup && M.score[0] === M.score[1]) {
      if (M.len === 90) { M.len = 120; M.ev.push({ m: 90, t: 'info', x: 'Level after 90 minutes. Extra time' }); }
      else { shootout(M); M.done = true; }
    } else M.done = true;
  }
  return M.ev.slice(from);
}
/* ---------- the assistant coach: works out odds from the same formulas the match uses ---------- */
const SHOOT = { GK: 0, CB: .35, LB: .3, RB: .3, DM: .4, CM: .9, AM: 1.7, LW: 1.7, RW: 1.7, ST: 2.15 };
function forecast(M) { // expected win, draw, loss for the player's side over the minutes that are left
  const left = Math.max(1, M.len - M.min), kme = M.T[0].mine ? 0 : 1, N = 3, L = [0, 0], keep = M.T.map(t => t.fit);
  for (let n = 0; n < N; n++) {
    const gone = left * (n + .5) / N;
    M.T.forEach((t, k) => { t.fit = {}; t.on.forEach((id, i) => { if (id) t.fit[id] = Math.max(20, keep[k][id] - tiring(S.players[id], i, t.tac.press) * Math.min(gone, 62)); }); });
    const P = [power(M.T[0], true), power(M.T[1], false)], h = holdBall(M, P);
    for (const k of [0, 1]) {
      const t = M.T[k], o = M.T[1 - k], sl = FORM[t.tac.f]; let w = 0, s = 0;
      t.on.forEach((id, i) => { if (!id || !i) return; const p = S.players[id], x = SHOOT[sl[i][0]] * ROLES[sl[i][0]][roleOf(t, i)][4] * p.at[1]; w += x; s += x * Math.exp((p.at[1] * (.7 + .3 * t.fit[id] / 100) - P[1 - k].gk) / 42); });
      const q = w ? s / w : 1, pc = clamp(makeChance(M, P, k), .03, .7), set = t.prep === 3 ? 1.4 : 1, open = .113 * (o.tac.press === 2 && t.tac.pass === 2 ? 1.12 : 1) * (t.tac.pass === 0 ? 1.05 : 1);
      L[k] += left / N * (k ? 1 - h : h) * q * (pc * (open + .0065) + (pc * .148 + (1 - pc) * .009) * .072 * set + (1 - pc) * .0132 * .07 * set);
    }
  }
  M.T.forEach((t, k) => t.fit = keep[k]);
  const po = l => { const a = [Math.exp(-l)]; for (let i = 1; i < 9; i++) a.push(a[i - 1] * l / i); return a; }, A = po(L[0]), B = po(L[1]); let w = 0, d = 0, l = 0;
  A.forEach((a, i) => B.forEach((b, j) => { const x = (M.score[0] + i - M.score[1] - j) * (kme ? -1 : 1), p = a * b; if (x > 0) w += p; else if (x < 0) l += p; else d += p; }));
  const s = w + d + l; return { w: w / s, d: d / s, l: l / s, pts: M.cup ? 3 * (w + d / 2) / s : (3 * w + d) / s, gf: L[kme], ga: L[1 - kme] };
}
function bestPlan(h, a, cup) { // tries every formation, mentality, pressing and passing choice against this opponent
  const keep = { tac: S.tac, xi: S.xi, roles: S.roles, prep: S.prep }, now = forecast(newMatch(h, a, cup)); let b = null;
  S.roles = Array(11).fill(-1); const prep = S.prep;
  for (const f in FORM) {
    S.tac = { f, ment: 2, press: 1, pass: 1 }; S.xi = autoXI(S.me, f); if (S.xi.includes(null)) continue; const M = newMatch(h, a, cup), t = M.T[M.h === S.me ? 0 : 1];
    for (let m = 0; m < 5; m++) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { t.tac.ment = m; t.tac.press = r; t.tac.pass = q; const o = forecast(M); if (!b || o.pts > b.o.pts) b = { o, tac: { f, ment: m, press: r, pass: q }, xi: S.xi, prep }; }
  }
  if (b) { S.tac = b.tac; S.xi = b.xi; for (const p of [1, 2, 3]) { S.prep = p; const o = forecast(newMatch(h, a, cup)); if (o.pts > b.o.pts) { b.o = o; b.prep = p; } } }
  Object.assign(S, keep); return b && { ...b, now, tired: S.xi.map(i => S.players[i]).filter(p => p && p.fit < 85 && !b.xi.includes(p.id)).map(p => p.id) };
}
function usePlan(b) { S.tac = { ...b.tac }; S.xi = [...b.xi]; S.roles = Array(11).fill(-1); S.prep = b.prep; }
function matchHelp(M, k) { // advice during a match: better settings for the current score, and a change worth making
  const t = M.T[k], keep = { ...t.tac }, now = forecast(M); let b = { o: now, tac: { ...keep } };
  for (let m = 0; m < 5; m++) for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { Object.assign(t.tac, { ment: m, press: r, pass: q }); const o = forecast(M); if (o.pts > b.o.pts + .01) b = { o, tac: { ...t.tac } }; }
  Object.assign(t.tac, b.tac); let sub = null;
  if (t.subs) t.on.forEach((id, i) => { if (!id) return; const x = bestSub(t, i); if (!x) return; const f = S.players[x[1]].fit; t.on[i] = x[1]; t.fit[x[1]] = f; t.rt[x[1]] ??= 6.2; const o = forecast(M); t.on[i] = id; delete t.fit[x[1]]; delete t.rt[x[1]]; if (o.pts > (sub ? sub.o.pts : b.o.pts) + .015) sub = { o, i, out: id, in: x[1] }; });
  Object.assign(t.tac, keep); return { now, best: sub ? sub.o : b.o, tac: b.tac, change: ['ment', 'press', 'pass'].some(x => b.tac[x] !== keep[x]), sub };
}
function lessons(M, k) { // why the match went the way it did, most important first
  const t = M.T[k], o = M.T[1 - k], me = squad(t.c), out = [], d = M.score[k] - M.score[1 - k], sl = FORM[t.tac.f], add = (w, x) => out.push([w, x]);
  const start = Object.keys(t.fit0 || {}).map(Number), tired = start.filter(id => t.fit0[id] < 85), odd = t.on.map((id, i) => id && fam(S.players[id], sl[i][0]) < .85 ? id : 0).filter(Boolean), ps = M.poss[k] / (M.poss[0] + M.poss[1] || 1), xg = M.xg[k] - M.xg[1 - k];
  if (tired.length) add(6 + tired.length, `${tired.length} ${tired.length > 1 ? 'players' : 'player'} started below 85% fitness. Tired players lose a lot of their level, so rest them next time.`);
  if (odd.length) add(8, `${odd.slice(0, 3).map(id => lastName(S.players[id])).join(', ')} played out of position. Pick players whose position matches the slot.`);
  if (t.off.some(id => !t.inj.includes(id))) add(9, 'A red card left you a player short.');
  if (d < 0 && xg > .3) add(7, `You created the better chances (${M.xg[k].toFixed(1)} against ${M.xg[1 - k].toFixed(1)} expected goals). This was bad luck, so don't change much.`);
  if (xg < -.6 && t.tac.ment > 2) add(7, 'The open approach backfired and they used the space. Against a side like this, Balanced or Cautious is safer.');
  if (ps < .44) add(5, 'They controlled the midfield. Add a midfielder, use short passing or press higher.');
  if (M.xg[k] < .9 && !(xg < -.6 && t.tac.ment > 2)) add(4, 'You created very little. A second striker or a more positive mentality would help.');
  if (t.subs > 2 && t.on.some(id => id && t.fit[id] < 62)) add(6, 'You finished with tired players and unused substitutions. Fresh legs after the hour help.');
  if (club(o.c).q - club(t.c).q > 5) add(3, 'They are simply a stronger club. A draw would have been a good result.');
  return out.sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
}
function shootout(M) {
  const s = [0, 0], n = [0, 0], log = [];
  const kick = k => {
    const t = M.T[k], ids = t.on.filter((x, i) => x && i).sort((a, b) => S.players[b].at[1] - S.players[a].at[1]), p = S.players[ids[n[k] % ids.length]];
    const ok = R() < clamp(.74 + (p.at[1] - 60) / 250, .5, .9); n[k]++; if (ok) s[k]++; log.push([k, p.id, ok]);
  };
  for (let i = 0; i < 5; i++) for (const k of [0, 1]) { if (s[k] + 5 - n[k] < s[1 - k] || s[1 - k] + 5 - n[1 - k] < s[k]) break; kick(k); }
  while (s[0] === s[1]) { kick(0); kick(1); }
  M.pens = s; M.penlog = log;
  M.ev.push({ m: 120, t: 'info', x: `${club(s[0] > s[1] ? M.h : M.a).name} win ${Math.max(...s)}-${Math.min(...s)} on penalties` });
}
function playOut(M, autoMine) { while (!M.done) step(M, autoMine); return M; }
const winner = M => { const s = M.pens || M.score; return s[0] === s[1] ? -1 : s[0] > s[1] ? M.h : M.a; };

/* ---------- season ---------- */
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i);[a[i], a[j]] = [a[j], a[i]]; } return a; }
function roundRobin(ids) {
  const t = shuffle([...ids]); if (t.length % 2) t.push(-1); const n = t.length, out = []; // with an odd number, one club rests each round
  for (let r = 0; r < n - 1; r++) {
    const m = [];
    for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; m.push((r + (i ? i : 0)) % 2 ? [a, b, -1, -1] : [b, a, -1, -1]); }
    out.push(m.filter(f => f[0] >= 0 && f[1] >= 0)); t.splice(1, 0, t.pop());
  }
  return [...out, ...out.map(r => r.map(([h, a]) => [a, h, -1, -1]))];
}
const cupRound = r => { const k = S.cal.filter(x => x[0] === 'C').length - 1 - r; return r === 0 ? 'First round' : ['Final', 'Semi-final', 'Quarter-final', 'Last 16', 'Last 32'][k]; };
const aclRound = r => r < 8 ? `league stage, match ${r + 1} of 8` : ['last 16', 'quarter-final', 'semi-final', 'final'][r - 8];
function newSeason() {
  S.day = 0; S.fx = [0, 1].map(d => roundRobin(S.clubs.filter(c => c.div === d).map(c => c.id)));
  S.cal = [];
  const Wd = world(), home = S.clubs.filter(c => c.div < 2).sort((a, b) => a.last - b.last).map(c => c.id);
  for (let r = 0, cu = 0, ac = 0; r < Wd.rounds; r++) { S.cal.push(['L', r]); if (Wd.cupAt.includes(r)) S.cal.push(['C', cu++]); if (Wd.aclAt.includes(r)) S.cal.push(['A', ac++]); }
  // enough low-ranked clubs play a first round to leave 16 or 32 teams
  const full = 2 ** Math.floor(Math.log2(home.length)), bye = home.length === full ? [] : home.slice(0, 2 * full - home.length);
  S.cup = { bye, r: [drawCup(home.slice(bye.length))], win: -1 };
  if (Wd.aclAt.length) {
    const mineIn = S.season === 1 && Wd.start ? S.clubs.filter(c => c.div < 2 && Wd.start.includes(c.name)).map(c => c.id) : home.slice(0, Wd.n), F = d => S.clubs.filter(c => c.div === d).sort((a, b) => b.q - a.q).map(c => c.id);
    const west = [...(Wd.side ? [] : mineIn), ...F(2)].slice(0, 16), east = [...(Wd.side ? mineIn : []), ...F(3)].slice(0, 16);
    S.acl = { reg: [west, east], fx: [west, east].map(t => aclRounds(t)), ko: [], win: -1 };
  }
  for (const c of S.clubs) { c.form = []; c.tac = { f: bestForm(c.id), ment: 2 + (c.q > 70 ? 1 : 0) - (R() < .25 ? 1 : 0), press: ri(0, 2), pass: ri(0, 2) }; }
  const exp = S.clubs.filter(c => c.div === club(S.me).div).sort((a, b) => b.q - a.q).findIndex(c => c.id === S.me) + 1;
  S.target = aim(exp);
  S.bids = {}; S.talks = {};
}
// eight rounds of a shuffled round robin, with home and away kept even
function aclRounds(ids) {
  const h = {}; ids.forEach(i => h[i] = 0);
  return roundRobin(ids).slice(0, 8).map(r => r.map(([a, b]) => { const f = h[a] <= h[b] ? [a, b, -1, -1] : [b, a, -1, -1]; h[f[0]]++; h[f[1]]--; return f; }));
}
function aim(exp) { // league place the board expects
  const d = club(S.me).div, n = divSize(d), pr = world().pr;
  return d === 0 ? (exp <= 2 ? 1 : exp <= n * .42 ? Math.round(n * .42) : exp <= n * .75 ? Math.round(n * .67) : n - pr) : exp <= pr + 2 ? pr : exp <= n * .67 ? n / 2 : n - 2;
}
const drawCup = ids => { const t = shuffle([...ids]), o = []; for (let i = 0; i < t.length; i += 2) o.push([t[i], t[i + 1], -1, -1, null]); return o; };
function targetText() {
  const t = S.target, d = club(S.me).div, pr = world().pr;
  return t === 1 ? 'Win the title' : d === 1 && t === pr ? 'Win promotion' : d === 0 && t === divSize(0) - pr ? 'Avoid relegation' : `Finish in the top ${t}`;
}
const table = div => rank(S.clubs.filter(c => c.div === div).map(c => c.id), S.fx[div]);
const aclTable = k => rank(S.acl.reg[k], S.acl.fx[k]);
function rank(ids, rounds) {
  const T = {};
  ids.forEach(id => T[id] = { id, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0 });
  for (const r of rounds) for (const [h, a, x, y] of r) {
    if (x < 0) continue; const H = T[h], A = T[a];
    H.p++; A.p++; H.f += x; H.a += y; A.f += y; A.a += x;
    if (x > y) { H.w++; A.l++; H.pts += 3; } else if (x < y) { A.w++; H.l++; A.pts += 3; } else { H.d++; A.d++; H.pts++; A.pts++; }
  }
  return Object.values(T).sort((a, b) => b.pts - a.pts || (b.f - b.a) - (a.f - a.a) || b.f - a.f || club(b.id).q - club(a.id).q);
}
const posOf = cid => club(cid).div > 1 ? 0 : table(club(cid).div).findIndex(r => r.id === cid) + 1;
const windowOpen = () => { const r = leagueRound(); const w = world().win; return !S.over && (r < w[0] || (r >= w[1] && r < w[2])); };
const leagueRound = () => S.cal.slice(0, S.day).filter(x => x[0] === 'L').length;
function todays() { // every match of the current day
  if (S.day >= S.cal.length) return [];
  const [t, r] = S.cal[S.day];
  return t === 'L' ? [...(S.fx[0][r] || []), ...(S.fx[1][r] || [])] : t === 'C' ? S.cup.r[r] : r < 8 ? [...S.acl.fx[0][r], ...S.acl.fx[1][r]] : S.acl.ko[r - 8];
}
const myMatch = () => todays().find(m => m[0] === S.me || m[1] === S.me) || null;
const isCup = () => { const x = S.cal[S.day]; return !!x && (x[0] === 'C' || (x[0] === 'A' && x[1] > 7)); }; // knockout: extra time and penalties

function mail(t, b, x) { S.mail.unshift({ id: S.nid++, d: S.day, s: S.season, t, b, r: 0, ...(x || {}) }); if (S.mail.length > 40) S.mail.length = 40; }
function money(n, why) { club(S.me).bal += n; const l = S.led[why] || 0; S.led[why] = l + n; }

function applyMatch(M, fix) {
  fix[2] = M.score[0]; fix[3] = M.score[1]; if (M.cup) fix[4] = M.pens;
  const w = winner(M);
  M.T.forEach((t, k) => {
    const c = club(t.c), res = w < 0 ? 'D' : w === t.c ? 'W' : 'L';
    if (!M.cup) { c.form.push(res); if (c.form.length > 5) c.form.shift(); }
    const played = new Set(Object.keys(t.min).map(Number));
    for (const p of squad(t.c)) {
      if (p.ban) p.ban--;
      const pl = played.has(p.id);
      if (pl) {
        p.fit = clamp(t.fit[p.id], 20, 100); p.ap++; p.rs += clamp(t.rt[p.id] + (res === 'W' ? .25 : res === 'L' ? -.2 : 0), 3, 10);
        if (t.yc[p.id]) { p.yel++; if (p.yel % 5 === 0) { p.ban = 1; if (t.mine) mail(`${p.n} suspended`, 'Five yellow cards. He misses the next match.'); } }
      }
      p.mor = clamp(p.mor + (res === 'W' ? 3 : res === 'L' ? -3 : 0) + (pl ? 1 : ovr(p) > c.q ? -1.5 : -.3), 15, 100);
    }
    for (const id of t.off) { const p = S.players[id]; if (t.inj.includes(id)) { p.inj = 1 + Math.floor(R() ** 2 * 9) + (R() < .06 ? 8 : 0); if (t.mine) mail(`${p.n} injured`, `The physio expects him to miss ${p.inj} ${p.inj === 1 ? 'match day' : 'match days'}.`); } else p.ban = ri(1, 2); }
  });
  for (const e of M.ev) if (e.t === 'goal') { S.players[e.p].g++; if (e.a) S.players[e.a].as++; }
}
function attendance(h, a, cup) {
  const c = club(h); let fm = c.form.reduce((s, x) => s + (x === 'W' ? .04 : x === 'L' ? -.04 : 0), 0);
  const mult = h === S.me ? facility(c).att * clamp(1.9 - .9 * S.tp, .4, 1.3) : 1;
  if (h === S.me) fm += (S.fan - 55) * .003;
  if (c.crowd) return Math.round(Math.min(c.cap, c.crowd * mult * clamp(1 + fm * 2 + (club(a).q - c.q) * .03 + (club(a).q > 72 ? .35 : 0) + (cup ? .1 : 0) + (R() - .5) * .3, .4, 2.6)));
  return Math.round(Math.min(c.cap, c.cap * mult * clamp(.7 + fm + (club(a).q - c.q) * .012 + (cup ? -.05 : 0) + (club(a).q > 72 ? .08 : 0) + R() * .08, .3, 1)));
}
const ticket = () => world().ticket, sponsorOf = c => c.sp ? Math.round(c.sp * Math.exp((c.q - c.q0) * .1)) : Math.round((c.q - 44) ** 1.65 * (c.div ? 260 : 330));
const wageBill = cid => squad(cid).reduce((s, p) => s + p.w, 0);
const upkeep = c => Math.round(c.cap * .45 + (c.trn + c.yth) * 2500);

// results: Map from fixture to finished match. Plays every other fixture, then moves the calendar on.
function simOthers(except) { return todays().filter(f => f !== except).map(f => [f, playOut(newMatch(f[0], f[1], isCup()), true)]); }
function finishDay(played) {
  const type = S.cal[S.day][0], cup = type === 'C', ko = isCup(), rnd = S.cal[S.day][1], last = S.cal.filter(x => x[0] === 'C').length - 1;
  let mine = null;
  for (const [f, M] of played) { applyMatch(M, f); if (M.h === S.me || M.a === S.me) mine = M; }
  const c = club(S.me), conf0 = S.conf; let gate = 0;
  if (mine && (mine.h === S.me)) { gate = (mine.att || attendance(mine.h, mine.a, ko)) * ticket() * S.tp; money(gate, 'Gate receipts'); money(Math.round(gate / (ticket() * S.tp) * facility(c).spend), 'Shops, food and boxes'); }
  money(sponsorOf(c), 'Sponsors'); money(-wageBill(S.me), 'Wages'); money(-upkeep(c), 'Upkeep');
  business(mine);
  if (cup) {
    const prize = [1000, 400, 200, 90, 40, 20][last - rnd] * 1000 * rich();
    if (mine) { const w = winner(mine) === S.me; if (w) { money(prize, 'Prize money'); } S.conf += w ? 3 : rnd < 2 && club(mine.h === S.me ? mine.a : mine.h).q < c.q - 4 ? -4 : 0; }
    const win = S.cup.r[rnd].map(f => (f[4] || [f[2], f[3]])).map((s, i) => S.cup.r[rnd][i][s[0] > s[1] ? 0 : 1]);
    if (rnd === last) { S.cup.win = win[0]; if (win[0] === S.me) { trophy(world().cup, 6); S.conf += 15; mail(`You won the ${world().cup}`, 'The open-top bus is booked. The board are delighted.'); } }
    else {
      S.cup.r.push(drawCup(rnd === 0 ? [...win, ...S.cup.bye] : win));
      const n = S.cup.r[rnd + 1].find(f => f[0] === S.me || f[1] === S.me);
      if (n) mail(`Cup draw: ${cupRound(rnd + 1).toLowerCase()}`, `${club(n[0]).name} v ${club(n[1]).name}.`);
    }
  } else if (type === 'A') asia(rnd, mine);
  else if (mine) {
    const w = winner(mine), op = club(mine.h === S.me ? mine.a : mine.h), gap = c.q - op.q + (mine.h === S.me ? 2 : -2);
    S.conf += w === S.me ? clamp(3.2 - gap * .12, 1.2, 5.5) : w < 0 ? clamp(-gap * .2, -2.5, 2) : clamp(-2.6 - gap * .15, -5.5, -.8);
    const ps = posOf(S.me); if (leagueRound() > 4) S.conf += clamp((S.target - ps) * .25, -1.6, 1);
  }
  if (c.bal < 0) { S.conf -= 2; if (S.day % 4 === 0) mail('The club is in debt', 'The board want the overdraft cleared. Sell players or cut the wage bill.'); }
  if (S.conf < conf0) S.conf += (conf0 - S.conf) * .05 * S.life.home; S.conf = clamp(S.conf, 0, 100);
  matchday(played, mine, type);
  weekly(); holdDays(type); S.day++; S.tick++; jobDay();
  if (windowOpen()) { aiMarket(); offers(); }
  const lr = type === 'L' ? leagueRound() : 0, win = world().win;
  if (lr === win[0] || lr === win[2]) mail('Transfer window closed', lr === win[0] ? `It opens again after round ${win[1]}. You can still sign free agents.` : 'That was the last chance this season. You can still sign free agents.');
  if (lr === win[1]) mail('Transfer window open', `You can buy and sell until round ${win[2]}.`);
  if (lr === world().rounds - 6) { const ex = squad(S.me).filter(p => p.cy <= 1); if (ex.length) mail(`${ex.length} contracts run out this season`, ex.map(p => p.n).join(', ') + '. Offer new deals from the squad page or they leave for free.'); }
  if (squad(S.me).filter(avail).length < 14) { for (let i = 0; i < 3; i++) makePlayer(pick(['CB', 'CM', 'ST', 'GK']), c.q - 14, 17, S.me); numberSquad(S.me); mail('Academy players called up', 'You were short of fit players, so three youngsters have joined the squad.'); }
  if (S.own === S.me) { S.conf = Math.max(S.conf, 40); if (c.bal < -Math.max(5e5, clubValue(c) * .3)) { S.own = -1; S.sacked = 1; mail('The bank has taken the club', 'The debts grew too large.'); } }
  else if (S.conf < 12 && S.day > 11) S.sacked = 1;
  medals();
  if (S.day >= S.cal.length) S.over = 1;
  return { mine, gate };
}
function asia(r, mine) { // after a Champions League Elite match day
  const w = mine ? winner(mine) : -2, won = w === S.me;
  if (mine) { S.conf += won ? 3 : w === -1 ? 1 : r < 8 ? -.5 : 0; if (won) money([300, 300, 300, 300, 300, 300, 300, 300, 800, 1500, 2500, 6000][r] * 1000 * rich(), 'Prize money'); }
  const next = p => { S.acl.ko.push(p); const f = p.find(f => f[0] === S.me || f[1] === S.me); if (f) mail(`${world().cont.name}: ${aclRound(r + 1)}`, `${club(f[0]).name} v ${club(f[1]).name}. One match decides it.`); };
  if (r === 7) {
    const q = [0, 1].map(k => aclTable(k).slice(0, 8).map(x => x.id));
    if (S.acl.reg.flat().includes(S.me) && !q.flat().includes(S.me)) mail(`Out of the ${world().cont.name}`, 'You finished outside the top eight.');
    next(q.flatMap(t => [0, 1, 2, 3].map(i => [t[i], t[7 - i], -1, -1, null])));
  } else if (r > 7) {
    const v = S.acl.ko[r - 8].map(f => { const s = f[4] || [f[2], f[3]]; return s[0] > s[1] ? f[0] : f[1]; });
    if (r === 11) { S.acl.win = v[0]; if (won) { trophy(world().cont.name, 15); S.conf += 25; mail(`You are champions of ${world().cont.of}`, `${club(S.me).name} have won the ${world().cont.name}.`); } }
    else next(r === 8 ? shuffle(v.slice(0, 4)).map((a, i) => [a, v[4 + i], -1, -1, null]) : drawCup(v));
  }
}
function grow(p, amt, focus) {
  const w = W[p.pos], idx = [0, 1, 2, 3, 4, 5].filter(i => w[i] > .04), fav = { 1: [1, 2], 2: [3], 3: [0, 4] }[focus] || [];
  const i = wpick(idx.map(i => [i, w[i] + (fav.includes(i) ? .25 : 0)]));
  p.at[i] = clamp(p.at[i] + amt, 5, 97);
}
function weekly() {
  const pace = 27 / S.cal.length; // same yearly growth however long the calendar is
  for (const p of Object.values(S.players)) {
    const me = p.cl === S.me, c = p.cl >= 0 ? club(p.cl) : null, rest = me && S.trf === 4;
    p.fit = Math.min(100, p.fit + (100 - p.fit) * (rest || (me && S.prep === 4) ? .82 : .66 + (me ? S.staff.ph * .03 : 0)) + 5); if (me && p.inj > 1 && R() < S.staff.ph * .07) p.inj--; if (p.inj) p.inj--;
    p.mor += (68 + (me ? S.life.car * 1.5 : 0) - p.mor) * .05;
    const o = ovr(p), tr = c ? c.trn : 1, before = o;
    if (p.a < 30 && o < p.pot) {
      const pr = (p.a < 20 ? .3 : p.a < 23 ? .23 : p.a < 26 ? .14 : .07) * (.7 + tr * .13) * (p.ap > S.day * .4 ? 1.35 : .85) * (rest ? .5 : 1) * (p.ln >= 0 ? 1.2 : 1) * (me && S.prep === 4 ? .7 : 1) * (me ? .94 + S.staff.co * .06 + S.life.lic * .05 : 1);
      if (R() < pr * pace) grow(p, 2, me ? S.trf : 0);
    } else if (p.a > 30 && R() < (p.a - 30) * .035 * pace) { const i = pick([0, 0, 4, 1, 2, 3, 5]); p.at[i] = Math.max(5, p.at[i] - 2); }
    if (me) p.gr += ovr(p) - before;
  }
}

/* ---------- transfers ---------- */
function asking(p) {
  if (p.cl < 0) return 0;
  const sq = squad(p.cl).filter(x => x.pos === p.pos).sort((a, b) => ovr(b) - ovr(a)), key = sq[0] === p;
  return roundMoney(value(p) * (p.lst ? .95 : key ? 1.45 : 1.15) * (.92 + hash(p.id + S.season) * .2));
}
function wants(p) { // would he join us
  const c = club(S.me), from = p.cl >= 0 ? club(p.cl) : null, o = ovr(p);
  if (o > c.q + 13) return 'He wants to play at a higher level.';
  if (from && from.q > c.q + 9 && o > from.q - 3 && !p.lst) return 'He sees this as a step down.';
  return '';
}
const demand = (p, yrs) => Math.round(Math.max(wageFor(p) * (p.cl === S.me ? 1.08 : 1.12), p.cl === S.me ? p.w : 0) * (1 + (hash(p.id * 3 + S.season) - .5) * .16) * (p.a > 30 ? 1 + (yrs - 1) * .08 : 1 + Math.abs(yrs - 3) * .03) / 50) * 50;
function bid(p, amt) {
  const b = S.bids[p.id] = S.bids[p.id] || { n: 0, ok: 0 }, ask = asking(p);
  if (amt >= ask) { b.ok = amt; return ['yes', `${club(p.cl).name} accept your bid.`]; }
  b.n++;
  if (b.n >= 4) { b.shut = 1; return ['shut', `${club(p.cl).name} have ended talks for this season.`]; }
  if (amt >= ask * .82) return ['counter', `${club(p.cl).name} want more. They would take ${eur(ask)}.`, ask];
  return ['no', `${club(p.cl).name} reject the bid. It's a long way short.`];
}
function sign(p, fee, wage, yrs) {
  const from = p.cl; money(-fee, 'Transfers out'); S.bud.t -= fee; S.rec.buy++; if (from >= 0) club(from).bal += fee;
  Object.assign(p, { cl: S.me, w: wage, cy: yrs, no: 0, lst: 0, mor: 82, gr: 0, nx: 0 }); numberSquad(S.me); delete S.bids[p.id];
  news(p, from, S.me, fee);
  if (from >= 0) refill(from, p.pos);
}
function news(p, from, to, fee) { S.news.unshift([p.id, p.n, p.pos, ovr(p), from, to, fee, S.season]); if (S.news.length > 30) S.news.length = 30; }
function refill(cid, pos) { if (cid !== S.me && squad(cid).filter(p => p.pos === pos).length < 2) makePlayer(pos, club(cid).q + ri(-7, 0), ri(19, 28), cid); }
function sell(p, to, fee) {
  money(fee, 'Transfers in'); S.bud.t += Math.round(fee * (S.own === S.me ? 1 : .8)); S.rec.sell++; p.cl = to; p.no = 0; p.lst = 0; p.cy = 3; news(p, S.me, to, fee);
  S.mail.forEach(m => { if (m.offer && m.offer.p === p.id) m.done = m.done || 'Closed'; });
  S.xi = S.xi.map(x => x === p.id ? null : x); fixXI();
}
function release(p) { const cost = Math.round(p.w * 8); money(-cost, 'Contracts paid off'); p.cl = -1; p.no = 0; p.cy = 0; S.xi = S.xi.map(x => x === p.id ? null : x); fixXI(); return cost; }
function aiMarket() {
  for (let i = 0; i < 2; i++) {
    const b = pick(S.clubs.filter(c => c.id !== S.me)), pos = pick(POS.slice(1)), mine = squad(b.id).filter(p => p.pos === pos).sort((a, z) => ovr(a) - ovr(z));
    const t = Object.values(S.players).filter(p => p.pos === pos && p.cl !== b.id && p.cl !== S.me && p.ln < 0 && Math.abs(ovr(p) - b.q - 2) < 4 && p.a < 31 && (p.cl < 0 || squad(p.cl).filter(x => x.pos === pos).length > 2));
    if (!t.length || !mine.length) continue;
    const p = pick(t), from = p.cl; news(p, from, b.id, from < 0 ? 0 : value(p)); p.cl = b.id; p.no = 0; p.cy = 3;
    if (mine.length > 3 && mine[0].ln < 0) { mine[0].cl = -1; mine[0].no = 0; }
  }
}
function offers() {
  for (const p of squad(S.me)) {
    if (p.ln >= 0) continue;
    if (S.mail.some(m => m.offer && m.offer.p === p.id && !m.done)) continue;
    const o = ovr(p); if (R() > (p.lst || S.un[p.id] ? .45 : p.nx > S.day ? 0 : o >= club(S.me).q ? .028 : .01)) continue;
    const b = S.clubs.filter(c => c.id !== S.me && c.q > o - 9 && c.q < o + 9); if (!b.length) continue;
    const c = pick(b), f = roundMoney(value(p) * (p.lst ? .78 + R() * .3 : .95 + R() * .45));
    mail(`${c.name} bid for ${p.n}`, `They offer ${eur(f)}. His value is about ${eur(value(p))}.`, { offer: { p: p.id, c: c.id, f, x: S.day + 2, max: roundMoney(f * (1 + R() * .28)) } });
  }
  S.mail.forEach(m => { if (m.offer && !m.done && m.offer.x < S.day) m.done = 'Offer expired'; });
}
const eur = n => { const s = n < 0 ? '−' : '', a = Math.abs(n); return s + '€' + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '') + 'm' : a >= 1e3 ? Math.round(a / 1e3) + 'k' : Math.round(a)); };

// scouting: other clubs' players show as ranges until a report comes back
const known = p => p.cl === S.me || p.ln === S.me || (S.sc[p.id] !== undefined && S.sc[p.id] <= S.tick);
const pending = p => p.cl !== S.me && S.sc[p.id] > S.tick;
const scoutMax = () => 2 + S.staff.sc, scoutsOut = () => Object.values(S.sc).filter(t => t > S.tick).length;
const fuzz = (p, i, v) => { const w = 4 + Math.round(hash(p.id * 7 + i) * 4), lo = Math.round(v - w * hash(p.id * 13 + i * 5)); return [clamp(lo, 1, 99), clamp(lo + w, 1, 99)]; };
const seen = p => { if (known(p)) return ovr(p); const f = fuzz(p, 9, ovr(p)); return Math.round((f[0] + f[1]) / 2); };

/* ---------- upgrades ---------- */
const UPG = {
  cap: { n: 'Stadium', d: c => `${c.cap.toLocaleString('en')} seats. Adds ${Math.round(c.cap * .15 / 100) * 100} more`, cost: c => roundMoney(c.cap * .15 * 260), go: c => { c.cap += Math.round(c.cap * .15 / 100) * 100; }, max: c => c.cap >= 60000 },
  trn: { n: 'Training ground', d: c => `Level ${c.trn} of 10. Players improve faster`, cost: c => 250000 * c.trn ** 1.6, go: c => { c.trn++; }, max: c => c.trn >= 10 },
  yth: { n: 'Academy', d: c => `Level ${c.yth} of 10. Better youngsters each summer`, cost: c => 200000 * c.yth ** 1.6, go: c => { c.yth++; }, max: c => c.yth >= 10 }
};
for (const k in UPG) { const f = UPG[k].cost; UPG[k].cost = c => roundMoney(f(c)); }

/* ---------- end of season ---------- */
function endSeason() {
  const T = [table(0), table(1)], me = club(S.me), div = me.div, pos = T[div].findIndex(r => r.id === S.me) + 1, out = { season: S.season, div, pos, club: S.me, target: targetText(), lines: [] };
  const champ = T[0][0].id; out.champ = champ; out.up = T[1].slice(0, world().pr).map(r => r.id); out.down = T[0].slice(-world().pr).map(r => r.id); out.cup = S.cup.win; out.acl = S.acl ? S.acl.win : -1;
  const sc = Object.values(S.players).filter(p => p.cl >= 0 && club(p.cl).div === div).sort((a, b) => b.g - a.g)[0]; out.boot = [sc.n, sc.cl, sc.g];
  const pl = squad(S.me).filter(p => p.ap > 8).sort((a, b) => avgR(b) - avgR(a))[0]; if (pl) out.best = [pl.n, avgR(pl).toFixed(2), pl.id];
  const n = T[div].length, pr = world().pr, prize = roundMoney((div ? 1.1e6 : 4.2e6) * (n + 1 - pos) / n * rich() + (div ? 2e5 : 9e5) * rich()); money(prize, 'Prize money'); out.prize = prize;
  if (pos === 1) { trophy(world().divs[div], (div ? 6 : 12)); }
  S.inc = {}; if (pos <= S.target) earn(salary() * 8, 'Target bonus'); if (S.deal && S.deal.t && pos <= S.target) money(S.deal.t, 'Shirt sponsor');
  S.conf = clamp(S.conf + (pos <= S.target ? 14 : (S.target - pos) * 4) + (pos === 1 ? 10 : 0), 0, 100); out.hit = pos <= S.target;
  S.hist.unshift([S.season, S.me, div, pos, S.cup.win === S.me ? 1 : 0, me.name, world().short[div]]);
  S.rep = clamp(S.rep + clamp((S.target - pos) * .35, -2.5, 2.5) + (pos <= S.target ? .8 : 0) + (pos === 1 ? 2 - div : 0) + (out.cup === S.me ? 1 : 0) + (out.acl === S.me ? 3 : 0), 45, 95); if (S.rep < me.q) S.rep += (me.q - S.rep) * .3;
  T.forEach((t, d) => t.forEach((r, i) => { club(r.id).last = i + 1 + d * n; const e = (n + 1 - 2 * i) * 12 / n; club(r.id).q = clamp(club(r.id).q + e * .06, 48, 92); }));
  const low = Math.min(...T[0].map(r => club(r.id).q));
  out.up.forEach(id => { club(id).div = 0; club(id).q = Math.max(club(id).q, low - 1) + 1; }); out.down.forEach(id => { club(id).div = 1; club(id).q -= 1.5; });
  const mineAll = holdSeason(T);
  const ps = Object.values(S.players).filter(p => p.cl >= 0 && club(p.cl).div === div && p.ap > S.cal.length * .4).sort((a, b) => avgR(b) - avgR(a))[0]; if (ps) out.pots = [ps.n, ps.cl, avgR(ps).toFixed(2)];
  out.back = []; for (const p of Object.values(S.players)) if (p.ln >= 0) { if (p.ln === S.me) out.back.push(p.n); p.cl = p.ln; p.ln = -1; p.no = 0; }
  S.prom = {}; S.un = {}; S.mo = null;
  // players age, retire, leave
  out.left = []; out.ret = [];
  for (const p of Object.values(S.players)) {
    p.a++; p.cg += p.g; p.ca += p.ap; Object.assign(p, { g: 0, as: 0, ap: 0, rs: 0, yel: 0, ban: 0, inj: 0, fit: 100, gr: 0, nx: 0 }); p.cy--;
    const mine = p.cl === S.me;
    if (p.a > 33 && R() < (p.a - 32) * .22 + (p.cl < 0 ? .3 : 0)) { if (mine) out.ret.push(p.n); delete S.players[p.id]; continue; }
    if (p.cl < 0) { if (R() < .4) delete S.players[p.id]; continue; }
    if (p.cy <= 0) { if (mine) { out.left.push(p.n); p.cl = -1; p.no = 0; } else if (R() < .82) p.cy = ri(2, 4); else { p.cl = -1; p.no = 0; } }
  }
  for (const c of S.clubs) {
    if (c.id === S.me) continue;
    // weed out players far below the club, then refill to a full squad
    for (const p of squad(c.id)) if ((p.a > 22 && ovr(p) < c.q - 11) || (ovr(p) > c.q + 11 && R() < .4)) { p.cl = -1; p.no = 0; }
    const have = {}; squad(c.id).forEach(p => have[p.pos] = (have[p.pos] || 0) + 1);
    const need = {}; full(c).forEach(x => need[x] = (need[x] || 0) + 1);
    for (const x in need) for (let i = have[x] || 0; i < need[x]; i++) makePlayer(x, Math.round(c.q + gauss() * 5 - 1), ri(18, 27), c.id);
    numberSquad(c.id);
  }
  const fa = Object.values(S.players).filter(p => p.cl < 0).sort((a, b) => ovr(b) - ovr(a)); fa.slice(50).forEach(p => delete S.players[p.id]);
  while (Object.values(S.players).filter(p => p.cl < 0).length < 30) makePlayer(pick(POS), freeQ(), ri(20, 33), -1);
  S.season++; out.youth = []; youth(me, out.youth);
  while (squad(S.me).length < 18) makePlayer(pick(POS), Math.round(me.q - 12), 18, S.me);
  numberSquad(S.me);
  S.last = out; S.over = 0; S.led = {}; newSeason(); fixXI(); if (S.own === S.me) S.conf = 60; seasonDeals(); medals();
  if (S.conf < 12) S.sacked = 1; S.mail.forEach(m => { if (m.job && !m.done) m.done = 'Offer expired'; }); vacancies();
  if (out.hit && !S.sacked && S.own !== S.me) for (let i = 0; i < (pos === 1 ? 2 : 1); i++) headhunt();
  if (mineAll.length) mail('Your clubs last season', mineAll.join('. ') + '.');
  mail(`Season ${S.season} begins`, `The board's target: ${targetText().toLowerCase()}. The transfer window is open until round ${world().win[0]}.`);
  return out;
}
function youth(c, out) { for (let i = 0; i < 3; i++) { const p = makePlayer(pick(POS), clamp(Math.round(c.q - 19 + c.yth * .8 + gauss() * 5), 32, 66), ri(16, 18), c.id); p.pot = clamp(Math.round(ovr(p) + 8 + R() * (10 + c.yth * 1.2)), ovr(p), 94); p.cy = 3; out.push([p.id, p.n, p.pos, ovr(p)]); } }

/* ---------- the club as a business ---------- */
const rich = () => { const q = S.clubs.filter(c => c.div === 0).map(c => c.q); return Math.round(Math.exp((q.reduce((a, b) => a + b, 0) / q.length - 68) * .09) * 20) / 20; }; // how much money a league has
const freeQ = () => { const q = club(S.me) ? club(S.me).q : 65; return clamp(Math.round(q - 8 + gauss() * 7), 44, 80); };
function migrate() { // fields added after version 1.1
  const D = { own: -1, cash: 0, tp: 1, build: [], staff: { co: 1, ph: 1, sc: 1 }, bud: null, deal: null, deals: [], press: null, ach: [], rec: { w: 0, d: 0, l: 0, buy: 0, sell: 0 }, sale: 0, spent: 0, roles: Array(11).fill(-1), prep: 0, fk: 0, fan: 55, sl: [], prom: {}, un: {}, tk: {}, mo: null, totw: null, awards: [], asub: 1, coach: 0, help: 0, pay: 1, hold: [], vac: null, jobs: null, hire: null, inc: {}, life: { home: 0, car: 0, lic: 0, agent: 0, fund: 0, put: 0, din: -9, char: -9, ask: 0 } };
  for (const k in D) if (S[k] === undefined) S[k] = D[k];
  if (S.clubs[S.me]) { if (S.rep === undefined) S.rep = club(S.me).q + Math.min(4, S.trophies.length); if (!S.jobs) S.jobs = [[S.season, club(S.me).name, world().name]]; S.hist.forEach(h => { if (h.length < 7) h.push(club(h[1]).name, world().short[h[2]]); }); }
  if (!S.bud && S.fx) setBudget(); if (!S.bud) S.bud = { t: 0, w: 0, asked: 0 };
}
// season budget: transfer money and a ceiling for wages, both can be shifted
function setBudget() { const c = club(S.me), own = S.own === S.me; S.bud = { t: roundMoney(Math.max(0, c.bal) * (own ? 1 : clamp(.35 + S.conf * .005, .4, .85))), w: Math.round(wageBill(S.me) * (own ? 1.25 : 1.1) / 100) * 100, asked: 0 }; S.spent = 0; }
const transferMoney = () => Math.max(0, Math.min(S.bud.t, club(S.me).bal));
function shiftBudget(dir) { // +1 moves transfer money into wages
  const w = Math.max(500, Math.round(S.bud.w * .03 / 100) * 100), t = roundMoney(w * Math.max(10, S.cal.length - S.day) * .7);
  if (dir > 0 ? S.bud.t < t : S.bud.w - w < wageBill(S.me)) return false;
  S.bud.t -= dir * t; S.bud.w += dir * w; return true;
}
const afford = (fee, w, old = 0) => fee > transferMoney() ? `The fee is above your transfer budget of ${eur(transferMoney())}.` : wageBill(S.me) + w - old > S.bud.w ? `That breaks the wage budget of ${eur(S.bud.w)}. Shift money into wages on the Club page.` : '';
function askBoard() {
  if (S.bud.asked) return 'The board have already answered this season.';
  S.bud.asked = 1; if (R() * 100 > S.conf - 5) { S.conf -= 3; return 'The board say no. They expect you to manage with what you have.'; }
  const x = roundMoney(Math.max(1e5 * rich(), S.bud.t * .3)); money(x, 'Board funding'); S.bud.t += x; S.bud.w = Math.round(S.bud.w * 1.05); return `The board agree and add ${eur(x)} for transfers.`;
}
// shirt sponsors: pick one of three each season
const BRANDS = ['Norrsken Energy', 'Kavir Tea', 'Blue Harbour Bank', 'Zagros Air', 'Pelikan Mobile', 'Lumen Paint', 'Orbit Tyres', 'Saffron Foods', 'Granit Tools', 'Vista Hotels', 'Comet Logistics', 'Fjäll Water', 'Atlas Insurance', 'Mira Electronics'];
function sponsorOffers() {
  const c = club(S.me), b = Math.max(600, sponsorOf(c) * .28), n = shuffle([...BRANDS]), r = x => Math.max(100, Math.round(x / 100) * 100);
  S.deals = [{ n: n[0], d: r(b * 1.05), w: 0, t: 0 }, { n: n[1], d: r(b * .65), w: r(b * 1.1), t: 0 }, { n: n[2], d: r(b * .4), w: r(b * .5), t: roundMoney(b * S.cal.length * .75) }];
}
function seasonDeals() { setBudget(); S.deal = null; sponsorOffers(); }
const STAFF = { co: ['Coaches', 'Players improve faster'], ph: ['Physios', 'Quicker recovery and shorter injuries'], sc: ['Scouts', 'More scouts out at once'] };
const staffCost = k => roundMoney(35000 * rich() * S.staff[k] ** 1.7), staffWage = () => Math.round(Object.values(S.staff).reduce((s, l) => s + l * l, 0) * 350 * rich() * 27 / S.cal.length);
const salary = () => Math.max(300, Math.round(wageBill(S.me) * .03 * (S.pay || 1)));
/* the manager's own money: what he earns and what he can do with it */
const earn = (n, why) => { n = Math.round(n); S.cash += n; S.inc[why] = (S.inc[why] || 0) + n; };
const winBonus = () => Math.round(salary() * .5), agentFee = () => Math.round(salary() * .1);
function trophy(name, k) { S.trophies.push([S.season, name]); if (S.own !== S.me) { const b = salary() * k; earn(b, 'Trophy bonus'); money(-b, 'Your salary'); } }
function myDay(res) { // pay day, and the investments move
  const L = S.life, w = res === 'W' && S.own !== S.me ? winBonus() : 0; earn(salary(), 'Salary'); if (w) earn(w, 'Win bonuses'); if (S.own !== S.me) money(-salary() - w, 'Your salary');
  if (L.agent) { if (S.cash < agentFee()) L.agent = 0; else earn(-agentFee(), 'Your agent'); }
  if (L.fund) L.fund = Math.max(0, Math.round(L.fund * (1 + (.045 + gauss() * .1 * Math.sqrt(S.cal.length)) / S.cal.length)));
}
// each level: name, price, and for the course what it adds to your name in football
const LIFE = {
  home: { n: 'Home', back: .9, t: 'A calm home helps in bad spells: the board lose faith more slowly.', l: [['Rented flat', 0], ['City apartment', 60e3], ['Family house', 250e3], ['Lakeside villa', 1e6], ['Country estate', 5e6]] },
  car: { n: 'Car', back: .5, t: 'The players notice. Their morale settles higher.', l: [['The bus', 0], ['Used hatchback', 15e3], ['Electric saloon', 70e3], ['Sports car', 250e3], ['Classic racer', 2e6]] },
  lic: { n: 'Coaching licence', back: 0, t: 'Your players improve faster and bigger clubs listen to you.', l: [['B licence', 0], ['A licence', 40e3, 1.5], ['Pro licence', 150e3, 2], ['Masterclass abroad', 500e3, 2.5]] }
};
const lifeCost = k => { const L = LIFE[k], i = S.life[k]; return L.l[i + 1] ? Math.round(L.l[i + 1][1] - L.l[i][1] * L.back) : 0; };
function buyLife(k) { const c = lifeCost(k); if (!c || S.cash < c) return false; S.cash -= c; S.life[k]++; const up = LIFE[k].l[S.life[k]][2]; if (up) S.rep = Math.min(95, S.rep + up); return true; }
function sellLife(k) { const i = S.life[k], b = LIFE[k].back; if (!i || !b) return 0; const v = Math.round(LIFE[k].l[i][1] * b); S.cash += v; S.life[k] = 0; return v; }
const TREAT = { din: ['Take the squad to dinner', 'Morale +8 for every player', 1], char: ['Give to a local charity', 'Fans +8 and board +3', 2] };
const treatCost = k => Math.max(2000, Math.round(jobPay(club(S.me)) * TREAT[k][2] / 100) * 100), treatWait = k => Math.max(0, S.life[k] + 6 - S.tick);
function treat(k) {
  const c = treatCost(k); if (S.cash < c || treatWait(k)) return false; S.cash -= c; S.life[k] = S.tick;
  if (k === 'din') squad(S.me).forEach(p => p.mor = Math.min(100, p.mor + 8)); else { S.fan = Math.min(100, S.fan + 8); S.conf = Math.min(100, S.conf + 3); } return true;
}
function fund(n) { const L = S.life; if (n > 0) { n = Math.min(n, S.cash); L.put += n; } else { n = -Math.min(-n, L.fund); L.put = L.fund + n > 0 ? Math.round(L.put * (1 + n / L.fund)) : 0; } S.cash -= n; L.fund += n; return n; }
function askPay() { // once a season
  if (S.life.ask === S.season) return 0; S.life.ask = S.season; const p = clamp((S.conf - 45) * .025 + (posOf(S.me) <= S.target ? .15 : -.2), 0, .95);
  if (R() < p && S.pay < 3) { S.pay = Math.round(S.pay * 120) / 100; return 1; } S.conf = Math.max(0, S.conf - 3); return -1;
}
// the stadium: four stands and extras
const STANDS = ['Main stand', 'East stand', 'North end', 'South end'];
const EXTRA = { shop: ['Club shop', 'Fans spend more'], food: ['Food stalls', 'Fans spend more'], vip: ['VIP boxes', 'Wealthy guests, high income'], park: ['Car park', 'Bigger crowds'], screen: ['Big screens', 'Bigger crowds'], pitch: ['Pitch care', 'Fewer injuries in home matches'], lights: ['Floodlights', 'Bigger crowds at night'] };
function stad(c) {
  if (!c.sx) { const l = clamp(Math.round((c.q - 58) / 7), 0, 4); c.sx = { s: [.3, .28, .21, .21].map(x => Math.round(c.cap * x)), r: [c.cap > 6000, c.cap > 18000, c.cap > 32000, c.cap > 32000].map(Number), shop: l, food: l, vip: Math.max(0, l - 1), park: Math.max(0, l - 1), screen: c.cap > 25000 ? 1 : 0, pitch: Math.min(3, l), lights: c.cap > 5000 ? 1 : 0 }; }
  return c.sx;
}
function facility(c) { const x = stad(c), k = ticket() / 13; return { att: 1 + x.r.reduce((a, b) => a + b, 0) * .02 + x.park * .025 + x.screen * .02 + x.lights * .02, spend: (x.shop * .3 + x.food * .3 + x.vip * .5) * k }; }
function buildList(c) {
  const x = stad(c), m = rich(), out = [];
  x.s.forEach((n, i) => { const add = Math.max(500, Math.round(n * .25 / 100) * 100); out.push({ k: 'stand', i, n: STANDS[i], t: `${n.toLocaleString('en')} seats${x.r[i] ? ', covered' : ', no roof'}. Adds ${add.toLocaleString('en')}`, cost: roundMoney(add * 230 * m), days: 6, add, max: n >= 28000 }); if (!x.r[i]) out.push({ k: 'roof', i, n: `Roof on the ${STANDS[i].toLowerCase()}`, t: 'Keeps fans dry, so more of them come', cost: roundMoney(Math.max(6e4, n * 55) * m), days: 4 }); });
  for (const e in EXTRA) { const top = e === 'lights' ? 1 : e === 'screen' ? 2 : 5; out.push({ k: e, i: 0, n: EXTRA[e][0], t: `Level ${x[e]} of ${top}. ${EXTRA[e][1]}`, cost: roundMoney(90000 * (x[e] + 1) ** 1.5 * m * (e === 'vip' ? 1.8 : 1)), days: 3, max: x[e] >= top }); }
  for (const k of ['trn', 'yth']) out.push({ k, i: 0, n: UPG[k].n, t: UPG[k].d(c), cost: UPG[k].cost(c), days: 5, max: UPG[k].max(c), team: 1 });
  return out.map(o => ({ ...o, busy: S.build.find(b => b.k === o.k && b.i === o.i) }));
}
function startBuild(k, i) {
  const c = club(S.me), o = buildList(c).find(o => o.k === k && o.i === i);
  if (!o || o.max || o.busy) return 'That is already under way or complete.'; if (S.build.length >= 3) return 'Your builders can handle three jobs at once.'; if (c.bal < o.cost) return 'The club cannot afford that yet.';
  money(-o.cost, 'Building work'); S.build.push({ k, i, n: o.n, add: o.add || 0, end: S.tick + o.days }); return '';
}
function finishBuild(b) {
  const c = club(S.me), x = stad(c);
  if (b.k === 'stand') { x.s[b.i] += b.add; c.cap = x.s.reduce((a, z) => a + z, 0); if (c.crowd) c.crowd = Math.round(c.crowd + b.add * .35); } else if (b.k === 'roof') x.r[b.i] = 1; else if (b.k === 'trn' || b.k === 'yth') c[b.k]++; else x[b.k]++;
}
// owning clubs
const clubValue = c => { const x = stad(c), m = rich(); return roundMoney(Math.max(2e5, squad(c.id).reduce((s, p) => s + (p.ln < 0 ? value(p) : 0), 0) * .5 + c.cap * 320 * m + (c.trn + c.yth + x.shop + x.food + x.vip + x.park) * 9e4 * m + c.bal * .95)); };
/* ---------- clubs you own but do not coach ----------
   A holding is { w: world, id: club, c: its own copy when it plays abroad, man: the hired manager, ... }.
   At home it is a live club of this league. Abroad only its results, money and strength are kept. */
const richOf = w => { if (w === S.w) return rich(); const q = homeRows(w).filter(r => r[6] === 0).map(r => r[7]); return Math.round(Math.exp((q.reduce((a, b) => a + b, 0) / q.length - 68) * .09) * 20) / 20; };
const holdClub = h => h.w === S.w ? club(h.id) : h.c;
function abroadClub(w, id) { // a club of another country, set up the way newGame does it
  const r = homeRows(w)[id], l = clamp(Math.round((r[7] - 58) / 7), 0, 4);
  return { id, name: r[0], sh: r[1], c1: r[2], c2: r[3], pat: r[4], cr: r[5], div: r[6], q: r[7], st: r[8], cap: r[9], trn: clamp(Math.round((r[7] - 48) / 4), 1, 9), yth: clamp(Math.round((r[7] - 47) / 4.5), 1, 8), bal: roundMoney(120000 * Math.exp((r[7] - 50) * .14) * Math.max(1, richOf(w))), fac: l * 3 + Math.max(0, l - 1), k: SQUADS[r[0]] ? .5 : 1 }; // k: squad price against the usual for this level
}
const priceAt = o => 27500 * Math.exp((o - 40) * .158); // what a player of this rating costs
const abroadValue = (w, c) => { const m = richOf(w); return roundMoney(Math.max(2e5, 24 * priceAt(c.q) * .47 * (c.k || 1) + c.cap * 320 * m + (c.trn + c.yth + c.fac) * 9e4 * m + c.bal * .95)); };
const worth = (w, id) => w === S.w ? clubValue(club(id)) : abroadValue(w, abroadClub(w, id));
const holdValue = h => (h.w === S.w ? clubValue(club(h.id)) : abroadValue(h.w, h.c)) + Math.round(h.shop * 2e5 * richOf(h.w));
const holdOf = (w, id) => S.hold.find(h => h.w === w && h.id === id);
const manWage = (h, lv) => Math.round([0, 300, 700, 1500, 3000, 6000][lv] * richOf(h.w) / 10) * 10;
const newMan = lv => ({ n: pick(NAMES[pick(HOMEN)][0]) + ' ' + pick(NAMES[pick(HOMEN)][1]), lv });
function newHold(w, id, paid) { return { w, id, c: w === S.w ? null : abroadClub(w, id), man: newMan(2), co: 1, shop: 0, pol: 0, auto: 0, paid, sea: 0, last: 0, res: [0, 0, 0], buys: 0, sells: 0, cups: 0, was: 0, cand: null }; }
function buyClub(w, id) { // '' when it worked, otherwise why not
  if (holdOf(w, id) || w === S.w && S.own === id) return 'You already own this club.'; if (S.hold.length >= 20) return 'Twenty clubs is the limit.';
  const c = w === S.w ? club(id) : abroadClub(w, id), price = Math.round(worth(w, id) * 1.05);
  if (S.cash < price) return `You need ${eur(price)} and have ${eur(S.cash)}.`;
  S.cash -= price;
  if (w === S.w && id === S.me) { S.own = id; S.sale = 0; S.conf = 60; setBudget(); mail(`You now own ${c.name}`, `You paid ${eur(price)}. You decide the budget, and nobody can sack you.`); }
  else { const h = newHold(w, id, price); S.hold.push(h); mail(`You now own ${c.name}`, `You paid ${eur(price)}. ${h.man.n} runs the team for you. Give orders under Club, My clubs, or take over as coach yourself.`); }
  medals(); return '';
}
function sellHold(h) { const f = Math.round(holdValue(h) * .97); S.cash += f; S.hold.splice(S.hold.indexOf(h), 1); return f; }
function moveMoney(h, n) { const c = holdClub(h); if (n > 0) n = Math.min(n, S.cash); else n = -Math.min(-n, Math.max(0, c.bal)); n = Math.round(n); S.cash -= n; c.bal += n; h.paid += n > 0 ? n : 0; h.got = (h.got || 0) + (n < 0 ? -n : 0); return n; }
const PROJ = {
  seats: { n: 'Stadium', t: (h, c) => `${c.cap.toLocaleString('en')} seats. Adds ${Math.round(c.cap * .15 / 100) * 100} more, and more gate money`, cost: (h, c, m) => c.cap * .15 * 520 * m, max: (h, c) => c.cap >= 90000, go: (h, c) => { const n = Math.round(c.cap * .15 / 100) * 100, o = c.cap; c.cap += n; if (c.crowd) c.crowd = Math.round(c.crowd * (1 + .8 * n / o)); if (c.sx) c.sx.s = c.sx.s.map(x => Math.round(x * c.cap / o)); } },
  shop: { n: 'Shops and sponsors', t: h => `Level ${h.shop} of 5. More income every match day`, cost: (h, c, m) => 3e5 * m * (h.shop + 1), max: h => h.shop > 4, go: h => { h.shop++; } },
  co: { n: 'Coaches', t: h => `Level ${h.co} of 5. The team gets better every season`, cost: (h, c, m) => 1.5e5 * m * h.co ** 1.5, max: h => h.co > 4, go: h => { h.co++; } },
  yth: { n: 'Academy', t: (h, c) => `Level ${c.yth} of 10. Better youngsters`, cost: (h, c, m) => 2e5 * m * c.yth ** 1.4, max: (h, c) => c.yth > 9, go: (h, c) => { c.yth++; } }
};
const projCost = (h, k) => roundMoney(PROJ[k].cost(h, holdClub(h), richOf(h.w)));
function project(h, k) { const c = holdClub(h), p = projCost(h, k); if (PROJ[k].max(h, c) || c.bal < p) return false; c.bal -= p; PROJ[k].go(h, c); return true; }
// three sizes of signing. At home a real player moves, abroad the strength of the team goes up
const TIER = [['Squad player', 1, .3], ['First-team player', 4, .6], ['Star', 8, 1.1]];
function target(h, t) {
  const c = holdClub(h), o = Math.min(93, c.q + TIER[t][1]); if (h.w !== S.w) return { fee: roundMoney(priceAt(o) * 1.15), o: Math.round(o) };
  const best = {}; squad(c.id).forEach(p => best[p.pos] = Math.max(best[p.pos] || 0, ovr(p)));
  const L = Object.values(S.players).filter(p => p.cl !== c.id && p.cl !== S.me && p.ln < 0 && p.a < 31 && Math.abs(ovr(p) - o) < 2.5 && !(p.cl >= 0 && holdOf(S.w, p.cl)));
  const p = L.sort((a, b) => (ovr(b) - (best[b.pos] || 0) + hash(b.id)) - (ovr(a) - (best[a.pos] || 0) + hash(a.id)))[0];
  return p ? { p, fee: p.cl < 0 ? roundMoney(value(p) * .3) : asking(p), o: ovr(p) } : null;
}
function strengthen(h, t) {
  const c = holdClub(h), x = target(h, t); if (!x || h.buys > 3 || c.bal < x.fee) return ''; c.bal -= x.fee; h.buys++; c.q = Math.min(92, c.q + TIER[t][2] * (x.p ? .4 : 1));
  if (!x.p) return `${pick(NAMES[NAMES[WORLD[h.w].name] ? WORLD[h.w].name : 'England'][0])} ${pick(NAMES[NAMES[WORLD[h.w].name] ? WORLD[h.w].name : 'England'][1])}`;
  const p = x.p, from = p.cl; if (from >= 0) club(from).bal += x.fee; p.cl = c.id; p.cy = 4; p.no = 0; p.lst = 0; news(p, from, c.id, x.fee); if (from >= 0) refill(from, p.pos); numberSquad(c.id); return p.n;
}
function cashIn(h) { // sell the best player
  const c = holdClub(h); if (h.sells > 2) return null; h.sells++; let fee, n = 'The best player';
  if (h.w === S.w) {
    const p = squad(c.id).filter(p => p.ln < 0).sort((a, b) => value(b) - value(a))[0], b = S.clubs.filter(x => x.id !== c.id && x.id !== S.me && x.q > ovr(p) - 9 && !holdOf(S.w, x.id)), to = b.length ? pick(b).id : -1;
    fee = roundMoney(value(p) * .97); n = p.n; p.cl = to; p.no = 0; p.cy = 3; news(p, c.id, to, fee); refill(c.id, p.pos); c.q -= .3;
  } else { fee = roundMoney(priceAt(c.q + 5) * .95); c.q -= 1.3; }
  c.bal += fee; return { n, fee };
}
function candidates(h) { if (!h.cand || S.tick - h.candAt > 7 || h.candAt > S.tick) { const k = holdClub(h).q > 74 ? 1 : 0; h.cand = [ri(1, 2) + k, ri(2, 3) + k, ri(3, 4) + k].map(newMan); h.candAt = S.tick; } return h.cand; }
const manFee = (h, m) => manWage(h, m.lv) * 12 + manWage(h, h.man.lv) * 8; // signing fee and what the old one is owed
function hireMan(h, i) { const c = holdClub(h), m = candidates(h)[i], f = manFee(h, m); if (c.bal < f) return false; c.bal -= f; h.man = m; h.cand = null; return true; }
const rivals = h => homeRows(h.w).map((r, i) => ({ q: r[7], d: r[6], i })).filter(r => r.d === h.c.div && r.i !== h.id);
function holdPos(h) { // place in the table. Abroad the rivals' points follow from their strength
  if (h.w === S.w) return posOf(h.id); const R1 = rivals(h), g = h.res[0] + h.res[1] + h.res[2], pts = h.res[0] * 3 + h.res[1], av = (R1.reduce((s, r) => s + r.q, h.c.q)) / (R1.length + 1);
  return 1 + R1.filter(r => (1.36 + clamp((r.q - av) * .075, -1, 1.1) + (hash(r.i * 7 + S.season * 13) - .5) * .5) * g > pts).length;
}
const holdSize = h => h.w === S.w ? divSize(club(h.id).div) : rivals(h).length + 1;
function holdIncome(h) { // what a whole season brings in at this pace
  const c = holdClub(h), m = richOf(h.w), n = holdSize(h), v = Math.min(holdValue(h) - c.bal * .95, 1.2e9), good = clamp(.5 - holdPos(h) / n, -.5, .5);
  return v * (.004 + h.man.lv * .006 + good * .02 + [0, -.025, .02][h.pol]) + c.cap * 45 * m + h.shop * 7e4 * m - (h.co - 1) * 2.5e4 * m - manWage(h, h.man.lv) * S.cal.length;
}
function holdDays(type) {
  for (const h of S.hold) {
    const c = holdClub(h), x = Math.round(holdIncome(h) / S.cal.length * (1 + gauss() * .5)); c.bal += x; h.sea += x;
    if (h.w !== S.w) {
      const R1 = rivals(h), g = h.res[0] + h.res[1] + h.res[2]; if (g >= R1.length * 2 || type !== 'L' && R() < .8) continue;
      const d = c.q + (h.man.lv - 2.5) * .7 - pick(R1).q + (g % 2 ? 1.5 : -1.5), w = clamp(.37 + d * .03, .06, .86), dr = .27 * (1 - Math.abs(w - .37)); const k = R(); h.res[k < w ? 0 : k < w + dr ? 1 : 2]++;
    }
  }
}
function holdSeason(T) { // results, prizes and progress of every club you own. Runs before the players grow older
  const L = [];
  for (const h of S.hold) {
    const c = holdClub(h), m = richOf(h.w), here = h.w === S.w, n = here ? T.find(t => t.some(r => r.id === h.id)).length : holdSize(h), pos = here ? T.map(t => t.findIndex(r => r.id === h.id)).find(i => i >= 0) + 1 : holdPos(h), was = here ? T[0].some(r => r.id === h.id) ? 0 : 1 : c.div;
    const prize = roundMoney((was ? 3e5 : 1.2e6) * m * (n + 1 - pos) / n); c.bal += prize; h.sea += prize; let note = '';
    if (pos === 1) { h.cups++; note = ', champions'; }
    if (!here) {
      const pr = WORLD[h.w].pr, top = homeRows(h.w).filter(r => r[6] === 0).map(r => r[7]);
      if (was && pos <= pr) { c.div = 0; c.q = Math.max(c.q, Math.min(...top) - 1) + 1; note += ', promoted'; } else if (!was && pos > n - pr) { c.div = 1; c.q -= 1.5; note += ', relegated'; }
    } else if (club(h.id).div !== was) note += club(h.id).div ? ', relegated' : ', promoted';
    c.q = clamp(c.q + (h.man.lv - 2.5) * .35 + (h.co - 1) * .22 + (c.yth - 4) * .05 + [0, .7, -.5][h.pol], 48, 92);
    if (here) for (const p of squad(c.id)) if (p.a < 31 && R() < (h.man.lv + h.co) * .06 + (h.pol === 1 ? .1 : 0)) grow(p, 3, 0);
    L.push(`${c.name}: ${nthOf(pos)}${note}, ${h.sea < 0 ? 'lost' : 'earned'} ${eur(Math.abs(h.sea))}`);
    if (h.auto && c.bal > 0) { const keep = roundMoney(abroadKeep(h)), out = Math.round(c.bal - keep); if (out > 0) moveMoney(h, -out); }
    h.was = pos; h.last = h.sea; h.sea = 0; h.res = [0, 0, 0]; h.buys = h.sells = 0;
    if (c.bal < 0 && c.bal < -holdValue(h) * .3) h.bust = 1;
  }
  for (const h of S.hold.filter(h => h.bust)) L.push(`${holdClub(h).name} went bankrupt and is no longer yours`);
  S.hold = S.hold.filter(h => !h.bust); return L;
}
const abroadKeep = h => manWage(h, h.man.lv) * 40 + holdClub(h).cap * 40 * richOf(h.w); // money that stays in the club when profits are paid out
const nthOf = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// the club you coach becomes a holding when you leave it, and a holding you start to coach becomes yours to run
function keepOwned() { if (S.own !== S.me || S.own < 0) return; const h = newHold(S.w, S.me, Math.round(clubValue(club(S.me)))); h.co = S.staff.co; S.hold.push(h); S.own = -1; S.sale = 0; }
function takeBack() { const i = S.hold.findIndex(h => h.w === S.w && h.id === S.me); if (i < 0) return; const h = S.hold.splice(i, 1)[0]; S.own = S.me; S.sale = 0; S.conf = 60; S.staff = { ...S.staff, co: Math.max(S.staff.co, h.co) }; setBudget(); }
function packHold(h) { if (h.w !== S.w) return; const c = club(h.id), x = stad(c), { id, name, sh, c1, c2, pat, cr, div, q, st, cap, trn, yth, bal } = c; h.c = { id, name, sh, c1, c2, pat, cr, div, q, st, cap, trn, yth, bal, fac: x.shop + x.food + x.vip + x.park }; h.c.k = 1; const v = clubValue(c), a = abroadValue(h.w, h.c), sq = 24 * priceAt(q) * .47; h.c.k = clamp(1 + (v - a) / sq, .3, 2.5); }
function openHold(h) { // a club that was abroad joins the league you now work in
  const c = club(h.id), o = h.c, dq = o.q - c.q; if (c.div !== o.div) { const s = S.clubs.filter(x => x.div === o.div && x.id !== S.me && !holdOf(S.w, x.id)).sort((a, b) => o.div ? b.q - a.q : a.q - b.q)[0]; if (s) { s.div = c.div; c.div = o.div; const l = s.last; s.last = c.last; c.last = l; } }
  for (const p of squad(c.id)) { p.at = p.at.map(v => clamp(Math.round(v + dq), 5, 97)); p.pot = clamp(Math.max(p.pot + Math.round(dq), ovr(p)), 1, 94); p.w = wageFor(p); }
  if (c.crowd) c.crowd = Math.round(c.crowd * o.cap / c.cap); for (const k of ['name', 'sh', 'c1', 'c2', 'pat', 'cr', 'q', 'st', 'cap', 'trn', 'yth', 'bal']) c[k] = o[k]; if (c.sp) c.sp = Math.max(c.sp, wageBill(c.id) * .3); c.sx = null; h.c = null;
}
function sellClub(f) { S.cash += f; S.own = -1; S.sale = 0; S.conf = 55; setBudget(); S.mail.forEach(m => { if (m.take && !m.done) m.done = 'Closed'; }); mail('Club sold', `You received ${eur(f)}. The new owners keep you on as manager. Buy another club from the Club page whenever you like.`); medals(); }
function invest(n) { const c = club(S.me); if (n > 0 ? S.cash < n : c.bal < -n) return false; S.cash -= n; money(n, n > 0 ? 'Owner investment' : 'Paid to the owner'); S.bud.t = Math.max(0, S.bud.t + n); return true; }
// questions from the press
const QUESTIONS = {
  W: [['Your team won again. Can anyone stop you?', [['We take one match at a time', 1, 1], ['We are the best team in the league', 4, -1], ['The credit belongs to the players', 5, 0]]], ['Who deserves the praise today?', [['The whole squad', 4, 0], ['My tactics worked well', -2, 3], ['The fans carried us', 2, 2]]]],
  L: [['What went wrong today?', [['That is on me', 4, -2], ['The players were not good enough', -6, 2], ['The referee decided that match', 1, -1]]], ['Is your job under threat?', [['I have the board\'s support', 0, 2], ['Ask me after the season', -1, -1], ['I only think about the next match', 2, 1]]]],
  D: [['One point gained or two lost?', [['A fair result', 1, 1], ['We should have won', 2, -1], ['We need to be far better', -3, 2]]]]
};
function business(mine) { // daily club income, building work, offers and press
  const c = club(S.me), res = mine ? (winner(mine) < 0 ? 'D' : winner(mine) === S.me ? 'W' : 'L') : '';
  if (!S.deal && S.deals.length) S.deal = S.deals[0];
  if (S.deal) money(S.deal.d + (res === 'W' ? S.deal.w : 0), 'Shirt sponsor');
  money(-staffWage(), 'Staff'); myDay(res);
  if (res) S.rec[res.toLowerCase()]++;
  for (const b of S.build.filter(b => b.end <= S.tick + 1)) { finishBuild(b); mail(`${b.n} finished`, 'The builders have left and it is ready to use.'); }
  S.build = S.build.filter(b => b.end > S.tick + 1);
  S.press = res && R() < .3 ? { q: pick(QUESTIONS[res]) } : null;
  if (S.own === S.me && R() < (S.sale ? .22 : .012) && !S.mail.some(m => m.take && !m.done)) { const f = roundMoney(clubValue(c) * (S.sale ? .88 + R() * .27 : 1 + R() * .35)); mail('An offer for your club', `An investment group offers ${eur(f)} for ${c.name}. You would stay on as manager.`, { take: { f, x: S.day + 3 } }); }
  S.mail.forEach(m => { if (m.take && !m.done && m.take.x < S.day) m.done = 'Offer expired'; });
}
/* ---------- loans, talks, awards and fans ---------- */
function loanWhy(p) { // why a loan is not possible, or an empty text
  if (p.ln >= 0) return 'He is already on loan.'; if (p.cl < 0) return 'He has no club. Offer him a contract instead.';
  if (!windowOpen()) return 'Loans are only possible while the window is open.'; if (squad(S.me).filter(x => x.ln >= 0).length >= 5) return 'You already have five players on loan.';
  if (ovr(p) > club(S.me).q + 7) return 'He would not drop to this level.';
  const better = squad(p.cl).filter(x => x.pos === p.pos && x !== p && ovr(x) >= ovr(p)).length; return better >= (p.a < 23 ? 1 : 2) || p.lst ? '' : 'His club need him this season.';
}
const loanFee = p => roundMoney(value(p) * .05);
function loanIn(p) { const f = loanFee(p); money(-f, 'Transfers out'); S.bud.t -= f; p.ln = p.cl; p.cl = S.me; p.no = 0; p.gr = 0; p.mor = 78; numberSquad(S.me); news(p, p.ln, S.me, f); refill(p.ln, p.pos); }
function loanOut(p) { // finds a club where he would play
  const o = ovr(p), c = S.clubs.filter(c => c.id !== S.me && Math.abs(c.q - o - 1) < 5).map(c => [squad(c.id).filter(x => x.pos === p.pos && ovr(x) >= o).length + R(), c]).sort((a, b) => a[0] - b[0])[0];
  if (!c) return null; p.ln = S.me; p.cl = c[1].id; p.no = 0; p.lst = 0; S.xi = S.xi.map(x => x === p.id ? null : x); fixXI(); numberSquad(p.cl); news(p, S.me, p.cl, 0); return c[1];
}
const recall = p => { p.cl = S.me; p.ln = -1; p.no = 0; numberSquad(S.me); };
function talkTo(p, k) { // praise, criticise or promise playing time; once every four match days
  if (S.tk[p.id] > S.tick) return 'You spoke to him recently. Give it a few match days.'; S.tk[p.id] = S.tick + 4; const good = avgR(p) >= 6.7;
  const m = n => p.mor = clamp(p.mor + n, 15, 100);
  if (k === 'praise') { if (good || !p.ap) { m(8); return 'He appreciates it.'; } m(-3); return 'He knows he has not played well. It sounded hollow.'; }
  if (k === 'warn') { if (!good && p.ap && R() < .65) { m(5); return 'He takes it well and wants to put it right.'; } m(-9); return 'He feels that is unfair.'; }
  S.prom[p.id] = { ap: p.ap, end: S.tick + 8 }; delete S.un[p.id]; m(12); return 'He is happy. He expects at least four of the next eight matches.';
}
function matchday(played, mine, type) {
  const div = club(S.me).div;
  if (type === 'L' && played.some(([, M]) => club(M.h).div === div)) { // form tables for the monthly awards and the team of the week
    S.mo = S.mo || { n: 0, p: {}, c: {} }; S.mo.n++; const best = [];
    for (const [f, M] of played) if (club(M.h).div === div) M.T.forEach((t, k) => {
      const d = M.score[k] - M.score[1 - k]; S.mo.c[t.c] = (S.mo.c[t.c] || 0) + (d > 0 ? 3 : d ? 0 : 1);
      for (const id in t.min) if (t.min[id] > 30) { const r = clamp(t.rt[id] + Math.sign(d) * .2, 3, 10), x = S.mo.p[id] = S.mo.p[id] || [0, 0]; x[0]++; x[1] += r; best.push([+id, r, t.c]); }
    });
    if (best.length) { const g = { G: ['GK'], D: ['LB', 'CB', 'RB'], M: ['DM', 'CM', 'AM'], F: ['LW', 'RW', 'ST'] }; best.sort((a, b) => b[1] - a[1]); S.totw = Object.entries({ G: 1, D: 4, M: 3, F: 3 }).flatMap(([k, n]) => best.filter(b => g[k].includes(S.players[b[0]].pos)).slice(0, n)).map(b => [b[0], +b[1].toFixed(1), b[2]]); }
    if (S.mo.n >= 4) {
      const p = Object.entries(S.mo.p).filter(x => x[1][0] > 2).map(([id, x]) => [S.players[id], x[1] / x[0]]).filter(x => x[0] && x[0].cl >= 0).sort((a, b) => b[1] - a[1]), y = p.find(x => x[0].a <= 21), c = Object.entries(S.mo.c).sort((a, b) => b[1] - a[1] || (+b[0] === S.me) - (+a[0] === S.me))[0];
      if (p[0]) { S.awards.unshift([S.season, leagueRound() + 1, p[0][0].n, p[0][0].cl, y ? y[0].n : '', y ? y[0].cl : -1, +c[0]]); S.awards.length = Math.min(S.awards.length, 12); if (p[0][0].cl === S.me) { p[0][0].mor = 100; mail(`${p[0][0].n} is player of the month`, 'His average rating was the best in the division.'); } }
      if (+c[0] === S.me) { const b = salary() * 3; earn(b, 'Awards'); S.conf += 3; S.fan += 2; mail('You are manager of the month', `Your club took the most points in the last four rounds. Your bonus is ${eur(b)}.`); }
      S.mo = null;
    }
  }
  if (mine) {
    const w = winner(mine), d = w < 0 ? .1 : w === S.me ? 1.6 : -1.7; S.fan += d * (mine.h === S.me ? 1.2 : 1) - (S.tp > 1.1 ? (S.tp - 1) * 1.6 : 0) + (S.tp < 1 ? .35 : 0);
    const t = mine.T[mine.h === S.me ? 0 : 1]; for (const id in t.min) if (S.un[id]) S.players[id].mor = Math.min(100, S.players[id].mor + 2);
  }
  S.fan = clamp(S.fan + (55 - S.fan) * .012, 0, 100);
  for (const id in S.prom) { const p = S.players[id], x = S.prom[id]; if (!p || p.cl !== S.me) delete S.prom[id]; else if (p.ap - x.ap >= 4) { p.mor = clamp(p.mor + 6, 15, 100); delete S.prom[id]; } else if (S.tick >= x.end) { p.mor = clamp(p.mor - 25, 15, 100); delete S.prom[id]; mail(`${p.n} feels let down`, 'You promised him playing time and did not keep your word.'); } }
  for (const p of squad(S.me)) { if (S.un[p.id]) { if (p.mor > 66) delete S.un[p.id]; } else if (p.ln < 0 && p.mor < 34 && ovr(p) >= club(S.me).q - 3 && R() < .14) { S.un[p.id] = 1; mail(`${p.n} wants to leave`, 'He is unhappy. Talk to him, play him more, or expect offers from other clubs.'); } }
}
const MEDALS = [['first', 'First win', () => S.rec.w >= 1], ['w50', '50 wins', () => S.rec.w >= 50], ['w200', '200 wins', () => S.rec.w >= 200], ['cup', 'First trophy', () => S.trophies.length >= 1], ['five', 'Five trophies', () => S.trophies.length >= 5], ['cont', 'Continental champions', () => world().cont && S.trophies.some(t => t[1] === world().cont.name)], ['up', 'Promotion', () => S.last && S.last.club === S.me && S.last.up.includes(S.me)], ['own', 'Own a club', () => S.own >= 0 || S.hold.length > 0], ['five5', 'Own five clubs', () => S.hold.length + (S.own >= 0 ? 1 : 0) >= 5], ['deal', '25 transfers', () => S.rec.buy + S.rec.sell >= 25], ['big', '50,000 seats', () => club(S.me).cap >= 50000], ['cash', '€50m of your own', () => S.cash >= 5e7], ['ten', 'Ten seasons', () => S.season > 10]];
function medals() { for (const [k, n, f] of MEDALS) if (!S.ach.includes(k) && f()) { S.ach.push(k); mail(`Milestone: ${n}`, 'It has been added to your honours.'); } }

/* ---------- start, change job, save ---------- */
// one listed player: 'number group name/nation'
function realPlayer(txt, c, seen, need, stars) { // stars: the club's best are rated by hand, so the rest sit below them
  const [, no, g, n, co] = /^(\d+)([GDMF]) ([^/]+)(?:\/(\w+))?$/.exec(txt), key = n.toLowerCase().replace(/ /g, ''); if (seen.has(key)) return; seen.add(key);
  const h = [...n].reduce((s, x) => (s * 31 + x.charCodeAt(0)) % 99991, 7), k = (KNOWN[n] || '').split(' ');
  let pos = (k[0] !== '-' && k[0]) || { G: 'GK' }[g];
  if (!pos) { const o = { D: ['CB', 'LB', 'RB'], M: ['CM', 'DM', 'AM', 'LW', 'RW'], F: ['ST', 'LW', 'RW'] }[g]; pos = o.map((x, i) => [(need[x] || 0) / TEMPLATE.filter(t => t === x).length + i * .01, x]).sort((a, b) => a[0] - b[0])[0][1]; }
  need[pos] = (need[pos] || 0) + 1;
  const p = makePlayer(pos, +k[1] || Math.round(c.q - (stars ? 11 : 4) + hash(h) * 6 + hash(h + 1) * 3 - (+no > 60 ? 3 : 0)), +k[2] || 20 + Math.floor(hash(h + 2) * 12), c.id);
  p.n = n; p.nat = co ? NATIONS[co] : IR.squads[c.name] ? 'Iran' : ''; if (+no && !squad(c.id).some(x => x !== p && x.no === +no)) p.no = +no;
}
function newGame(me, name, w = 'nordic', owner, own) {
  const seen = new Set();
  S = { v: 2, w, nid: 1, season: 1, day: 0, me, name, players: {}, clubs: [], mail: [], news: [], conf: 60, trophies: [], hist: [], led: {}, trf: 0, tac: { f: '4-4-2', ment: 2, press: 1, pass: 1 }, xi: [], last: null, tick: 0, sc: {}, pk: 0 };
  migrate();
  clubRows(w).forEach((c, id) => {
    const o = { id, name: c[0], sh: c[1], c1: c[2], c2: c[3], pat: c[4], cr: c[5], div: c[6], q: c[7], st: c[8], cap: c[9], last: id + 1, trn: clamp(Math.round((c[7] - 48) / 4), 1, 9), yth: clamp(Math.round((c[7] - 47) / 4.5) + ri(-1, 1), 1, 8), form: [], bal: roundMoney(120000 * Math.exp((c[7] - 50) * .14)) };
    if (w !== 'nordic') { o.crowd = c[10]; o.co = c[11] || 'Iran'; o.q0 = o.q; }
    S.clubs.push(o);
    if (w === 'nordic') TEMPLATE.forEach((pos, i) => makePlayer(pos, Math.round(o.q + (i % 2 ? -5 : 1.5) + gauss() * 4), clamp(Math.round(25 + gauss() * 6), 17, 35), id));
    if (w === 'nordic') numberSquad(id);
  });
  if (w !== 'nordic') {
    // listed players first, in the order the squads are written, then invented ones where a position is short
    for (const n in SQUADS) { const c = S.clubs.find(x => x.name === n), need = {}; if (!c) continue; const L = SQUADS[n].split(','), stars = L.filter(t => KNOWN[t.replace(/^\d+. /, '').split('/')[0]]).length > 7; L.forEach(t => realPlayer(t, c, seen, need, stars)); }
    for (const c of S.clubs) {
      const need = {}; squad(c.id).forEach(p => need[p.pos] = (need[p.pos] || 0) + 1);
      const want = {}; full(c).forEach(x => want[x] = (want[x] || 0) + 1); const listed = squad(c.id).length > 18, named = !listed && squad(c.id).filter(p => KNOWN[p.n]).length > 6;
      for (const x in want) for (let i = need[x] || 0; i < (listed ? Math.min(2, want[x]) : want[x]); i++) makePlayer(x, Math.round(c.q + (i % 2 ? -5 : 1.5) - (listed ? 4 : named ? 6 : 0) + gauss() * (named ? 2 : 4)), clamp(Math.round(25 + gauss() * 6), 17, 35), c.id);
      numberSquad(c.id); c.bal = roundMoney(c.bal * Math.max(1, rich()));
      c.sp = Math.max(wageBill(c.id) * .3, wageBill(c.id) * .9 + upkeep(c) - Math.min(c.cap, c.crowd) * ticket() * .36);
    }
  }
  for (let i = 0; i < 40; i++) makePlayer(pick(POS), freeQ(), ri(19, 33), -1);
  if (own) Object.assign(club(me), own); // a club the player created takes this place in the league
  migrate(); if (owner) { S.own = me; S.cash = roundMoney(4e6 * rich()); }
  newSeason(); seasonDeals(); S.tac.f = bestForm(me); S.xi = autoXI(me, S.tac.f);
  mail(`Welcome to ${club(me).name}`, `The board's target this season: ${targetText().toLowerCase()}. You have ${eur(club(me).bal)} to spend, and the transfer window is open until round ${world().win[0]}.`);
  return S;
}
/* ---------- the job market ---------- */
// a job is { w: world, id: club }. Clubs abroad are read from the league lists, because only one country is simulated at a time
const jobClub = j => { if (j.w === S.w) return club(j.id); const r = homeRows(j.w)[j.id]; return { id: j.id, w: j.w, name: r[0], sh: r[1], c1: r[2], c2: r[3], pat: r[4], cr: r[5], div: r[6], q: r[7], st: r[8], cap: r[9] }; };
const jobPay = c => Math.max(300, Math.round(150 * Math.exp((c.q - 42) * .125) * .66 / 10) * 10);
const jobChance = c => clamp(.55 + (S.rep + (S.conf - 55) * .05 + 1 - c.q) * .1, 0, .95); // your name against the size of the club
function jobPool(abroad, lo, hi) {
  const h = abroad ? Object.keys(WORLD).filter(w => w !== 'nordic' && w !== S.w).flatMap(w => homeRows(w).map((r, id) => ({ w, id, q: r[7] })).filter((j, i) => homeRows(w)[i][6] < 2)) : S.clubs.filter(c => c.div < 2 && c.id !== S.me).map(c => ({ w: S.w, id: c.id, q: c.q }));
  return shuffle(h.filter(j => j.q >= lo && j.q <= hi && !holdOf(j.w, j.id))).map(({ w, id }) => ({ w, id }));
}
function vacancies() {
  const r = S.rep, spread = L => { const seen = {}; return L.filter(j => !(seen[j.w] = (seen[j.w] || 0) + 1) || seen[j.w] < 2); };
  // at home, clubs doing worse than they should are the ones that look for a manager
  const bad = c => posOf(c.id) - S.clubs.filter(x => x.div === c.div && x.q > c.q).length;
  const home = jobPool(0, r - 12, r + 7).sort((a, b) => bad(club(b.id)) - bad(club(a.id))).slice(0, 3);
  S.vac = [...home, ...spread(jobPool(1, r - 8, r + 5)).slice(0, 5)]; S.vacAt = S.tick;
}
function offerJob(j, hunt) { // a club that comes to you pays more than you earn now
  const c = jobClub(j), far = j.w !== S.w, pay = Math.round((hunt ? Math.max(jobPay(c), salary() * 1.15) : jobPay(c)) * (S.life.agent ? 1.15 : 1));
  mail(`${c.name} want you as manager`, `${far ? `${WORLD[j.w].name}, ` : ''}${WORLD[j.w].divs[c.div]}. They pay ${eur(pay)} each match day and you earn ${eur(salary())} now. You have three match days to answer.`, { job: { w: j.w, id: j.id, pay, x: S.tick + 3 } });
}
function headhunt() { // a club comes to you
  const q = club(S.me).q, open = S.mail.filter(m => m.job && !m.done).map(m => m.job), L = [...jobPool(0, q - 1, S.rep + 3), ...jobPool(1, q - 1, S.rep + 3).slice(0, 12)].filter(j => jobClub(j).div <= club(S.me).div && jobChance(jobClub(j)) > .4 && !open.some(o => o.w === j.w && o.id === j.id));
  if (L.length) offerJob(pick(L), 1);
}
function jobDay() {
  S.mail.forEach(m => { if (m.job && !m.done && m.job.x < S.tick) m.done = 'Offer expired'; });
  if (S.sacked) return;
  for (const v of S.vac || []) if (v.st === 'sent') { const c = jobClub(v); if (R() < jobChance(c)) { v.st = 'yes'; offerJob(v); } else { v.st = 'no'; mail(`${c.name} chose someone else`, 'They thanked you for applying. Good results make bigger clubs listen.'); } }
  if (!S.vac || S.tick - S.vacAt >= 8 && !S.vac.some(v => v.st === 'sent')) vacancies();
  if (S.own !== S.me && S.day > 5 && S.conf >= 58 && !S.mail.some(m => m.job && !m.done) && R() < (.025 + (S.conf - 58) * .0012) * (S.life.agent ? 2 : 1) * 38 / S.cal.length) headhunt();
}
function askRaise() { const ok = S.conf >= 50 && S.pay < 3; if (ok) { S.pay = Math.round(S.pay * 130) / 100; S.conf = Math.min(100, S.conf + 2); } return ok; }
function hiring() { // clubs that take you after the sack
  if (!S.hire) {
    S.rep = Math.max(45, Math.min(S.rep, club(S.me).q + 2) - 3); const r = S.rep, near = (abroad, n) => { let L = []; for (let d = 4; L.length < n && d < 50; d += 4) L = jobPool(abroad, r - d, r + 1); return L.length ? L : jobPool(abroad, 0, 99).sort((a, b) => jobClub(a).q - jobClub(b).q); }, seen = {};
    S.hire = [...near(0, 3).slice(0, 3), ...near(1, 12).filter(j => !seen[j.w] && (seen[j.w] = 1)).slice(0, 3)];
  }
  return S.hire;
}
function acceptJob(j) {
  if (j.w === S.w) takeJob(j.id);
  else {
    keepOwned(); S.hold.forEach(packHold); // a new country: the old league stays behind, the manager's own story comes along
    const k = {}; for (const x of ['trophies', 'hist', 'rec', 'ach', 'cash', 'jobs', 'rep', 'inc', 'life', 'hold', 'help', 'coach', 'asub', 'tp']) k[x] = S[x];
    const season = S.season + (S.day > 0 ? 1 : 0); newGame(j.id, S.name, j.w); Object.assign(S, k, { season, own: -1 }); S.life.din = S.life.char = -9; 
    const H = S.hold.filter(h => h.w === S.w); if (H.length) { H.forEach(openHold); newSeason(); } takeBack(); if (H.length) { seasonDeals(); S.tac.f = bestForm(S.me); S.xi = autoXI(S.me, S.tac.f); }
    S.jobs.push([S.season, club(S.me).name, world().name]); vacancies();
  }
  if (j.pay) S.pay = clamp(j.pay / salary(), .3, 3);
}
function takeJob(cid) {
  S.build.forEach(finishBuild); S.build = [];
  keepOwned(); squad(S.me).forEach(p => p.lst = 0); S.me = cid; S.jobs.push([S.season, club(cid).name, world().name]); S.sacked = 0; S.hire = null; S.pay = 1; S.vac = null; S.conf = 55; S.led = {}; S.bids = {}; S.mail = []; S.over = S.day >= S.cal.length ? 1 : 0; club(cid).bal = Math.max(club(cid).bal, 300000);
  const e = S.clubs.filter(c => c.div === club(cid).div).sort((a, b) => b.q - a.q).findIndex(c => c.id === cid) + 1; S.target = aim(e);
  squad(cid).forEach(p => p.gr = 0); setBudget(); S.deal = null; sponsorOffers(); S.press = null; S.fan = 55; S.prom = {}; S.un = {}; S.mo = null; S.roles = Array(11).fill(-1); S.pk = S.fk = 0; S.tac.f = bestForm(cid); S.xi = autoXI(cid, S.tac.f);
  mail(`Welcome to ${club(cid).name}`, `A fresh start. The board's target: ${targetText().toLowerCase()}.`); takeBack();
}
const PK = ['id', 'n', 'nat', 'a', 'pos', 'at', 'pot', 'cl', 'w', 'cy', 'fit', 'mor', 'inj', 'ban', 'yel', 'g', 'as', 'ap', 'rs', 'cg', 'ca', 'lst', 'no', 'gr', 'nx', 'ln'];
function pack() { return JSON.stringify({ ...S, players: Object.values(S.players).map(p => PK.map(k => k === 'fit' || k === 'mor' || k === 'rs' ? Math.round(p[k] * 10) / 10 : p[k])) }); }
function unpack(j) { const o = JSON.parse(j), P = {}; o.players.forEach(a => { const p = {}; PK.forEach((k, i) => p[k] = a[i]); if (p.ln === undefined) p.ln = -1; P[p.id] = p; }); o.players = P; S = o; S.w = S.w || 'nordic'; migrate(); return S; }

if (typeof module !== 'undefined') module.exports = { newGame, get S() { return S; }, simOthers, finishDay, endSeason, pack, unpack, table, todays, squad, ovr, aclTable, world, WORLD, clubRows, clubValue, buyClub, sellClub, sellHold, moveMoney, project, projCost, PROJ, TIER, target, strengthen, cashIn, candidates, manFee, hireMan, holdClub, holdValue, holdPos, holdIncome, holdOf, worth, abroadValue, abroadClub, homeRows, setBudget, shiftBudget, afford, startBuild, stad, facility, rich, salary, buildList, askBoard, forecast, bestPlan, usePlan, matchHelp, lessons, step, loanIn, loanOut, loanWhy, shout, talkTo, ROLES, SHOUTS, fixXI, buyLife, sellLife, lifeCost, treat, fund, askPay, LIFE, takeJob, acceptJob, jobClub, jobPay, jobChance, hiring, vacancies, askRaise, headhunt, club, posOf, eur, wageBill, sponsorOf, upkeep, value, avgR, newMatch, playOut, bid, asking, sign, wants, demand, windowOpen, FORM, autoXI };
