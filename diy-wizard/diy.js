/* DIY quote builder. The page's own choices (contact, job, rooms, maker, specs) live in localStorage `dl_diy_v1`;
   the cabinets live in the shared cart (DL.cart), so the header count, live help and /cart/ all see the same list. */
(function () {
'use strict';
const DL = window.DL, sb = DL.supabase, esc = DL.escapeHtml, IMG = '/diy-wizard/img/', KEY = 'dl_diy_v1';
const $ = id => document.getElementById(id);
const page = document.querySelector('.diy');

// ---------- what we offer in DIY (first release) ----------
const STEPS = [['Start', '★', ''], ['Manufacturer', '1', 'mfr'], ['Specs', '2', 'specs'], ['Cabinets', '2', 'cabinets'], ['Quote', '3', 'quote']];
const FLOW = [
 ['Price point & manufacturer', 'Choose who builds your cabinets.', 1, 'Lead times are posted with each manufacturer.'],
 ['Specifications & cabinets', 'Door, color, drawers and interior, then each cabinet by size.', 1],
 ['Your quote', 'Check your list, then request Pro Review.', 1],
 ['DL Pro Review', 'We review your selections and send your invoice with lead time and a payment link.', 0],
 ['Order', 'Once paid in full, we place your order, assign your Job Manager and send your confirmation.', 0]];

const lux = (id, b, s, key, mat, panel, finish) => ({ id: key, finish: id, b, s, img: 'door-luxor-' + key + '-md.webp', lg: 'door-luxor-' + key + '-lg.webp', mat,
 facts: [['Style', 'Luxor shaker'], ['Finish', finish], ['Door material', mat], ['Center panel', panel], ['Frame (stiles and rails)', '2-1/2" wide'], ['Overlay', 'Semi-full, 1/2" reveal'], ['Joints', 'Mortise and tenon']] });
const VEN = 'MDF with wood veneer', SAMPLE = 'This is the manufacturer\'s color sample. A full door photo is on its way.';

// finish / vendor / upgrade ids are the catalog's own.
const MAKERS = {
 cnc: { name: 'CNC Cabinetry', line: 'Luxor', vendor: 1, img: 'room-cnc.webp', pp: '$$$', lead: [['Assembled', '5–7 weeks'], ['Flat-pack', '1–2 weeks']], blurb: 'A classic shaker kitchen, framed construction, five hand-applied finishes.',
  facts: [['Door', 'Shaker with a 2-1/2" wide frame (stiles and rails)'], ['Door material', 'Birch or hardwood when stained, MDF when painted'], ['Overlay', 'Semi-full, 1/2" of cabinet frame shows'], ['Box', '1/2" plywood, light maple interior'], ['Drawers', '5/8" solid wood dovetail, soft-close'], ['Finishes', 'Smoky Grey, Misty Grey, Harvest, White, Espresso']] },
 s3: { name: 'STRUCTURE|3', line: 'Euro Series', vendor: 2, img: 'room-s3.webp', pp: '$$', lead: [['Flat-pack', '1–2 weeks'], ['Assembled', '2–3 weeks']], blurb: 'Frameless European cabinets with clean slab and slim shaker doors in wood looks.',
  facts: [['Overlay', 'Frameless, doors cover the whole cabinet'], ['Box', '3/4" eucalyptus plywood, melamine finish'], ['Drawers', 'Double-wall steel or plywood, soft-close'], ['Door', 'Aspen flat slab, or Vail slim shaker'], ['Door material', 'Wood-look finish']] }
};
// mods: catalog modification ids this choice adds to every cabinet that takes them.
const SPECS = {
 cnc: [
  { id: 'build', t: 'Assembled or flat-pack', row: 1, opts: [{ id: 'asm', b: 'Assembled', s: 'Ships in 5–7 weeks. Built at the factory.', info: 'asm', lead: '5–7 weeks' }, { id: 'flat', b: 'Flat-pack', s: 'Ships in 1–2 weeks. You put it together.', info: 'flat', lead: '1–2 weeks' }] },
  { id: 'door', t: 'Door style and color', door: 1, spec: [['Style', 'Luxor shaker'], ['Frame (stiles and rails)', '2-1/2" wide'], ['Overlay', 'Semi-full, 1/2" reveal']], opts: [
   lux(1, 'Smoky Grey', 'Stained', 'smoky', 'Birch and hardwood door', VEN, 'Stained'), lux(2, 'Misty Grey', 'Painted', 'misty', 'MDF door', 'MDF', 'Painted'),
   lux(3, 'Harvest', 'Stained', 'harvest', 'Hardwood door', VEN, 'Stained'), lux(4, 'White', 'Painted', 'white', 'MDF door', 'MDF', 'Painted'), lux(5, 'Espresso', 'Stained', 'espresso', 'Birch and hardwood door', VEN, 'Stained')] },
  { id: 'front', t: 'Drawer front', info: 'front', row: 1, pics: 1, opts: [
   { id: 'std', b: 'Slab', s: 'Standard', imgf: f => 'cnc-2d2-std-' + f + '.webp', c: 1 }, { id: '5p', b: '5-piece', s: 'Matches the door. Upgrade, priced per cabinet.', imgf: f => 'cnc-2d2-5p-' + f + '.webp', c: 1, upgrade: 1 }] },
  { id: 'interior', t: 'Interior', row: 1, pics: 1, opts: [
   { id: 'std', b: 'Light maple', s: 'Standard. Laminated interior.', img: 'spec-maple-interior.webp' }, { id: 'fin', b: 'Finished interior', s: 'Matches your door color. Drawers stay unfinished. Upgrade, priced per cabinet.', mods: [14, 15, 16], img: 'spec-finished-interior.webp' }] },
  { id: 'toe', t: 'Toe kick', row: 1, pics: 1, info: 'toe', opts: [
   { id: 'std', b: 'Standard', s: '4-1/2" tall, set back 3". Built into each base.', imgf: f => 'toe-std-' + f + '.webp' }, { id: 'flush', b: 'Flush toe kick', s: 'Even with the front of the cabinet. Priced per base.', mods: [19], img: 'toe-flush.webp' },
   { id: 'recess', b: 'Deeper recessed', s: 'Set back up to 6". Priced per base.', mods: [20], img: 'toe-recess.webp' }, { id: 'cut', b: 'Cut off', s: 'For your own base or legs. Priced per base.', mods: [17], img: 'toe-cut.webp' }] },
  { id: 'drawer', t: 'Drawer system', fixed: '5/8" solid wood dovetail drawers on soft-close glides. Included on every cabinet.', imgs: [['spec-dovetail.webp', 'Dovetail drawer box'], ['spec-softclose.webp', 'Soft-close hinges and glides']] }
 ],
 s3: [
  { id: 'build', t: 'Assembled or flat-pack', row: 1, opts: [{ id: 'flat', b: 'Flat-pack', s: 'Ships in 1–2 weeks. You put it together.', info: 'flat', lead: '1–2 weeks' }, { id: 'asm', b: 'Assembled', s: 'Ships in 2–3 weeks. Built before it ships.', info: 'asm', lead: '2–3 weeks' }] },
  { id: 'door', t: 'Door style and color', door: 1, spec: [['Aspen', 'Flat slab, no frame'], ['Vail', 'Slim shaker'], ['Overlay', 'Frameless, full overlay']], opts: [
   { id: 'aspen-lo', finish: 18, b: 'Aspen · Light Oak', s: 'Slab door', mat: 'Wood-look finish', img: 'sw-lightoak.webp', sw: 'sw-lightoak.webp', facts: [['Style', 'Aspen flat slab, no frame'], ['Finish', 'Light Oak wood-look'], ['Overlay', 'Frameless, full overlay']], nb: SAMPLE },
   { id: 'aspen-wal', finish: 48, b: 'Aspen · Walnut', s: 'Slab door', mat: 'Wood-look finish', hex: '#5b3a26', facts: [['Style', 'Aspen flat slab, no frame'], ['Finish', 'Walnut wood-look'], ['Overlay', 'Frameless, full overlay']], nb: 'The color sample photo is on its way.' },
   { id: 'aspen-hz', finish: 21, b: 'Aspen · Horizon', s: 'Slab door', mat: 'Wood-look finish', img: 'sw-horizon.webp', sw: 'sw-horizon.webp', facts: [['Style', 'Aspen flat slab, no frame'], ['Finish', 'Horizon wood-look'], ['Overlay', 'Frameless, full overlay']], nb: SAMPLE },
   { id: 'vail-st', finish: 22, b: 'Vail · Strata', s: 'Slim shaker', mat: 'Wood-look finish', img: 'sw-strata-slim-lg.webp', lg: 'sw-strata-slim-lg.webp', sw: 'sw-strata-slim.webp', facts: [['Style', 'Vail slim shaker'], ['Finish', 'Strata wood-look'], ['Overlay', 'Frameless, full overlay']] }] },
  { id: 'front', t: 'Drawer front', fixed: 'Matches your door style, slab on Aspen and slim shaker on Vail. Included.', sum: 'Matches door' },
  { id: 'interior', t: 'Interior', row: 1, opts: [{ id: 'white', b: 'White melamine', s: 'Standard.', ph: 'Photo coming' }, { id: 'grey', b: 'Premium grey', s: 'Grey melamine inside. We\'ll confirm the price on your invoice.', ph: 'Photo coming' }] },
  { id: 'toe', t: 'Toe kick', fixed: 'Cabinets stand on adjustable legs behind a 4-1/2" toe kick board (TK8, 8 ft). Your quote works out how many boards you need.', sum: 'Legs + toe kick board', imgs: [['s3-1d.webp', 'Adjustable legs under the box']] },
  { id: 'drawer', t: 'Drawer system', row: 1, opts: [{ id: 'steel', b: 'Double-wall steel', s: 'Soft-close full-extension runners rated 110 lb.', ph: 'Photo coming' }, { id: 'ply', b: 'Plywood drawers', s: 'Soft-close. Lower price.', ph: 'Photo coming' }] }
 ]
};
const INFO = {
 asm: ['Assembled', 'Your cabinets arrive already built. Doors, drawers and hinges are on.', ['Quickest to install: carry it in, set it and level it.', 'Boxes are bulky, so plan room to receive and store them.', 'Takes longer to arrive than flat-pack.']],
 flat: ['Flat-pack', 'Your cabinets arrive as parts in flat boxes, and you put each one together before installing it.', ['It\'s the same line and door style as assembled.', 'Usually arrives sooner and is easier to carry and store.', 'Allow time to build each cabinet, or have your installer do it.', 'CNC\'s modifications, such as a flush toe kick, are only available on assembled cabinets.']],
 front: ['Slab or 5-piece drawer fronts', 'This is the face of each drawer.', ['Slab is one flat piece. It\'s the standard, and it\'s easy to wipe clean.', '5-piece has a frame and center panel, so the drawers match your shaker doors.']],
 toe: ['What is a toe kick?', 'It\'s the low, set-back space at the bottom of a base cabinet that gives your feet room when you stand at the counter.', ['Standard is 4-1/2" tall and set back 3".', 'Flush removes the setback, so the base looks more like furniture.', 'Deeper recessed sets it back up to 6".', 'Cut off removes it, for when you\'re building your own base or using legs.'], 'toe-std-harvest.webp']
};
const SOON = [['STRUCTURE|3', 'American Series', 'Loveland 3" shaker in White, Green and Blue paint. Flat-pack 1–2 weeks, assembled 2–3 weeks.'], ['CNC Cabinetry', 'Glencove', 'Saddle Brown and Sleek White. Assembled, 5–7 weeks.'], ['STRUCTURE|3', 'Closets', 'Standard finish 6–7 weeks. Quick Ship finishes 1–2 weeks.']];
const ROOMS = ['Kitchen', 'Bathroom', 'Laundry', 'Closet', 'Garage'];
const CATS = ['Base', 'Sink', 'Corner', 'Specialty', 'Wall', 'Tall', 'Bath vanities', 'Panels and fillers', 'Trim', 'Accessories'];
// STRUCTURE|3 families that have a manufacturer drawing; the rest get a simple sketch.
const S3PIC = { 's3-base-1-door': 's3-1d', 's3-base-2-door': 's3-2d', 's3-sink-base': 's3-sb', 's3-lazy-susan': 's3-ls', 's3-base-blind-corner': 's3-bl', 's3-trash-pullout': 's3-tb', 's3-base-pantry-pullout': 's3-bpp' };
// Steel and plywood drawer bases are separate families; the spec picks which one shows.
const STEEL = ['s3-drawer-base', 's3-vanity-drawers'], PLY = STEEL.map(s => s + '-ply');
const TOE_BOARD = 94.5;

// ---------- state ----------
const blank = () => ({ who: '', prof: {}, job: {}, rooms: [], room: '', glove: false, maker: null, spec: {}, cat: 'Base', view: 'photo' });
let S = blank();
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const cards = {};                       // per family on the cabinets page: { pid, qty, mods:{id:1}, sizes:{id:'9″'} }
let step = 1, find = '', height = '', startMsg = '', specMsg = '', shown = 12, quiet = false, ready = false;
const D = { fam: {}, bySlug: {}, byFam: {}, prod: {}, offer: {}, fin: {}, style: {}, mods: {}, rules: {}, photos: [] };

const grp = id => SPECS[S.maker].find(g => g.id === id);
const opt = id => { const g = grp(id); return g && g.opts ? g.opts.find(o => o.id === S.spec[id]) || g.opts[0] : null; };
const door = () => opt('door');
const styleId = () => D.fin[door().finish].door_style_id;
const finName = () => D.fin[door().finish].name;
const lookLabel = fid => D.style[D.fin[fid].door_style_id].name + ' · ' + D.fin[fid].name;
const flatCnc = () => S.maker === 'cnc' && S.spec.build === 'flat';
const defSpec = m => Object.fromEntries(SPECS[m].filter(g => g.opts).map(g => [g.id, g.opts[0].id]));
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const leadNow = () => { const o = opt('build'); return o.b + ', ' + o.lead; };

// ---------- catalog ----------
function load() {
 const styles = [], all = (t, cols, more) => DL.fetchAll((a, b) => more(sb.from(t).select(cols)).range(a, b));
 const optIds = [].concat(...Object.values(SPECS).map(gs => gs.find(g => g.id === 'door').opts.map(o => o.finish)));
 return sb.from('finishes').select('id,code,name,swatch_hex,door_style_id').in('id', optIds).eq('is_active', true).then(r => {
  if (r.error) throw r.error;
  r.data.forEach(f => { D.fin[f.id] = f; if (!styles.includes(f.door_style_id)) styles.push(f.door_style_id); });
  // A finish switched off in the catalog drops out of DIY by itself.
  Object.values(SPECS).forEach(gs => { const g = gs.find(x => x.id === 'door'); g.opts = g.opts.filter(o => D.fin[o.finish]); });
  return Promise.all([
   sb.from('door_styles').select('id,code,name').in('id', styles),
   sb.from('product_families').select('id,slug,name,room_type,kind,sort_order').eq('is_active', true),
   all('products', 'id,mfg_sku,family_id,kind,room_type,space,subtype,description,width,height,depth,doors,drawers,pullout_shelves,hinge,notes,sort_order', q => q.eq('is_active', true).order('sort_order').order('id')),
   all('storefront_offers', 'product_id,door_style_id,upgrade_id,retail_price', q => q.in('door_style_id', styles).order('product_id').order('door_style_id').order('upgrade_id')),
   all('storefront_product_modifications', 'product_id,modification_id,sku,name,notes,retail_price', q => q.eq('line_id', 1).order('product_id').order('modification_id')),
   sb.from('option_rules').select('*')
  ]);
 }).then(r => {
  [r[0], r[1], r[5]].forEach(x => { if (x.error) throw x.error; });
  r[0].data.forEach(s => { D.style[s.id] = s; });
  r[1].data.forEach(f => { D.fam[f.id] = f; D.bySlug[f.slug] = f; });
  r[3].forEach(o => {
   const p = D.offer[o.product_id] = D.offer[o.product_id] || {}, s = p[o.door_style_id] = p[o.door_style_id] || { ok: false, base: null, up: {} };
   if (o.upgrade_id == null) { s.ok = true; s.base = DL.prices.read(o.retail_price); } else s.up[o.upgrade_id] = DL.prices.read(o.retail_price);
  });
  r[2].forEach(p => {
   if (!D.offer[p.id] || !D.fam[p.family_id]) return;
   ['width', 'height', 'depth'].forEach(k => { p[k] = p[k] == null ? null : Number(p[k]); });
   D.prod[p.id] = p; (D.byFam[p.family_id] = D.byFam[p.family_id] || []).push(p);
  });
  r[4].forEach(m => { m.price = DL.prices.read(m.retail_price); (D.mods[m.product_id] = D.mods[m.product_id] || []).push(m); });
  r[5].data.forEach(x => { D.rules[x.modification_id] = x; });
 });
}
const offerOf = (p, sid) => { const o = D.offer[p.id] && D.offer[p.id][sid]; return o && o.ok ? o : null; };
function catOf(f) {
 const s = f.slug;
 if (f.kind !== 'cabinet') return s === 's3-toe-kick' || f.kind === 'panel' || f.kind === 'filler' ? 'Panels and fillers' : f.kind === 'accessory' || f.kind === 'finish_supply' ? 'Accessories' : 'Trim';
 const r = (D.byFam[f.id] || [{}])[0].room_type;
 if (r === 'Vanity') return 'Bath vanities';
 if (r === 'Wall' || r === 'Tall') return r;
 if (/sink/.test(s)) return 'Sink';
 if (/corner|blind|susan/.test(s)) return 'Corner';
 if (/waste|trash|spice|pantry|microwave|end-cabinet/.test(s)) return 'Specialty';
 return 'Base';
}
const inLook = f => (D.byFam[f.id] || []).filter(p => offerOf(p, styleId()));
function famsNow() {
 const hide = S.maker === 's3' ? (S.spec.drawer === 'ply' ? STEEL : PLY) : [];
 return Object.values(D.fam).filter(f => !hide.includes(f.slug) && inLook(f).length).sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

// ---------- modifications ----------
// Which of the maker's modifications the specs put on this product.
function specMods(p) {
 if (S.maker !== 'cnc' || flatCnc()) return [];
 const have = (D.mods[p.id] || []).map(m => m.modification_id);
 return ['interior', 'toe'].reduce((a, g) => a.concat((opt(g).mods || []).filter(id => have.includes(id))), []);
}
const rule = id => D.rules[id] || {};
// What the customer can still add to one cabinet: not what the specs already chose, nor a second choice of the same kind.
function ownChoices(p) {
 const spec = specMods(p), groups = spec.map(id => rule(id).pick_one).filter(Boolean);
 return flatCnc() ? [] : (D.mods[p.id] || []).filter(m => !spec.includes(m.modification_id) && !groups.includes(rule(m.modification_id).pick_one));
}
const modName = m => rule(m.modification_id).short_name || m.name;

// ---------- cart lines ----------
const sideOf = p => { const m = /(?:door |, )(left|right|l|r)\b/i.exec(p.description || ''); return m && !/drawers (left|right)/i.test(p.description) ? m[1].charAt(0).toUpperCase() : ''; };
const asksSide = p => (p.hinge === 'L/R required' || p.hinge === 'Order L or R') && !sideOf(p);
const isDiy = l => l.type === 'product' && l.diy;
const makerOfFinish = fid => Object.keys(SPECS).find(m => SPECS[m].find(g => g.id === 'door').opts.some(o => o.finish === fid));
const foreign = () => { const k = DL.cart.look(); return !!k && !makerOfFinish(k.finish_id); };

// Everything on a line that follows from the product + today's specs.
function dress(l) {
 const p = D.prod[l.product_id], o = p && offerOf(p, styleId());
 l.finish_id = door().finish; l.vendor_id = MAKERS[S.maker].vendor; l.look_label = lookLabel(l.finish_id);
 if (!o) { l.unavailable = true; return l; }
 delete l.unavailable;
 const up = (opt('front') || {}).upgrade, spec = specMods(p), own = ownChoices(p);
 l.upgrade_id = up && up in o.up ? up : null;
 l.own_mods = (l.own_mods || []).filter(id => own.some(m => m.modification_id === id));
 l.modification_ids = l.own_mods.concat(spec);
 const mods = l.modification_ids.map(id => D.mods[p.id].find(m => m.modification_id === id));
 const parts = [l.upgrade_id ? o.up[l.upgrade_id] : o.base].concat(mods.map(m => m.price));
 const f = D.fam[p.family_id], fixed = sideOf(p);
 if (fixed && p.hinge === 'L/R required') l.hinge_side = fixed;
 l.display = {
  title: p.kind === 'cabinet' ? f.name + (p.width != null ? ', ' + p.width + '"' : '') : p.description || f.name,
  detail: [l.look_label, l.upgrade_id ? '5-piece drawer fronts' : '', p.kind === 'cabinet' ? p.description : f.name].concat(mods.map(m => modName(m))).filter(Boolean).join(' · '),
  sku: p.mfg_sku, image: null, link: '/diy-wizard/?family=' + encodeURIComponent(f.slug),
  unit_price: parts.some(x => x == null) ? null : Math.round(parts.reduce((a, x) => a + x, 0) * 100) / 100
 };
 return l;
}
// Re-dress every cabinet after a spec change, or when the page opens. Returns how many modifications fell off.
function sync() {
 if (!S.maker || foreign()) return 0;
 let dropped = 0;
 const lines = DL.cart.lines();
 if (!lines.length) return 0;
 lines.forEach(l => {
  if (l.type !== 'product') { if (l.finish_id !== door().finish) { l.finish_id = door().finish; l.look_label = lookLabel(l.finish_id); } return; }
  if (!l.diy) { l.diy = 1; l.own_mods = l.own_mods || (l.modification_ids || []).slice(); }
  swapDrawers(l);
  const n = (l.own_mods || []).length; dress(l); dropped += n - (l.own_mods || []).length;
 });
 quiet = true; DL.cart.replace(lines); quiet = false;
 return dropped;
}
// Steel <-> plywood: the same drawer base is a different item number.
function swapDrawers(l) {
 const p = D.prod[l.product_id]; if (!p || S.maker !== 's3') return;
 const slug = D.fam[p.family_id].slug, ply = S.spec.drawer === 'ply', i = (ply ? STEEL : PLY).indexOf(slug);
 if (i < 0) return;
 const f = D.bySlug[(ply ? PLY : STEEL)[i]], want = ply ? p.mfg_sku + 'PLY' : p.mfg_sku.replace(/PLY$/, '');
 const mate = f && (D.byFam[f.id] || []).find(x => x.mfg_sku === want);
 if (mate) l.product_id = mate.id;
}
function adoptCart() {
 const k = DL.cart.look(), m = k && makerOfFinish(k.finish_id);
 if (m) { if (S.maker !== m) { S.maker = m; S.spec = defSpec(m); } S.spec.door = grp('door').opts.find(o => o.finish === k.finish_id).id; }
 if (S.maker) { const d = defSpec(S.maker); grpIds().forEach(id => { if (!grp(id).opts.some(o => o.id === S.spec[id])) S.spec[id] = d[id]; }); }
 DL.cart.lines().forEach(l => { if (l.room && !S.rooms.includes(l.room)) S.rooms.push(l.room); });
}
const grpIds = () => SPECS[S.maker].filter(g => g.opts).map(g => g.id);

// ---------- steps ----------
const urlFor = n => '/diy-wizard/' + (STEPS[n - 1][2] ? '?step=' + STEPS[n - 1][2] : '');
function go(n, how) {
 if ((n === 3 || n === 4) && !S.maker) n = 2;
 step = n; startMsg = specMsg = '';
 $('quoteview').hidden = false; $('doneview').hidden = true;
 if (how !== 'pop') history[how === 'replace' ? 'replaceState' : 'pushState'](null, '', urlFor(n));
 render(); window.scrollTo(0, 0); save();
}
function route(how) {
 const q = new URLSearchParams(location.search), want = q.get('step') === 'style' ? 'specs' : q.get('step') || '';
 const f = D.bySlug[q.get('family')];
 if (f && D.byFam[f.id]) {
  const m = Object.keys(MAKERS).find(k => SPECS[k].find(g => g.id === 'door').opts.some(o => D.byFam[f.id].some(p => offerOf(p, D.fin[o.finish].door_style_id))));
  if (m && (!S.maker || (S.maker !== m && !DL.cart.count()))) { S.maker = m; S.spec = defSpec(m); }
  if (m === S.maker) {
   if (S.maker === 's3' && STEEL.concat(PLY).includes(f.slug) && !DL.cart.count()) S.spec.drawer = PLY.includes(f.slug) ? 'ply' : 'steel';
   S.cat = catOf(f); shown = 999; go(4, how);
   const el = document.querySelector('[data-card="' + f.id + '"]'); if (el) el.scrollIntoView({ block: 'center' });
   return;
  }
 }
 go(Math.max(0, STEPS.findIndex(s => s[2] === want)) + 1, how);
}
// Redraw without losing keyboard focus: the same control gets it back.
function keep(fn) {
 const a = document.activeElement, on = a && page.contains(a) && !a.closest('dialog');
 const key = on ? (a.id ? '#' + a.id : a.tagName.toLowerCase() + Array.from(a.attributes).filter(x => x.name.startsWith('data-')).map(x => '[' + x.name + '="' + CSS.escape(x.value) + '"]').join('')) : '';
 fn();
 if (key && !document.contains(a) && /[#[]/.test(key)) { const b = page.querySelector(key); if (b) b.focus({ preventScroll: true }); }
}
function rail() {
 const n = DL.cart.count();
 $('rail').innerHTML = STEPS.map((s, i) => `<li><button type="button" data-go="${i + 1}" ${step === i + 1 ? 'aria-current="step"' : ''} class="${i + 1 < step ? 'done' : ''}"><i>${i + 1 < step ? '✓' : s[1]}</i>${s[0]}</button></li>`).join('') +
  (step === 4 ? `<li class="q"><button type="button" data-go="5">Quote · ${n}</button></li>` : '');
 // On a phone the steps scroll sideways: bring the current one into view.
 const box = $('rail'), cur = box.querySelector('[aria-current]').parentNode; box.scrollLeft = Math.max(0, cur.offsetLeft - box.offsetLeft - 12);
}
function render() {
 keep(() => {
  document.querySelectorAll('section.step').forEach((s, i) => s.classList.toggle('on', i + 1 === step));
  rail();
  if (step === 1) start(); else if (step === 2) makers(); else if (step === 3) specs(); else if (step === 4) cabinets(); else quote();
 });
}

// ---------- start ----------
const field = (attr, k, l, val, full, more) => `<label class="${full ? 'full' : ''}">${l}<input data-${attr}="${k}" value="${esc(val || '')}" ${more || 'autocomplete="off"'}></label>`;
const PF = {
 home: [['name', 'Name', 0, 'autocomplete="name"'], ['phone', 'Phone', 0, 'type="tel" autocomplete="tel"'], ['email', 'Email', 1, 'type="email" autocomplete="email"']],
 trade: [['name', 'Name', 0, 'autocomplete="name"'], ['biz', 'Business name', 0, 'autocomplete="organization"'], ['phone', 'Phone', 0, 'type="tel" autocomplete="tel"'], ['email', 'Email', 0, 'type="email" autocomplete="email"'], ['web', 'Website', 1, 'autocomplete="url"']]
};
function start() {
 const extra = S.rooms.filter(x => !ROOMS.includes(x));
 $('start2').innerHTML = `<div class="sbox"><h3><i>1</i>Who's this quote for?</h3>
  <div class="who" role="group" aria-label="I am a"><button type="button" data-who="home" aria-pressed="${S.who === 'home'}">Homeowner<small>Building or remodeling your own home</small></button><button type="button" data-who="trade" aria-pressed="${S.who === 'trade'}">Trade Partner<small>Builders, designers, contractors</small></button></div>
  ${S.who ? `<div class="pf">${PF[S.who].map(f => field('pf', f[0], f[1], S.prof[f[0]], f[2], f[3])).join('')}${S.who === 'trade' ? '<div class="tp">Trade Partners need a valid business name and website. We verify them while you shop; you don\'t need to wait for us.</div>' : ''}</div>` : ''}
  <p class="priv">Your details stay on this device until you send us your quote.</p></div>
 <div class="sbox"><h3><i>2</i>Name your job</h3><div class="pf">${field('job', 'name', 'Job name', S.job.name, 1, 'autocomplete="off" placeholder="Smith kitchen remodel"')}
  <div class="rooms"><span>Rooms in this job (optional)</span><div class="chips">${ROOMS.concat(extra).map(x => `<button type="button" class="chip" data-jroom="${esc(x)}" aria-pressed="${S.rooms.includes(x)}">${esc(x)}</button>`).join('')}${ADDROOM}</div></div>
  <div class="msg" role="status">${esc(startMsg)}</div></div><button type="button" class="btn solid" id="jobgo">Continue to manufacturers</button></div>`;
}
const ADDROOM = '<span class="addroom"><input data-newroom aria-label="Another room" placeholder="Another room" maxlength="30"><button type="button" data-addroom>Add</button></span>';
function missing(forSend) {
 const p = S.prof, t = v => (v || '').trim(), out = [];
 if (!forSend && !S.who) return ['whether you\'re a homeowner or a Trade Partner'];
 if (!t(p.name)) out.push('your name');
 if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(t(p.email))) out.push('a valid email');
 if (S.who === 'trade') { if (!t(p.biz)) out.push('your business name'); if (!t(p.web)) out.push('your website'); }
 if (!t(S.job.name)) out.push('a job name');
 return out;
}
const andList = a => new Intl.ListFormat('en').format(a);
function putRoom(inp) {
 const v = (inp.value || '').trim(); if (!v) return;
 const have = S.rooms.find(x => x.toLowerCase() === v.toLowerCase()); if (!have) S.rooms.push(v);
 S.room = have || v; save(); render();
}

// ---------- manufacturers ----------
function makers() {
 $('makers').innerHTML = Object.entries(MAKERS).map(([id, m]) => `<button type="button" class="maker" data-maker="${id}" aria-pressed="${S.maker === id}">
  <img src="${IMG + m.img}" alt="${esc(m.name)} kitchen"><div class="in"><span class="ppt" title="Price point">${m.pp}</span><h3 class="${id === 's3' ? 's3' : ''}">${esc(m.name)}</h3><div class="mute small">${esc(m.line)}</div><dl class="lead"><h4>Lead time</h4>${m.lead.map(l => `<dt>${l[0]}</dt><dd>${l[1]}</dd>`).join('')}</dl><p>${esc(m.blurb)}</p>
  <dl class="facts">${m.facts.map(f => `<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl><div class="pick">${S.maker === id ? '✓ Selected' : 'Choose ' + esc(m.name)}</div></div></button>`).join('') +
  `<h3 class="soonh">More on the way</h3><div class="soon">${SOON.map(x => `<div><em>Coming soon</em><b>${esc(x[0])} · ${esc(x[1])}</b><span>${esc(x[2])}</span></div>`).join('')}</div>`;
 $('to3').disabled = !S.maker;
}
function setMaker(id) {
 if (S.maker === id && !foreign()) return;
 const n = DL.cart.count();
 if (!n) { S.maker = id; S.spec = defSpec(id); S.cat = 'Base'; save(); render(); return; }
 const k = DL.cart.look();
 openD(`<h3 id="dlgt">Start a new quote?</h3><p>You have ${plural(n, 'item')} in ${esc(k.label || 'another line')}. A quote is built with one manufacturer, so choosing ${esc(MAKERS[id].name)} starts a new list.</p><div class="choice"><button type="button" class="btn solid" data-fresh="${id}">Clear my list and choose ${esc(MAKERS[id].name)}</button><button type="button" class="btn" data-close>Keep my list</button></div>`, 1);
}

// ---------- specs ----------
function specs() {
 const f = door().id;
 $('specgrps').innerHTML = SPECS[S.maker].map(g => {
  let body;
  if (g.fixed) body = `<div class="std">${esc(g.fixed)}</div>${g.imgs ? `<div class="opts">${g.imgs.map(([i, c]) => `<figure class="fx"><img src="${IMG + i}" alt="" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>` : ''}`;
  else body = `${g.spec ? `<div class="dspec">${g.spec.map(x => `<span>${esc(x[0])}: <b>${esc(x[1])}</b></span>`).join('')}</div>` : ''}<div class="opts ${g.row ? 'row' : ''} ${g.door ? 'doors' : ''} ${g.pics ? 'pics' : ''}">${g.opts.map(o => {
   const src = o.img || (o.imgf ? o.imgf(f) : null);
   const pic = src ? `<img src="${IMG + src}" alt="" class="${o.c ? 'c' : ''}">` : (o.hex ? `<div class="ph" style="background:${o.hex}">Sample photo coming</div>` : (o.ph ? `<div class="ph none">${esc(o.ph)}</div>` : ''));
   return `<div class="optw"><button type="button" class="opt" data-spec="${g.id}" data-val="${o.id}" aria-pressed="${S.spec[g.id] === o.id}" ${o.mods && flatCnc() ? 'disabled' : ''}>${pic}<b>${esc(o.b)}</b>${o.mat ? `<span class="mat">${esc(o.mat)}</span>` : ''}<span>${esc(o.s)}</span></button>${g.door ? `<button type="button" class="i" data-seedoor="${o.id}" aria-label="See ${esc(o.b)} larger, with specs"></button>` : o.info ? `<button type="button" class="i" data-info="${o.info}" aria-label="What does ${esc(o.b)} mean?"></button>` : ''}</div>`;
  }).join('')}</div>${flatCnc() && g.opts.some(o => o.mods) ? '<div class="needs">The other choices need assembled cabinets.</div>' : ''}${g.id === 'build' && specMsg ? `<div class="needs" role="status">${esc(specMsg)}</div>` : ''}`;
  return `<div class="grp"><h3><span>${esc(g.t)}${g.info ? `<button type="button" class="i in" data-info="${g.info}" aria-label="About ${esc(g.t.toLowerCase())}"></button>` : ''}</span>${g.fixed ? '<small>Included</small>' : ''}</h3>${body}</div>`;
 }).join('');
 $('sumdl').innerHTML = summary().map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('') + `<dt>Lead time</dt><dd><b>${esc(leadNow())}</b></dd>`;
 $('samp3').innerHTML = sampBox();
}
function summary() {
 const m = MAKERS[S.maker];
 return [['Maker', m.name + ' · ' + m.line]].concat(SPECS[S.maker].map(g => [g.id === 'build' ? 'Build' : g.t.replace(' and color', ''), g.opts ? opt(g.id).b : g.sum || 'Included']));
}
function setSpec(id, val) {
 if (id === 'door' && DL.cart.lines().some(l => l.type !== 'product')) {
  const to = grp('door').opts.find(o => o.id === val);
  if (D.fin[to.finish].door_style_id !== styleId()) { openD(`<h3 id="dlgt">Not in this door</h3><p>Your quote has a Curated Collection in ${esc(lookLabel(door().finish))}. It doesn't come in ${esc(to.b)}, so remove it from your quote first.</p><div class="choice"><button type="button" class="btn solid" data-close>OK</button></div>`, 1); return; }
 }
 S.spec[id] = val; specMsg = '';
 const back = [];
 if (flatCnc()) ['interior', 'toe'].forEach(g => { if (S.spec[g] !== 'std') { back.push(grp(g).t.toLowerCase()); S.spec[g] = 'std'; } });
 const n = sync();
 if (id === 'build' && (n || back.length)) specMsg = 'CNC only modifies assembled cabinets.' + (back.length ? ' Your ' + andList(back) + (back.length > 1 ? ' are' : ' is') + ' back to standard.' : '') + (n ? ' ' + plural(n, 'modification') + (n === 1 ? ' was' : ' were') + ' removed from your quote.' : '');
 save(); render();
}
function sampBox() {
 const f = D.fin[door().finish], s = D.style[f.door_style_id];
 return `<div class="samp"><h4>Sample door: ${esc(f.name)}</h4>Required before your order is placed. Order it now so your order never waits on it.<br><a class="btn gold" href="/samples/?style=${encodeURIComponent(s.code)}&finish=${encodeURIComponent(f.code)}">Order a sample door</a></div>`;
}

// ---------- pop-ups ----------
const dlg = $('dlg');
function openD(html, sm) { dlg.className = sm ? 'sm' : ''; dlg.innerHTML = '<div class="dl"><button type="button" class="x" data-close aria-label="Close">×</button>' + html + '</div>'; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
function info(k) { const x = INFO[k]; openD(`<h3 id="dlgt">${esc(x[0])}</h3>${x[3] ? `<img class="infopic" src="${IMG + x[3]}" alt="">` : ''}<p>${esc(x[1])}</p><ul>${x[2].map(t => `<li>${esc(t)}</li>`).join('')}</ul>`, 1); }
function doorD(id) {
 const os = grp('door').opts, i = os.findIndex(o => o.id === id), o = os[i], pic = o.lg || o.img, m = MAKERS[S.maker];
 openD(`<div class="dbig">${pic ? `<img src="${IMG + pic}" alt="${esc(o.b)} door">` : `<div class="ph" style="background:${o.hex}">Sample photo coming</div>`}<div><h3 id="dlgt">${esc(o.b)}</h3><p class="mute">${esc(m.name)} · ${esc(m.line)}</p><dl class="facts">${o.facts.map(f => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl>${o.nb ? `<p class="small mute">${esc(o.nb)}</p>` : ''}<p class="small mute">Screens change colors. Order a sample door to see the real finish.</p><button type="button" class="btn gold" data-usedoor="${o.id}">${S.spec.door === o.id ? '✓ Your door. Close' : 'Choose this door'}</button><div class="nav2"><button type="button" class="btn" data-seedoor="${os[(i + os.length - 1) % os.length].id}">‹ Previous</button><button type="button" class="btn" data-seedoor="${os[(i + 1) % os.length].id}">Next ›</button></div></div></div>`);
}

// ---------- cabinets ----------
function cabinets() {
 const m = MAKERS[S.maker], fams = famsNow();
 $('cabsub').textContent = `${m.name} · ${m.line} · ${finName()}${S.maker === 'cnc' ? ' · ' + opt('front').b + ' drawer fronts' : ''}`;
 $('viewtog').hidden = S.maker !== 'cnc';
 document.querySelectorAll('#viewtog button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.view));
 $('roombar').innerHTML = `<b>Adding to</b>${S.rooms.map(x => `<button type="button" class="chip" data-room="${esc(x)}" aria-pressed="${S.room === x}">${esc(x)}</button>`).join('')}<button type="button" class="chip" data-room="" aria-pressed="${!S.room}">No room</button>${ADDROOM}`;
 $('custom').innerHTML = `<div><b>Need a size that isn't listed?</b>${S.glove ? 'We\'ll review your quote for white glove service and contact you about the custom sizes.' : 'DIY uses standard sizes. If your space needs something custom, our white glove service can take over from here and keep what you\'ve picked.'}</div><button type="button" class="btn" id="glove">${S.glove ? 'Undo request' : 'Ask about white glove'}</button>`;
 const live = CATS.filter(c => fams.some(f => catOf(f) === c));
 if (!live.includes(S.cat)) S.cat = live[0];
 $('cats').innerHTML = live.map(c => `<button type="button" class="chip" data-cat="${c}" aria-pressed="${!find && S.cat === c}">${c}</button>`).join('');
 cardsList(fams);
}
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function cardsList(fams) {
 const q = norm(find), hit = p => norm(p.mfg_sku).replace(/ /g, '').startsWith(q.replace(/ /g, ''));
 let list = q ? fams.filter(f => q.split(' ').every(w => norm(f.name + ' ' + f.slug + ' ' + catOf(f)).includes(w)) || inLook(f).some(hit)) : fams.filter(f => catOf(f) === S.cat);
 // Wall cabinets come in many heights: one tap narrows the list.
 const wall = !q && S.cat === 'Wall', hs = wall ? [...new Set([].concat(...list.map(f => inLook(f).map(p => p.height))))].filter(Boolean).sort((a, b) => a - b) : [];
 if (!hs.includes(height)) height = '';
 $('hts').innerHTML = hs.length > 1 ? [''].concat(hs).map(h => `<button type="button" class="chip" data-ht="${h}" aria-pressed="${height === h}">${h ? h + '" high' : 'All heights'}</button>`).join('') : '';
 if (height) list = list.filter(f => inLook(f).some(p => p.height === height));
 list.forEach(f => { const c = card(f), ps = inLook(f); if (q && !hit(D.prod[c.pid]) && ps.some(hit)) setPick(f, ps.find(hit)); if (height && D.prod[c.pid].height !== height) setPick(f, ps.find(p => p.height === height)); });
 $('fams').innerHTML = list.slice(0, shown).map(cardHtml).join('') + (list.length > shown ? `<button type="button" class="btn" id="more">Show ${plural(list.length - shown, 'more cabinet')}</button>` : '') +
  (list.length ? '' : '<div class="empty"><h3>Nothing matches that</h3><p class="mute">Try a shorter word, or an item number such as B24.</p></div>');
 DL.photos.paint($('fams'));
}
function card(f) {
 const ps = inLook(f), c = cards[f.id] = cards[f.id] || { qty: 1, mods: {}, sizes: {} };
 if (!ps.some(p => p.id === c.pid)) { c.pid = (ps.find(p => !p.subtype || p.subtype === 'Standard') || ps[0]).id; c.mods = {}; c.sizes = {}; }
 return c;
}
function setPick(f, p) { const c = card(f); if (!p || c.pid === p.id) return; c.pid = p.id; const own = ownChoices(p).map(m => m.modification_id); Object.keys(c.mods).forEach(id => { if (!own.includes(+id)) delete c.mods[id]; }); c.msg = ''; c.added = ''; }

// The choices that tell a family's sizes apart. Anything that can't be split this way becomes one list.
const AXES = [
 ['type', 'Type', p => p.subtype || ''], ['drawers', 'Drawers', p => p.drawers], ['height', 'Height', p => p.height], ['width', 'Width', p => p.width], ['depth', 'Depth', p => p.depth],
 ['side', 'Side', p => { const m = /(?:, |doors? |drawers? )(left|right|l|r)\b/i.exec(p.description || ''); return m ? (/^l/i.test(m[1]) ? 'Left' : 'Right') : ''; }]];
function axesOf(f) {
 const ps = inLook(f); if (ps.length < 2) return [];
 if (D.fam[f.id].kind !== 'cabinet') return null;
 const tells = ax => new Set(ps.map(p => ax.map(a => a[2](p)).join('|'))).size === ps.length;
 let ax = AXES.filter(a => new Set(ps.map(a[2])).size > 1);
 if (!tells(ax)) return null;
 // Leave out a choice that only repeats another one (ADA height is always 32.5" high).
 ['depth', 'height', 'drawers', 'side'].forEach(k => { const less = ax.filter(a => a[0] !== k); if (less.length && tells(less)) ax = less; });
 return ax;
}
const axText = (k, v) => k === 'width' || k === 'height' || k === 'depth' ? (v == null ? 'Other' : v + '"') : k === 'drawers' ? plural(v || 0, 'drawer') : k === 'type' ? (v || 'Standard').replace(/^ADA$/, 'ADA height').replace('POS', 'Pull-Out Shelf').replace(/([2-9]) Pull-Out Shelf/, '$1 Pull-Out Shelves') : v || 'Standard';
function pickAxis(f, k, i) {
 const ps = inLook(f), ax = axesOf(f), cur = D.prod[card(f).pid], vals = axVals(ps, ax.find(a => a[0] === k)), v = vals[i], get = ax.find(a => a[0] === k)[2];
 // Keep as many of the other choices as this size allows.
 const best = ps.filter(p => get(p) === v).sort((a, b) => score(b) - score(a))[0];
 function score(p) { return ax.reduce((n, a, j) => n + (a[0] !== k && a[2](p) === a[2](cur) ? 10 + j : 0), 0); }
 setPick(f, best);
}
const axVals = (ps, a) => { const v = [...new Set(ps.map(a[2]))]; return typeof v[0] === 'number' ? v.sort((x, y) => x - y) : v; };

function goodToKnow(p) {
 const out = [];
 if (p.kind === 'cabinet' && (p.doors || p.drawers)) out.push([p.doors ? plural(p.doors, 'door') : '', p.drawers ? plural(p.drawers, 'drawer') : '', p.pullout_shelves ? plural(p.pullout_shelves, 'pull-out shelf').replace('shelfs', 'shelves') : ''].filter(Boolean).join(', '));
 String(p.notes || '').split(';').map(s => s.trim()).filter(s => s && !/bedford/i.test(s)).forEach(s => out.push(s.replace(/Nextar('s)?/g, 'STRUCTURE|3').replace(/^Luxor /, '')));
 if (asksSide(p)) out.push('Choose hinge left or right on your quote');
 if (S.maker === 'cnc' && S.spec.front === '5p' && p.drawers && !(1 in offerOf(p, styleId()).up)) out.push('The 5-piece drawer upgrade doesn\'t apply to this one');
 return out.map(s => s.charAt(0).toUpperCase() + s.slice(1));
}
function picture(f, p) {
 const cap = esc(f.name), five = S.maker === 'cnc' && S.spec.front === '5p' && 1 in offerOf(p, styleId()).up;
 if (S.maker === 'cnc') {
  const get = media => DL.photos.pickRow(D.photos, { productId: p.id, familyId: f.id, styleId: styleId(), finishId: door().finish, fivePiece: five, media });
  const shot = S.view === 'photo' ? get('render') : null, row = shot || get('lineart') || get('drawing');
  if (row) {
   const other = shot && shot.finish_id && shot.finish_id !== door().finish && D.fin[shot.finish_id];
   const tag = shot ? (other ? 'Shown in ' + other.name : finName()) + (five ? (shot.view === '5p' ? ' · 5-piece' : ' · slab shown') : '') : (S.view === 'photo' ? 'Photo coming · ' : '') + 'CNC drawing';
   return `<div class="pic ${shot ? '' : 'dr'}"><div data-photo="${esc(row.storage_path)}" role="img" aria-label="${cap}"><span class="mute small">Loading picture…</span></div><span class="tag">${esc(tag)}</span><button type="button" class="zoom" data-zoom="${esc(row.storage_path)}" data-cap="${cap}" aria-label="See ${cap} larger"></button></div>`;
  }
 }
 const local = f.slug.startsWith('s3-drawer-base') ? 's3-db' + Math.min(4, Math.max(2, p.drawers || 2)) : S3PIC[f.slug], o = door();
 const sw = S.maker === 's3' ? `<span class="sw" style="${o.sw ? `background-image:url(${IMG + o.sw})` : 'background:' + o.hex}" title="${esc(finName())}"></span>` : '';
 if (local) return `<div class="pic dr"><img src="${IMG + local}.webp" alt="${cap} drawing" loading="lazy"><span class="tag">Manufacturer drawing</span>${sw}</div>`;
 if (p.kind === 'cabinet' && p.width) return `<div class="pic dr"><div class="draw">${DL.kitchen.cabinet({ room: p.room_type, medicine: /medicine/i.test(p.subtype || ''), w: p.width, h: p.height || 30, doors: p.doors || 0, drawers: p.drawers || 0, hex: D.fin[o.finish].swatch_hex || '#cfc8bd' })}</div><span class="tag">Simple sketch</span>${sw}</div>`;
 return `<div class="pic"><span class="mute small">Picture coming</span>${sw}</div>`;
}
function cardHtml(f) {
 const c = card(f), p = D.prod[c.pid], ps = inLook(f), ax = axesOf(f), o = offerOf(p, styleId()), m = MAKERS[S.maker];
 const up = (opt('front') || {}).upgrade, extra = Object.keys(c.mods).map(Number).concat(specMods(p)).map(id => D.mods[p.id].find(x => x.modification_id === id)).filter(Boolean);
 const parts = [up && up in o.up ? o.up[up] : o.base].concat(extra.map(x => x.price)), price = parts.some(x => x == null) ? null : parts.reduce((a, x) => a + x, 0);
 const good = goodToKnow(p);
 const choose = ax === null ? `<select class="pickitem" data-item="${f.id}" aria-label="${esc(f.name)} item">${ps.map(x => `<option value="${x.id}" ${x === p ? 'selected' : ''}>${esc(x.mfg_sku)} · ${esc(x.description || f.name)}</option>`).join('')}</select>`
  : ax.map(a => `<div class="ax"><span>${a[1]}</span><div class="widths" role="group" aria-label="${a[1]}">${axVals(ps, a).map((v, i) => `<button type="button" class="w" data-fam="${f.id}" data-ax="${a[0]}" data-i="${i}" aria-pressed="${a[2](p) === v}">${esc(axText(a[0], v))}</button>`).join('')}</div></div>`).join('');
 let mods = '';
 if (S.maker === 'cnc' && (D.mods[p.id] || []).length) {
  if (flatCnc()) mods = '<div class="needs">Modifications need assembled cabinets.</div>';
  else {
   const secs = {}, n = Object.keys(c.mods).length; ownChoices(p).forEach(x => { const s = rule(x.modification_id).section || 'Other'; (secs[s] = secs[s] || []).push(x); });
   mods = `<details class="mods" data-mods="${f.id}" ${c.open ? 'open' : ''}><summary>Modifications${n ? ' · ' + n + ' chosen' : ''}</summary>${Object.entries(secs).map(([s, a]) => `<div class="sec">${esc(s)}</div>` + a.map(x => {
    const r = rule(x.modification_id), on = !!c.mods[x.modification_id], id = x.modification_id, warn = [r.needs_drawing ? 'Needs an accurate drawing' : '', r.not_returnable ? 'not returnable' : ''].filter(Boolean).join('; ');
    return `<label><input type="checkbox" data-mod="${id}" data-fam="${f.id}" ${on ? 'checked' : ''}><span>${esc(modName(x))}${x.price != null ? ' · +' + DL.formatMoney(x.price) : ''}${warn ? `<br><span class="nr small">${esc(warn)}</span>` : x.notes ? `<br><span class="mute small">${esc(x.notes)}</span>` : ''}</span></label>` +
     (on && r.sizes ? `<select data-size="${id}" data-fam="${f.id}" aria-label="${esc(r.size_label || 'Size')}"><option value="">${esc(r.size_label || 'Size')}?</option>${r.sizes.map(z => `<option ${c.sizes[id] === z ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select>` : '');
   }).join('')).join('')}</details>`;
  }
 }
 return `<article class="fam" data-card="${f.id}">${picture(f, p)}
  <div><h3>${esc(f.name)}</h3><div class="mute small">${esc(S.maker === 'cnc' ? 'CNC Luxor' : m.name + ' ' + m.line)} · Item <b>${esc(p.mfg_sku)}</b>${p.width && p.kind === 'cabinet' ? ` · ${p.width}" wide${p.height ? ' × ' + p.height + '" high' : ''}` : ''}</div>
   ${choose}${good.length ? `<div class="good"><b>Good to know</b><ul>${good.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}${mods}</div>
  <div class="buy"><div class="price ${price == null ? 'soonprice' : ''}">${price == null ? DL.prices.COMING_SOON : DL.formatMoney(price)}${price == null ? '<small>We price your list when you send it.</small>' : '<small>Your Design Lab price, each.</small>'}</div>
   <div class="qty"><button type="button" data-q="-1" data-fam="${f.id}" aria-label="Fewer">−</button><span>${c.qty}</span><button type="button" data-q="1" data-fam="${f.id}" aria-label="More">+</button></div>
   <button type="button" class="btn gold" data-add="${f.id}">Add to quote</button><div class="added">${esc(c.msg || c.added || '')}</div></div></article>`;
}
function redrawCard(id) {
 const el = document.querySelector('[data-card="' + id + '"]'); if (!el) return;
 keep(() => { const t = document.createElement('template'); t.innerHTML = cardHtml(D.fam[id]); el.replaceWith(t.content); });
 DL.photos.paint(document.querySelector('[data-card="' + id + '"]'));
}
function newLine(pid, qty, own, sizes) {
 return dress({ type: 'product', diy: 1, product_id: pid, own_mods: own || [], mod_sizes: sizes || {}, hinge_side: null, quantity: qty || 1, room: S.room || '', note: '' });
}
function add(fid) {
 const f = D.fam[fid], c = card(f), own = Object.keys(c.mods).map(Number);
 if (own.some(id => rule(id).sizes && !c.sizes[id])) { c.msg = 'Choose a size for your modification first.'; c.open = true; redrawCard(fid); return; }
 const sizes = {}; own.forEach(id => { if (c.sizes[id]) sizes[id] = c.sizes[id]; });
 const line = newLine(c.pid, c.qty, own, sizes);
 if (!DL.cart.add(line)) { setMaker(S.maker); return; }
 c.added = '✓ Added' + (S.room ? ' to ' + S.room : '') + '.'; c.msg = ''; c.qty = 1; c.mods = {}; c.sizes = {}; c.open = false;
 redrawCard(fid); rail(); toast(`Added. Your quote has ${plural(DL.cart.count(), 'item')}.`);
}
let toastT;
function toast(t) { const el = $('toast'); el.innerHTML = `<span>${esc(t)}</span><button type="button" data-go="5">See quote</button>`; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 5000); }

// ---------- quote ----------
const lineOf = id => DL.cart.lines().find(l => l.id === id);
function toeKick(lines) {
 if (S.maker !== 's3' || foreign()) return null;
 const width = lines.reduce((n, l) => { const p = isDiy(l) && D.prod[l.product_id]; return p && p.kind === 'cabinet' && p.room_type !== 'Wall' && !/float/.test(D.fam[p.family_id].slug) ? n + (p.width || 0) * l.quantity : n; }, 0);
 const f = D.bySlug['s3-toe-kick'], tk = f && inLook(f)[0]; if (!width || !tk) return null;
 const need = Math.ceil(width / TOE_BOARD), have = lines.filter(l => l.product_id === tk.id).reduce((n, l) => n + l.quantity, 0);
 return need > have ? { width, need, add: need - have, id: tk.id } : null;
}
function quote() {
 const lines = DL.cart.lines(), body = $('qbody');
 document.querySelectorAll('#sendform [data-pf],#sendform [data-job]').forEach(i => { if (i !== document.activeElement) i.value = (i.dataset.pf ? S.prof[i.dataset.pf] : S.job[i.dataset.job]) || ''; });
 $('jobline').innerHTML = `${S.job.name ? `<b>${esc(S.job.name)}</b>` : ''}${S.prof.name ? `<span class="mute">${esc(S.prof.name)}${S.who === 'trade' && S.prof.biz ? ' · ' + esc(S.prof.biz) : ''}</span>` : ''}`;
 const other = foreign(), none = !lines.length;
 $('send').hidden = none || other; $('specline').innerHTML = none || other || !S.maker ? '' : summary().map(([k, v]) => `<span>${k}: <b>${esc(v)}</b></span>`).join('');
 if (none) { body.innerHTML = '<div class="empty"><h3>Your quote is empty</h3><p class="mute">Pick your cabinets and they\'ll show up here.</p><button class="btn solid" data-go="4" type="button">Pick cabinets</button></div>'; return; }
 if (other) { body.innerHTML = `<div class="empty"><h3>Your cart is in ${esc(DL.cart.look().label || 'another line')}</h3><p class="mute">That line isn't part of DIY today. You can review it in your cart, or choose a manufacturer to start a new quote.</p><a class="btn solid" href="/cart/">Review my cart</a> <button class="btn" data-go="2" type="button">Choose a manufacturer</button></div>`; return; }
 const price = v => v == null ? '' : DL.formatMoney(v), priced = lines.every(l => l.display.unit_price != null);
 const order = S.rooms.filter(r => lines.some(l => l.room === r)).concat(lines.some(l => !l.room) ? [''] : []), grouped = order.some(Boolean);
 const rows = order.map(rm => {
  const mine = lines.filter(l => (l.room || '') === rm), sum = mine.reduce((n, l) => n + (l.display.unit_price || 0) * l.quantity, 0);
  return (grouped ? `<tr class="rh"><td colspan="3">${esc(rm || 'No room yet')}<span>${priced ? price(sum) : plural(mine.reduce((n, l) => n + l.quantity, 0), 'item')}</span></td></tr>` : '') + mine.map(l => {
   const p = D.prod[l.product_id], id = esc(l.id), d = l.display, who = esc(d.sku || d.title), side = p && isDiy(l) && asksSide(p);
   const pick = `<select data-lroom="${id}" aria-label="Room for ${who}"><option value="">No room</option>${S.rooms.map(x => `<option ${x === l.room ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>` +
    (side ? `<select data-lhinge="${id}" aria-label="Hinge side for ${who}"><option value="">Hinge side?</option><option value="L" ${l.hinge_side === 'L' ? 'selected' : ''}>Hinge left</option><option value="R" ${l.hinge_side === 'R' ? 'selected' : ''}>Hinge right</option><option value="?" ${l.hinge_unsure ? 'selected' : ''}>Not sure yet</option></select>` : '') +
    `<input data-lnote="${id}" value="${esc(l.note || '')}" maxlength="80" placeholder="Your note, e.g. left of the sink" aria-label="Note for ${who}">`;
   const spec = p ? specMods(p) : [], mods = p && isDiy(l) && !l.unavailable ? l.modification_ids.map(x => D.mods[p.id].find(y => y.modification_id === x)) : [];
   return `<tr class="line ${l.unavailable ? 'bad' : ''}"><td>${d.sku ? `<b>${esc(d.sku)}</b> · ` : ''}${esc(d.title)} <button type="button" class="rm" data-rm="${id}" aria-label="Remove ${who}">Remove</button>${l.unavailable ? `<span class="why">This one doesn't come in ${esc(lookLabel(door().finish))}. Please remove it.</span>` : ''}${l.upgrade_id ? '<div class="small mute">5-piece drawer fronts</div>' : ''}${mods.map(x => `<div class="small mute">+ ${esc(modName(x))}${l.mod_sizes && l.mod_sizes[x.modification_id] ? ' to ' + esc(l.mod_sizes[x.modification_id]) : ''}${spec.includes(x.modification_id) ? ' (from your specs)' : ''}${rule(x.modification_id).not_returnable ? ' <span class="nr">not returnable</span>' : ''}</div>`).join('')}<div class="ln">${pick}</div></td>
    <td class="r ctl"><div class="qty"><button type="button" data-lq="-1" data-id="${id}" aria-label="One fewer ${who}">−</button><span>${l.quantity}</span><button type="button" data-lq="1" data-id="${id}" aria-label="One more ${who}">+</button></div></td>
    ${priced ? `<td class="r">${l.quantity > 1 ? `<span class="mute small">${price(d.unit_price)} each</span><br>` : ''}<b>${price(d.unit_price * l.quantity)}</b></td>` : ''}</tr>`;
  }).join('');
 }).join('');
 const tk = toeKick(lines);
 body.innerHTML = `<div class="kit" id="kit" hidden></div><table class="qt"><thead><tr><th>Item</th><th class="r">Qty</th>${priced ? '<th class="r">Price</th>' : ''}</tr></thead><tbody>${rows}</tbody></table>
  ${tk ? `<div class="custom"><div><b>Add toe kick boards?</b>You have ${tk.width}" of floor cabinets, which takes ${plural(tk.need, 'board')} (TK8, 94-1/2" long). Leave them out if you're using your own.</div><button type="button" class="btn" data-tk="${tk.id}" data-n="${tk.add}">Add ${plural(tk.add, 'board')}</button></div>` : ''}
  <p class="privacy">Rooms and notes are for you and our team. The manufacturer doesn't get them, so they won't be on your boxes. Hinge sides do go to the manufacturer. <button type="button" class="lnk" id="print">Print my list</button></p>
  <div class="next" style="justify-content:flex-start;margin-top:8px"><button class="btn" data-go="4" type="button">Add more cabinets</button></div>`;
 const total = lines.reduce((n, l) => n + (l.display.unit_price || 0) * l.quantity, 0);
 $('totals').innerHTML = `<div class="totcard"><h3>Your quote</h3><dl><dt>Items</dt><dd>${DL.cart.count()}</dd><dt>Lead time</dt><dd>${esc(leadNow())}</dd><dt>Estimated total</dt><dd>${priced ? price(total) : DL.prices.COMING_SOON}</dd></dl><p>Lead time is counted from payment in full with your signed sample door. Tax and delivery are added on your invoice.${S.who === 'trade' ? ' Trade Partner pricing is applied on your invoice.' : ''}${S.glove ? ' White glove requested: we\'ll contact you about custom sizes.' : ''}</p></div>`;
 $('samp5').innerHTML = sampBox();
 const kit = $('kit'); DL.kitchen.render(kit);
}
// Everything the order tables have no column for goes to our team as readable text, most important first.
function notesText(lines) {
 const p = S.prof, out = ['DIY quote: ' + S.job.name.trim()], t = v => (v || '').trim();
 if (S.who === 'trade') out.push('Trade Partner: ' + t(p.biz) + ', ' + t(p.web) + ' (please verify)');
 if (S.glove) out.push('WHITE GLOVE requested: needs a size that isn\'t standard.');
 if (t(S.job.msg)) out.push('Customer says: ' + t(S.job.msg));
 out.push(summary().map(([k, v]) => k + ': ' + v).join('; '), 'Lead time shown: ' + leadNow());
 const diy = lines.filter(isDiy), sku = l => l.display.sku;
 const cuts = [].concat(...diy.map(l => Object.entries(l.mod_sizes || {}).filter(([id]) => l.modification_ids.includes(+id)).map(([id, z]) => sku(l) + ' ' + (rule(id).short_name || '') + ' to ' + z)));
 if (cuts.length) out.push('Sizes for modifications: ' + cuts.join('; '));
 const unsure = diy.filter(l => l.hinge_unsure).map(sku); if (unsure.length) out.push('Customer is not sure of the hinge side: ' + unsure.join(', '));
 const sides = diy.filter(l => l.hinge_side && (D.prod[l.product_id] || {}).hinge === 'Order L or R').map(l => sku(l) + ' ' + (l.hinge_side === 'L' ? 'left' : 'right')); if (sides.length) out.push('Order side: ' + sides.join(', '));
 if (lines.some(l => l.room || l.note)) S.rooms.concat('').forEach(r => { const m = lines.filter(l => (l.room || '') === r); if (m.length) out.push((r || 'No room') + ': ' + m.map(l => l.quantity + ' x ' + (sku(l) || l.display.title) + (l.note ? ' (' + l.note + ')' : '')).join('; ')); });
 return out.join('\n');
}
function send(e) {
 e.preventDefault();
 const err = $('senderr'), btn = $('sendbtn'), lines = DL.cart.lines(), miss = missing(true), say = t => { err.textContent = t; err.scrollIntoView({ block: 'center' }); };
 err.textContent = '';
 if (!lines.length || btn.disabled) return;
 if (miss.length) return say('Please add ' + andList(miss) + '.' + (S.who === 'trade' && miss.some(m => /business|website/.test(m)) ? ' Your business details are on the Start page.' : ''));
 if (lines.some(l => l.unavailable)) return say('Please remove the cabinets that don\'t come in your door style.');
 const open = lines.filter(l => isDiy(l) && D.prod[l.product_id] && asksSide(D.prod[l.product_id]) && !l.hinge_side && !l.hinge_unsure);
 if (open.length) return say('Choose a hinge side for ' + andList(open.map(l => l.display.sku)) + ', or pick "Not sure yet".');
 const j = S.job, t = v => (v || '').trim(), prof = S.prof;
 btn.disabled = true; btn.textContent = 'Sending…';
 const done = () => { btn.disabled = false; btn.textContent = 'Request Pro Review'; };
 sb.rpc('place_order', {
  p_items: lines.map(l => l.type === 'collection' ? { type: 'collection', collection_id: l.collection_id, finish_id: l.finish_id, quantity: l.quantity }
   : { type: 'product', product_id: l.product_id, finish_id: l.finish_id, upgrade_id: l.upgrade_id || null, hinge_side: l.hinge_side || null, modification_ids: l.modification_ids || [], quantity: l.quantity }),
  p_contact: { name: t(prof.name), email: t(prof.email), phone: t(prof.phone) || null, address: t(j.line1) || t(j.city) || t(j.zip) ? { line1: t(j.line1), city: t(j.city), state: t(j.state).toUpperCase(), zip: t(j.zip) } : null },
  p_notes: notesText(lines)
 }).then(r => {
  done();
  if (r.error) return say((r.error.message || 'Something went wrong.') + ' Your list is still here, so please try again.');
  finished(r.data, lines);
 }, () => { done(); say('We couldn\'t reach our server. Your list is still here, so please try again.'); });
}
function finished(res, lines) {
 const f = D.fin[door().finish], s = D.style[f.door_style_id], n = lines.reduce((a, l) => a + l.quantity, 0);
 $('doneview').innerHTML = `<div class="eyebrow">Quote request sent</div><h2 class="num" tabindex="-1" id="donet">Thank you, ${esc(S.prof.name.trim().split(/\s+/)[0])}.</h2>
  <p>We have your request for <b>${esc(S.job.name)}</b>: ${plural(n, 'item')} in ${esc(lookLabel(f.id))}. Your request number is <b>${esc(String(res.order_number))}</b>. We'll contact you at <b>${esc(S.prof.email.trim())}</b>.</p>
  <div class="track"><h3>What happens next</h3><ol>${[['Pro Review', 'We check every cabinet, size and hinge side. If something looks off, we contact you first.', 'Design Lab'], ['Sample door', 'Order it now, sign the label when it arrives, and email us a photo.', 'You'], ['Invoice', 'It comes with your lead time and how to pay. Nothing is charged until you approve it.', 'Design Lab'], ['Order placed', 'Once you\'ve paid and we have your signed sample, we order your cabinets.', 'Design Lab']].map((x, i) => `<li class="${i ? '' : 'now'}"><i>${i + 1}</i><div><span class="who2">${x[2]}</span>${x[0]}<span>${x[1]}</span></div></li>`).join('')}</ol></div>
  <div class="next" style="justify-content:flex-start"><a class="btn gold" href="/samples/?style=${encodeURIComponent(s.code)}&finish=${encodeURIComponent(f.code)}">Order my sample door</a><button type="button" class="btn" data-go="1">Start another quote</button></div>`;
 quiet = true; DL.cart.clear(); quiet = false;
 S.job = {}; S.rooms = []; S.room = ''; S.glove = false; save(); rail();
 $('quoteview').hidden = true; $('doneview').hidden = false; window.scrollTo(0, 0); $('donet').focus({ preventScroll: true });
}

// ---------- events ----------
page.addEventListener('click', e => {
 if (e.target === dlg) { dlg.close(); return; }
 const t = e.target.closest('button'); if (!t || !ready) return;
 const d = t.dataset;
 if (d.scroll) $(d.scroll).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
 else if (d.go) { $('toast').hidden = true; go(+d.go); }
 else if ('close' in d) dlg.close();
 else if (d.who) { S.who = d.who; startMsg = ''; save(); render(); }
 else if (d.jroom) { const x = d.jroom, i = S.rooms.indexOf(x); if (i < 0) S.rooms.push(x); else { S.rooms.splice(i, 1); if (S.room === x) S.room = ''; const ls = DL.cart.lines(); if (ls.some(l => l.room === x)) { ls.forEach(l => { if (l.room === x) l.room = ''; }); DL.cart.replace(ls); } } save(); render(); }
 else if ('addroom' in d) putRoom(t.parentNode.querySelector('input'));
 else if (t.id === 'jobgo') { const m = missing(); if (m.length) { startMsg = 'Please add ' + andList(m) + '.'; render(); return; } if (!S.room) S.room = S.rooms[0] || ''; go(2); }
 else if (d.maker) setMaker(d.maker);
 else if (d.fresh) { dlg.close(); DL.cart.clear(); S.maker = d.fresh; S.spec = defSpec(d.fresh); S.cat = 'Base'; save(); render(); }
 else if (d.info) info(d.info);
 else if (d.seedoor) doorD(d.seedoor);
 else if (d.usedoor) { dlg.close(); setSpec('door', d.usedoor); }
 else if (d.spec) setSpec(d.spec, d.val);
 else if (d.zoom) { openD(`<h3 id="dlgt">${esc(d.cap)}</h3><div class="dbig one"><div class="dphoto" style="background-size:contain;background-position:center;background-repeat:no-repeat" data-photo="${esc(d.zoom)}"></div></div>`); DL.photos.paint(dlg); }
 else if (d.room !== undefined) { S.room = d.room; save(); render(); }
 else if (t.id === 'glove') { S.glove = !S.glove; save(); render(); }
 else if (d.v) { S.view = d.v; save(); render(); }
 else if (d.cat) { S.cat = d.cat; find = ''; $('find').value = ''; height = ''; shown = 12; save(); render(); }
 else if (d.ht !== undefined) { height = d.ht ? +d.ht : ''; render(); }
 else if (t.id === 'more') { shown += 12; render(); }
 else if (d.ax) { pickAxis(D.fam[d.fam], d.ax, +d.i); redrawCard(d.fam); }
 else if (d.q) { const c = card(D.fam[d.fam]); c.qty = Math.max(1, Math.min(99, c.qty + +d.q)); c.added = ''; redrawCard(d.fam); }
 else if (d.add) add(d.add);
 else if (d.lq) { const l = lineOf(d.id); if (l) DL.cart.setQuantity(d.id, l.quantity + +d.lq); }
 else if (d.rm) DL.cart.remove(d.rm);
 else if (d.tk) { const l = newLine(+d.tk, +d.n); l.room = ''; DL.cart.add(l); }
 else if (t.id === 'print') window.print();
});
page.addEventListener('input', e => {
 const t = e.target, d = t.dataset;
 if (d.pf) { S.prof[d.pf] = t.value; save(); }
 else if (d.job) { S.job[d.job] = t.value; save(); }
 else if (d.lnote) { quiet = true; DL.cart.update(d.lnote, l => { l.note = t.value; }); quiet = false; }
 else if (t.id === 'find') { find = t.value; shown = 12; render(); }
});
page.addEventListener('change', e => {
 const t = e.target, d = t.dataset;
 if (d.lroom) DL.cart.update(d.lroom, l => { l.room = t.value; });
 else if (d.lhinge) DL.cart.update(d.lhinge, l => { l.hinge_side = t.value === 'L' || t.value === 'R' ? t.value : null; l.hinge_unsure = t.value === '?' ? 1 : 0; });
 else if (d.item) { setPick(D.fam[d.item], D.prod[t.value]); redrawCard(d.item); }
 else if (d.mod) {
  const c = card(D.fam[d.fam]), id = +d.mod, g = rule(id).pick_one; c.open = true; c.msg = '';
  if (t.checked) { Object.keys(c.mods).forEach(k => { if (g && rule(k).pick_one === g) delete c.mods[k]; }); c.mods[id] = 1; } else delete c.mods[id];
  redrawCard(d.fam);
 }
 else if (d.size) { const c = card(D.fam[d.fam]); c.sizes[d.size] = t.value; c.msg = ''; redrawCard(d.fam); }
});
page.addEventListener('dl-photo-painted', e => { e.target.innerHTML = ''; });
page.addEventListener('toggle', e => { const id = e.target.dataset && e.target.dataset.mods; if (id) card(D.fam[id]).open = e.target.open; }, true);
page.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.newroom !== undefined) { e.preventDefault(); putRoom(e.target); } });
$('sendform').addEventListener('submit', send);
window.addEventListener('popstate', () => { if (ready) route('pop'); });
// Another tab, or a designer helping live, changed the list.
DL.cart.onChange(() => { if (!ready || quiet) return; adoptCart(); sync(); save(); if (step === 5 && $('doneview').hidden) render(); else rail(); });

// ---------- go ----------
$('flow').innerHTML = FLOW.map((f, i) => `<div class="${f[2] ? '' : 'us'}"><b>${i + 1}</b><strong>${esc(f[0])}</strong><span>${esc(f[1])}</span>${f[3] ? `<span class="lt">${esc(f[3])}</span>` : ''}<em>${f[2] ? 'You' : 'Design Lab'}</em></div>`).join('');
load().then(() => {
 ready = true; $('loading').hidden = true;
 adoptCart(); sync(); route('replace');
 DL.photos.load().then(rows => { D.photos = rows; if (step === 4) render(); });
 // Already signed in: fill in what we know.
 sb.auth.getSession().then(r => {
  const u = r.data && r.data.session && r.data.session.user; if (!u) return;
  sb.from('profiles').select('full_name,phone').eq('id', u.id).maybeSingle().then(x => {
   const p = x.data || {}, a = S.prof; a.email = a.email || u.email || ''; a.name = a.name || p.full_name || ''; a.phone = a.phone || p.phone || ''; save(); if (step === 1 || step === 5) render();
  });
 });
}).catch(err => { $('loading').textContent = 'Sorry, the catalog could not be loaded. Please refresh the page.'; console.error(err); });
window.addEventListener('load', () => { if (DL.help) DL.help.mount($('live-help')); });
})();
