/* Design Lab's own cabinet drawings.
   Every cabinet is built from its catalog facts (item number, sizes, doors, drawers), so one file draws them all.
   - The still pictures in draw/ are made with this file (see draw/README.md) and are what the cabinet list shows.
   - "More information" loads this file and three.js to turn and open the same cabinet.
   Sizes are inches. x = across, y = up, z = toward you. */
(() => {
'use strict';
const T3 = () => window.THREE;
let M = null, look = 'real', marks = false, seed = 1;
const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

/* What each line is made like. e = cabinet frame showing around the doors, s = door frame width, top = height of a top drawer front. */
const LINES = {
 cnc: { framed: 1, e: .5, gap: .5, s: 2.5, top: 6, inside: 'maple', box: 'wood' },
 glen: { framed: 1, e: .25, gap: .25, s: 2.5, top: 6.4, inside: 'maple', box: 'wood', five: 1 },
 amer: { framed: 1, e: .25, gap: .25, s: 3, top: 6.4, inside: 'white', box: 'wood', five: 1 },
 aspen: { e: .06, gap: .125, s: 0, top: 7.375, inside: 'white', box: 'steel' },
 vail: { e: .06, gap: .125, s: .95, top: 7.375, inside: 'white', box: 'steel', five: 1 }
};

function materials() {
 if (M) return M;
 const THREE = T3(), std = (c, r, more) => new THREE.MeshStandardMaterial(Object.assign({ color: new THREE.Color(c).convertSRGBToLinear(), roughness: r, metalness: 0 }, more));
 // Light plywood grain for the inside of the framed boxes
 const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#fbfbfb'; g.fillRect(0, 0, 256, 512); seed = 99;
 for (let i = 0; i < 170; i++) { const x = rand() * 256, w = .6 + rand() * 2.4; g.strokeStyle = `rgba(120,78,38,${.03 + rand() * .06})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + rand() * 14 - 7, 170, x + rand() * 14 - 7, 340, x, 512); g.stroke(); }
 const map = new THREE.CanvasTexture(cv); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.encoding = THREE.sRGBEncoding;
 M = { white: std('#f0f1f3', .42), maple: std('#e6c597', .62, { map }), end: std('#cda979', .8), steel: std('#a9adb0', .35, { metalness: .5 }), chrome: std('#d9dcde', .22, { metalness: .45 }), dark: std('#33302d', .7), bin: std('#a7abad', .55),
  mirror: std('#d3e0e6', .12), glass: std('#dfe9ea', .1, { transparent: true, opacity: .26, depthWrite: false }), moves: std('#e8a512', .6), fixed: std('#2d5a7a', .6),
  paper: new THREE.MeshBasicMaterial({ color: '#fffdf8', polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 1.5 }), ink: new THREE.LineBasicMaterial({ color: '#2a211b' }), red: new THREE.LineBasicMaterial({ color: '#9a4a16' }) };
 for (const k in M) M[k].keep = 1;
 return M;
}

/* ---------- pieces ---------- */
function mesh(par, ge, m, x, y, z, edge) {
 const THREE = T3(), line = look === 'line', o = new THREE.Mesh(ge, line ? M.paper : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = !line && !m.transparent; par.add(o);
 if (line) o.add(new THREE.LineSegments(new THREE.EdgesGeometry(edge || ge, 30), M.ink));
 return o;
}
/* A board with softened edges, so light catches every one of them. */
function board(par, m, w, h, d, x, y, z, c = .05) {
 if (w <= 0 || h <= 0 || d <= 0) return null;
 const THREE = T3(), H = [w / 2, h / 2, d / 2], pos = [], nor = [], uv = [], ou = rand(), ov = rand(); c = Math.min(c, w / 3, h / 3, d / 3);
 const V = (s, a) => s.map((q, i) => q * (i === a ? H[i] : H[i] - c)), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), q = [-1, 1];
 const tri = (a, b, e) => { A.fromArray(a); B.fromArray(b).sub(A); C.fromArray(e).sub(A); B.cross(C).normalize(); if (B.dot(A) < 0) { [b, e] = [e, b]; B.negate(); }
  const N = B.toArray(), ab = N.map(Math.abs), k = ab.indexOf(Math.max(...ab)), long = h >= w && h >= d ? 1 : w >= d ? 0 : 2, al = long === k ? (k + 1) % 3 : long, ac = 3 - al - k;
  for (const p of [a, b, e]) { pos.push(...p); nor.push(...N); uv.push(p[ac] / 14 + ou, p[al] / 40 + ov); } };
 const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); };
 for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, e = (a + 2) % 3, mk = (i, j, k) => { const s = [0, 0, 0]; s[a] = i; s[b] = j; s[e] = k; return s; };
  for (const i of q) { quad(V(mk(i, -1, -1), a), V(mk(i, 1, -1), a), V(mk(i, 1, 1), a), V(mk(i, -1, 1), a)); for (const j of q) quad(V(mk(-1, i, j), b), V(mk(1, i, j), b), V(mk(1, i, j), e), V(mk(-1, i, j), e)); } }
 for (const i of q) for (const j of q) for (const k of q) tri(V([i, j, k], 0), V([i, j, k], 1), V([i, j, k], 2));
 const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
 return mesh(par, ge, m, x, y, z, look === 'line' ? new THREE.BoxGeometry(w, h, d) : null);
}
/* A soft shadow painted on a flat piece: s = strength on the top, left, right and bottom edges. */
function shade(par, w, h, x, y, z, a, s, rgb = '35,18,8') {
 if (look === 'line' || w <= .2 || h <= .2) return null;
 const THREE = T3(), k = Math.min(20, 220 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(2, w * k); c.height = Math.max(2, h * k); const g = c.getContext('2d'), W = c.width, H = c.height;
 for (const [x0, y0, x1, y1, f] of s(W, H, k)) { const l = g.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, `rgba(${rgb},${a * f})`); l.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = l; g.fillRect(0, 0, W, H); }
 const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); o.position.set(x, y, z); par.add(o); return o;
}
const crease = (par, w, h, x, y, z) => shade(par, w, h, x, y, z, .46, (W, H, k) => [[0, 0, 0, k * .75, 1], [0, 0, k * .55, 0, .8], [W, 0, W - k * .4, 0, .5], [0, H, 0, H - k * .35, .4]]);
const hollow = (par, w, h, x, y, z, a = .4) => shade(par, w, h, x, y, z, a, (W, H) => [[0, 0, 0, H * .5, 1], [0, 0, W * .36, 0, .7], [W, 0, W * .64, 0, .7], [0, H, 0, H * .75, .45], [0, 0, 0, H * 40, .3]], '60,34,14');
/* A flat piece of any outline, seen from above. */
function plate(par, m, pts, th, y) {
 const THREE = T3(), ge = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1]))), { depth: th, bevelEnabled: false }); ge.rotateX(-Math.PI / 2);
 const u = ge.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) / 14, u.getX(i) / 40);
 return mesh(par, ge, m, 0, y - th / 2, 0);
}
function rod(par, m, r, len, x, y, z, ax = 'y') {
 const THREE = T3(), o = mesh(par, new THREE.CylinderGeometry(r, r, len, 18), m, x, y, z, look === 'line' ? new THREE.BoxGeometry(r * 1.5, len, r * 1.5) : null);
 if (ax === 'x') o.rotation.z = Math.PI / 2; if (ax === 'z') o.rotation.x = Math.PI / 2; return o;
}

/* ---------- facts ---------- */
/* What we know about the shelves. sure = the maker says so; otherwise the drawing is only typical and the page says that. */
function shelves(p, line) {
 const s = p.slug, k = p.sku, h = p.h, cnc = line === 'cnc' || line === 'glen', am = line === 'amer', n = c => c + (c === 1 ? ' shelf' : ' shelves');
 const none = t => ({ n: 0, none: t || 'No shelf.', sure: 1 }), move = (c, t) => ({ n: c, moves: [t || n(c)], sure: 1 }), guess = (c, t) => ({ n: c, sure: 0, guess: t });
 if (/medicine/.test(s)) return guess(2);
 if (/drawer-base|vanity-drawer|desk-drawer/.test(s) && !/2-drawer-2-door|drawer-4-door/.test(s) && !/VSD60/.test(k)) return none('No shelves. It\'s all drawers.');
 if (/waste|trash/.test(s)) return none('No shelf. The pull-out takes its place.');
 if (/spice/.test(s)) return none('No loose shelves. The racks pull out with the front.');
 if (/pantry-pullout/.test(s)) return { n: 0, moves: ['1 shelf on the pull-out'], fixed: ['1 shelf at the bottom of the pull-out'], sure: 1 };
 if (/sink|removable|vanity/.test(s)) return /^VB1/.test(k) ? move(1) : none('No shelf, to leave room for plumbing.');
 if (p.pos) return none(`No shelves. ${p.pos === 1 ? 'A pull-out takes' : 'Pull-outs take'} their place.`);
 if (/easy-reach/.test(s)) return guess(1);
 if (/susan|carousel/.test(s)) return { n: 0, turns: ['2 round shelves with a pie cut'], sure: 1 };
 if (/microwave-wall/.test(s)) return cnc ? { n: 0, loose: ['1 microwave shelf. It ships loose, for you to set in place'], sure: 1 } : guess(0);
 if (/microwave-base/.test(s)) return { n: 0, fixed: ['The microwave sits on a built-in shelf above the drawer'], sure: 1 };
 if (/open-wall/.test(s)) return guess(2);
 if (/utility/.test(s)) { const c = h >= 96 ? 3 : 2; return { n: c, low: 3, moves: [n(c) + ' above', 'Shelves below. The drawing shows 3, and yours may have a different number'], fixed: ['1 shelf between the upper and lower doors'], sure: 1 }; }
 if (/oven/.test(s)) { if (!cnc) return guess(1); const c = h >= 96 ? 2 : 1; return { n: c, moves: [n(c) + ' at the top'], fixed: ['The floor under the oven and the one above it'], sure: 1 }; }
 if (/pantry/.test(s)) return am ? { n: 3, low: 1, sure: 0 } : { n: 3, low: 1, moves: ['Adjustable shelves are included. The number can vary from the drawing'], sure: 1 };
 if (/end-shelf/.test(s)) return guess(h >= 42 ? 3 : 2);
 if (/angle-base-end/.test(s)) return guess(2);
 if (/base-end/.test(s)) return guess(1);
 if (/wall-end/.test(s)) return h >= 42 ? move(3) : guess(2);
 if (/^s3-/.test(s)) { if (/wall/.test(s)) { const c = /lift/.test(s) ? (/double/.test(s) ? 1 : 0) : /short|24-deep/.test(s) ? 0 : h >= 36 ? 2 : 1; return c ? move(c) : none(); } return /blind/.test(s) ? guess(1) : move(1); }
 if (/wall/.test(s)) { const c = h <= 18 || (/24-deep/.test(s) && h < 24) ? 0 : h < 30 ? 1 : h >= 42 ? 3 : 2; return am ? guess(c) : c ? move(c) : none(); }
 if (/blind/.test(s)) return guess(1);
 return am ? guess(1) : move(1, '1 shelf, 10" deep');
}
const canDraw = p => !!p && !!p.slug && p.kind === 'cabinet';
/* Pictures are filed by line, then catalog id. '5' = the 5-piece drawer front. */
const still = (id, line, five, inside) => `${line}${five && line === 'cnc' ? '5' : ''}/${id}${inside ? '-in' : ''}.webp`;
const facts = (p, slug) => ({ id: p.id, slug, sku: p.mfg_sku, kind: p.kind, w: +p.width || 0, h: +p.height || 0, d: +p.depth || 0, doors: p.doors || 0, drawers: p.drawers || 0, pos: p.pullout_shelves || 0, desc: p.description || '' });

/* ---------- the builder ---------- */
/* Gives back the model, the parts that move, the size lines, and what to open for the inside view. */
function make(p, line, five) {
 const THREE = T3(); materials(); seed = 4242;
 const L = LINES[line], s = p.slug, k = p.sku, m = M.white, IN = M[L.inside], WOOD = L.box === 'wood' ? M.maple : m, g = new THREE.Group(), mv = [], dims = [], tags = [], show = [];
 const wall = /wall|medicine/.test(s), tall = /utility|oven|s3a?-(tall-)?pantry(?!-pull)/.test(s), float = /floating/.test(s), desk = /desk/.test(s), sh = shelves(p, line);
 // The two S|3 items whose listed size isn't the box they come as: see the catalog notes.
 let W = p.w, H = /sink-vanity-drawers/.test(s) && !float ? 34.5 : p.h, D = p.d || (/medicine/.test(s) ? 5 : 24); if (/sink-drawer-base/.test(s)) D = 24;
 // CNC lists a blind base by the wall it fills. The box itself is smaller (spec book page 84).
 if (/^blind-base/.test(s)) W = { 36: 27, 39: 33, 42: 39 }[p.w] || p.w;
 const legs = !L.framed && !wall && !float, T = wall || float || desk ? 0 : 4.5, st = L.framed ? 1.5 : .75, F = D / 2, e = L.e, G = L.gap, X = W / 2 - e, TOP = H - e, BOT = T + e + (L.framed && !wall && /full-height/.test(s) && line === 'cnc' ? .6 : 0);
 const grp = (par, id, x = 0, y = 0, z = 0) => { const n = new THREE.Group(); n.userData.id = id; n.position.set(x, y, z); par.add(n); return n; };
 const slabTop = L.five || five;

 /* a panel in this line's door style */
 function face(par, w, h, x, y, z, o = {}) {
  if (o.mirror) { board(par, m, w, h, .5, x, y, z - .1, .04); board(par, M.mirror, w - 1.4, h - 1.4, .3, x, y, z + .05, .1); return; }
  if (o.glass) { const f = L.s || 2; for (const q of [-1, 1]) { board(par, m, f, h, .75, x + q * (w / 2 - f / 2), y, z); board(par, m, w - 2 * f, f, .75, x, y + q * (h / 2 - f / 2), z, .03); } if (look !== 'line') mesh(par, new THREE.BoxGeometry(w - 2 * f, h - 2 * f, .16), M.glass, x, y, z); return; }
  const slab = o.slab || !L.s, f = Math.min(L.s, w * .3), r = h < 9 ? Math.min(L.s, 1.65) : Math.min(L.s, h * .3);
  if (slab) { board(par, m, w, h, .75, x, y, z, .06); return; }
  for (const q of [-1, 1]) { board(par, m, f, h, .75, x + q * (w / 2 - f / 2), y, z); board(par, m, w - 2 * f, r, .75, x, y + q * (h / 2 - r / 2), z, .03); }
  board(par, m, w - 2 * f, h - 2 * r, .3, x, y, z - .15, 0); crease(par, w - 2 * f, h - 2 * r, x, y, z + .012);
 }
 /* c = where the part sits: parent, front plane, depth behind it */
 const C0 = { g, F, D };
 function hinges(n, s_, y0, h, c) { const q = c || (h >= 34 ? 3 : 2); for (let i = 0; i < q; i++) { const y = y0 + 3 + (h - 6) * i / (q - 1); board(n, M.steel, 1.9, 1.5, .35, -s_ * 1.3, y, -.12, .08); board(n, M.chrome, 1.1, .7, .7, -s_ * .75, y, -.45, .08); } }
 /* s_: -1 hinged on the left, 1 on the right */
 function door(id, x0, x1, y0, y1, s_, o = {}) {
  const c = o.c || C0, w = x1 - x0, h = y1 - y0, n = grp(c.g, id, s_ < 0 ? x0 : x1, 0, c.F + .02); face(n, w, h, -s_ * w / 2, (y0 + y1) / 2, .38, o);
  if (o.lip && look !== 'line') { const q = new THREE.Mesh(new THREE.PlaneGeometry(.3, h), new THREE.MeshBasicMaterial({ color: '#2c1a10', transparent: true, opacity: .7 })); q.position.set(-s_ * (w + .12), (y0 + y1) / 2, .3); n.add(q); }
  hinges(n, s_, y0, h); mv.push({ id, door: 1, put: t => n.rotation.y = s_ * t * (o.max || 1.85) }); if (!o.shut) show.push(id);
 }
 const pair = (id, x0, x1, y0, y1, o = {}) => { const c = (x0 + x1) / 2, q = L.framed ? .12 : .06; door(id + 'l', x0, c - q, y0, y1, -1, { ...o, lip: 1 }); door(id + 'r', c + q, x1, y0, y1, 1, o); };
 /* how a one-door cabinet is hung: L in the item number means hinged left */
 const side = /(\d|D)L(-|$)/.test(k) || /, L$/.test(p.desc) ? -1 : 1;
 const doors = (n, x0, x1, y0, y1, o) => n > 1 ? pair('d', x0, x1, y0, y1, o) : door('d', x0, x1, y0, y1, side, o);
 function drawer(id, x0, x1, y0, y1, o = {}) {
  const c = o.c || C0, w = x1 - x0, h = y1 - y0, x = (x0 + x1) / 2, y = (y0 + y1) / 2, n = o.fixed ? c.g : grp(c.g, id);
  face(n, w, h, x, y, c.F + .4, { slab: L.s && (o.slab || (!slabTop && (h < 8 || o.fixed))) }); if (o.fixed) return;
  const wood = L.box === 'wood', bh = h < 9 ? 3.6 : Math.min(h - 2.4, 8.2), bw = w - (wood ? 3 : 2.4), bd = Math.min(c.D - (c.D < 23 ? 1.8 : 3), o.deep || 99), by = y0 + .9 + bh / 2, ex = wood ? c.F - .75 : c.F, th = wood ? .625 : .5, B = wood ? M.maple : m;
  for (const q of [-1, 1]) { board(n, B, th, bh, bd, x + q * (bw / 2 - th / 2), by, ex - bd / 2, .03); if (wood && look !== 'line') { const f = Math.max(3, Math.round(bh / 1.1)); for (let i = 0; i < f; i++) board(n, M.end, .05, bh / f * .5, .62, x + q * (bw / 2), by - bh / 2 + bh / f * (i + .5), ex - .36, .004); } }
  board(n, B, bw - 2 * th, bh, th, x, by, ex - bd + th / 2, .03); if (wood) board(n, B, bw - 2 * th, bh, th, x, by, ex - th / 2, .03); board(n, B, bw - 1, .375, bd - 1, x, by - bh / 2 + .45, ex - bd / 2, 0);
  for (const q of [-1, 1]) board(n, M.steel, .7, .35, bd - 2, x + q * (bw / 2 - 1), by - bh / 2 - .2, ex - bd / 2, .02);
  mv.push({ id, put: t => n.position.z = t * bd * .72 }); if (o.show) show.push(id);
 }
 const rail = (y, x0 = -W / 2 + st, x1 = W / 2 - st, h = 1.5) => L.framed && board(g, m, x1 - x0, h, .75, (x0 + x1) / 2, y, F - .375, .02);
 const mull = (x, y0, y1, w = L.framed ? 1.5 : .75, d = .75) => board(g, L.framed ? m : IN, w, y1 - y0, L.framed ? d : D - 1, x, (y0 + y1) / 2, L.framed ? F - d / 2 : -.4, .02);
 const divider = (x, y0, y1) => board(g, IN, .5, y1 - y0, D - 1.4, x, (y0 + y1) / 2, -.4, 0);
 const tone = (kind, M0) => marks && look !== 'line' ? M[kind === 'fixed' ? 'fixed' : 'moves'] : M0;
 function shelf(y, o = {}) { const kind = o.kind || 'moves', x0 = o.x0 ?? -W / 2 + .55, x1 = o.x1 ?? W / 2 - .55, d = Math.min(o.d || 99, D - 1.8); const known = kind !== 'fixed' || sh.fixed; if (known) tags.push([[(x0 + x1) / 2, y, -F + .55 + d], kind]); return board(g, known ? tone(kind, IN) : IN, x1 - x0, .75, d, (x0 + x1) / 2, y, -F + .55 + d / 2, .02); }
 const between = (n, y0, y1, o) => { for (let i = 1; i <= n; i++) shelf(y0 + (y1 - y0) * i / (n + 1), o); };
 function carcass(o = {}) {
  const t = L.framed ? .5 : .75, back = F - (L.framed ? .75 : 0), dp = L.framed ? D - .75 : D, zc = (back - F) / 2, h = H - T;
  for (const q of [-1, 1]) { board(g, m, t, h, dp, q * (W / 2 - t / 2), T + h / 2, zc, .02); board(g, IN, .06, h - .1, dp - .6, q * (W / 2 - t - .03), T + h / 2, zc, 0); if (T && L.framed) board(g, m, t, T, D - 3, q * (W / 2 - t / 2), T / 2, -1.5, .0005); }
  board(g, IN, W - 2 * t, t, dp - .5, 0, T + (L.framed ? 1.25 : .375), zc, .02); board(g, IN, W - 2 * t, h - .2, .5, 0, T + h / 2, -F + .3, 0); if (look !== 'line') board(g, m, W - .1, h - .1, .1, 0, T + h / 2, -F, 0);
  if (!o.open) hollow(g, W - 2 * t, h - 1.2, 0, T + h / 2, -F + .57); for (const q of [-1, 1]) { const f = hollow(g, D - 1.4, h - 1.5, q * (W / 2 - t - .08), T + h / 2, zc, .32); if (f) f.rotation.y = -q * Math.PI / 2; }
  if (wall || tall || o.top) board(g, m, W - .04, t, dp, 0, H - t / 2, zc, .02); else for (const z of [-F + 2.2, back - 2]) board(g, WOOD, W - 2 * t, .6, 3.5, 0, H - .35, z);
  if (T && L.framed) board(g, m, W - .02, T - .02, .5, 0, T / 2, F - 3.25, .02);
  if (legs) feet([[-W / 2 + 2.5, F - 3], [W / 2 - 2.5, F - 3], [-W / 2 + 2.5, -F + 2.5], [W / 2 - 2.5, -F + 2.5]]);
  if (L.framed) { for (const q of [-1, 1]) board(g, m, 1.5, h, .75, q * (W / 2 - .75), T + h / 2, F - .375); rail(H - .75); if (!o.open) rail(T + .75); }
 }
 function feet(at) { for (const [x, z] of at) { rod(g, M.dark, .65, T - .5, x, T / 2 + .3, z); rod(g, M.dark, 1.35, .55, x, .3, z); } }
 const size = (a, b, t, at = .5) => dims.push([a, b, t, at]), fr = n => { const w = Math.floor(n), q = Math.round((n - w) * 8), z = { 1: '1/8', 2: '1/4', 3: '3/8', 4: '1/2', 5: '5/8', 6: '3/4', 7: '7/8' }[q]; return (w || !z ? w : '') + (z ? (w ? '-' : '') + z : '') + '"'; };
 /* pull-out shelves, waiting for the doors in front of them */
 function pulls(n, x0, x1, waits, y1) { const top = y1 - T - 3; for (let i = 0; i < n; i++) { const id = 'p' + mv.length, q = grp(g, id), w = x1 - x0 - 3.4, x = (x0 + x1) / 2, y = T + 1.7 + top * i / Math.max(2, n), d = Math.min(20, D - 3), z = F - .9;
  for (const a of [-1, 1]) { board(q, WOOD, .6, 3.4, d - 3, x + a * (w / 2 - .3), y + 1.9, z - d / 2 - 1.5, .06); board(q, WOOD, .6, 1.8, 3.2, x + a * (w / 2 - .3), y + 1.1, z - 1.6, .06); board(q, M.steel, .5, .35, d - 1, x + a * (w / 2 + .35), y + .5, z - d / 2, .02); }
  board(q, WOOD, w - 1.2, 1.8, .6, x, y + 1.1, z - .32, .04); board(q, WOOD, w - 1.2, 3.4, .6, x, y + 1.9, z - d + .3); board(q, WOOD, w - 1.2, .4, d - 1, x, y + .5, z - d / 2); mv.push({ id, waits, put: t => q.position.z = t * 12 }); if (!i) show.push(id); } }

 /* ---- cabinets that aren't a plain box, drawn from their floor outline ---- */
 /* pts: outline seen from above, corner at 0,0. faces: { edge number: what goes on it }. turn: which way it faces. */
 function outline(pts, faces, turn, o = {}) {
  const c = Math.cos(turn), n = Math.sin(turn), R = pts.map(([x, z]) => [x * c - z * n, x * n + z * c]), xs = R.map(q => q[0]), zs = R.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2; R.forEach(q => { q[0] -= cx; q[1] -= cz; });
  const N = R.length, edge = i => { const a = R[i], b = R[(i + 1) % N], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return { a, b, l, u: [dx / l, dz / l], o: [dz / l, -dx / l] }; };
  const area = R.reduce((t, a, i) => { const b = R[(i + 1) % N]; return t + a[0] * b[1] - b[0] * a[1]; }, 0), sgn = area > 0 ? 1 : -1;
  const E = R.map((_, i) => { const q = edge(i); q.o = [q.o[0] * sgn, q.o[1] * sgn]; return q; });
  const inset = f => R.map((r, i) => { const A = E[(i + N - 1) % N], B = E[i], da = f((i + N - 1) % N), db = f(i), det = A.o[0] * B.o[1] - A.o[1] * B.o[0], ca = A.o[0] * r[0] + A.o[1] * r[1] - da, cb = B.o[0] * r[0] + B.o[1] * r[1] - db; return Math.abs(det) < .01 ? [r[0] - A.o[0] * da, r[1] - A.o[1] * da] : [(ca * B.o[1] - cb * A.o[1]) / det, (A.o[0] * cb - B.o[0] * ca) / det]; });
  const h = H - T, t = L.framed ? .5 : .75;
  E.forEach((q, i) => { const mid = d => [(q.a[0] + q.b[0]) / 2 - q.o[0] * d, (q.a[1] + q.b[1]) / 2 - q.o[1] * d], ry = Math.atan2(q.o[0], q.o[1]);
   if (faces[i]) { const f = grp(g, 'f' + i, ...[mid(0)[0], 0, mid(0)[1]]); f.rotation.y = ry; const w = q.l;
    if (L.framed) { const a = faces[i].stile || [1.5, 1.5]; if (a[0]) board(f, m, a[0], h, .75, -w / 2 + a[0] / 2, T + h / 2, -.375); if (a[1]) board(f, m, a[1], h, .75, w / 2 - a[1] / 2, T + h / 2, -.375); for (const y of [H - .75, T + .75]) board(f, m, w - a[0] - a[1], 1.5, .75, (a[0] - a[1]) / 2, y, -.375, .02); }
    faces[i].put && faces[i].put({ g: f, F: 0, D: faces[i].deep || 20 }, w); }
   else if (!(o.skip || []).includes(i)) { const out = board(g, m, q.l - .02, h, t, mid(t / 2)[0], T + h / 2, mid(t / 2)[1], .01); out.rotation.y = ry; const inn = board(g, IN, q.l - 1.2, h - .1, .06, mid(t + .03)[0], T + h / 2, mid(t + .03)[1], 0); if (inn) inn.rotation.y = ry; const f = hollow(g, q.l - 1.2, h - 1, mid(t + .08)[0], T + h / 2, mid(t + .08)[1], .34); if (f) f.rotation.y = ry + Math.PI; } });
  if (!o.bare) {
   const body = inset(i => faces[i] ? (L.framed ? .8 : .02) : t); plate(g, IN, body, t, T + (L.framed ? 1.25 : .375)); if (wall) plate(g, m, inset(() => .02), t, H - t / 2);
   const sp = inset(i => faces[i] ? 1.4 : .6), ns = o.n ?? sh.n; for (let i = 1; i <= ns; i++) { const y = T + 1.5 + (h - 2) * i / (ns + 1); plate(g, tone('moves', IN), sp, .75, y); const f = E[+Object.keys(faces)[0]]; tags.push([[(f.a[0] + f.b[0]) / 2, y, (f.a[1] + f.b[1]) / 2], 'moves']); }
   if (T && L.framed) { const k0 = inset(i => faces[i] ? 3 : .02), n0 = grp(g); plate(n0, m, k0, T - .02, T / 2); }
   if (legs) feet(inset(() => 2.6));
  }
  return { R, E, inset, cx, cz, map: (x, z) => [x * c - z * n - cx, x * n + z * c - cz], box: [Math.max(...xs) - Math.min(...xs), H, Math.max(...zs) - Math.min(...zs)] };
 }
 const done = (box, floor = !!T) => ({ g, mv, dims, tags, box, floor, show, shelves: sh, round: box !== plain }), plain = [W, H, D];
 const upright = (B, x) => size([x, 0, B[2] / 2 - 3], [x, H, B[2] / 2 - 3], fr(H), .35);
 const hung = (w, s_) => c => { door('d', -w / 2 + e, w / 2 - e, BOT, TOP, s_, { c, glass: /glass/.test(s) }); };

 if (/square-corner|easy-reach|susan|carousel/.test(s)) { // L-shaped corner, two doors that fold out together
  const A = p.w, cut = /CAR33/.test(k) ? 9 : 12, q = A - cut, round = /susan|carousel/.test(s), O = outline([[0, 0], [A, 0], [A, q], [q, q], [q, A], [0, A]], { 2: { stile: [0, 1.5] }, 3: { stile: [1.5, 0] } }, Math.PI / 4, { n: round ? 0 : sh.n });
  // both doors hang on the right side and swing as one
  const P = O.map(A, q), I = O.map(q, q), n = grp(g, 'd', P[0], 0, P[1]), one = grp(n, 'd'); one.rotation.y = -Math.PI / 4; const w = Math.hypot(P[0] - I[0], P[1] - I[1]);
  const two = grp(n, 'd', I[0] - P[0], 0, I[1] - P[1]); two.rotation.y = Math.PI / 4;
  face(one, w - e - .9, TOP - BOT, -(w - .9 + e) / 2, (TOP + BOT) / 2, .4); face(two, w - e - .9, TOP - BOT, -(w - e) / 2 - .4, (TOP + BOT) / 2, .4);
  // the second door sits along the other side of the notch
   mv.push({ id: 'd', door: 1, put: t => n.rotation.y = t * 1.75 }); show.push('d');
  if (round) for (const y of [T + 3, T + (H - T) * .52]) { const cc = A * .47, r = cc - 1.6, pts = [], id = 'r' + y, a0 = Math.asin(Math.min(.9, (q - 1.6 - cc) / r)); for (let i = 0; i <= 44; i++) { const a = Math.PI / 2 - a0 + (Math.PI * 1.5 + 2 * a0) * i / 44; pts.push(O.map(cc + r * Math.cos(a), cc + r * Math.sin(a))); } pts.push(O.map(q - 1.6, q - 1.6)); plate(g, tone('moves', L.framed ? M.maple : IN), pts, .7, y); tags.push([[I[0], y, I[1]], 'turns']); const cn = O.map(cc, cc); if (y < T + 4) rod(g, M.chrome, .6, H - T - 3, cn[0], T + (H - T) / 2, cn[1]); }
  const Y = H + 2.6, a = O.map(0, 0), b = O.map(A, 0), l = O.map(0, A); size([a[0], Y, a[1]], [b[0], Y, b[1]], fr(A)); size([a[0], Y, a[1]], [l[0], Y, l[1]], fr(A)); upright(O.box, O.box[0] / 2 + 3); return done(O.box);
 }
 if (/diagonal-corner/.test(s)) { // one door across the corner
  const front = /sink-front/.test(s), sink = /sink/.test(s), A = p.w, q = wall ? 12 : 24, put = (c, w) => { let y = TOP; if (sink) { drawer('', -w / 2 + e, w / 2 - e, TOP - L.top, TOP, { fixed: 1, c }); y = TOP - L.top - G; board(c.g, m, w - 3, L.top + 1, .75, 0, TOP - L.top / 2, -.375, .02); } door('d', -w / 2 + e, w / 2 - e, BOT, y, side, { c, glass: /glass/.test(s) }); };
  const O = outline([[0, 0], [A, 0], [A, q], [q, A], [0, A]], { 2: { put } }, Math.PI / 4, { n: sh.n, skip: front ? [0, 1, 3, 4] : [], bare: front });
  if (front) { const f = O.map((A + q) / 2, (A + q) / 2), w = (A - q) * Math.SQRT2; g.position.z = -f[1]; board(g, m, w, T, .5, 0, T / 2, f[1] - 3.25); O.box = [w, H, 4]; size([-w / 2, H + 2.6, f[1]], [w / 2, H + 2.6, f[1]], '17"'); return done(O.box); }
  const Y = H + 2.6, a = O.map(0, 0), b = O.map(A, 0), l = O.map(0, A); size([a[0], Y, a[1]], [b[0], Y, b[1]], fr(A)); size([a[0], Y, a[1]], [l[0], Y, l[1]], fr(A)); const f = O.map(A, q), z = O.map(q, A); size([z[0], Y, z[1]], [f[0], Y, f[1]], '17"'); upright(O.box, O.box[0] / 2 + 3); return done(O.box);
 }
 if (/angle-base-end/.test(s)) { const O = outline([[0, 0], [12, 0], [12, 12], [0, 24]], { 2: { put: hung(16.97, 1) } }, Math.PI / 5, { n: sh.n }); const Y = H + 2.6, a = O.map(0, 24), b = O.map(12, 12); size([a[0], Y, a[1]], [b[0], Y, b[1]], '17"'); upright(O.box, O.box[0] / 2 + 3); return done(O.box); }
 if (/base-end/.test(s)) { const q = 16.24, O = outline([[0, 0], [24, 0], [q, q], [0, 24]], { 1: { put: c => door('dr', -9 + e, 9 - e, BOT, TOP, 1, { c, max: 1.4 }) }, 2: { put: c => door('dl', -9 + e, 9 - e, BOT, TOP, -1, { c, max: 1.4 }) } }, Math.PI / 4, { n: sh.n }), Y = H + 2.6, a = O.map(0, 0), b = O.map(24, 0), l = O.map(0, 24); size([a[0], Y, a[1]], [b[0], Y, b[1]], '24"'); size([a[0], Y, a[1]], [l[0], Y, l[1]], '24"'); upright(O.box, O.box[0] / 2 + 3); return done(O.box); }
 if (/wall-end-cab/.test(s)) { const O = outline([[0, 0], [12, 0], [0, 12]], { 1: { put: hung(16.97, 1) } }, Math.PI / 4, { n: sh.n }), Y = H + 2.6, a = O.map(0, 0), b = O.map(12, 0), l = O.map(0, 12); size([a[0], Y, a[1]], [b[0], Y, b[1]], '12"'); size([a[0], Y, a[1]], [l[0], Y, l[1]], '12"'); upright(O.box, O.box[0] / 2 + 3); return done(O.box); }
 if (/wall-end-shelf/.test(s)) { // open shelves with a rounded front corner
  const r = Math.min(W, D) - 1.5, pts = [[W / 2, -F], [-W / 2, -F]]; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pts.push([-W / 2 + r - r * Math.cos(a), F - r + r * Math.sin(a)]); } pts.push([W / 2, F]);
  board(g, m, .75, H, D, W / 2 - .375, H / 2, 0); board(g, m, W, H, .5, 0, H / 2, -F + .25); for (let i = 0; i <= sh.n + 1; i++) plate(g, i && i <= sh.n ? tone('moves', m) : m, pts, .75, .4 + (H - .8) * i / (sh.n + 1));
 }
 else if (desk) { for (const q of [-1, 1]) board(g, m, 3.75, H, .75, q * (W / 2 - 1.9), H / 2, F - .375); for (const q of [-1, 1]) board(g, M.maple, .5, H - .1, D - .8, q * (W / 2 - .25), H / 2, -.4); board(g, M.maple, W, H, .5, 0, H / 2, -F + .25); board(g, m, W, .4, .75, 0, .2, F - .375); drawer('t0', -11.25, 11.25, .15, H - .1, { slab: 1, show: 1 }); }
 else if (/medicine/.test(s)) { carcass(); between(2, 1, H - 1); if (p.doors > 1) pair('d', -X, X, BOT, TOP, { mirror: 1 }); else door('d', -X, X, BOT, TOP, 1, { mirror: 1 }); }
 else if (/open-wall/.test(s)) { carcass(); const y = 15; for (const q of [-1, 1]) { mull(q * 15, 1.5, H - 1.5); divider(q * 15, 1, H - .6); for (const i of [1, 2]) shelf(1.5 + (H - 2) * i / 3, { x0: q < 0 ? -W / 2 + .55 : 15.3, x1: q < 0 ? -15.3 : W / 2 - .55 }); } shelf(y, { x0: -14.7, x1: 14.7, kind: 'fixed' }); rail(y, -14.25, 14.25); door('dl', -X, -15.3, BOT, TOP, -1); door('dr', 15.3, X, BOT, TOP, 1); pair('m', -14.7, 14.7, y + .5, TOP); size([-13.5, -2, F], [13.5, -2, F], '27" opening'); }
 else if (/microwave-wall/.test(s)) {
  const cnc = !/^s3a/.test(s), up = H > 18.5, op = cnc ? (up ? 15 : 14.25) : 16.5, y = up ? 1.5 + op + .75 : H; carcass({ top: 1, open: 1 }); if (up) { rail(y); shelf(y, { kind: 'fixed', d: D - 1.1 }); pair('d', -X, X, y + .4, TOP); } hollow(g, W - 1, op, 0, 1.5 + op / 2, -F + .58, .5); rail(.75);
  if (cnc) { const q = W / 2 - 1.55, z = -F + .6 + Math.max(15.25, D - .6), pts = [[-q, -F + .6], [-q, z - 1.6]]; for (let i = 0; i <= 6; i++) pts.push([-q + 1.6 - 1.6 * Math.cos(i * Math.PI / 12), z - 1.6 + 1.6 * Math.sin(i * Math.PI / 12)]); for (let i = 0; i <= 6; i++) pts.push([q - 1.6 + 1.6 * Math.sin(i * Math.PI / 12), z - 1.6 + 1.6 * Math.cos(i * Math.PI / 12)]); pts.push([q, -F + .6]); plate(g, tone('loose', m), pts, .75, 1.95); tags.push([[0, 1.95, z], 'loose']); size([-13.5, -2, F], [13.5, -2, F], '27" opening'); }
 }
 else if (/microwave-base/.test(s)) { carcass({ open: 1 }); const y = BOT + 10.875; drawer('t0', -X, X, BOT, y, { show: 1 }); rail(y + .75); shelf(y + 1, { kind: 'fixed', d: D - 1.1 }); hollow(g, W - 1, H - y - 2, 0, (H + y) / 2 + .4, -F + .58, .55); size([-W / 2 + 1.5, y - 13, F + 1], [W / 2 - 1.5, y - 13, F + 1], fr(W - 3) + ' × 16" opening'); }
 else if (/blind/.test(s)) {
  const base = !wall, eu = !L.framed;
  if (eu) { // frameless: open blind side, then the door, hinged on the blind side
   const x = wall ? 0 : W / 2 - 18; carcass({ top: wall }); board(g, m, 3, H - T, .75, x - 1.5, T + (H - T) / 2, F - .375); between(sh.n, T + 1, H - 1); door('d', x + .06, X, BOT, TOP, -1, { max: 1.5 });
  } else {
   const o = base ? (W - (W >= 48 ? 9 : 12) - 3) / 2 : { 27: 9, 30: 12, 36: 18, 39: 21, 42: 24, 45: 27 }[W] || W - 18, x1 = W / 2 - 1.5, x0 = x1 - o, b1 = base ? -W / 2 + 1.5 + o : -W / 2 + 10.5, half = L.framed ? 1.5 - e - (e < .5 ? .2 : 0) : 0, a = x0 - half; carcass();
   mull((b1 + x0) / 2, T + 1.5, H - 1.5, x0 - b1); between(sh.n, T + 1.4, base ? H - 7 : H - .5, base ? { d: 10 } : {});
   let y = TOP; if (base && p.drawers) { y = TOP - L.top; drawer('t0', a, X, y, TOP, { show: 1 }); rail(y - G / 2, x0, x1); rail(y - G / 2, -W / 2 + 1.5, b1); y -= G; } if (!base && o > 20) pair('d', a, X, BOT, y); else door('d', a, X, BOT, y, 1);
  }
 }
 else if (/waste|trash/.test(s)) {
  carcass(); let y = TOP; if (/waste-basket-cabinet$/.test(s)) { y = TOP - L.top; drawer('t0', -X, X, y, TOP); rail(y - G / 2); y -= G; }
  const n = grp(g, 'w'), w = W - 4.6, two = /18|24/.test(k), bh = Math.min(17, y - T - 6), d = D - 4; face(n, 2 * X, y - BOT, 0, (y + BOT) / 2, F + .4); for (const q of [-1, 1]) { board(n, WOOD, .6, 7, d, q * (w / 2), T + 6, F - .8 - d / 2); board(n, M.steel, .5, .4, d, q * (w / 2 + .5), T + 2.4, F - .8 - d / 2, .02); } board(n, WOOD, w, .6, d, 0, T + 3, F - .8 - d / 2); board(n, WOOD, w, 7, .6, 0, T + 6, F - 1.1);
  for (let i = 0; i < (two ? 2 : 1); i++) { const bd = two ? d / 2 - .8 : Math.min(13, d - 2), z = F - 2 - bd / 2 - i * (bd + .5), y1 = T + 3.6 + bh; board(n, M.bin, w - 1.6, bh, bd, 0, T + 3.6 + bh / 2, z, .7); board(n, M.bin, w - .9, .8, bd + .2, 0, y1 - .5, z, .2); if (look !== 'line') board(n, M.dark, w - 2.6, .1, bd - 1.2, 0, y1 - .04, z, .02); } mv.push({ id: 'w', put: t => n.position.z = t * 15 }); show.push('w');
 }
 else if (/spice|pantry-pullout/.test(s)) {
  carcass(); const n = grp(g, 'w'), w = W - 2.8, d = D - 4, rows = /pantry/.test(s) ? 2 : 4; face(n, 2 * X, TOP - BOT, 0, (TOP + BOT) / 2, F + .4); board(n, WOOD, w, H - T - 5, .6, 0, (H + T) / 2, F - 1.1); board(n, WOOD, w, H - T - 5, .6, 0, (H + T) / 2, F - d - .5);
  for (let i = 0; i < rows; i++) { const y = T + 2.6 + (H - T - 6) * i / rows; board(n, tone(i ? 'moves' : 'fixed', WOOD), w, .5, d - .6, 0, y, F - .8 - d / 2); for (const q of [-1, 1]) for (const r of [1.6, 3]) rod(n, M.chrome, .14, d - 1, q * (w / 2 - .1), y + r, F - .8 - d / 2, 'z'); } mv.push({ id: 'w', put: t => n.position.z = t * 15 }); show.push('w');
 }
 else if (/lift/.test(s)) {
  carcass(); const up = (n0, y0, y1, id) => { const n = grp(g, id, 0, y1, F + .02); face(n, 2 * X, y1 - y0, 0, (y0 - y1) / 2, .38); return n; };
  if (/double/.test(s)) { const y = H / 2; between(1, .8, H - .8); const a = up(0, y + .06, TOP, 'l'), b = grp(a, 'l', 0, -(TOP - y), 0); face(b, 2 * X, y - .06 - BOT, 0, -(y - BOT) / 2, .38); mv.push({ id: 'l', put: t => { a.rotation.x = -t * 1.5; b.rotation.x = t * 1.5; } }); }
  else { const a = up(0, BOT, TOP, 'l'); mv.push({ id: 'l', put: t => a.rotation.x = -t * 1.35 }); } show.push('l');
 }
 else if (/utility|pantry/.test(s)) {
  carcass(); const n = W >= 24 ? 2 : 1, eu = !!/pantry/.test(s), y = eu ? 34.5 : BOT + 49; shelf(y + .2, { kind: 'fixed', d: D - 1.1 }); rail(y + .25); between(sh.n, y, H); between(sh.low, T + 1, y, { d: D - 1.8 });
  if (n > 1) { pair('u', -X, X, y + G / 2 + .2, TOP); pair('d', -X, X, BOT, y - G / 2 + .2); } else { door('u', -X, X, y + G / 2 + .2, TOP, side); door('d', -X, X, BOT, y - G / 2 + .2, side); }
  if (!eu) size([W / 2 + 10, BOT, F], [W / 2 + 10, y, F], '49"');
 }
 else if (/oven/.test(s)) {
  carcass({ open: 1 }); rail(T + .75); const cnc = !/^s3/.test(s), dbl = /double-oven/.test(s), dr = cnc ? (dbl ? [6.5] : [11.375, 11.375, 6.5]) : L.framed ? [] : [14.875, 14.875]; let y = BOT;
  dr.forEach((h, i) => { drawer('t' + i, -X, X, y, y + h, { show: i === dr.length - 1 }); y += h; if (i < dr.length - 1) { rail(y + G / 2); y += G; } });
  const a = y + (dr.length ? .85 : 1.2), b = cnc ? a + (dbl ? 54.75 : 31) : H - (L.framed ? 21 : 18); if (dr.length) rail(a - .75); shelf(a - .4, { kind: 'fixed', d: D - 1.1 }); rail(b + .75); hollow(g, W - 1, b - a, 0, (a + b) / 2, -F + .57, .6); hollow(g, W - 1, H - b - 1, 0, (b + H) / 2, -F + .57); shelf(b + .5, { kind: 'fixed', d: D - 1.1 }); pair('u', -X, X, b + .95, TOP); between(sh.n, b, H);
  if (cnc) size([W / 2 + 10, a, F], [W / 2 + 10, b, F], dbl ? '54-3/4"' : '31"');
 }
 else if (/drawer/.test(s) && !p.doors && !/combination|VSD60/.test(s + k)) { // stacks of drawers
  carcass(); const n = p.drawers || 3, eu = !L.framed, R = H - T; let hs;
  if (/sink-drawer-base/.test(s)) hs = [14.875, 14.875];
  else if (eu) hs = float ? [11.875, 11.875] : n === 2 ? [14.875, 14.875] : n === 3 ? [7.375, 7.375, 14.875] : [7.375, 7.375, 7.375, 7.375];
  else { const rest = (TOP - BOT - L.top - G * 2) / 2; hs = [L.top, rest, rest]; }
  const sum = hs.reduce((a, b) => a + b, 0) + G * (hs.length - 1), f = (TOP - BOT) / sum; let y = TOP; hs.forEach((h, i) => { const q = h * f; drawer('t' + i, -X, X, y - q, y, { show: !i, deep: /sink/.test(s) && (!i || /2 shallow/.test(p.desc)) ? 11.75 : 0 }); y -= q; if (i < hs.length - 1) rail(y - G * f / 2); y -= G * f; });
 }
 else { // everything else: a row across the top, then doors, by column
  carcass({ top: wall }); const V = /^V/.test(k), sinky = /sink|removable/.test(s) || (V && !/^V[BD]/.test(k)); let cols = null, top = [], y = TOP;
  // [width, what it is]: d1/d2 = one or two doors, w = two drawers
  const Dw = p.drawers;
  if (/SB54/.test(k)) { cols = [[12, 'd1'], [30, 'd2'], [12, 'd1']]; top = ['t', 'x', 't']; } else if (/SB60/.test(k)) { cols = [[15, 'd1'], [30, 'd2'], [15, 'd1']]; top = ['t', 'x', 't']; }
  else if (/SB42RD/.test(k)) { cols = [[30, 'd2'], [12, 'd1']]; top = ['x', 't']; } else if (/SB42LD/.test(k)) { cols = [[12, 'd1'], [30, 'd2']]; top = ['t', 'x']; }
  else if (/VB(36|42)/.test(k)) { cols = [[W - 12, 'd2'], [12, 'd1']]; top = ['x', 't']; } else if (/VB(48|54|60)/.test(k)) { cols = [[12, 'd1'], [W - 24, 'd2'], [12, 'd1']]; top = ['t', 'x', 't']; }
  else if (/VSD60/.test(k)) { cols = [[24, 'd2'], [12, 'w'], [24, 'd2']]; top = ['x', 't', 'x']; } else if (/V60DD/.test(k)) { cols = [[12, 'w'], [36, 'd2'], [12, 'w']]; top = ['t', 'x', 't']; }
  else if (/V48\d*DD/.test(k)) { cols = [[12, 'w'], [24, 'd2'], [12, 'w']]; top = 'x'; } else if (/^V\d+D/.test(k)) { const l = /DL/.test(k), r = [W - 12, p.doors > 1 ? 'd2' : 'd1']; cols = l ? [[12, 'w'], r] : [r, [12, 'w']]; top = 'x'; }
  else if (p.doors >= 4) { cols = [[W / 2, 'd2'], [W / 2, 'd2']]; top = wall || /full-height/.test(s) ? [] : /^V48/.test(k) ? 'x' : Dw ? ['t', 't'] : ['x', 'x']; }
  if (/farm/.test(s)) { y = BOT + 17; board(g, m, W - .2, TOP - y - G, .75, 0, (TOP + y + G) / 2, F + .4, .04); board(g, m, W - 3, TOP - y, .75, 0, (TOP + y) / 2, F - .375); size([W / 2 + 10, y + G, F], [W / 2 + 10, TOP, F], '12"'); }
  const lone = !cols, x = []; if (lone) cols = [[W, p.doors > 1 ? 'd2' : p.doors ? 'd1' : '']];
  { let a = -W / 2; for (const c of cols) { x.push([a, a + c[0]]); a += c[0]; } } // edges of each column
  const L0 = i => i ? x[i][0] + G / 2 : -X, R0 = i => i < cols.length - 1 ? x[i][1] - G / 2 : X;
  if (lone && !wall && L.framed && !/full-height|farm/.test(s)) top = /VSB/.test(k) ? 'vsb' : Dw >= 2 || /2-drawer-front|removable-sink|V3018|V\d+-HR/.test(s + k) || (/s3a-sink-base/.test(s) && 0) ? 'two' : Dw || /^VB/.test(k) ? ['t'] : sinky ? 'x' : [];
  if (top.length) {
   y = TOP - L.top; const ty = [y, TOP], fix = (a, b) => { drawer('', a, b, ...ty, { fixed: 1 }); board(g, m, b - a, L.top + .6, .75, (a + b) / 2, TOP - L.top / 2, F - .38, .02); };
   if (top === 'x') fix(-X, X);
   else if (top === 'vsb') { const q = X - 8.5; drawer('t0', -X, -q, ...ty, { show: 1 }); drawer('t1', q, X, ...ty); fix(-q + G, q - G); }
   else if (top === 'two') { const v = Dw >= 2, q = G / 2; if (v) { drawer('t0', -X, -q, ...ty); drawer('t1', q, X, ...ty, { show: 1 }); mull(0, y, H - 1.5); } else { fix(-X, -q); fix(q, X); } }
   else top.forEach((t, i) => t === 't' ? drawer('t' + i, L0(i), R0(i), ...ty, { show: i === top.length - 1 }) : fix(L0(i), R0(i)));
   rail(y - G / 2); y -= G;
  }
  cols.forEach(([, t], i) => { const a = L0(i), b = R0(i), one = i ? 'c' + i : 'd'; if (i) { mull(x[i][0], T + 1.4, Array.isArray(top) && top.length ? H - 1 : y); if (/w/.test(t + cols[i - 1][1])) divider(x[i][0], T + 1.4, y); }
   if (t === 'd2') pair(one, a, b, BOT, y, { glass: /glass/.test(s) }); else if (t === 'd1') door(one, a, b, BOT, y, cols.length > 1 ? (i ? 1 : -1) : side, { glass: /glass/.test(s) });
   else if (t === 'w') { const h = (y - BOT - G) / 2; drawer(one + 'a', a, b, y - h, y, {}); rail(y - h - G / 2, x[i][0] + .75, x[i][1] - .75); drawer(one + 'b', a, b, BOT, BOT + h, { show: 1 }); } });
  if (p.pos) { const four = p.doors >= 4, n = four ? p.pos / 2 : p.pos; if (four) { divider(0, T + 1.4, y); pulls(n, -W / 2, 0, ['dl', 'dr'], y); pulls(n, 0, W / 2, ['c1l', 'c1r'], y); } else pulls(n, -W / 2, W / 2, p.doors > 1 ? ['dl', 'dr'] : ['d'], y); }
  else between(sh.n, T + 1.4, y, !wall && L.framed && !V ? { d: 10 } : {});
 }
 const A = H + 2.6; size([-W / 2, A, F], [W / 2, A, F], fr(W)); size([W / 2 + 3, 0, F], [W / 2 + 3, H, F], fr(H), H > 60 ? .1 : .5); if (p.d && !/sink-drawer-base/.test(s)) size([-W / 2, A, -F], [-W / 2, A, F], fr(D));
 return done(plain);
}
function free(g) { g.traverse(o => { o.geometry && o.geometry.dispose(); if (o.material && !o.material.keep) { o.material.map && o.material.map.dispose(); o.material.dispose(); } }); }

/* ---------- the stage ---------- */
function room(canvas, shadow) {
 const THREE = T3(), R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
 const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 10, 1200); sc.add(new THREE.HemisphereLight('#ffffff', '#c6c0b8', .6));
 const key = new THREE.DirectionalLight('#fffbf5', .5); key.castShadow = true; key.shadow.mapSize.set(shadow, shadow); key.shadow.radius = 3; key.shadow.bias = -.0006; key.shadow.normalBias = .05; sc.add(key, key.target); const fill = new THREE.DirectionalLight('#eef3ff', .14); fill.position.set(60, 20, 60); sc.add(fill);
 const holder = new THREE.Group(); sc.add(holder); const floor = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.ShadowMaterial({ opacity: .17 })); floor.receiveShadow = true; sc.add(floor);
 const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.shadowBlur = 34; x.shadowColor = 'rgba(50,32,18,.6)'; x.shadowOffsetX = 400; x.fillRect(-352, 48, 160, 160); const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); sc.add(blob);
 return { R, cam, b: null, still() { if (!this.b.floor) floor.visible = false; },
  put(b) { while (holder.children.length) { const q = holder.children[0]; holder.remove(q); free(q); } holder.add(b.g); this.b = b; const [W, H, D] = b.box, r = Math.max(H, W + D) * .75 + 14, cy = H / 2, line = look === 'line';
   key.position.set(-r * .8, cy + r * 1.25, r * 1.45); key.target.position.set(0, cy, 0); Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 4.5 }); key.shadow.camera.updateProjectionMatrix();
   floor.visible = !line; blob.visible = !line && b.floor; if (b.floor) { floor.rotation.x = -Math.PI / 2; floor.material.opacity = .17; floor.position.set(0, 0, 0); } else { floor.rotation.x = 0; floor.material.opacity = .07; floor.position.set(0, 0, -D / 2 - .08); } blob.rotation.x = -Math.PI / 2; blob.scale.set(W * 1.6, D * 1.6, 1); blob.position.y = .03; },
  draw(w, h, dpr, yaw, pitch, pad, extra) { const [W, H, D] = this.b.box; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; const need = Math.max(H * 1.13 + 4 + pad * .25 + extra, ((this.b.round ? W * .97 + D * .2 : W * .88 + D * .62) + 5 + pad + extra) / cam.aspect), d = need / 2 / Math.tan(cam.fov * Math.PI / 360) + (W * .3 + D * .5), cy = H / 2 - (this.b.floor ? .6 : 0);
   cam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, cy + Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); R.render(sc, cam); } };
}
const face0 = p => /diagonal|square-corner|susan|carousel|easy-reach|end-cab/.test(p.slug) ? -.3 : -.56;
let small = null;
/* One still picture. inside = doors and drawers open. */
function picture(p, line, five, inside, px = 340) {
 materials(); small = small || room(document.createElement('canvas'), 1024); look = 'real'; marks = false; const b = make(p, line, five); small.put(b); small.still();
 if (inside) for (const q of b.mv) q.put(b.show.includes(q.id) ? 1 : 0);
 small.draw(px, px, 1, face0(p), wallish(p) ? .02 : .1, inside ? 14 : 0, 0); return small.R.domElement;
}
const wallish = p => /wall|medicine/.test(p.slug);

/* ---------- turn it, open it ---------- */
function viewer(stage, canvas, tagsEl, onOpen) {
 const THREE = T3(); materials(); const R = room(canvas, 2048), still_ = matchMedia('(prefers-reduced-motion:reduce)').matches, open = {}, now = {}; let hold = null, dirty = 1, yaw = -.56, pitch = .07, pad = 0, pts = [], cur = null, sizes = false, live = true;
 const V = { get b() { return R.b; }, get opened() { return !!R.b && R.b.mv.some(q => open[q.id]); }, get sizes() { return sizes; }, look: 'real', marks: false,
  show(p, line, five) { for (const x in open) delete open[x]; for (const x in now) delete now[x]; pad = 0; cur = [p, line, five]; this.look = 'real'; this.marks = false; sizes = false; this.reset(); this.build(); },
  build() { look = this.look; marks = this.marks; const b = make(...cur); R.put(b); look = 'real'; marks = false; for (const q of b.mv) q.put(now[q.id] || 0); pts = []; let h = '';
   if (sizes || this.look === 'line') for (const [a, c, t, at] of b.dims) { const A = new THREE.Vector3(...a), C = new THREE.Vector3(...c), d = C.clone().sub(A).normalize(), u = Math.abs(d.y) > .5 ? new THREE.Vector3(.8, 0, 0) : new THREE.Vector3(0, .8, 0), ln = (...q) => b.g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(q), M.red)); ln(A, C); for (const q of [A, C]) ln(q.clone().add(u), q.clone().sub(u)); pts.push(A.clone().lerp(C, at)); h += `<span class="dtag">${t}</span>`; }
   if (this.marks) for (const [q, t] of b.tags) { pts.push(new THREE.Vector3(...q)); h += `<span class="dtag ${t}">${{ moves: 'Moves', fixed: 'Permanent', loose: 'Loose', turns: 'Turns' }[t]}</span>`; }
   tagsEl.innerHTML = h; dirty = 1; },
  setSizes(v) { sizes = v; this.build(); }, reset() { yaw = face0(cur[0]); pitch = .07; dirty = 1; }, turn(a) { yaw += a; dirty = 1; },
  swing(id, v = !open[id]) { const q = R.b.mv.find(q => q.id === id); if (!q) return; open[id] = v; if (v && q.waits) for (const w of q.waits) open[w] = true; if (!v) for (const x of R.b.mv) if (x.waits && x.waits.includes(id)) open[x.id] = false; dirty = 1; },
  toggle(v = !this.opened) { for (const q of R.b.mv) open[q.id] = v && R.b.show.includes(q.id); dirty = 1; }, doors() { for (const q of R.b.mv) if (q.door) open[q.id] = true; dirty = 1; },
  stop() { live = false; R.b && free(R.b.g); R.R.dispose(); R.R.forceContextLoss && R.R.forceContextLoss(); } };
 const step = () => { if (!live) return; requestAnimationFrame(step); if (!R.b) return; let wide = 0; const mv = R.b.mv;
  for (const q of mv) { const a = now[q.id] || 0; let b = open[q.id] ? 1 : 0; if (q.waits && b && q.waits.some(w => (now[w] || 0) < .8)) b = 0; if (q.door && mv.some(x => x.waits && x.waits.includes(q.id) && (now[x.id] || 0) > .06)) b = 1; if (open[q.id]) wide = Math.max(wide, q.door ? 18 : 10); if (a !== b) { now[q.id] = still_ || Math.abs(b - a) < .003 ? b : a + (b - a) * .13; q.put(now[q.id]); dirty = 1; } }
  if (pad !== wide) { pad = still_ || Math.abs(wide - pad) < .05 ? wide : pad + (wide - pad) * .12; dirty = 1; } if (!dirty) return; const w = stage.clientWidth, h = stage.clientHeight; if (w < 20) return; dirty = 0;
  R.draw(w, h, Math.min(devicePixelRatio, 2), yaw, pitch, pad, pts.length && !V.marks ? R.b.box[1] * .13 + 10 : 0);
  [...tagsEl.children].forEach((t, i) => { const q = pts[i].clone().project(R.cam); t.style.transform = `translate(${Math.max(34, Math.min(w - 34, (q.x + 1) / 2 * w))}px,${Math.max(14, Math.min(h - 14, (1 - q.y) / 2 * h))}px) translate(-50%,-50%)`; }); };
 canvas.addEventListener('pointerdown', v => { hold = [v.clientX, v.clientY, yaw, pitch, 0]; canvas.setPointerCapture(v.pointerId); });
 canvas.addEventListener('pointermove', v => { if (!hold) return; const x = v.clientX - hold[0], y = v.clientY - hold[1]; if (Math.hypot(x, y) > 6) hold[4] = 1; if (hold[4]) { yaw = hold[2] - x * .008; pitch = Math.max(-.3, Math.min(1.1, hold[3] + y * .006)); dirty = 1; } });
 canvas.addEventListener('pointercancel', () => hold = null);
 canvas.addEventListener('pointerup', v => { if (hold && !hold[4]) { const r = canvas.getBoundingClientRect(), c = new THREE.Raycaster(); c.setFromCamera({ x: (v.clientX - r.left) / r.width * 2 - 1, y: 1 - (v.clientY - r.top) / r.height * 2 }, R.cam); let o = (c.intersectObject(R.b.g, true).find(h => h.object.isMesh && !h.object.material.transparent) || {}).object; while (o) { if (o.userData.id && R.b.mv.some(q => q.id === o.userData.id)) { V.swing(o.userData.id); onOpen && onOpen(); break; } o = o.parent; } } hold = null; });
 if (window.ResizeObserver) new ResizeObserver(() => dirty = 1).observe(stage);
 requestAnimationFrame(step); return V;
}
window.DLDraw = { LINES, make, shelves, still, facts, canDraw, picture, viewer };
})();
