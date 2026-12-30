/* DIY quote builder. The page's own choices (contact, job, rooms, maker, specs) live in localStorage `dl_diy_v1`;
   the cabinets live in the shared cart (DL.cart), so the header count, live help and /cart/ all see the same list.
   S.q is the quote on our server: started (this device holds its key) or saved to the customer's account (account.js). */
(function () {
'use strict';
const DL = window.DL, sb = DL.supabase, AC = DL.account, esc = DL.escapeHtml, IMG = '/diy-wizard/img/', KEY = 'dl_diy_v1';
const $ = id => document.getElementById(id);
const page = document.querySelector('.diy');
const PRICENOTE = 'Prices can change until you approve your quote with your sample.';
const CONCIERGE = '/concierge/', CONTACT = '/connect/';

// ---------- what we offer in DIY (first release) ----------
const STEPS = [['Start', '★', ''], ['Manufacturer', '1', 'mfr'], ['Specs', '2', 'specs'], ['Cabinets', '2', 'cabinets'], ['Quote', '3', 'quote']];
const FLOW = [
 ['Create your quote', 'Choose who builds your cabinets, your specifications, then each cabinet by size.', 1, 'Lead times are posted with each manufacturer.'],
 ['Order your sample', 'Request a required sample for approval to begin the ordering process, or choose to save your quote for 30 days.', 1],
 ['Approve your sample', 'Sign the label and send us a photo. That approves your color and your quote.', 1],
 ['Pay your invoice', 'We send it once your sample is approved. You pay on QuickBooks\' secure page.', 1],
 ['We order your cabinets', 'The Pro Team assigns a job manager, reviews your quote, submits the order, and sends your confirmation to you with your estimated ship week.', 0, '', '(See Delivery Procedures on our <a href="/resources/">Resources page</a>.)']];

const TFL = 'Thermal Fused Laminate';
// What a door's pop-up says: door style first, then the finish.
const says = (style, finish) => [['Door style', style], ['Finish', finish]];
const lux = (id, b, s, key, mat) => ({ id: key, finish: id, b, s, img: 'door-luxor-' + key + '-md.webp', lg: 'door-luxor-' + key + '-lg.webp', facts: says('Luxor shaker w/Soft Close Hinges', b + ': ' + s + (mat ? ', ' + mat : '')) });
const glen = (id, b, s, key, mat, hex) => ({ id: key, finish: id, b, s, hex, img: 'door-glencove-' + key + '-md.webp', lg: 'door-glencove-' + key + '-lg.webp', facts: says('Glencove shaker w/Soft Close Hinges', b + ': ' + s + (mat ? ', ' + mat : '')) });
const amer = (id, b, key, hex) => ({ id: key, finish: id, b, s: 'Painted', hex, img: 'door-american-' + key + '-md.webp', lg: 'door-american-' + key + '-lg.webp', facts: says('Loveland shaker', b + ': Painted, solid maple frame with an HDF center panel'), nb: 'Handles aren\'t included.' });
// mat: what it's made of, when it isn't TFL.
const euro = (id, finish, style, color, s, key, sw, mat) => ({ id, finish, b: style + ' · ' + color, s, img: 'door-' + key + '-md.webp', lg: 'door-' + key + '-lg.webp', sw, facts: says(style + ' w/Soft Close Hinges', color + ': ' + (mat || TFL + ' (TFL)')) });

// finish / vendor / upgrade ids are the catalog's own.
// The keys are saved inside customers' quotes, so never rename one. Each entry is one card on the Manufacturer step.
const TALL = 'If you select slab drawer fronts, the bottom tall drawer fronts will come 5-piece automatically.';
const MAKERS = {
 cnc: { name: 'CNC Cabinetry', line: 'Luxor Series', box: '.5" Framed Plywood', short: 'CNC Luxor', vendor: 1, img: 'room-cnc.webp', level: 1, lead: [['Flat-pack', '1–2 weeks'], ['Assembled', '2–3 weeks']], blurb: 'A classic shaker style, Semi-Overlay framed construction, five finishes.',
  facts: [['Door', 'Shaker with a 2-1/2" wide frame (stiles and rails)'], ['Door material', 'Stained wood, or MDF when painted'], ['Overlay', 'Semi-Overlay, 1/2" of cabinet frame shows'], ['Box', '1/2" plywood, light maple interior'], ['Drawers', '5/8" solid wood dovetail, soft-close undermount glides'], ['Finishes', 'Smoky Grey, Misty Grey, Harvest, White, Espresso']],
  note: 'Special note: Luxor is available with either slab or 5-piece drawer fronts. ' + TALL },
 glen: { name: 'CNC Cabinetry', line: 'Glencove Series', box: '.5" Framed Plywood', short: 'CNC Glencove', vendor: 1, img: 'room-glencove.webp', level: 1, lead: [['Flat-pack', '1–2 weeks'], ['Assembled', '2–3 weeks']], blurb: 'The same classic shaker with full overlay doors and matching 5-piece drawer fronts.',
  facts: [['Door', 'Shaker with a 2-1/2" wide frame (stiles and rails)'], ['Door material', 'Stained wood, or MDF when painted'], ['Overlay', 'Full, 1/4" of cabinet frame shows'], ['Box', '1/2" plywood, light maple interior'], ['Drawers', '5/8" solid wood dovetail, full-extension soft-close undermount glides'], ['Finishes', 'Saddle, Sleek White']] },
 amer: { name: 'STRUCTURE|3', line: 'American Series', box: '.5" Framed Plywood', vendor: 2, img: 'room-american.webp', level: 1, lead: [['Flat-pack', '1–2 weeks'], ['Assembled', '2–3 weeks']], blurb: 'All-Plywood Framed Cabinet, Full-Overlay Shaker Door, Painted Colors',
  facts: [['Door', 'Loveland shaker with a 3" wide frame (stiles and rails)'], ['Door material', 'Painted, solid maple frame with an HDF center panel'], ['Overlay', 'Full, 1/4" of cabinet frame shows'], ['Box', '1/2" plywood, white interior'], ['Drawers', 'Solid wood dovetail, full-extension soft-close undermount glides'], ['Finishes', 'Painted']] },
 s3: { name: 'STRUCTURE|3', line: 'Euro Series', box: '.75" Frameless Plywood', vendor: 2, img: 'room-s3.webp', level: 2, lead: [['Flat-pack', '1–2 weeks'], ['Assembled', '2–3 weeks']], blurb: 'All-Plywood Frameless Cabinet, Full-Overlay Slab or Slim Shaker Door, ' + TFL + ' (TFL) and Supermatte Lacquer',
  facts: [['Door', 'Aspen flat slab, or Vail slim shaker'], ['Door material', TFL + ' (TFL), or Supermatte Lacquer for Bone'], ['Overlay', 'Doors and drawer fronts cover 99% of the face of the cabinet'], ['Box', '3/4" frameless eucalyptus plywood with 2 interior melamine colors (White and Grey)'], ['Drawers', 'White or Grey, double-wall steel with undermount full-extension soft-close guides'], ['Cabinet ends', 'Unfinished. End panels are sold separately'], ['Finishes', 'Light Oak, Walnut, Horizon, Bone, Strata']] }
};
const isCnc = () => !!S.maker && MAKERS[S.maker].vendor === 1;
const fullName = m => MAKERS[m].name + ' ' + MAKERS[m].line;
// mods: catalog modification ids this choice adds to every cabinet that takes them.
// Every CNC line has the same box, so the same interior, toe kick and drawers.
const CNC_BOX = toe => [
  { id: 'interior', t: 'Interior', row: 1, pics: 1, opts: [
   { id: 'std', b: 'Light maple', s: 'Standard. Laminated interior.', img: 'spec-maple-interior.webp' }, { id: 'fin', b: 'Finished interior', s: 'Matches your door color. Drawers stay unfinished. Upgrade, priced per cabinet.', mods: [14, 15, 16], img: 'spec-finished-interior.webp' }] },
  { id: 'toe', t: 'Toe kick', row: 1, pics: 1, info: 'toe', note: 'Want a flush or deeper recessed toe kick? Add it to a single base cabinet on the next step, under Modifications.', opts: [
   { id: 'std', b: 'Standard', s: '4-1/2" tall, set back 3". Built into each base.', imgf: toe }, { id: 'cut', b: 'Cut off', s: 'For your own base or legs. Priced per base.', mods: [17], img: 'toe-cut.webp' }] },
  { id: 'drawer', t: 'Drawer system', fixed: '5/8" solid wood dovetail drawers on soft-close undermount glides. Included on every cabinet.', imgs: [['spec-dovetail.webp', 'Dovetail drawer box'], ['spec-softclose.webp', 'Soft-close hinges and glides']] }
];
const CNC_BUILD = { id: 'build', t: 'Assembled or flat-pack', row: 1, opts: [{ id: 'asm', b: 'Assembled', s: 'Ships in 2–3 weeks. Built at the factory.', info: 'asm', lead: '2–3 weeks' }, { id: 'flat', b: 'Flat-pack', s: 'Ships in 1–2 weeks. You put it together.', info: 'flat', lead: '1–2 weeks' }] };
const SPECS = {
 cnc: [
  CNC_BUILD,
  { id: 'door', t: 'Door Style Specifications', short: 'Door style', door: 1, opts: [
   lux(1, 'Smoky Grey', 'Stained', 'smoky', 'birch door'), lux(2, 'Misty Grey', 'Painted', 'misty', 'MDF door'),
   lux(3, 'Harvest', 'Stained', 'harvest'), lux(4, 'White', 'Painted', 'white', 'MDF door'), lux(5, 'Espresso', 'Stained', 'espresso', 'birch door')] },
  { id: 'front', t: 'Drawer front', info: 'front', note: TALL, row: 1, pics: 1, opts: [
   { id: 'std', b: 'Slab', s: 'Standard', imgf: f => 'cnc-2d2-std-' + f + '.webp', c: 1 }, { id: '5p', b: '5-piece', s: 'Matches the door. Upgrade, priced per cabinet.', imgf: f => 'cnc-2d2-5p-' + f + '.webp', c: 1, upgrade: 1 }] },
  ...CNC_BOX(f => 'toe-std-' + f + '.webp')
 ],
 glen: [
  CNC_BUILD,
  { id: 'door', t: 'Door Style Specifications', short: 'Door style', door: 1, opts: [
   glen(7, 'Saddle', 'Stained', 'saddle', 'birch door', '#8b5a2b'), glen(6, 'Sleek White', 'Painted', 'sleek', 'MDF door', '#efeadb')] },
  { id: 'front', t: 'Drawer front', fixed: '5-piece shaker, matches your door. Included.', sum: '5-piece, matches door' },
  ...CNC_BOX(() => 'toe-std-white.webp')
 ],
 amer: [
  { id: 'build', t: 'Assembled or flat-pack', row: 1, opts: [{ id: 'flat', b: 'Flat-pack', s: 'Ships in 1–2 weeks. You put it together.', info: 'flat', lead: '1–2 weeks' }, { id: 'asm', b: 'Assembled', s: 'Ships in 2–3 weeks. Built before it ships.', info: 'asm', lead: '2–3 weeks' }] },
  { id: 'door', t: 'Door Style Specifications', short: 'Door style', door: 1, opts: [
   amer(45, 'Modern White', 'white', '#F2F0EB'), amer(46, 'Vert Green', 'green', '#7E8F7E'), amer(47, 'Ocean Blue', 'blue', '#3E5573'), amer(49, 'Misty Grey', 'misty', '#CFC6BB')] },
  { id: 'front', t: 'Drawer front', fixed: '5-piece shaker, matches your door. Included.', sum: '5-piece, matches door' },
  { id: 'interior', t: 'Interior', fixed: 'White interior. Included.', sum: 'White' },
  { id: 'toe', t: 'Toe kick', fixed: 'Toe kick boards (TK8) come in 8 ft lengths. Add the number you need from the Trim list.', sum: 'Toe kick board, sold separately', extra: 1 },
  { id: 'drawer', t: 'Drawer system', fixed: 'Solid wood dovetail drawers on full-extension soft-close undermount glides. Included.', sum: 'Dovetail, soft-close' }
 ],
 s3: [
  { id: 'build', t: 'Assembled or flat-pack', row: 1, opts: [{ id: 'flat', b: 'Flat-pack', s: 'Ships in 1–2 weeks. You put it together.', info: 'flat', lead: '1–2 weeks' }, { id: 'asm', b: 'Assembled', s: 'Ships in 2–3 weeks. Built before it ships.', info: 'asm', lead: '2–3 weeks' }] },
  { id: 'door', t: 'Door Style Specifications', short: 'Door style', door: 1, opts: [
   euro('aspen-lo', 18, 'Aspen', 'Light Oak', 'Slab door', 'aspen-lightoak', 'sw-lightoak.webp'), euro('aspen-wal', 48, 'Aspen', 'Walnut', 'Slab door', 'aspen-walnut', 'sw-walnut.webp'),
   euro('aspen-hz', 21, 'Aspen', 'Horizon', 'Slab door', 'aspen-horizon', 'sw-horizon.webp'),
   euro('aspen-bone', 30, 'Aspen', 'Bone', 'Slab door, Supermatte Lacquer', 'aspen-bone', 'sw-bone.webp', 'Supermatte Lacquer'), euro('vail-st', 22, 'Vail', 'Strata', 'Slim shaker', 'vail-strata', 'sw-strata-slim.webp')] },
  { id: 'front', t: 'Drawer front', fixed: 'Matches your door style.', sum: 'Matches door' },
  { id: 'interior', t: 'Interior', row: 1, opts: [{ id: 'white', b: 'White melamine', s: 'Standard.' }, { id: 'grey', b: 'Grey melamine', s: 'Same price as white.' }],
   imgs: [['s3-interior-grey.webp', 'Grey melamine interior'], ['s3-drawers-grey.webp', 'Grey steel drawers come with it']], note: 'The outside ends of the cabinets come unfinished. Where an end will show, add an end panel from Panels and fillers. They\'re sold separately.' },
  { id: 'toe', t: 'Toe kick', fixed: 'Cabinets stand on adjustable legs behind a 4-1/2" toe kick board (TK8, 8 ft). Your quote works out how many boards you need.', sum: 'Legs + toe kick board', imgs: [['s3-1d.webp', 'Adjustable legs under the box']] },
  { id: 'drawer', t: 'Drawer system', row: 1, opts: [{ id: 'steel', b: 'Double-wall steel', s: 'Soft-close full-extension runners rated 110 lb. White, or grey with the grey interior.' }, { id: 'ply', b: 'Plywood drawers', s: 'Soft-close. Lower price.' }] }
 ]
};
const INFO = {
 asm: ['Assembled Option', 'Your cabinets arrive already built. Doors, drawers and hinges are on.', ['Quickest to install: move them in, set them and level them.', 'Boxes are bulky, so plan room to receive and store them.', 'Takes longer to arrive than flat-pack.'], '', 1],
 flat: ['Flat-pack Option', 'Your cabinets arrive as parts in flat boxes, and you put each one together before installing it.', ['It\'s the same line and door style as assembled.', 'Arrives sooner and is easier to move and store.', 'Allow time to build each cabinet, or have your installer do it.', 'CNC\'s modifications are only available on assembled cabinets.', 'Shipping costs are less but negated because you need to pay someone to assemble them on site.'], '', 1],
 front: ['Slab or 5-piece drawer fronts', 'This is the face of each drawer.', ['Slab is one flat piece. It\'s the standard, and it\'s easy to wipe clean.', TALL, '5-piece has a frame and center panel, so the drawers match your shaker doors.']],
 toe: ['What is a toe kick?', 'It\'s the low, set-back space at the bottom of a base cabinet that gives your feet room when you stand at the counter.', ['Standard is 4-1/2" tall and set back 3".', 'Cut off removes it, for when you\'re building your own base or using legs.', 'Two more are modifications you add to a single base cabinet: flush, with no setback, so it looks more like furniture, and deeper recessed, set back up to 6".'], 'toe-std-harvest.webp']
};
// [name, price level, picture]. Glencove joins this list by itself while it's switched off in the catalog.
const SOON = [['STRUCTURE|3 Closets', 2, 'soon-closets.webp'], ['CNC Dover', 1, 'soon-dover-md.webp'], ['CNC Broadway', 3, 'soon-broadway-md.webp'], ['STRUCTURE|3 Denver', 3, 'soon-denver-md.webp'], ['CNC Versailles+', 5, 'soon-versailles-md.webp'], ['CNC Sydney+', 5, 'soon-sydney-md.webp']];
const SOON_AS = { glen: ['CNC Glencove', 1, 'door-glencove-saddle-md.webp'] };
const ROOMS = ['Kitchen', 'Bathroom', 'Laundry', 'Closet', 'Garage'];
const CATS = ['Base', 'Sink', 'Corner', 'Specialty', 'Wall', 'Tall', 'Bath vanities', 'Panels and fillers', 'Trim', 'Accessories'];
// Steel and plywood drawer bases are separate families; the spec picks which one shows.
const STEEL = ['s3-drawer-base', 's3-vanity-drawers'], PLY = STEEL.map(s => s + '-ply');
const TOE_BOARD = 94.5;
const CHANGES = 'Prices can change until you approve your quote.';   // Concierge says the same

// ---------- state ----------
const blank = () => ({ who: '', prof: {}, job: {}, rooms: [], room: '', glove: false, maker: null, spec: {}, cat: 'Base', view: 'out', q: null });
let S = blank();
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} touch(); }
const cards = {};                       // per family on the cabinets page: { pid, qty, mods:{id:1}, sizes:{id:'9″'} }
let A = { signed_in: false }, bot = null, after = null, past = {}, applying = false, busyNow = false;   // who's signed in; the robot check; where to go after Start
let review = false, step = 1, find = '', height = '', startMsg = '', specMsg = '', shown = 12, quiet = false, ready = false;
const D = { fam: {}, bySlug: {}, byFam: {}, prod: {}, offer: {}, fin: {}, style: {}, mods: {}, rules: {}, photos: [] };

const grp = id => SPECS[S.maker].find(g => g.id === id);
const opt = id => { const g = grp(id); return g && g.opts ? g.opts.find(o => o.id === S.spec[id]) || g.opts[0] : null; };
const door = () => opt('door');
const styleId = () => D.fin[door().finish].door_style_id;
const finName = () => D.fin[door().finish].name;
const lookLabel = fid => D.style[D.fin[fid].door_style_id].name + ' · ' + D.fin[fid].name;
const flatCnc = () => isCnc() && S.spec.build === 'flat';
const defSpec = m => Object.fromEntries(SPECS[m].filter(g => g.opts).map(g => [g.id, g.opts[0].id]));
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const t = v => (v || '').trim();
const leadNow = () => { const o = opt('build'); return o.b + ', ' + o.lead; };

// ---------- catalog ----------
function load() {
 const styles = [], all = (t, cols, more) => DL.fetchAll((a, b) => more(sb.from(t).select(cols)).range(a, b));
 const optIds = [].concat(...Object.values(SPECS).map(gs => gs.find(g => g.id === 'door').opts.map(o => o.finish)));
 return sb.from('finishes').select('id,code,name,swatch_hex,door_style_id,price_pending').in('id', optIds).eq('is_active', true).then(r => {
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
  // A door style switched off in the catalog has no offers: leave out its doors, and the whole line when none are left.
  const sold = new Set(r[3].filter(o => o.upgrade_id == null).map(o => o.door_style_id));
  Object.keys(SPECS).forEach(k => {
   const g = SPECS[k].find(x => x.id === 'door'); g.opts = g.opts.filter(o => { const sid = D.fin[o.finish].door_style_id; return D.style[sid] && sold.has(sid); });
   g.opts.forEach(o => { if (D.fin[o.finish].price_pending) o.s += '. Price confirmed by our team.'; });   // sold, but we don't have this color's price yet
   if (k === 'amer') MAKERS.amer.facts.find(f => f[0] === 'Finishes')[1] = g.opts.map(o => o.b).join(', ');   // only the colors that are on in the catalog
   if (k === 'amer' && !g.opts.some(o => o.id === 'blue')) MAKERS.amer.img = 'room-american-white.webp';   // the usual picture is a blue kitchen
   if (g.opts.length) return;
   delete SPECS[k]; delete MAKERS[k]; if (SOON_AS[k]) SOON.unshift(SOON_AS[k]);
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
 if (!isCnc() || flatCnc()) return [];
 const have = (D.mods[p.id] || []).map(m => m.modification_id);
 return ['interior', 'toe'].reduce((a, g) => a.concat(((opt(g) || {}).mods || []).filter(id => have.includes(id))), []);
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
 if (!o) { l.unavailable = true; l.modification_ids = l.modification_ids || []; l.display = l.display || { title: l.code || 'This cabinet', detail: '', sku: l.code || '', image: null, link: '/diy-wizard/', unit_price: null }; return l; }
 delete l.unavailable;
 // l.up, l.skip: what Design Lab set differently from the specs on this one cabinet.
 const up = 'up' in l ? l.up : (opt('front') || {}).upgrade, spec = specMods(p).filter(id => !(l.skip || []).includes(id)), own = ownChoices(p);
 l.upgrade_id = up && up in o.up ? up : null;
 l.own_mods = (l.own_mods || []).filter(id => own.some(m => m.modification_id === id));
 l.modification_ids = l.own_mods.concat(spec);
 const mods = l.modification_ids.map(id => D.mods[p.id].find(m => m.modification_id === id));
 const parts = [D.fin[l.finish_id].price_pending ? null : l.upgrade_id ? o.up[l.upgrade_id] : o.base].concat(mods.map(m => m.price));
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
 const p = D.prod[l.product_id]; if (!p || S.maker !== 's3' || l.keep) return;
 const slug = D.fam[p.family_id].slug, ply = S.spec.drawer === 'ply', i = (ply ? STEEL : PLY).indexOf(slug);
 if (i < 0) return;
 const f = D.bySlug[(ply ? PLY : STEEL)[i]], want = ply ? p.mfg_sku + 'PLY' : p.mfg_sku.replace(/PLY$/, '');
 const mate = f && (D.byFam[f.id] || []).find(x => x.mfg_sku === want);
 if (mate) l.product_id = mate.id;
}
function adoptCart() {
 if (S.maker && !SPECS[S.maker]) { S.maker = null; S.spec = {}; }   // its line was switched off since last time
 const k = DL.cart.look(), m = k && makerOfFinish(k.finish_id);
 if (m) { if (S.maker !== m) { S.maker = m; S.spec = defSpec(m); } S.spec.door = grp('door').opts.find(o => o.finish === k.finish_id).id; }
 if (S.maker) { const d = defSpec(S.maker); grpIds().forEach(id => { if (!grp(id).opts.some(o => o.id === S.spec[id])) S.spec[id] = d[id]; }); }
 DL.cart.lines().forEach(l => { if (l.room && !S.rooms.includes(l.room)) S.rooms.push(l.room); });
}
const grpIds = () => SPECS[S.maker].filter(g => g.opts).map(g => g.id);

// ---------- steps ----------
const urlFor = n => '/diy-wizard/' + (STEPS[n - 1][2] ? '?step=' + STEPS[n - 1][2] : '');
function go(n, how) {
 if (n === 5 && !S.q && foreign()) return location.replace('/cart/?other=1');   // a door that isn't part of DIY
 if (n > 1 && !canShop()) { after = after || n; n = 1; }
 if ((n === 3 || n === 4) && !S.maker) n = 2;
 if (n > 1) after = null;
 step = n; review = false; startMsg = n === 1 && after ? (S.q ? 'Sign in to open your saved quote.' : 'Fill out steps 1 and 2 to start picking cabinets.') : ''; specMsg = '';
 $('quoteview').hidden = false; $('doneview').hidden = true;
 if (how !== 'pop') history[how === 'replace' ? 'replaceState' : 'pushState'](null, '', urlFor(n));
 render(); window.scrollTo(0, 0); save();
 if (startMsg && !$('startnew').hidden) $('startnew').scrollIntoView();
}
function route(how) {
 const q = new URLSearchParams(location.search), want = q.get('step') === 'style' ? 'specs' : q.get('step') || '';
 const f = D.bySlug[q.get('family')];
 if (f && D.byFam[f.id] && !canShop()) { after = f.slug; return go(1, how); }
 if (f && D.byFam[f.id]) {
  // Luxor and Glencove share their cabinets: stay with the line that's already chosen.
  const m = Object.keys(MAKERS).sort((a, b) => (b === S.maker) - (a === S.maker)).find(k => SPECS[k].find(g => g.id === 'door').opts.some(o => D.byFam[f.id].some(p => offerOf(p, D.fin[o.finish].door_style_id))));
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
 $('rail').innerHTML = STEPS.map((s, i) => `<li><button type="button" data-go="${i + 1}" ${i && !canShop() ? 'disabled' : ''} ${step === i + 1 ? 'aria-current="step"' : ''} class="${i + 1 < step ? 'done' : ''}"><i>${i + 1 < step ? '✓' : s[1]}</i>${s[0]}</button></li>`).join('') +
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
 home: [['name', 'Name', 0, 'autocomplete="name"'], ['phone', 'Phone', 0, 'type="tel" autocomplete="tel"'], ['email', 'Email', 0, 'type="email" autocomplete="email"'], ['zip', 'ZIP code', 0, 'autocomplete="postal-code" inputmode="numeric" maxlength="10"']],
 trade: [['name', 'Name', 0, 'autocomplete="name"'], ['biz', 'Business name', 0, 'autocomplete="organization"'], ['phone', 'Phone', 0, 'type="tel" autocomplete="tel"'], ['email', 'Email', 0, 'type="email" autocomplete="email"'], ['web', 'Website', 0, 'autocomplete="url"'], ['lic', 'Contractor license number', 0, 'autocomplete="off"'], ['zip', 'ZIP code', 0, 'autocomplete="postal-code" inputmode="numeric" maxlength="10"']]
};
// Signed in with an account: we already know who they are, so Start only asks about the job.
const known = () => !!(A.signed_in && A.account && !applying);
const canShop = () => !!(S.q && (!S.q.saved || A.signed_in));
const day = d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
function start() {
 const extra = S.rooms.filter(x => !ROOMS.includes(x)), know = known(), going = S.q && (S.q.saved || DL.cart.count());
 mine(); botbox();
 // Someone coming back sees their quotes first, without the introduction.
 const back = A.signed_in || !!(S.q && S.q.saved);
 $('pitch').hidden = back; $('startnew').hidden = !!(S.q && (know || S.q.saved)); $('startbox').hidden = know || $('startnew').hidden;
 $('jobgo').textContent = going ? 'Keep going' : 'Continue to manufacturers';
 $('starterr').textContent = startMsg;
 const who = know ? '' : `<div class="sbox"><h3><i>1</i>Who's this quote for?</h3>
  ${A.signed_in ? '' : '<p class="priv">Already saved a quote? <button type="button" class="lnk" data-signin>Sign in</button></p>'}
  <div class="who" role="group" aria-label="I am a"><button type="button" data-who="home" aria-pressed="${S.who === 'home'}">Homeowner<small>Building or remodeling your own home</small></button><button type="button" data-who="trade" aria-pressed="${S.who === 'trade'}">Trade Partner<small>Builders, designers, contractors</small></button></div>
  ${S.who ? `<div class="pf">${PF[S.who].map(f => field('pf', f[0], f[1], f[0] === 'email' && A.signed_in ? A.email : S.prof[f[0]], f[2], f[3] + (f[0] === 'email' && A.signed_in ? ' readonly' : ''))).join('')}${S.who === 'trade' ? '<div class="tp">We need your business name, and a website or a contractor license number. We check every trade account ourselves. Keep building and save your quote in the meantime. Trade pricing shows once you\'re approved.</div>' : ''}</div>` : ''}</div>`;
 $('start2').innerHTML = who + `<div class="sbox"><h3>${know ? '' : '<i>2</i>'}${know ? 'Start a new quote' : 'Name your job'}</h3><div class="pf">${field('job', 'name', 'Job name', S.job.name, 1, 'autocomplete="off" maxlength="80" placeholder="Smith kitchen remodel"')}
  <div class="rooms"><span>Rooms in this job (optional)</span><div class="chips">${ROOMS.concat(extra).map(x => `<button type="button" class="chip" data-jroom="${esc(x)}" aria-pressed="${S.rooms.includes(x)}">${esc(x)}</button>`).join('')}${ADDROOM}</div></div></div></div>`;
}
// The robot check is only for someone new. It's drawn once: moving or redrawing it would make them do it again.
function botbox() {
 const need = !S.q && !known() && !A.signed_in;
 $('botbox').hidden = !need;
 if (need && !bot) bot = AC.robot($('bot'), () => { if (bot && bot.error) $('bot').innerHTML = `<span class="err">${esc(bot.error)}</span> <a href="${CONTACT}">Contact us</a>`; else if (bot && bot.token) $('starterr').textContent = ''; });
}
const WORD = { saved: 'Saved', sent: 'With our team', priced: 'Priced', approved: 'Approved', closed: 'Closed' };
// The customer's account and every quote they've saved.
function mine() {
 const el = $('mine'), a = A.account;
 if (!A.signed_in) {
  el.innerHTML = S.q && S.q.saved ? `<h2>Your quotes</h2><div class="sbox mineb"><h3>Your quote DL-${esc(String(S.q.number))}</h3><p>Sign in to open it. We'll email you a 6-digit code.</p><button type="button" class="btn gold" data-signin>Sign in</button> <button type="button" class="lnk" data-anew>Start a different quote</button></div>` : '';
  return;
 }
 const tr = a && a.trade, act = q => q.state === 'closed' ? `<button type="button" class="btn" data-past="${q.id}">What was on it</button><button type="button" class="btn gold" data-reopen="${q.id}">Get an updated quote</button>`
  : q.state === 'approved' ? `<a class="btn" href="${CONCIERGE}">See it in Concierge</a>` : (needsSample(q.sample) && q.count && q.look ? `<button type="button" class="btn" data-samplefor="${q.id}">Order my sample</button>` : q.sample && q.count ? `<a class="btn" href="${CONCIERGE}">${SAMPLED[q.sample] || 'Follow my sample'}</a>` : '') + `<button type="button" class="btn gold" data-open="${q.id}">${S.q && S.q.id === q.id ? 'Keep going' : 'Open'}</button>`;
 el.innerHTML = `<h2>Your quotes</h2><div class="acct"><span>${a ? 'Hi ' + esc(a.name.split(/\s+/)[0]) + '. Your account is <b class="num">' + esc(a.number) + '</b>' : 'Signed in as ' + esc(A.email)}</span>
  ${tr === 'approved' ? `<span class="pill ok">Trade pricing: ${Number(a.discount)}% off</span>` : tr === 'pending' ? '<span class="pill">Trade pricing pending approval</span>' : ''}<button type="button" class="lnk" data-signout>Sign out</button></div>
  ${A.quotes && A.quotes.length ? `<ul class="quotes">${A.quotes.map(q => `<li><div><b>${esc(q.job_name)}</b><span class="pill ${q.state}">${WORD[q.state] || ''}</span><small>DL-${q.number} · ${plural(q.count, 'item')}${q.look ? ' · ' + esc(q.look) : ''}</small>
   <small>${q.state === 'closed' ? 'Closed ' + day(q.expires_at) + '. Prices may have changed since.' : q.state === 'approved' ? 'Follow it in Concierge.' : 'Kept until ' + day(q.expires_at)}</small>${past[q.id] ? `<ul class="was">${past[q.id].map(i => `<li>${i.qty} × ${esc(i.name)} <small>${esc(i.code)}</small></li>`).join('') || '<li>Nothing was on it.</li>'}</ul>` : ''}</div><div class="qa">${act(q)}</div></li>`).join('')}</ul>` : ''}
  ${S.q && !S.q.saved ? `<div class="sbox mineb"><h3>${esc(S.job.name || 'Your new quote')}</h3><p class="mute">${plural(DL.cart.count(), 'item')}. Not saved yet.</p><button type="button" class="btn gold" data-go="${S.maker ? 4 : 2}">Keep going</button></div>` : ''}
  <p>${S.q ? '<button type="button" class="btn" data-anew>Start another quote</button>' : ''}${a && tr === 'none' && !applying ? ' <button type="button" class="lnk" data-apply>In the trade? Ask for a trade account</button>' : ''}</p>`;
}
const ADDROOM = '<span class="addroom"><input data-newroom aria-label="Another room" placeholder="Another room" maxlength="30"><button type="button" data-addroom>Add</button></span>';
const digits = v => t(v).replace(/\D/g, '');
function missing() {
 const p = S.prof, out = [];
 if (!known()) {
  if (!S.who) return ['whether you\'re a homeowner or a Trade Partner'];
  if (!t(p.name)) out.push('your name');
  if (digits(p.phone).length < 10) out.push('a phone number with its area code');
  if (!A.signed_in && !AC.okEmail(t(p.email))) out.push('a valid email');
  if (digits(p.zip).length < 5) out.push('your ZIP code');
  if (S.who === 'trade') { if (!t(p.biz)) out.push('your business name'); if (!t(p.web) && !t(p.lic)) out.push('a website or contractor license number'); }
 }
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
 const level = n => `Level ${n}`;
 $('makers').innerHTML = Object.entries(MAKERS).map(([id, m]) => `<button type="button" class="maker" data-maker="${id}" aria-pressed="${S.maker === id}">
  <img src="${IMG + m.img}" alt="${esc(fullName(id))} kitchen"><div class="in"><span class="ppt">${level(m.level)}</span><h3 class="${m.vendor === 2 ? 's3' : ''}">${esc(m.name)}</h3><div class="mline">${esc(m.line)}</div><p>${esc(m.blurb)}</p><dl class="lead"><h4>Lead time</h4>${m.lead.map(l => `<dt>${l[0]}</dt><dd>${l[1]}</dd>`).join('')}</dl>
  <dl class="facts">${m.facts.map(f => `<dt>${f[0]}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl>${m.note ? `<p class="mnote">${esc(m.note)}</p>` : ''}<div class="pick">${S.maker === id ? '✓ Selected' : 'Choose ' + esc(fullName(id))}</div></div></button>`).join('') +
  `<h3 class="soonh">Coming soon</h3><div class="soon">${SOON.map(([n, l, pic]) => `<div><img src="${IMG + pic}" alt="" loading="lazy"><b>${esc(n)}</b><span>${level(l)}</span></div>`).join('')}</div>`;
 $('to3').disabled = !S.maker;
}
function setMaker(id) {
 if (S.maker === id && !foreign()) return;
 const n = DL.cart.count();
 if (!n) { S.maker = id; S.spec = defSpec(id); S.cat = 'Base'; save(); render(); return; }
 const k = DL.cart.look();
 openD(`<h3 id="dlgt">Start a new quote?</h3><p>You have ${plural(n, 'item')} in ${esc(k.label || 'another line')}. A quote is built with one manufacturer and one series, so choosing ${esc(fullName(id))} starts a new list.</p><div class="choice"><button type="button" class="btn solid" data-fresh="${id}">Clear my list and choose ${esc(fullName(id))}</button><button type="button" class="btn" data-close>Keep my list</button></div>`, 1);
}

// ---------- specs ----------
function specs() {
 const f = door().id;
 $('specgrps').innerHTML = SPECS[S.maker].map(g => {
  let body;
  const figs = g.imgs ? `<div class="opts figs">${g.imgs.map(([i, c]) => `<figure class="fx"><img src="${IMG + i}" alt="" loading="lazy"><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>` : '';
  if (g.fixed) body = `<div class="std">${esc(g.fixed)}</div>${figs}`;
  else body = `<div class="opts ${g.row ? 'row' : ''} ${g.door ? 'doors' : ''} ${g.pics ? 'pics' : ''}">${g.opts.map(o => {
   const src = o.img || (o.imgf ? o.imgf(f) : null);
   const pic = src ? `<img src="${IMG + src}" alt="" class="${o.c ? 'c' : ''}">` : (o.hex ? `<div class="ph" style="background:${o.hex}"></div>` : '');
   return `<div class="optw"><button type="button" class="opt" data-spec="${g.id}" data-val="${o.id}" aria-pressed="${S.spec[g.id] === o.id}" ${o.mods && flatCnc() ? 'disabled' : ''}>${pic}<b>${esc(o.b)}</b><span>${esc(o.s)}</span></button>${g.door ? `<button type="button" class="i" data-seedoor="${o.id}" aria-label="See ${esc(o.b)} larger, with specs"></button>` : o.info ? `<button type="button" class="i" data-info="${o.info}" aria-label="What does ${esc(o.b)} mean?"></button>` : ''}</div>`;
  }).join('')}</div>${flatCnc() && g.opts.some(o => o.mods) ? '<div class="needs">The other choices need assembled cabinets.</div>' : ''}${g.id === 'build' && specMsg ? `<div class="needs" role="status">${esc(specMsg)}</div>` : ''}${figs}`;
  return `<div class="grp"><h3><span>${esc(g.t)}${g.info ? `<button type="button" class="i in" data-info="${g.info}" aria-label="About ${esc(g.t.toLowerCase())}"></button>` : ''}</span>${g.fixed ? `<small>${g.extra ? 'Sold separately' : 'Included'}</small>` : ''}</h3>${body}${g.note ? `<p class="small mute">${esc(g.note)}</p>` : ''}</div>`;
 }).join('');
 $('s3').classList.toggle('alone', review);
 // The case is shown here only: summary() is part of every saved quote, so adding to it would mark them all as changed.
 $('sumdl').innerHTML = [...summary(), ['Case construction', MAKERS[S.maker].box]].map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('') + `<dt>Lead time</dt><dd><b>${esc(leadNow())}</b></dd>`;
 $('samp3').innerHTML = sampBox();
}
function summary() {
 const m = MAKERS[S.maker];
 return [['Maker', m.name + ' · ' + m.line]].concat(SPECS[S.maker].map(g => [g.id === 'build' ? 'Build' : g.short || g.t, g.opts ? opt(g.id).b : g.sum || 'Included']));
}
function setSpec(id, val) {
 if (id === 'door' && DL.cart.lines().some(l => l.type !== 'product')) {
  const to = grp('door').opts.find(o => o.id === val);
  if (D.fin[to.finish].door_style_id !== styleId()) { openD(`<h3 id="dlgt">Not in this door</h3><p>Your quote has a Curated Collection in ${esc(lookLabel(door().finish))}. It doesn't come in ${esc(to.b)}, so remove it from your quote first.</p><div class="choice"><button type="button" class="btn solid" data-close>OK</button></div>`, 1); return; }
 }
 S.spec[id] = val; specMsg = '';
 // A new spec applies to every cabinet, also the ones Design Lab had set by hand.
 const gone = { front: 'up', interior: 'skip', toe: 'skip', drawer: 'keep' }[id];
 if (gone) { quiet = true; DL.cart.replace(DL.cart.lines().map(l => { delete l[gone]; return l; })); quiet = false; }
 const back = [];
 if (flatCnc()) ['interior', 'toe'].forEach(g => { if (S.spec[g] !== 'std') { back.push(grp(g).t.toLowerCase()); S.spec[g] = 'std'; } });
 const n = sync();
 if (id === 'build' && (n || back.length)) specMsg = 'CNC only modifies assembled cabinets.' + (back.length ? ' Your ' + andList(back) + (back.length > 1 ? ' are' : ' is') + ' back to standard.' : '') + (n ? ' ' + plural(n, 'modification') + (n === 1 ? ' was' : ' were') + ' removed from your quote.' : '');
 save(); render();
}
// ---------- the sample door (the pop-up lives in /Assets/dl-sample.js) ----------
const needsSample = x => !x || x === 'none' || x === 'other';
const SAMPLED = { ordered: 'Follow my sample', paid: 'Follow my sample', shipped: 'Approve my sample', signed: 'Follow my project' };
// Ordered for the door that's chosen now? A different door or color needs its own sample.
const sampleNow = () => S.q && !needsSample(S.q.sample) && (!S.q.sampleFin || S.q.sampleFin === door().finish) ? S.q.sample : '';
function sampBox() {
 const has = sampleNow();
 return has ? `<div class="samp ok"><h4>✓ Sample door ordered</h4>${esc(lookLabel(door().finish))}. When it arrives, sign the label and send us a photo.<br><a class="btn" href="${CONCIERGE}">${SAMPLED[has]}</a></div>`
  : `<div class="samp"><h4>Sample door: ${esc(finName())}</h4>Required before your order is placed. Order it now so your order never waits on it.<br><button type="button" class="btn gold" data-sample>Order a sample door</button></div>`;
}
async function orderSample(saved) {
 if (busyNow || !S.maker || !S.q) return;
 const o = door(), pic = o.lg || o.img, j = S.job;
 try {
  await DL.sample.open({ finish_id: o.finish, look: lookLabel(o.finish), pic: pic ? IMG + pic : '', hex: o.hex, saved,
   address: S.q.ship || { line1: t(j.line1), city: t(j.city), state: t(j.state), zip: t(j.zip) || (t(j.line1) ? '' : t(S.prof.zip)) },
   // The quote goes up first, so the sample always belongs to what's on the page.
   quote: async () => {
    if (S.q.saved) { if (dirty()) took(await AC.rpc('diy_save', { p_id: S.q.id, p_secret: null, p_rev: S.q.rev || null, p: body() })); }
    else { const e = await autosave(); if (e) throw e; if (!S.q) throw new Error('This quote isn\'t on our side any more. Please refresh the page.'); }
    return { id: S.q.id, secret: S.q.secret };
   },
   done: (r, a) => { Object.assign(S.q, { number: r.number, sample: 'ordered', sampleFin: o.finish, ship: a }); save(); if (S.q.saved) who().then(render); else render(); },
   nurse: async (e, shut) => { if (e.code !== 'DL401' && e.code !== 'DL409') return false; shut(); await trouble(e, () => orderSample(saved)); return true; } });
 } catch (e) { await trouble(e, () => orderSample(saved)); }
}

// ---------- pop-ups ----------
const dlg = $('dlg');
function openD(html, sm) { dropViewer(); dlg.className = sm ? 'sm' : ''; dlg.innerHTML = '<div class="dl"><button type="button" class="x" data-close aria-label="Close">×</button>' + html + '</div>'; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; }
function info(k) { const x = INFO[k]; openD(`<h3 id="dlgt">${esc(x[0])}</h3>${x[3] ? `<img class="infopic" src="${IMG + x[3]}" alt="">` : ''}<p>${esc(x[1])}</p><ul>${x[2].map(t => `<li>${esc(t)}</li>`).join('')}</ul>${x[4] ? '<p>See <b>Shipping &amp; Receiving Cabinets</b> in our <a href="/resources/" target="_blank" rel="noopener">Resources</a> tab for more info.</p>' : ''}`, 1); }
function doorD(id) {
 const os = grp('door').opts, i = os.findIndex(o => o.id === id), o = os[i], pic = o.lg || o.img, m = MAKERS[S.maker];
 openD(`<div class="dbig"><div>${pic ? `<img src="${IMG + pic}" alt="${esc(o.b)} door">` : `<div class="ph" style="background:${o.hex}"></div>`}<p class="small mute">Images are considered a general representation. The sample door you order may be slightly different than the computer image.${o.nb ? ' ' + esc(o.nb) : ''}</p></div><div><h3 id="dlgt">${esc(o.b)}</h3><p class="mute">${esc(m.name)} · ${esc(m.line)}</p><dl class="facts">${o.facts.map(f => `<dt>${esc(f[0])}</dt><dd>${esc(f[1])}</dd>`).join('')}</dl><button type="button" class="btn gold" data-usedoor="${o.id}">${S.spec.door === o.id ? '✓ Your door. Close' : 'Choose this door'}</button><div class="nav2"><button type="button" class="btn" data-seedoor="${os[(i + os.length - 1) % os.length].id}">‹ Previous</button><button type="button" class="btn" data-seedoor="${os[(i + 1) % os.length].id}">Next ›</button></div></div></div>`);
}

// ---------- cabinets ----------
function cabinets() {
 const m = MAKERS[S.maker], fams = famsNow();
 $('cabsub').textContent = `${m.name} · ${m.line} · ${finName()}${(o => o ? ' · ' + o.b + ' drawer fronts' : '')(opt('front'))}`;
 document.querySelectorAll('#viewtog button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.v === 'in') === (S.view === 'in')));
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
// Line art is see-through with pale lines, made for the shared 'mask' mode where the page picks the line color.
const lineArt = path => path.startsWith('lineart/') ? ' data-photo-mode="mask"' : '';
// Filed as slab in the photo library, but the picture has 5-piece fronts (checked by eye, 12/29).
const REALLY_5P = ['luxor/l02/smoky-grey-sb54.webp', 'luxor/l03/misty-grey-b12l-pos1.webp'];
const is5p = r => r.view === '5p' || REALLY_5P.includes(r.storage_path);
// Vanities with drawers on one side: every photo's file name says which side (v30d-l, v30dl = left; v30d, v24dr = right).
const drawersOn = r => { const m = /-v\d+d(l|r)?(-5p)?(-l)?(?=[-.])/.exec(r.storage_path); return m && (m[1] === 'l' || m[3] || r.hinge === 'L' ? 'L' : 'R'); };
const wants5p = p => S.maker === 'cnc' && S.spec.front === '5p' && 1 in offerOf(p, styleId()).up;
// The maker's own photo, only when it's this exact cabinet: same item, color and drawer front, with nothing added to it.
function realPhoto(f, p) {
 if (!isCnc() || Object.keys(card(f).mods).length || specMods(p).length) return null;
 const side = /^V\d+D/.test(p.mfg_sku) && (/Drawers (L|R)/.exec(p.description || '') || [])[1] || null, five = S.maker === 'cnc' && wants5p(p), tall = /oven/.test(f.slug);
 const l = D.photos.filter(r => r.media === 'render' && r.kind === 'product' && r.product_id === p.id && r.door_style_id === styleId() && r.finish_id === door().finish && (tall || S.maker !== 'cnc' || !p.drawers && !/sink|vanity/.test(f.slug) || is5p(r) === five) && (!side || drawersOn(r) === side));
 return l.find(r => !r.hinge) || l[0] || null;
}
// Our own drawings: every cabinet, always in white, so the picture is about the layout. Made by draw.js (see draw/README.md).
const drawLine = () => S.maker === 's3' ? (S.spec.door.startsWith('vail') ? 'vail' : 'aspen') : S.maker;
const drawing = (p, inside) => '/diy-wizard/draw/' + DLDraw.still(p.id, drawLine(), wants5p(p), inside);
function picture(f, p) {
 const cap = esc(f.name), o = door();
 if (p.kind === 'cabinet') {
  const inside = S.view === 'in';
  return `<div class="pic ours"><img src="${drawing(p, inside)}" data-pid="${p.id}" width="340" height="340" loading="lazy" alt="Drawing of ${cap} ${esc(p.mfg_sku)}, ${inside ? 'open' : 'closed'}"><button type="button" class="zoom" data-more="${f.id}" aria-label="More information about ${cap} ${esc(p.mfg_sku)}"></button></div>`;
 }
 if (S.maker === 'cnc') {   // trim, panels and accessories keep the maker's pictures
  const get = media => DL.photos.pickRow(D.photos, { productId: p.id, familyId: f.id, styleId: styleId(), finishId: o.finish, media }), row = get('render') || get('lineart') || get('drawing');
  if (row) { const shot = row.media === 'render', other = shot && row.finish_id && row.finish_id !== o.finish && D.fin[row.finish_id];
   return `<div class="pic ${shot ? '' : 'dr'}"><div data-photo="${esc(row.storage_path)}"${lineArt(row.storage_path)} role="img" aria-label="${cap}"><span class="mute small">Loading picture…</span></div><span class="tag">${shot ? (other ? 'Shown in ' + esc(other.name) : esc(finName())) : 'CNC drawing'}</span><button type="button" class="zoom" data-zoom="${esc(row.storage_path)}" data-cap="${cap}" aria-label="See ${cap} larger"></button></div>`; }
 }
 if (catOf(f) === 'Accessories') return '';   // not made in the door's finish
 // Trim, panels and the like have no picture of their own, so show the finish they come in.
 return `<div class="pic" style="background:${o.sw ? `url(${IMG + o.sw}) center/cover` : D.fin[o.finish].swatch_hex || o.hex}"><span class="tag">${esc(finName())}</span></div>`;
}

// ---------- more information ----------
// three.js is only fetched when someone opens this, so the cabinet list stays light on phones.
let threeP = null, viewer = null;
const three = () => threeP = threeP || new Promise((ok, no) => { const x = document.createElement('script'); x.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; x.integrity = 'sha512-dLxUelApnYxpLt6K2iomGngnHO83iUvZytA3YjDUCjT0HDOHKXnVYdf3hU4JjM8uEhxf9nD1/ey98U3t2vZ0qQ=='; x.crossOrigin = 'anonymous'; x.onload = ok; x.onerror = () => { threeP = null; no(new Error('three.js')); }; document.head.append(x); });
const factsOf = p => DLDraw.facts(p, D.fam[p.family_id].slug);
const inch = n => { const w = Math.floor(n), q = Math.round((n - w) * 4); return w + (q ? '-' + ['', '1/4', '1/2', '3/4'][q] : '') + '"'; };
function shelfHtml(p) {
 const s = DLDraw.shelves(factsOf(p), drawLine()), row = (k, t, x) => `<li><i class="${k}"></i><span><b>${t}.</b> ${esc(x)}</span></li>`;
 if (s.none) return `<p>${esc(s.none)}</p>`;
 const l = (s.moves || []).map(x => row('moves', 'Movable', x)).concat((s.turns || []).map(x => row('moves', 'Turning', x)), (s.loose || []).map(x => row('moves', 'Loose', x)), (s.fixed || []).map(x => row('fixed', 'Permanent', x)));
 return (l.length ? `<ul class="shelfkey">${l.join('')}</ul>` : '') + (s.sure ? '' : '<p class="small mute">The drawing shows a typical layout. The number of shelves can be different, so ask us if it matters for your plan.</p>') + (l.length ? '<button type="button" class="btn" data-dv="marks" aria-pressed="false">Show me on the drawing</button>' : '');
}
function moreD(id) {
 const f = D.fam[id], c = card(f), p = D.prod[c.pid], m = MAKERS[S.maker], good = goodToKnow(p), shot = realPhoto(f, p), can = isCnc() ? ownChoices(p) : [];
 const size = [p.width && inch(p.width) + ' wide', p.height && inch(p.height) + ' high', p.depth && inch(p.depth) + ' deep'].filter(Boolean).join(' × ');
 openD(`<h3 id="dlgt">${esc(f.name)}</h3><p class="mute mline2">${esc(m.name)} ${esc(m.line)} · Item <b>${esc(p.mfg_sku)}</b>${size ? ` · <b>${size}</b>` : ''}</p><div class="more"><div><div class="stage" id="stage"><img src="${drawing(p, 0)}" alt="Drawing of ${esc(f.name)} ${esc(p.mfg_sku)}" id="stagestill"><canvas id="stagec" aria-label="Drawing you can turn. Use the buttons below to open it or turn it." role="img" hidden></canvas><div id="stagetags" aria-hidden="true"></div>${shot ? `<div class="real" id="real" data-photo="${esc(shot.storage_path)}" role="img" aria-label="${esc(m.name)}'s photo of ${esc(p.mfg_sku)} in ${esc(finName())}" hidden></div>` : ''}</div>
  <div class="dtools" id="tools" hidden><button type="button" class="btn gold" data-dv="open">Open it up</button><button type="button" class="btn" data-dv="size" aria-pressed="false">Sizes</button><button type="button" class="btn" data-dv="line" aria-pressed="false">Line drawing</button><button type="button" class="btn sq" data-dv="left" aria-label="Turn left">‹</button><button type="button" class="btn sq" data-dv="right" aria-label="Turn right">›</button><button type="button" class="btn" data-dv="reset">Reset</button></div>
  <p class="small mute" id="stagehint">Loading the drawing you can turn…</p>${shot ? `<button type="button" class="btn" data-dv="real" aria-pressed="false">See the real photo in ${esc(finName())}</button>` : ''}
  <p class="small mute">Our drawings are always white, so you can see how the cabinet is laid out. Yours comes in ${esc(finName())}. Handles aren't included.</p></div>
  <div>
  ${good.length ? `<h4>What to know</h4><ul class="plainl">${good.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}
  <h4>Shelves</h4>${shelfHtml(p)}
  ${can.length ? `<h4>Modifications you can add</h4><ul class="plainl">${can.map(x => `<li>${esc(modName(x))}${x.price != null ? ' · +' + DL.formatMoney(x.price) : ''}</li>`).join('')}</ul><p class="small mute">Add these on the cabinet's card, under Modifications. The drawing shows the standard cabinet.</p>` : isCnc() && flatCnc() && (D.mods[p.id] || []).length ? '<h4>Modifications</h4><p>Modifications need assembled cabinets.</p>' : ''}
  <button type="button" class="btn gold" data-close>Back to cabinets</button></div></div>`);
 if (shot) DL.photos.paint(dlg);
 const mine = $('stage');
 three().then(() => { if ($('stage') !== mine || !dlg.open) return; const cv = $('stagec'); cv.hidden = false; viewer = DLDraw.viewer(mine, cv, $('stagetags'), openWord); viewer.show(factsOf(p), drawLine(), wants5p(p)); $('stagestill').hidden = true; $('tools').hidden = false; $('stagehint').textContent = 'Drag to turn it. Tap a door or drawer to open it.'; if (!viewer.b.mv.length) dlg.querySelector('[data-dv=open]').hidden = true; })
  .catch(() => { if ($('stage') !== mine) return; if (viewer) { try { viewer.stop(); } catch (e) {} viewer = null; } $('stagec').hidden = true; $('stagestill').hidden = false; $('stagehint').textContent = 'This browser can\'t show the drawing you can turn, so here\'s the picture.'; });
}
const openWord = () => { const b = dlg.querySelector('[data-dv=open]'); if (b && viewer) b.textContent = viewer.opened ? 'Close it' : 'Open it up'; };
function dview(k) {
 const press = (x, on) => { const b = dlg.querySelector(`[data-dv=${x}]`); if (b) b.setAttribute('aria-pressed', !!on); }, real = $('real');
 if (k === 'real') { real.hidden = !real.hidden; press('real', !real.hidden); dlg.querySelector('[data-dv=real]').textContent = real.hidden ? 'See the real photo in ' + finName() : 'Back to the drawing'; if (dlg.scrollTop) dlg.scrollTop = 0; return; }
 if (!viewer) return;
 if (real && !real.hidden) dview('real');
 if (k === 'open') viewer.toggle(); else if (k === 'left') viewer.turn(-.4); else if (k === 'right') viewer.turn(.4);
 else if (k === 'reset') { viewer.toggle(false); viewer.look = 'real'; viewer.marks = false; viewer.setSizes(false); viewer.reset(); }
 else if (k === 'size') viewer.setSizes(!viewer.sizes);
 else if (k === 'line') { viewer.look = viewer.look === 'line' ? 'real' : 'line'; viewer.marks = false; viewer.build(); }
 else if (k === 'marks') { viewer.marks = !viewer.marks; viewer.look = 'real'; if (viewer.marks) { viewer.setSizes(false); viewer.doors(); dlg.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } else viewer.build(); }
 press('size', viewer.sizes || viewer.look === 'line'); press('line', viewer.look === 'line'); press('marks', viewer.marks); openWord();
}
const dropViewer = () => { if (viewer) { viewer.stop(); viewer = null; } };
dlg.addEventListener('close', dropViewer);
// A cabinet that's newer than our pictures gets drawn on the spot.
let drawQ = Promise.resolve();
document.addEventListener('error', e => { const im = e.target; if (im.tagName !== 'IMG' || !im.dataset.pid || im.dataset.redo) return; im.dataset.redo = 1; const p = D.prod[im.dataset.pid], inside = S.view === 'in' && !im.classList.contains('qpic'), five = wants5p(p), line = drawLine();
 drawQ = drawQ.then(three).then(() => { if (im.isConnected) im.src = DLDraw.picture(factsOf(p), line, five, inside).toDataURL(); }).catch(() => { im.alt = 'The drawing for this cabinet isn\'t ready yet'; }); }, true);

function cardHtml(f) {
 const c = card(f), p = D.prod[c.pid], ps = inLook(f), ax = axesOf(f), o = offerOf(p, styleId()), m = MAKERS[S.maker];
 const up = (opt('front') || {}).upgrade, extra = Object.keys(c.mods).map(Number).concat(specMods(p)).map(id => D.mods[p.id].find(x => x.modification_id === id)).filter(Boolean);
 const parts = [D.fin[door().finish].price_pending ? null : up && up in o.up ? o.up[up] : o.base].concat(extra.map(x => x.price)), price = parts.some(x => x == null) ? null : parts.reduce((a, x) => a + x, 0);
 const good = goodToKnow(p);
 const choose = ax === null ? `<select class="pickitem" data-item="${f.id}" aria-label="${esc(f.name)} item">${ps.map(x => `<option value="${x.id}" ${x === p ? 'selected' : ''}>${esc(x.mfg_sku)} · ${esc(x.description || f.name)}</option>`).join('')}</select>`
  : ax.map(a => `<div class="ax"><span>${a[1]}</span><div class="widths" role="group" aria-label="${a[1]}">${axVals(ps, a).map((v, i) => `<button type="button" class="w" data-fam="${f.id}" data-ax="${a[0]}" data-i="${i}" aria-pressed="${a[2](p) === v}">${esc(axText(a[0], v))}</button>`).join('')}</div></div>`).join('');
 let mods = '';
 if (isCnc() && (D.mods[p.id] || []).length) {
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
 const pic = picture(f, p);
 return `<article class="fam${pic ? '' : ' plain'}" data-card="${f.id}">${pic}
  <div><h3>${esc(f.name)}</h3><div class="mute small">${esc(m.short || m.name + ' ' + m.line)} · Item <b>${esc(p.mfg_sku)}</b>${p.width && p.kind === 'cabinet' ? ` · ${p.width}" wide${p.height ? ' × ' + p.height + '" high' : ''}` : ''}</div>
   ${p.kind === 'cabinet' ? `<button type="button" class="lnk moreinfo" data-more="${f.id}">More information</button>` : ''}${choose}${good.length ? `<div class="good"><b>Good to know</b><ul>${good.map(g => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}${mods}</div>
  <div class="buy"><div class="price ${price == null ? 'soonprice' : ''}">${price == null ? 'Priced with your quote' : DL.formatMoney(price)}${price == null ? '<small>We price your list when you send it.</small>' : '<small>Your Design Lab price, each.</small>'}</div>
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
function toast(x, plain) { const el = $('toast'); el.innerHTML = `<span>${esc(x)}</span>${plain ? '' : '<button type="button" data-go="5">See quote</button>'}`; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 5000); }

// ---------- keeping the quote ----------
const readable = lines => S.maker ? notesText(lines) : '';
function body() {
 const lines = S.maker && !foreign() ? DL.cart.lines().filter(l => !l.unavailable) : [], p = S.prof, j = S.job, fin = S.maker ? door().finish : null;
 return { kind: S.who === 'trade' ? 'trade' : 'home', name: t(p.name), email: t(p.email).toLowerCase(), phone: t(p.phone), zip: digits(p.zip).slice(0, 5), business: t(p.biz), website: t(p.web), license: t(p.lic), job_name: t(j.name), finish_id: fin,
  data: { v: 1, maker: S.maker, spec: S.spec, rooms: S.rooms, glove: S.glove, msg: t(j.msg), address: { line1: t(j.line1), city: t(j.city), state: t(j.state).toUpperCase(), zip: t(j.zip) }, finish_id: fin, unsure: lines.filter(l => l.hinge_unsure).map(l => l.id), summary: readable(lines).slice(0, 3800) },
  lines: lines.map(l => l.type === 'collection' ? { uid: l.id, collection_id: l.collection_id, qty: l.quantity }
   : { uid: l.id, product_id: l.product_id, qty: l.quantity, hinge: l.hinge_side || null, room: l.room || null, spot: l.note || null, upgrade_id: l.upgrade_id || null, options: (l.modification_ids || []).map(id => l.mod_sizes && l.mod_sizes[id] ? { id, size: l.mod_sizes[id] } : { id }) }) };
}
// A short fingerprint of everything we'd save, to know if there's something new.
// "Luxor" became "Luxor Series", and assembled CNC went from 5–7 to 2–3 weeks: quotes saved before that still count as saved.
function sig() { let x = JSON.stringify(body()).replace('CNC Cabinetry · Luxor Series', 'CNC Cabinetry · Luxor'); if (isCnc()) x = x.replace('Lead time shown: Assembled, 2–3 weeks', 'Lead time shown: Assembled, 5–7 weeks'); let a = 5381, b = 52711; for (let i = 0; i < x.length; i++) { a = a * 33 ^ x.charCodeAt(i); b = b * 31 ^ x.charCodeAt(i); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
const dirty = () => !!(S.q && S.q.saved && S.q.sig !== sig());
let autoT;
// Before there's an account, every change is kept on our side too, a moment after they stop.
function touch() { if (!ready || !S.q || S.q.saved) return; clearTimeout(autoT); autoT = setTimeout(autosave, 2500); }
async function autosave() {
 clearTimeout(autoT);
 if (!S.q || S.q.saved) return;
 const now = sig(), id = S.q.id; if (S.q.sig === now) return;
 let r; try { r = await AC.rpc('diy_autosave', { p_id: id, p_secret: S.q.secret, p: body() }); } catch (e) { return e; }   // an unfinished phone number, or offline: the next change tries again
 if (!S.q || S.q.id !== id || S.q.saved) return;
 if (r === 'ok') S.q.sig = now;
 else if (r === 'gone') { S.q = null; after = step > 1 ? step : null; go(1, 'replace'); }
 else if (r === 'saved') { await who(); const q = (A.quotes || []).find(x => x.id === id); if (q) openQuote(id); else { S.q = { id, saved: 1, number: '' }; go(1, 'replace'); } }   // saved from another tab
 try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
}
async function who() {
 try { A = await AC.me(); } catch (e) { A = A || { signed_in: false }; }
 if (A.account) { const a = A.account, p = S.prof; S.who = applying ? S.who : a.trade === 'pending' || a.trade === 'approved' ? 'trade' : 'home'; Object.assign(p, { email: A.email, name: t(p.name) || a.name, phone: t(p.phone) || a.phone || '', zip: t(p.zip) || a.zip || '', biz: t(p.biz) || a.business || '', web: t(p.web) || a.website || '', lic: t(p.lic) || a.license || '' }); }
 else if (A.signed_in) S.prof.email = A.email;
 save();
}
const signIn = (title, text, before) => AC.signIn({ dialog: dlg, open: h => openD(h, 1), title, text, email: S.prof.email, known: !!(S.q || before), before }).then(async ok => { if (ok) await who(); return ok; });
function wait(btn, word) { const was = btn.textContent; busyNow = true; btn.disabled = true; btn.textContent = word; return () => { busyNow = false; btn.disabled = false; btn.textContent = was; }; }

// Start: who and what job. No email goes out here.
async function begin(btn) {
 const m = missing(), say = x => { $('starterr').textContent = x; };
 if (busyNow) return;
 if (m.length) return say('Please add ' + andList(m) + '.');
 if (!S.room) S.room = S.rooms[0] || '';
 const next = after; let free;
 if (!S.q) {
  if (!A.signed_in && !(bot && bot.token)) return say(bot && bot.error || 'Please finish the robot check.');
  free = wait(btn, 'One moment…');
  try { const b = body(), r = A.signed_in ? await AC.rpc('diy_new', { p: b }) : await AC.start(bot.token, $('hp').value, b); S.q = { id: r.id, secret: r.secret }; applying = false; }
  catch (e) { free(); if (e.code === 'DL401') await who(); if (bot && !A.signed_in) bot.reset(); return say(e.message); }
  free();
 }
 save(); after = null;
 if (typeof next === 'string') { history.replaceState(null, '', '/diy-wizard/?family=' + encodeURIComponent(next)); route('replace'); } else go(next || 2);
}
// What the server just told us about the open quote.
function took(p) {
 const had = S.q || {}, sm = p.sample || {};
 S.q = { id: p.id, saved: 1, number: p.number, account: p.account, state: p.state, rev: p.rev, total: p.total, version: p.version, expires: p.expires_at, sent: p.sent_at, needs: p.needs_team, changes: p.changes, pending: p.trade_pending, reopened: p.reopened_at, price: p.price || {}, ship: sm.address || had.ship, sample: sm.state || had.sample || 'none', sampleFin: sm.state && sm.state !== 'other' && sm.state !== 'none' ? p.finish_id : null, sig: null };
 if (p.contact) { const c = p.contact; Object.assign(S.prof, { name: c.name, email: c.email, phone: c.phone, zip: c.zip || '' }); }
 S.q.sig = sig(); save();
}
// Puts a saved quote on the page: choices, rooms and every cabinet.
function show(p) {
 const d = p.data || {}, m = p.finish_id ? makerOfFinish(p.finish_id) : d.maker || null;
 if (p.finish_id && !m) { openD(`<h3 id="dlgt">DL-${esc(String(p.number))} needs our team</h3><p>Design Lab changed this quote to a door that isn't part of DIY, so it can't be edited here. You can see it in Concierge, or contact us to change it.</p><div class="choice"><a class="btn gold" href="${CONCIERGE}">See it in Concierge</a><a class="btn" href="${CONTACT}">Contact us</a></div>`, 1); return false; }
 const a = d.address || {}, c = p.contact;
 S.who = p.kind; S.prof = Object.assign({}, S.prof, { name: c.name, email: c.email, phone: c.phone, zip: c.zip || '', biz: c.business || '', web: c.website || '', lic: c.license || '' });
 S.job = { name: p.job_name, msg: d.msg || '', line1: a.line1 || '', city: a.city || '', state: a.state || '', zip: a.zip || '' };
 S.rooms = (d.rooms || []).slice(); S.glove = !!d.glove; S.maker = m; S.room = S.rooms[0] || '';
 if (m) { S.spec = Object.assign(defSpec(m), d.maker === m ? d.spec : {}); if (p.finish_id) S.spec.door = grp('door').opts.find(o => o.finish === p.finish_id).id; }
 const five = m && (opt('front') || {}).upgrade;
 const lines = (p.lines || []).map(x => {
  if (x.collection_id) return { type: 'collection', id: x.uid, collection_id: x.collection_id, finish_id: p.finish_id, vendor_id: MAKERS[m].vendor, look_label: lookLabel(p.finish_id), quantity: x.qty, display: { title: x.name, detail: lookLabel(p.finish_id), image: null, unit_price: null } };
  const l = { type: 'product', diy: 1, id: x.uid, code: x.code, product_id: x.product_id, quantity: x.qty, hinge_side: x.hinge || null, room: x.room || '', note: x.spot || '', hinge_unsure: (d.unsure || []).includes(x.uid) && !x.hinge ? 1 : 0, mod_sizes: {} };
  const pr = D.prod[x.product_id], ids = (x.options || []).map(o => o.id), spec = pr ? specMods(pr) : [], o = pr && offerOf(pr, styleId());
  (x.options || []).forEach(o2 => { if (o2.size) l.mod_sizes[o2.id] = o2.size; });
  l.own_mods = ids.filter(id => !spec.includes(id));
  const skip = spec.filter(id => !ids.includes(id)); if (skip.length) l.skip = skip;
  if (o && (x.upgrade_id || null) !== (five && five in o.up ? five : null)) l.up = x.upgrade_id || null;
  const swap = { product_id: l.product_id }; if (pr) swapDrawers(swap); if (swap.product_id !== l.product_id) l.keep = 1;
  if (l.room && !S.rooms.includes(l.room)) S.rooms.push(l.room);
  return dress(l);
 });
 quiet = true; DL.cart.replace(lines); quiet = false;
 took(p); return true;
}
function letGo() { quiet = true; DL.cart.clear(); quiet = false; S.q = null; S.job = {}; S.rooms = []; S.room = ''; S.glove = false; save(); }
// Anything here that would be lost? Then ask first.
function sureToLeave(next) {
 const left = S.q && (S.q.saved ? dirty() : DL.cart.count());
 if (!left) return next();
 openD(`<h3 id="dlgt">Leave ${esc(S.job.name || 'this quote')}?</h3><p>${S.q.saved ? 'You changed it and haven\'t saved.' : 'It isn\'t saved to your account yet.'} Save it first if you want to come back to it.</p><div class="choice"><button type="button" class="btn gold" data-go="5">Go back and save it</button><button type="button" class="btn" data-leave>Leave without saving</button></div>`, 1);
 leave = next;
}
let leave = null;
async function openQuote(id, btn) {
 if (S.q && S.q.id === id && dirty()) return go(5);
 const free = btn && wait(btn, 'Opening…');
 try {
  const p = await AC.rpc('diy_quote', { p_id: id });
  if (free) free();
  if (p.state === 'closed' || p.state === 'approved') { if (S.q && S.q.id === id) letGo(); await who(); go(1, 'replace'); return; }
  if (show(p)) go(DL.cart.count() ? 5 : S.maker ? 4 : 2);
 } catch (e) { if (free) free(); await trouble(e, () => openQuote(id)); }
}
// Signed out, or Design Lab changed the quote meanwhile: each has its own way out. Everything else is a message.
async function trouble(e, again, say) {
 if (e.code === 'DL401') { A = { signed_in: false }; if (await signIn('Please sign in again', 'Sign-ins last 5 days. We\'ll email you a new 6-digit code.')) return again(); return; }
 if (e.code === 'DL409') { openD(`<h3 id="dlgt">Design Lab updated this quote</h3><p>Our team changed DL-${esc(String(S.q.number))} since you opened it, so we didn't save over their work. Open their version, then make your change again.</p><div class="choice"><button type="button" class="btn gold" data-theirs="${S.q.id}">Open the updated quote</button><button type="button" class="btn" data-close>Not yet</button></div>`, 1); return; }
 if (say) say(e.message); else openD(`<h3 id="dlgt">That didn't work</h3><p>${esc(e.message)}</p><div class="choice"><button type="button" class="btn solid" data-close>OK</button></div>`, 1);
}
// Save, then maybe send. The email code comes here, the first time only.
async function keepQuote(send) {
 if (busyNow) return;
 const lines = DL.cart.lines(), miss = missing(), say = x => { $('senderr').textContent = x; if (x) $('senderr').scrollIntoView({ block: 'center' }); };
 say('');
 if (!lines.length) return;
 if (miss.length) return say('Please add ' + andList(miss) + '.');
 if (lines.some(l => l.unavailable)) return say('Please remove the cabinets that don\'t come in your door style.');
 if (send) { const open = lines.filter(l => isDiy(l) && D.prod[l.product_id] && asksSide(D.prod[l.product_id]) && !l.hinge_side && !l.hinge_unsure); if (open.length) return say('Choose a hinge side for ' + andList(open.map(l => l.display.sku)) + ', or pick "Not sure yet".'); }
 if (!S.q) { after = 5; return go(1); }
 if (!A.signed_in) {
  const ok = await signIn(send ? 'Confirm your email to send it' : 'Confirm your email to save it', 'We\'ll email you a 6-digit code. It sets up your account, so you can come back to this quote on any device.', async em => {
   if (S.q.saved) return; S.prof.email = em; save(); const e = await autosave(); if (e) throw e; });
  if (!ok) { quote(); return; }
 }
 const btn = $(send ? 'sendbtn' : 'savebtn'), free = wait(btn, send ? 'Sending…' : 'Saving…'), first = !S.q.saved; clearTimeout(autoT);
 try {
  // After a sample order, signing in already put this quote in their account: carry on from that version.
  if (first && (A.quotes || []).some(x => x.id === S.q.id)) S.q.rev = (await AC.rpc('diy_quote', { p_id: S.q.id })).rev;
  if (first || dirty()) took(await AC.rpc('diy_save', { p_id: S.q.id, p_secret: S.q.secret || null, p_rev: S.q.rev || null, p: body() }));
  if (send) took(await AC.rpc('diy_send', { p_id: S.q.id }));
  free(); applying = false; await who();
  if (send) return finished(lines);
  quote(); rail();
  if (first && needsSample(S.q.sample)) orderSample(`<b>Your quote is saved: DL-${esc(String(S.q.number))}</b><br>${S.q.price.total != null ? `Your price is <b>${DL.formatMoney(S.q.price.total)}</b>, before shipping and tax. ` : ''}Kept until ${day(S.q.expires)}. ${CHANGES}`);
  else if (first) openD(`<h3 id="dlgt">Saved</h3><p>We'll keep <b>${esc(S.job.name)}</b> until <b>${day(S.q.expires)}</b>. Open it any time from this page, on any device, with your email and a 6-digit code.</p>
   <dl class="facts"><dt>Quote number</dt><dd>DL-${esc(String(S.q.number))}</dd><dt>Account number</dt><dd>${esc(S.q.account)}</dd></dl><div class="choice"><button type="button" class="btn gold" data-close>Keep building</button></div>`, 1);
  else toast('Saved.', 1);
 } catch (e) { free(); await trouble(e, () => keepQuote(send), say); }
}
const moved = c => c.kind === 'gone' ? `${esc(c.name || c.code)} (${esc(c.code)}) isn't made any more, so we took it off.` : c.kind === 'trade' ? `Your trade pricing is on: ${Number(c.now)}% off.` : c.kind === 'door' ? 'Your door or color isn\'t offered any more.' : `${esc(c.name || c.code)} (${esc(c.code)}) ${c.was != null && c.now != null ? 'went from ' + DL.formatMoney(c.was) + ' to ' + DL.formatMoney(c.now) + ' each' : 'has a new price'}.`;
async function reopen(id, btn) {
 const free = wait(btn, 'Checking today\'s prices…');
 try {
  const p = await AC.rpc('diy_reopen', { p_id: id }); free(); await who();
  if (!show(p)) return;
  go(DL.cart.count() ? 5 : 4);
  const ch = (p.changes || []).map(moved);
  openD(`<h3 id="dlgt">Your quote is open again</h3>${p.needs_team === 'special' ? `<p>This quote had special pricing. Please contact us for an updated price.</p>` : p.needs_team === 'gone' ? '<p>Something on it isn\'t offered any more, so our team needs to price it again. We\'ll contact you, or call us.</p>' : p.total != null ? `<p>Today's price is <b>${DL.formatMoney(p.total)}</b>, before tax and delivery.</p>` : '<p>Everything still on it can be ordered today.</p>'}
   ${ch.length ? `<ul>${ch.map(x => '<li>' + x + '</li>').join('')}</ul>` : p.total != null ? '<p>Nothing changed since last time.</p>' : ''}<p class="small mute">Open until ${day(p.expires_at)}. ${PRICENOTE}</p><div class="choice">${p.needs_team ? `<a class="btn gold" href="${CONTACT}">Contact us</a>` : ''}<button type="button" class="btn ${p.needs_team ? '' : 'gold'}" data-close>See my quote</button></div>`, 1);
 } catch (e) { free(); await trouble(e, () => reopen(id, btn)); }
}

// ---------- quote ----------
// The cabinet's drawing beside its line. Curated sets and trim don't have one.
const rowPic = l => { const p = D.prod[l.product_id]; return p && p.kind === 'cabinet' && offerOf(p, styleId()) ? `<img class="qpic" src="${drawing(p)}" data-pid="${p.id}" width="64" height="64" loading="lazy" alt="">` : ''; };
const lineOf = id => DL.cart.lines().find(l => l.id === id);
function roomFor(id, room) { if (room && !S.rooms.includes(room)) S.rooms.push(room); DL.cart.update(id, l => { l.room = room; }); }
const sureToLeaveFor = (id, next) => S.q && S.q.id === id ? next() : sureToLeave(next);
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
 savebox();
 $('jobline').innerHTML = `${S.job.name ? `<b>${esc(S.job.name)}</b>` : ''}${S.prof.name ? `<span class="mute">${esc(S.prof.name)}${S.who === 'trade' && S.prof.biz ? ' · ' + esc(S.prof.biz) : ''}</span>` : ''}`;
 const other = foreign(), none = !lines.length;
 $('send').hidden = none || other; $('specline').innerHTML = none || other || !S.maker ? '' : summary().map(([k, v]) => `<span>${k}: <b>${esc(v)}</b></span>`).join('');
 if (none) { body.innerHTML = '<div class="empty"><h3>Your quote is empty</h3><p class="mute">Pick your cabinets and they\'ll show up here.</p><button class="btn solid" data-go="4" type="button">Pick cabinets</button></div>'; return; }
 if (other) { body.innerHTML = `<div class="empty"><h3>Your cart is in ${esc(DL.cart.look().label || 'another line')}</h3><p class="mute">That line isn't part of DIY today. You can review it in your cart, or choose a manufacturer to start a new quote.</p><a class="btn solid" href="/cart/?other=1">Review my cart</a> <button class="btn" data-go="2" type="button">Choose a manufacturer</button></div>`; return; }
 const price = v => v == null ? '' : DL.formatMoney(v), priced = lines.every(l => l.display.unit_price != null);
 const order = S.rooms.filter(r => lines.some(l => l.room === r)).concat(lines.some(l => !l.room) ? [''] : []), grouped = order.some(Boolean);
 const rows = order.map(rm => {
  const mine = lines.filter(l => (l.room || '') === rm), sum = mine.reduce((n, l) => n + (l.display.unit_price || 0) * l.quantity, 0);
  return (grouped ? `<tr class="rh"><td colspan="3">${esc(rm || 'No room yet')}<span>${priced ? price(sum) : plural(mine.reduce((n, l) => n + l.quantity, 0), 'item')}</span></td></tr>` : '') + mine.map(l => {
   const p = D.prod[l.product_id], id = esc(l.id), d = l.display, who = esc(d.sku || d.title), side = p && isDiy(l) && asksSide(p);
   const pick = `<select data-lroom="${id}" aria-label="Room for ${who}"><option value="">No room</option>${[...new Set(S.rooms.concat(ROOMS))].map(x => `<option ${x === l.room ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="+">Add another room…</option></select>` +
    (side ? `<select data-lhinge="${id}" aria-label="Hinge side for ${who}"><option value="">Hinge side?</option><option value="L" ${l.hinge_side === 'L' ? 'selected' : ''}>Hinge left</option><option value="R" ${l.hinge_side === 'R' ? 'selected' : ''}>Hinge right</option><option value="?" ${l.hinge_unsure ? 'selected' : ''}>Not sure yet</option></select>` : '') +
    `<input data-lnote="${id}" value="${esc(l.note || '')}" maxlength="80" placeholder="Your note, e.g. left of the sink" aria-label="Note for ${who}">`;
   const spec = p ? specMods(p) : [], mods = p && isDiy(l) && !l.unavailable ? l.modification_ids.map(x => D.mods[p.id].find(y => y.modification_id === x)) : [];
   return `<tr class="line ${l.unavailable ? 'bad' : ''}"><td>${rowPic(l)}${d.sku ? `<b>${esc(d.sku)}</b> · ` : ''}${esc(d.title)} <button type="button" class="rm" data-rm="${id}" aria-label="Remove ${who}">Remove</button>${l.unavailable ? `<span class="why">This one doesn't come in ${esc(lookLabel(door().finish))}. Please remove it.</span>` : ''}${l.upgrade_id ? '<div class="small mute">5-piece drawer fronts</div>' : ''}${mods.map(x => `<div class="small mute">+ ${esc(modName(x))}${l.mod_sizes && l.mod_sizes[x.modification_id] ? ' to ' + esc(l.mod_sizes[x.modification_id]) : ''}${spec.includes(x.modification_id) ? ' (from your specs)' : ''}${rule(x.modification_id).not_returnable ? ' <span class="nr">not returnable</span>' : ''}</div>`).join('')}<div class="ln">${pick}</div></td>
    <td class="r ctl"><div class="qty"><button type="button" data-lq="-1" data-id="${id}" aria-label="One fewer ${who}">−</button><span>${l.quantity}</span><button type="button" data-lq="1" data-id="${id}" aria-label="One more ${who}">+</button></div></td>
    ${priced ? `<td class="r">${l.quantity > 1 ? `<span class="mute small">${price(d.unit_price)} each</span><br>` : ''}<b>${price(d.unit_price * l.quantity)}</b></td>` : ''}</tr>`;
  }).join('');
 }).join('');
 const tk = toeKick(lines);
 body.innerHTML = `<table class="qt"><thead><tr><th>Item</th><th class="r">Qty</th>${priced ? '<th class="r">Price</th>' : ''}</tr></thead><tbody>${rows}</tbody></table>
  ${tk ? `<div class="custom"><div><b>Add toe kick boards?</b>You have ${tk.width}" of floor cabinets, which takes ${plural(tk.need, 'board')} (TK8, 94-1/2" long). Leave them out if you're using your own.</div><button type="button" class="btn" data-tk="${tk.id}" data-n="${tk.add}">Add ${plural(tk.add, 'board')}</button></div>` : ''}
  <p class="privacy">Rooms and notes are for you and our team. The manufacturer doesn't get them, so they won't be on your boxes. Hinge sides do go to the manufacturer. <button type="button" class="lnk" id="print">Print my list</button></p>
  <div class="next" style="justify-content:flex-start;margin-top:8px"><button class="btn" data-go="4" type="button">Add more cabinets</button></div>`;
 const total = lines.reduce((n, l) => n + (l.display.unit_price || 0) * l.quantity, 0), mineP = !!(S.q && S.q.saved && todays() != null && !dirty());
 const pend = S.q && S.q.saved ? S.q.pending : S.who === 'trade' && !(A.account && A.account.trade === 'approved');
 $('moved').innerHTML = mineP && S.q.changes && S.q.changes.length ? `<div class="sbox moved"><h3>We updated your price</h3><ul>${S.q.changes.map(x => '<li>' + moved(x) + '</li>').join('')}</ul></div>` : '';
 $('totals').innerHTML = `<div class="totcard"><h3>Your quote</h3><dl><dt>Items</dt><dd>${DL.cart.count()}</dd><dt>Lead time</dt><dd>${esc(leadNow())}</dd>${S.q && S.q.number ? `<dt>Quote number</dt><dd>DL-${esc(String(S.q.number))}</dd>` : ''}<dt>${mineP || !priced ? 'Your price' : 'Estimated total'}</dt><dd>${mineP ? price(todays()) : priced ? price(total) : S.q && S.q.saved && !dirty() ? 'We\'ll contact you' : 'Shows when you save'}</dd></dl><p>Lead time is counted from payment in full with your signed sample door. Tax and delivery are added on your invoice.${pend ? ' <b>Trade pricing pending approval.</b> This total doesn\'t include your trade discount yet.' : ''}${S.glove ? ' White glove requested: we\'ll contact you about custom sizes.' : ''}</p><p>${PRICENOTE}</p></div>`;
 $('samp5').innerHTML = sampBox();
}
const todays = () => { const p = S.q.price || {}; return p.total != null ? p.total : S.q.state === 'priced' ? S.q.total : null; };
// Where the quote stands, above the buttons.
function savebox() {
 const q = S.q || {}, d = dirty(), W = S.prof;
 $('whosum').textContent = 'Your details: ' + [t(W.name), t(W.phone), t(W.email)].filter(Boolean).join(' · ');
 $('emailbox').hidden = A.signed_in;
 // One next step at a time: save it, then order the sample. Only custom sizes and special prices go to our team first.
 const has = S.maker && !foreign() && sampleNow(), team = S.glove || q.needs === 'special' || q.needs === 'gone';
 $('savebtn').hidden = !!(q.saved && !d); $('savebtn').textContent = q.saved ? 'Save my changes' : 'Save my quote';
 $('sampbtn').hidden = !!has || !q.saved || d;
 $('samp5').hidden = !$('sampbtn').hidden;   // asked once: here, or in the box beside it
 $('sendbtn').hidden = !team || !!(q.saved && !d && (q.state === 'sent' || q.state === 'priced')); $('sendbtn').textContent = q.sent ? 'Save and send again' : 'Send to our team';
 $('nexth').textContent = !q.saved ? 'Save your quote' : d ? 'Save your changes' : has ? 'Your sample is ordered' : 'Next: order your sample';
 const note = q.needs === 'special' ? `This quote had special pricing. <a href="${CONTACT}">Contact us</a> for an updated price.` : q.needs === 'gone' ? 'Something on this quote isn\'t offered any more. Our team will price it again and contact you.' : q.needs === 'edited' ? 'We gave this quote a special price before you changed it, so our team is pricing it again.' : '';
 $('saveinfo').innerHTML = !q.saved ? ''+(q.number ? `<p><b>Project number DL-${esc(String(q.number))}</b></p>` : '')+'<p class="mute">Save your quote to see your price, keep it for 30 days and open it on any device. We\'ll email you one 6-digit code to set up your account.</p>'
  : `<p><span class="pill ${d ? 'warn' : q.state}">${d ? 'Changes not saved' : WORD[q.state] || 'Saved'}</span> <b>DL-${esc(String(q.number))}</b> · Account ${esc(q.account || '')} · Kept until ${day(q.expires)}</p><p class="mute">${CHANGES}</p>${note ? `<p><b>${note}</b></p>` : ''}${d ? '<p class="mute">Save your changes to see today\'s price.</p>' : ''}${has ? `<p class="mute">Follow it, and approve it when it arrives, on <a href="${CONCIERGE}">your project page</a>.</p>` : ''}`;
}
// Everything the order tables have no column for goes to our team as readable text, most important first.
function notesText(lines) {
 const p = S.prof, out = ['DIY quote: ' + t(S.job.name)];
 if (S.who === 'trade') out.push('Trade Partner: ' + [t(p.biz), t(p.web), t(p.lic) && 'license ' + t(p.lic)].filter(Boolean).join(', '));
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
function finished(lines) {
 const f = D.fin[door().finish], n = lines.reduce((a, l) => a + l.quantity, 0), q = S.q;
 $('doneview').innerHTML = `<div class="eyebrow">Sent to our team</div><h2 class="num" tabindex="-1" id="donet">Thank you, ${esc(t(S.prof.name).split(/\s+/)[0])}.</h2>
  <p>We have <b>${esc(S.job.name)}</b>: ${plural(n, 'item')} in ${esc(lookLabel(f.id))}. Your quote number is <b>DL-${esc(String(q.number))}</b> and your account is <b>${esc(q.account)}</b>. We'll contact you at <b>${esc(t(S.prof.phone))}</b> or <b>${esc(t(S.prof.email))}</b>.</p>
  ${q.pending ? '<p>We\'re checking your trade account. Your quote doesn\'t include trade pricing until it\'s approved.</p>' : ''}
  <div class="track"><h3>What happens next</h3><ol>${[['We look at your custom sizes', 'We price them and contact you.', 'Design Lab'], ['Sample door', 'Order it now, sign the label when it arrives, and send us a photo.', 'You'], ['Approve and pay', 'You approve your sample and your quote together, then pay your invoice.', 'You'], ['Your order', 'We order your cabinets as soon as your invoice is paid.', 'Design Lab']].map((x, i) => `<li class="${i ? '' : 'now'}"><i>${i + 1}</i><div><span class="who2">${x[2]}</span>${x[0]}<span>${x[1]}</span></div></li>`).join('')}</ol></div>
  <p class="small mute">${PRICENOTE}</p>
  <div class="next" style="justify-content:flex-start">${needsSample(q.sample) ? `<button type="button" class="btn gold" data-samplefor="${q.id}">Order my sample door</button>` : ''}<button type="button" class="btn" data-go="1">See my quotes</button></div>`;
 letGo(); rail();
 $('quoteview').hidden = true; $('doneview').hidden = false; window.scrollTo(0, 0); $('donet').focus({ preventScroll: true });
}

// ---------- events ----------
page.addEventListener('click', e => {
 if (e.target === dlg) { dlg.close(); return; }
 const t = e.target.closest('button'); if (!t || !ready) return;
 const d = t.dataset;
 if (d.scroll) $(d.scroll).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
 else if (d.go) { $('toast').hidden = true; if (dlg.open) dlg.close(); go(+d.go); }
 else if ('signin' in d) signIn('Sign in to your quotes', 'We\'ll email you a 6-digit code.').then(ok => { if (ok) { const q = S.q; if (q && q.saved) openQuote(q.id); else render(); } });
 else if ('signout' in d) sureToLeave(async () => { if (S.q && S.q.saved) letGo(); await AC.signOut(); A = { signed_in: false }; applying = false; S.prof = {}; S.who = ''; past = {}; bot = null; $('bot').textContent = ''; save(); go(1); })
 else if ('anew' in d) sureToLeave(() => { letGo(); go(1); $('startnew').scrollIntoView(); });
 else if ('leave' in d) { const f = leave; leave = null; dlg.close(); if (f) f(); }
 else if ('apply' in d) sureToLeave(() => { if (S.q) letGo(); applying = true; S.who = 'trade'; save(); render(); $('startnew').scrollIntoView(); });
 else if (d.open) sureToLeaveFor(d.open, () => openQuote(d.open, t));
 else if (d.theirs) { dlg.close(); S.q.sig = sig(); openQuote(d.theirs); }
 else if (d.reopen) sureToLeave(() => reopen(d.reopen, t));
 else if (d.past) AC.rpc('diy_quote', { p_id: d.past }).then(p => { past[d.past] = p.items || []; render(); }, x => trouble(x, () => render()));
 else if ('close' in d) dlg.close();
 else if (d.who) { S.who = d.who; startMsg = ''; save(); render(); }
 else if (d.jroom) { const x = d.jroom, i = S.rooms.indexOf(x); if (i < 0) S.rooms.push(x); else { S.rooms.splice(i, 1); if (S.room === x) S.room = ''; const ls = DL.cart.lines(); if (ls.some(l => l.room === x)) { ls.forEach(l => { if (l.room === x) l.room = ''; }); DL.cart.replace(ls); } } save(); render(); }
 else if ('addroom' in d) putRoom(t.parentNode.querySelector('input'));
 else if (t.id === 'jobgo') begin(t);
 else if (t.id === 'savebtn') keepQuote(false);
 else if ('sample' in d) orderSample();
 else if (d.samplefor) sureToLeaveFor(d.samplefor, () => openQuote(d.samplefor, t).then(() => { if (S.q && S.q.id === d.samplefor && S.maker) orderSample(); }));
 else if (t.id === 'roomok') { const v = (dlg.querySelector('input').value || '').trim().slice(0, 30), l = dlg.querySelector('[data-forline]').dataset.forline; dlg.close(); if (v) { const have = [...new Set(S.rooms.concat(ROOMS))].find(x => x.toLowerCase() === v.toLowerCase()) || v; roomFor(l, have); } }
 else if (d.maker) setMaker(d.maker);
 else if (d.fresh) { dlg.close(); DL.cart.clear(); S.maker = d.fresh; S.spec = defSpec(d.fresh); S.cat = 'Base'; save(); render(); }
 else if (t.id === 'reviewbtn') { review = true; history.pushState(null, '', urlFor(3)); render(); window.scrollTo(0, 0); $('sumt').focus({ preventScroll: true }); }
 else if (d.info) info(d.info);
 else if (d.seedoor) doorD(d.seedoor);
 else if (d.usedoor) { dlg.close(); setSpec('door', d.usedoor); }
 else if (d.spec) setSpec(d.spec, d.val);
 else if (d.more) moreD(+d.more);
 else if (d.dv) dview(d.dv);
 else if (d.zoom) { openD(`<h3 id="dlgt">${esc(d.cap)}</h3><div class="dbig one"><div class="dphoto" style="background-size:contain;background-position:center;background-repeat:no-repeat" data-photo="${esc(d.zoom)}"${lineArt(d.zoom)}></div></div>`); DL.photos.paint(dlg); }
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
 if (d.pf) { S.prof[d.pf] = t.value; save(); if (step === 5) savebox(); }
 else if (d.job) { S.job[d.job] = t.value; save(); if (step === 5) savebox(); }
 else if (d.lnote) { quiet = true; DL.cart.update(d.lnote, l => { l.note = t.value; }); quiet = false; touch(); savebox(); }
 else if (t.id === 'find') { find = t.value; shown = 12; render(); }
});
page.addEventListener('change', e => {
 const t = e.target, d = t.dataset;
 if (d.lroom && t.value === '+') { t.value = (lineOf(d.lroom) || {}).room || ''; openD(`<h3 id="dlgt">Name the room</h3><form method="dialog" class="pf"><label class="full">Room<input maxlength="30" autocomplete="off" placeholder="Mudroom" data-forline="${esc(d.lroom)}"></label><button type="button" class="btn gold full" id="roomok">Use this room</button></form>`, 1); dlg.querySelector('input').focus(); }
 else if (d.lroom) roomFor(d.lroom, t.value);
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
page.addEventListener('keydown', e => { if (e.key !== 'Enter') return; if (e.target.dataset.newroom !== undefined) { e.preventDefault(); putRoom(e.target); } else if (e.target.dataset.forline) { e.preventDefault(); $('roomok').click(); } });
$('sendform').addEventListener('submit', e => { e.preventDefault(); keepQuote(true); });
// Closing the tab: keep what's there if it hasn't gone up yet.
document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); });
window.addEventListener('popstate', () => { if (ready) route('pop'); });
// Another tab, or a designer helping live, changed the list.
DL.cart.onChange(() => { if (!ready || quiet) return; adoptCart(); sync(); save(); if (step === 5 && $('doneview').hidden) render(); else rail(); });

// A saved quote was open on this device: check it against our side before going on.
async function hello() {
 if (!S.q || !S.q.saved || !A.signed_in) return;
 const id = S.q.id, was = S.q.rev, mineToo = dirty();
 let p; try { p = await AC.rpc('diy_quote', { p_id: id }); } catch (e) { if (e.code === 'P0001') { letGo(); go(1, 'replace'); } return; }
 if (!S.q || S.q.id !== id) return;
 if (p.state === 'closed' || p.state === 'approved') { letGo(); go(1, 'replace'); }
 else if (p.rev !== was && !mineToo) { if (show(p)) { render(); toast('Design Lab updated this quote.', 1); } }
 else { const sg = S.q.sig; Object.assign(S.q, { state: p.state, total: p.total, version: p.version, expires: p.expires_at, needs: p.needs_team, changes: p.changes, pending: p.trade_pending, sent: p.sent_at, price: p.price || {}, sample: (p.sample || {}).state || S.q.sample }); S.q.sig = sg; save(); if (step === 5 || step === 1) render(); }
}

// ---------- go ----------
$('flow').innerHTML = FLOW.map((f, i) => `<div class="${f[2] ? '' : 'us'}"><b>${i + 1}</b><strong>${esc(f[0])}</strong><span>${esc(f[1])}${f[4] ? ' ' + f[4] : ''}</span>${f[3] ? `<span class="lt">${esc(f[3])}</span>` : ''}<em>${f[2] ? 'You' : 'Design Lab'}</em></div>`).join('');
load().then(async () => {
 await who(); ready = true; $('loading').hidden = true;
 adoptCart(); sync(); route('replace');
 DL.photos.load().then(rows => { D.photos = rows; if (step === 4) render(); });
 return hello();
}).catch(err => { $('loading').textContent = 'Sorry, the catalog could not be loaded. Please refresh the page.'; console.error(err); });
window.addEventListener('load', () => { if (DL.help) DL.help.mount($('live-help')); });
})();
