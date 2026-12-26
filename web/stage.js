// The 3D stadium. Used for live matches and for the stadium page. Units are metres; the pitch is 105 x 68.
import * as T from './three.module.min.js';

const V3 = T.Vector3, hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const SKY = { day: ['#4f9ad8', '#cfe6f3', 2.7, '#fff4dd', 1.7, '#e6f3ff'], evening: ['#34518f', '#e9a988', 2.3, '#ffdcb8', 1.65, '#dfe3f2'], night: ['#070d1f', '#22335a', 2.9, '#f3f7ff', 1.45, '#b4c4e6'] };

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }
const pitchTex = () => canvasTex(2048, 1376, (g, w, h) => {
  const s = w / 117, X = x => (x + 6) * s, Y = y => (y + 5.3) * s;
  g.fillStyle = '#2f7d3c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#3c9148' : '#2f8040'; g.fillRect(X(i * 7.5), Y(0), 7.5 * s + 1, 68 * s); }
  for (let i = 0; i < 26000; i++) { g.fillStyle = i % 2 ? '#ffffff0b' : '#00200a12'; g.fillRect(Math.random() * w, Math.random() * h, 2, 5); }
  for (const x of [6, 52.5, 99]) for (let i = 0; i < 260; i++) { g.fillStyle = '#6b6a3a14'; g.beginPath(); g.arc(X(x + (Math.random() - .5) * 9), Y(34 + (Math.random() - .5) * 14), 8 * Math.random() + 3, 0, 7); g.fill(); }
  g.strokeStyle = '#f4fbf4'; g.lineWidth = .16 * s; g.beginPath(); g.rect(X(0), Y(0), 105 * s, 68 * s); g.moveTo(X(52.5), Y(0)); g.lineTo(X(52.5), Y(68)); g.moveTo(X(61.65), Y(34)); g.arc(X(52.5), Y(34), 9.15 * s, 0, 7);
  for (const k of [0, 1]) { const f = a => k ? 105 - a : 0; g.rect(X(f(16.5)), Y(13.84), 16.5 * s, 40.32 * s); g.rect(X(f(5.5)), Y(24.84), 5.5 * s, 18.32 * s); const a = Math.acos(5.5 / 9.15), o = k ? Math.PI : 0; g.moveTo(X(k ? 94 : 11) + Math.cos(o - a) * 9.15 * s, Y(34) + Math.sin(o - a) * 9.15 * s); g.arc(X(k ? 94 : 11), Y(34), 9.15 * s, o - a, o + a); }
  g.stroke(); g.fillStyle = '#fff'; for (const x of [11, 52.5, 94]) { g.beginPath(); g.arc(X(x), Y(34), .25 * s, 0, 7); g.fill(); }
});

export function createStage(canvas, o) {
  // o: { sx, home:{c1,c2,pat}, kits:[{c1,c2}], gk:[..], fill, time, weather, sponsor, tour, building:[{k,i}] }
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1, 900), sky = SKY[o.time] || SKY.day, time = { value: 0 }, jump = { value: 0 }, drop = [];
  const keep = x => (drop.push(x), x), mat = (c, x) => keep(new T.MeshLambertMaterial({ color: c, ...x })), geo = g => keep(g);
  scene.background = keep(canvasTex(16, 512, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(.15, sky[0]); l.addColorStop(.62, sky[1]); g.fillStyle = l; g.fillRect(0, 0, w, h); }));
  scene.fog = new T.Fog(sky[1], 260, 760);
  scene.add(new T.HemisphereLight(sky[5], '#50664a', sky[4] * 1.2));
  const sun = new T.DirectionalLight(sky[3], sky[2]); sun.position.set(-38, 62, 30); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 42, bottom: -42, near: 5, far: 170 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .04; scene.add(sun, sun.target);
  const add = (g, m, x, y, z, p = scene) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); p.add(k); return k; };
  const box = (w, h, d) => geo(new T.BoxGeometry(w, h, d));

  // ground and pitch
  const land = add(geo(new T.CircleGeometry(620, 40)), mat(o.time === 'night' ? '#26382b' : '#5d7f57'), 0, -.12, 0); land.rotation.x = -Math.PI / 2;
  const apron = add(geo(new T.PlaneGeometry(150, 112)), mat('#6c7a72'), 0, -.05, 0); apron.rotation.x = -Math.PI / 2;
  const grass = add(geo(new T.PlaneGeometry(117, 78.6)), mat('#fff', { map: keep(pitchTex()) }), 0, 0, 0); grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true;

  // goals
  const white = mat('#ffffff'), net = keep(new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .42 }));
  for (const s of [-1, 1]) {
    const g = new T.Group(), post = geo(new T.CylinderGeometry(.08, .08, 2.6, 8)), bar = geo(new T.CylinderGeometry(.08, .08, 7.5, 8));
    for (const z of [-3.75, 3.75]) add(post, white, 0, 1.3, z, g).castShadow = true; add(bar, white, 0, 2.6, 0, g).rotation.x = Math.PI / 2;
    const p = []; for (let z = -3.75; z <= 3.76; z += .5) p.push(0, 2.6, z, 1.1, 2.6, z, 1.1, 2.6, z, 2.2, 0, z); for (let h = 0; h <= 2.6; h += .45) { const d = 2.2 - h / 2.6 * 1.1; p.push(d, h, -3.75, d, h, 3.75, 0, h, -3.75, d, h, -3.75, 0, h, 3.75, d, h, 3.75); }
    const bg = geo(new T.BufferGeometry()); bg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.add(new T.LineSegments(bg, net)); g.position.x = s * 52.5; if (s < 0) g.rotation.y = Math.PI; scene.add(g);
  }

  // advertising boards
  const ad = canvasTex(1024, 64, (g, w, h) => { const n = [o.sponsor || 'Touchline Boss', 'Touchline Boss']; n.forEach((t, i) => { g.fillStyle = i ? '#f4f4f4' : o.home.c1; g.fillRect(i * w / 2, 0, w / 2, h); g.fillStyle = i ? '#17613a' : o.home.on || '#fff'; g.font = '800 44px "Sofia Sans Extra Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, (i + .5) * w / 2, h / 2 + 3); }); }); keep(ad); ad.wrapS = T.RepeatWrapping;
  const boards = (len, x, z, ry) => { const t = keep(ad.clone()); t.repeat.set(len / 26, 1); t.needsUpdate = true; const m = add(geo(new T.PlaneGeometry(len, 1.05)), keep(new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, color: o.time === 'day' ? '#dddddd' : '#ffffff' })), x, .53, z); m.rotation.y = ry; };
  boards(108, 0, -38.4, 0); boards(72, -57.5, 0, Math.PI / 2); boards(72, 57.5, 0, -Math.PI / 2); if (o.tour) boards(108, 0, 38.4, Math.PI);

  // stands and the crowd
  const concrete = mat('#aab2ae'), seat = mat(o.home.c1), seat2 = mat(o.home.c2), steel = mat('#e8ecea'), dark = mat('#39433e'), glass = mat('#9fd0e6', { emissive: '#ffd98a', emissiveIntensity: o.time === 'day' ? .1 : .7 });
  const crowdM = keep(new T.MeshLambertMaterial({ color: '#fff' }));
  crowdM.onBeforeCompile = s => { s.uniforms.uT = time; s.uniforms.uJ = jump; s.vertexShader = 'uniform float uT;uniform float uJ;\n' + s.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif(position.y>.31){float k=fract(instanceMatrix[3][0]*.37+instanceMatrix[3][2]*.71);vColor.rgb=mix(vec3(.25,.12,.06),vec3(.86,.6,.42),smoothstep(.1,.5,k));}').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*1.7+instanceMatrix[3][2]*2.3; transformed.y+=abs(sin(uT*(5.+fract(ph)*3.)+ph))*(.05+uJ*.75);'); };
  const people = [], pal = [o.home.c1, o.home.c1, o.home.c1, o.home.c2, '#e9e4dc', '#2b3440', '#8c3b3b', '#48627e', '#c9b38c'].map(c => new T.Color(c)), awayC = new T.Color((o.kits && o.kits[1] || o.home).c1);
  const x = o.sx, SPOT = [[0, 41.5, 0, 108], [0, -41.5, Math.PI, 108], [-61, 0, -Math.PI / 2, 74], [61, 0, Math.PI / 2, 74]], cranes = [];
  x.s.forEach((seats, i) => {
    const [px, pz, ry, len] = SPOT[i], rows = Math.max(5, Math.min(42, Math.round(seats / len / 3.2) + 4)), D = rows * .95, up = Math.min(24, rows * .56), g = new T.Group(); g.position.set(px, 0, pz); g.rotation.y = ry;
    if (!o.tour && i === 0) return; // the camera stands here during a match
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 1.3); sh.lineTo(D, 1.3 + up); sh.lineTo(D + 1.2, 1.3 + up); sh.lineTo(D + 1.2, 0);
    const body = new T.Mesh(geo(new T.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false })), concrete); body.rotation.y = -Math.PI / 2; body.position.set(len / 2, 0, 0); g.add(body);
    const slope = Math.atan2(up, D), L = Math.hypot(up, D), parts = Math.round(len / 13.5);
    for (let k = 0; k < parts; k++) { const m = add(geo(new T.PlaneGeometry(len / parts - .9, L - .3)), k % 4 === 1 && o.home.pat !== 'plain' ? seat2 : seat, -len / 2 + (k + .5) * len / parts, 1.36 + up / 2, D / 2, g); m.rotation.set(-Math.PI / 2 - slope, 0, 0); m.scale.y = -1; m.material.side = T.DoubleSide; }
    const cols = Math.floor(len / 1.25), P = new T.Matrix4();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const u = (c + .5) / cols; if ((u * parts) % 1 < .07 || hash(i * 9999 + r * 311 + c) > (o.fill ?? .85)) continue;
      const lx = -len / 2 + u * len, v = new V3(lx, 1.75 + (r + .3) / rows * up, (r + .5) / rows * D).applyAxisAngle(new V3(0, 1, 0), ry); people.push([px + v.x, v.y, pz + v.z, ry, i === 3 && u > .68 ? 1 : 0]);
    }
    if (x.r[i]) { const top = 1.3 + up + 6.5, rf = add(box(len + 3, .5, D * .92 + 3), steel, 0, top, D * .54 + .6, g); rf.rotation.x = -.05; add(box(len + 3, 1.3, .3), seat, 0, top + .1, D * .08 - .7, g); for (let k = 0; k <= 6; k++) add(box(.45, top, .45), dark, -len / 2 + k * len / 6, top / 2, D + .7, g); }
    else add(box(len, 1.4, .25), dark, 0, 2 + up, D + 1, g);
    if (i === 0 && x.vip) { add(box(len * .22 * x.vip, 3, 1.6), glass, 0, up + 2.9, D + .2, g); }
    if (o.building && o.building.some(b => (b.k === 'stand' || b.k === 'roof') && b.i === i)) crane(g, len * .3, D + 8, up + 30);
    scene.add(g);
  });
  const cg = geo((() => { const a = new T.BoxGeometry(.62, .8, .42).toNonIndexed(), h = new T.BoxGeometry(.3, .34, .3).toNonIndexed(), g = new T.BufferGeometry(); a.translate(0, -.1, 0); h.translate(0, .5, 0); for (const n of ['position', 'normal', 'uv']) { const p = a.attributes[n], q = h.attributes[n], r = new Float32Array(p.array.length + q.array.length); r.set(p.array); r.set(q.array, p.array.length); g.setAttribute(n, new T.BufferAttribute(r, p.itemSize)); } a.dispose(); h.dispose(); return g; })()), crowd = new T.InstancedMesh(cg, crowdM, Math.max(1, people.length)), M = new T.Matrix4(), Q = new T.Quaternion(), Y1 = new V3(0, 1, 0), S1 = new V3(1, 1, 1);
  people.forEach((p, i) => { M.compose(new V3(p[0], p[1], p[2]), Q.setFromAxisAngle(Y1, p[3]), S1); crowd.setMatrixAt(i, M); crowd.setColorAt(i, (p[4] ? awayC : pal[Math.floor(hash(i + 5) * pal.length)]).clone().multiplyScalar(.7 + hash(i) * .5)); }); crowd.frustumCulled = false; scene.add(crowd);
  function crane(g, cx, cz, h) { const y = mat('#f2b705'); add(box(1.2, h, 1.2), y, cx, h / 2, cz, g); const a = new T.Group(); a.position.set(cx, h, cz); add(box(34, 1, 1), y, 9, 0, 0, a); add(box(5, 2.4, 2.4), dark, -9, -.8, 0, a); add(box(.12, 12, .12), dark, 20, -6, 0, a); add(box(3, 1.4, 1.4), concrete, 20, -12, 0, a); g.add(a); cranes.push(a); }

  // floodlights and screens
  if (x.lights) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    if (!o.tour && b > 0) continue; const g = new T.Group(); g.position.set(a * 71, 0, b * 53); add(box(1.1, 44, 1.1), steel, 0, 22, 0, g); const h = add(box(9, 6, .8), dark, 0, 46, 0, g); g.lookAt(0, 0, 0); h.rotation.x = .3;
    const lamp = keep(new T.MeshBasicMaterial({ color: o.time === 'day' ? '#dfe5e2' : '#fffbe6' })); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) add(geo(new T.CircleGeometry(.8, 12)), lamp, -3.2 + c * 2.1, 44.3 + r * 1.8, .95 - r * .25, g);
    if (o.time !== 'day') { const s = new T.Sprite(keep(new T.SpriteMaterial({ map: keep(canvasTex(128, 128, (g, w) => { const l = g.createRadialGradient(64, 64, 2, 64, 64, 64); l.addColorStop(0, '#fffbe8cc'); l.addColorStop(.3, '#fff2c844'); l.addColorStop(1, '#fff0'); g.fillStyle = l; g.fillRect(0, 0, w, w); })), transparent: true, depthWrite: false, fog: false }))); s.scale.set(44, 44, 1); s.position.set(a * 70, 46, b * 52); scene.add(s); }
    scene.add(g);
  }
  let scr = null;
  if (x.screen) { scr = canvasTex(512, 256, () => { }); keep(scr); for (const s of x.screen > 1 ? [-1, 1] : [1]) { const g = new T.Group(); g.position.set(s * 63, 17, -46); add(box(15, 8, .8), dark, 0, 0, 0, g); add(geo(new T.PlaneGeometry(14.2, 7.1)), keep(new T.MeshBasicMaterial({ map: scr })), 0, 0, .45, g); add(box(.9, 17, .9), dark, 0, -8.5, -.2, g); g.rotation.y = -s * .6; scene.add(g); } }

  // surroundings
  const inst = (g, m, list) => { const k = new T.InstancedMesh(g, m, list.length); list.forEach(([a, b, c, sx, sy, sz, col], i) => { k.setMatrixAt(i, M.compose(new V3(a, b, c), Q.identity(), new V3(sx, sy, sz))); if (col) k.setColorAt(i, new T.Color(col)); }); k.frustumCulled = false; scene.add(k); return k; };
  const ring = (n, a, b, seed) => Array.from({ length: n }, (_, i) => { const t = hash(i + seed) * 6.283, r = a + hash(i * 3 + seed) * (b - a); return [Math.cos(t) * r * 1.15, Math.sin(t) * r]; });
  inst(box(1, 1, 1), mat('#fff'), ring(130, 190, 420, 3).map(([a, b], i) => { const h = 8 + hash(i + 40) ** 2 * 42; return [a, h / 2, b, 10 + hash(i) * 14, h, 10 + hash(i + 9) * 14, ['#b9a58f', '#8f9aa3', '#c7b9a8', '#9a7d6b', '#d8d2c6'][i % 5]]; }));
  const tr = ring(o.tour ? 170 : 90, 112, 185, 77); inst(geo(new T.ConeGeometry(1, 1, 7)), mat('#2f6b3d'), tr.map(([a, b], i) => { const h = 7 + hash(i) * 7; return [a, h / 2 + 1.5, b, h * .3, h, h * .3]; })); inst(box(1, 1, 1), mat('#5b4634'), tr.map(([a, b]) => [a, .9, b, .7, 1.8, .7]));
  if (o.tour) {
    if (x.park) { const w = 26 + x.park * 9, lot = add(geo(new T.PlaneGeometry(w, 44)), mat('#4a504d'), 112 + w / 2, -.03, 22); lot.rotation.x = -Math.PI / 2; const cars = []; for (let a = 0; a < Math.floor(w / 3.4); a++) for (let b = 0; b < 4; b++) if (hash(a * 9 + b) > .25) cars.push([114 + a * 3.3, .7, 5 + b * 11, 2, 1.3, 4.4, ['#c8102e', '#e8e8e8', '#1c3f94', '#222', '#8a8f8c', '#f2b705'][Math.floor(hash(a + b * 31) * 6)]]); inst(box(1, 1, 1), mat('#fff'), cars); }
    if (x.shop) { const w = 12 + x.shop * 5; add(box(w, 7, 13), mat('#f1efe9'), -20, 3.5, 104); add(box(w + 1, 1.6, 13.6), seat, -20, 7.4, 104); add(box(w - 2, 3.2, .3), glass, -20, 2.2, 110.7); }
    for (let i = 0; i < x.food * 2; i++) { add(box(4, 2.8, 3), white, 12 + i * 6.5, 1.4, 100); add(geo(new T.ConeGeometry(3.4, 1.8, 4)), i % 2 ? seat : seat2, 12 + i * 6.5, 3.7, 100).rotation.y = Math.PI / 4; }
    if (o.building && o.building.some(b => b.k !== 'stand' && b.k !== 'roof')) crane(scene, -50, 108, 30);
  }

  // players: one instanced mesh per body part
  const teams = o.tour ? 0 : 22, part = {}, skinC = ['#f3cfb1', '#dcaa80', '#a86f48', '#7b4a2d', '#e8bb95'].map(c => new T.Color(c));
  if (teams) for (const [k, g] of Object.entries({ torso: new T.CapsuleGeometry(.27, .42, 3, 10), hips: new T.BoxGeometry(.5, .3, .34), head: new T.SphereGeometry(.17, 12, 10), hair: new T.SphereGeometry(.185, 12, 8, 0, 7, 0, 1.75), armL: new T.CapsuleGeometry(.075, .42, 2, 6), armR: new T.CapsuleGeometry(.075, .42, 2, 6), thighL: new T.CapsuleGeometry(.105, .3, 2, 6), thighR: new T.CapsuleGeometry(.105, .3, 2, 6), shinL: new T.CapsuleGeometry(.08, .32, 2, 6), shinR: new T.CapsuleGeometry(.08, .32, 2, 6), footL: new T.BoxGeometry(.13, .1, .3), footR: new T.BoxGeometry(.13, .1, .3) })) { const m = new T.InstancedMesh(geo(g), mat('#fff'), teams); m.castShadow = true; m.frustumCulled = false; for (let i = 0; i < teams; i++) m.setColorAt(i, new T.Color('#fff')); scene.add(m); part[k] = m; }
  const ball = add(geo(new T.SphereGeometry(.21, 16, 12)), mat('#fff', { map: keep(canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b1b'; for (let i = 0; i < 10; i++) { g.beginPath(); g.arc((i % 5) * 26 + (i > 4 ? 13 : 0) + 6, i > 4 ? 44 : 18, 6, 0, 7); g.fill(); } })) }), 0, .21, 0); ball.castShadow = true; ball.visible = !!teams;
  const ringM = add(geo(new T.RingGeometry(.75, .95, 28)), keep(new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .75, depthWrite: false })), 0, .03, 0); ringM.rotation.x = -Math.PI / 2; ringM.visible = false;
  const st = Array.from({ length: 22 }, () => ({ x: 0, z: 0, r: 0, sp: 0, ph: Math.random() * 6 })), A = new T.Matrix4(), B = new T.Matrix4(), C = new T.Matrix4(), HIDE = new T.Matrix4().makeScale(0, 0, 0), K = 1.28;
  const limb = (root, j, a, off, m, i, b = 0) => { B.makeRotationFromEuler(new T.Euler(a, 0, b)); B.setPosition(...j); C.makeTranslation(...off); A.multiplyMatrices(root, B); const w = A.clone(); A.multiply(C); m.setMatrixAt(i, A); return w; };
  function dress(ids) { ids.forEach((id, i) => { const k = i > 10 ? 1 : 0, gk = i % 11 === 0, c = gk ? { c1: k ? '#f08c00' : '#e8d11c', c2: '#1a1a1a' } : o.kits[k], sk = skinC[id % 5] || skinC[0], set = (n, v) => part[n].setColorAt(i, v.isColor ? v : new T.Color(v)); set('torso', c.c1); set('armL', c.c1); set('armR', c.c1); set('hips', c.c2); for (const n of ['thighL', 'thighR', 'head']) set(n, sk); set('shinL', c.c1); set('shinR', c.c1); set('footL', '#161616'); set('footR', '#161616'); set('hair', ['#1b120c', '#4a2f1a', '#0e0c0b', '#b98d45', '#6b3a1d'][(id * 7) % 5]); }); for (const n in part) part[n].instanceColor.needsUpdate = true; }

  // rain or snow
  let wet = null; if (o.weather) { const n = o.weather === 'snow' ? 1400 : 1000, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (hash(i) - .5) * 120; p[i * 3 + 1] = hash(i + 9e3) * 40; p[i * 3 + 2] = (hash(i + 5e3) - .5) * 100; } const g = geo(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); wet = new T.Points(g, keep(new T.PointsMaterial({ color: o.weather === 'snow' ? '#fff' : '#bcd3e6', size: o.weather === 'snow' ? .32 : .16, transparent: true, opacity: .75 }))); wet.frustumCulled = false; scene.add(wet); }

  const look = new V3(0, 0, 0), eye = new V3(0, 30, 62), v = new V3(); let W = 0, H = 0, clock = 0, ang = o.angle ?? .7, tilt = .66, dead = false, cheer = 0, scrT = '';
  function size() { const r = canvas.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { W = r.width; H = r.height; R.setSize(W, H, false); cam.aspect = W / Math.max(1, H); } }
  if (o.tour) { let d = null; canvas.style.touchAction = 'pan-y'; canvas.onpointerdown = e => { d = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); }; canvas.onpointermove = e => { if (d) { ang -= (e.clientX - d[0]) * .008; tilt = Math.max(.16, Math.min(1.25, tilt + (e.clientY - d[1]) * .004)); d = [e.clientX, e.clientY]; } }; canvas.onpointerup = canvas.onpointercancel = () => d = null; canvas._drag = () => !!d; }
  const project = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1]; };

  return {
    dress, get angle() { return ang; }, project,
    screen(a, b) { if (!scr || a + b === scrT) return; scrT = a + b; const c = scr.image, g = c.getContext('2d'); g.fillStyle = '#07140d'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#ffd43b'; g.textAlign = 'center'; g.font = '800 118px "Sofia Sans Extra Condensed",sans-serif'; g.fillText(a, 256, 130); g.fillStyle = '#fff'; g.font = '800 52px "Sofia Sans Extra Condensed",sans-serif'; g.fillText(b, 256, 215, 490); scr.needsUpdate = true; },
    // f: positions in pitch metres {p:[[[x,y]..],[..]], b:[x,y], h, on:[bool..], car:index, zoom, goal:team|-1, scorer}
    render(dt, f) {
      if (dead) return; size(); if (!W) return; clock += dt; time.value = clock; cranes.forEach((c, i) => c.rotation.y = Math.sin(clock * .25 + i) * 1.3);
      if (wet) { const a = wet.geometry.attributes.position, s = o.weather === 'snow' ? 3 : 30; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - s * dt; if (y < 0) y += 40; a.setY(i, y); } a.needsUpdate = true; }
      if (o.tour) { if (!canvas._drag()) ang += dt * .06; const r = (128 + Math.sqrt(x.s.reduce((a, b) => a + b, 0)) * .3) / Math.min(1.3, Math.max(.8, cam.aspect)); cam.position.set(Math.sin(ang) * Math.cos(tilt) * r, Math.sin(tilt) * r + 6, Math.cos(ang) * Math.cos(tilt) * r); cam.fov = 40; cam.lookAt(0, 4, 0); cam.updateProjectionMatrix(); jump.value = 0; R.render(scene, cam); return; }
      const goal = f.goal >= 0; cheer += ((goal ? 1 : 0) - cheer) * Math.min(1, dt * 4); jump.value = cheer;
      const bx = f.b[0] - 52.5, bz = f.b[1] - 34, foc = goal && f.sc ? [f.sc[0] - 52.5, f.sc[1] - 34] : [bx, bz];
      for (let i = 0; i < 22; i++) {
        const k = i > 10 ? 1 : 0, q = f.p[k][i % 11], s = st[i]; if (!f.on[i]) { for (const n in part) part[n].setMatrixAt(i, HIDE); continue; }
        const x = q[0] - 52.5, z = q[1] - 34, dx = x - s.x, dz = z - s.z, sp = dt > 0 ? Math.min(9, Math.hypot(dx, dz) / dt) : 0; s.x = x; s.z = z; s.sp += (sp - s.sp) * Math.min(1, dt * 8);
        const want = s.sp > .7 && dt ? Math.atan2(dx, dz) : Math.atan2(bx - x, bz - z); let d = want - s.r; d = Math.atan2(Math.sin(d), Math.cos(d)); s.r += d * Math.min(1, dt * 9); s.ph += dt * (2.2 + s.sp * 1.75);
        const run = Math.min(1, s.sp / 5), party = goal && f.goal === k, sw = Math.sin(s.ph) * (.08 + run * .85), hop = party ? Math.abs(Math.sin(clock * 6 + i)) * .45 : Math.abs(Math.cos(s.ph)) * .07 * run;
        const root = new T.Matrix4().compose(new V3(x, hop, z), new T.Quaternion().setFromEuler(new T.Euler(run * .16, s.r, 0, 'YXZ')), new V3(K, K, K));
        limb(root, [0, 1.17, 0], 0, [0, 0, 0], part.torso, i); limb(root, [0, .86, 0], 0, [0, 0, 0], part.hips, i); limb(root, [0, 1.68, .02], 0, [0, 0, 0], part.head, i); limb(root, [0, 1.71, -.015], -.25, [0, 0, 0], part.hair, i);
        const up = party ? 2.7 : 0; limb(root, [.33, 1.42, 0], (up ? -up : -sw) - run * .3, [0, -.24, 0], part.armL, i, .16); limb(root, [-.33, 1.42, 0], (up ? -up : sw) - run * .3, [0, -.24, 0], part.armR, i, -.16);
        for (const [n, m, sd] of [['L', 1, .13], ['R', -1, -.13]]) { const th = sw * m, w = limb(root, [sd, .82, 0], th, [0, -.2, 0], part['thigh' + n], i), bend = Math.max(0, -Math.cos(s.ph + (m > 0 ? 0 : Math.PI))) * run * 1.25 + .05; const w2 = limb(w, [0, -.4, 0], bend, [0, -.17, 0], part['shin' + n], i); limb(w2, [0, -.37, .07], 0, [0, 0, 0], part['foot' + n], i); }
      }
      for (const n in part) part[n].instanceMatrix.needsUpdate = true;
      const by = .27 + (f.h || 0); ball.rotation.x += (bz - ball.position.z) * 3; ball.rotation.z -= (bx - ball.position.x) * 3; ball.position.set(bx, by, bz); ball.scale.setScalar(1.35);
      if (f.car >= 0 && st[f.car]) { ringM.visible = true; ringM.position.set(st[f.car].x, .03, st[f.car].z); } else ringM.visible = false;
      const e = 1 - Math.exp(-dt * (goal ? 2.2 : 2.6)), near = goal ? .52 : f.zoom ? .7 : 1; look.x += (Math.max(-44, Math.min(44, foc[0])) - look.x) * e; look.z += (foc[1] * .55 - look.z) * e; const far = 47 * near / Math.min(1.15, Math.max(.8, cam.aspect * .72)); v.set(look.x * .86, 25 * near + 2, look.z + far); eye.lerp(v, e); cam.position.copy(eye); cam.fov = 34; cam.lookAt(look.x, 1, look.z - 2); cam.updateProjectionMatrix();
      sun.target.position.set(look.x, 0, look.z); sun.position.set(look.x - 30, 60, look.z + 26); R.render(scene, cam);
    },
    dispose() { if (dead) return; dead = true; drop.forEach(d => d.dispose && d.dispose()); crowd.dispose(); for (const n in part) part[n].dispose(); R.dispose(); R.forceContextLoss(); }
  };
}
