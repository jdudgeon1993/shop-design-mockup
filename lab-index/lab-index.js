/* Lab Index: browse by color, door style or material; tap one to see it large and where to find it. Data: colors.js */
{
const FAMILIES = [['white', 'Whites and creams', 'aspen-bone'], ['neutral', 'Beiges and taupes', 'aspen-taupe'], ['grey', 'Greys', 'luxor-misty-grey'],
    ['blue', 'Blues and greens', 'loveland-ocean-blue'], ['lightwood', 'Light woods', 'aspen-light-oak'], ['darkwood', 'Dark woods', 'aspen-walnut']];
const MATERIALS = {
    paint: ['Painted', 'A smooth painted finish on a shaker door.'],
    stain: ['Stained wood', 'Stain over real wood, so the grain shows through. Every door is a little different.'],
    tfl: ['Thermal Fused Laminate (TFL)', 'Realistic wood looks that resist scratches, moisture and daily wear.'],
    lacquer: ['Supermatte Lacquer', 'A lacquered door with a soft, supermatte feel.'],
    pet: ['PET', 'A smooth, durable surface on a flat slab door.']
};
// The color that stands for each door style on the Door styles tab, and the style shown as new.
const FACE = { aspen: 'Walnut', vail: 'Strata', loveland: 'Ocean Blue', luxor: 'Harvest', glencove: 'Saddle' };
const NEW_DOOR = 'glencove';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const door = c => DOORS[c.door], shop = COLORS.filter(c => c.diy), curated = COLORS.filter(c => !c.diy);
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
const img = (kind, name, alt = '', lazy = 1) => `<img src="/lab-index/img/${kind}-${name}.webp" alt="${esc(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
const where = c => [c.diy && 'DIY Shop', c.cards && 'Curated'].filter(Boolean).join(' and ');
let tab = 'color';

const colorCard = c => `<button type="button" class="li-card" data-i="${COLORS.indexOf(c)}"><i>${img('chip', c.pic)}</i><b>${c.color}</b><small>${door(c).name}</small><small class="where">${where(c)}</small></button>`;
const doorCard = k => {
    const all = shop.filter(c => c.door === k), c = all.find(x => x.color === FACE[k]) || all[0], d = DOORS[k];
    return `<button type="button" class="li-card door" data-i="${COLORS.indexOf(c)}"><i>${img('door', c.pic)}</i><b>${d.name}</b><small>${d.line}</small><small>${d.style}</small><small>${plural(all.length, 'color')}</small></button>`;
};
const block = (id, title, text, cards) => cards.length ? `<section class="li-block" id="li-${id}"><h2 tabindex="-1">${title} <small>${cards.length}</small></h2>${text ? `<p>${text}</p>` : ''}<div class="li-grid">${cards.join('')}</div></section>` : '';

function draw() {
    let h = '';
    if (tab === 'color') h = FAMILIES.map(f => block(f[0], f[1], '', shop.filter(c => c.family === f[0]).map(colorCard))).join('')
        + block('curated', 'Only in Curated Collections', 'Used in one of our designs, not sold in the DIY Shop.', curated.map(colorCard));
    if (tab === 'door') h = ['STRUCTURE|3', 'CNC Cabinetry'].map((m, i) => block('maker' + i, m, '', Object.keys(DOORS).filter(k => DOORS[k].maker === m && shop.some(c => c.door === k)).map(doorCard))).join('');
    if (tab === 'mat') h = Object.keys(MATERIALS).map(m => block(m, MATERIALS[m][0], MATERIALS[m][1], COLORS.filter(c => c.material === m).map(colorCard))).join('');
    $('li-out').innerHTML = h;
}
function setTab(t) {
    tab = t;
    for (const b of $('li-tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === t);
    draw();
}

function show(i) {
    const c = COLORS[i], d = door(c), same = c.diy ? shop.filter(o => o.door === c.door) : [], m = MATERIALS[c.material][0];
    const s = c.sample && c.sample.split('/'), dlg = $('li-dlg');
    dlg.innerHTML = `<button type="button" class="li-x" aria-label="Close">×</button><div class="li-d"><div class="li-pic">${img('door', c.pic, `${c.color} on the ${d.name} door`, 0)}</div><div class="li-txt">
        <h2 id="li-dt">${c.color}</h2>${c.diy ? '<span class="li-tag dark">In the DIY Shop</span> ' : ''}${c.cards ? '<span class="li-tag">In Curated Collections</span>' : ''}
        <dl><dt>Door</dt><dd>${d.name}, ${d.style.toLowerCase()}</dd><dt>Line</dt><dd>${d.maker} ${d.line}</dd><dt>Made with</dt><dd>${m}${c.detail ? ', ' + c.detail : ''}</dd></dl>${d.note ? `<p class="li-fine">${d.note}</p>` : ''}
        ${same.length > 1 ? `<h3>Colors on ${d.name}</h3><div class="li-th">${same.map(o => `<button type="button" data-i="${COLORS.indexOf(o)}" aria-current="${o === c}">${img('chip', o.pic)}${o.color}</button>`).join('')}</div>` : ''}
        <div class="li-act">${c.diy ? '<a class="li-btn" href="/diy-wizard/">Start in the DIY Shop</a>' : `<a class="li-btn" href="/collections/?card=${c.cards[0]}">See the design</a>`}${s ? `<a class="li-btn two" href="/samples/?style=${encodeURIComponent(s[0])}&amp;finish=${encodeURIComponent(s[1])}">Order a sample</a>` : '<a class="li-btn two" href="/connect/">Talk to a designer</a>'}</div>
        <p class="li-fine">Colors can look a little different on each line and on your screen. Always approve a real sample first.</p>
        ${c.cards ? `<h3>Designed in the Lab with ${c.color}</h3><div class="li-cur">${c.cards.map(q => `<a href="/collections/?card=${q}">${CARDS[q].pic ? img('design', CARDS[q].pic) : ''}<b>${esc(CARDS[q].name)}</b><small>${CARDS[q].kind}</small></a>`).join('')}</div>` : c.room ? img('room', c.room, `${c.color} in a finished room`).replace('<img', '<img class="li-room"') : ''}
        </div></div>`;
    if (!dlg.open) { dlg.showModal(); document.documentElement.classList.add('li-open'); }
    dlg.scrollTop = 0;
}

const fams = FAMILIES.filter(f => shop.some(c => c.family === f[0]));
$('li-fam').style.setProperty('--n', fams.length);
$('li-fam').innerHTML = fams.map(f => `<button type="button" data-family="${f[0]}">${img('chip', f[2], '', 0)}<span>${f[1]}</span></button>`).join('');
{
    const all = shop.filter(c => c.door === NEW_DOOR), c = all.find(x => x.color === FACE[NEW_DOOR]) || all[0], d = DOORS[NEW_DOOR];
    $('li-new').innerHTML = `<button type="button" data-i="${COLORS.indexOf(c)}">${img('door', c.pic)}<span><b>${d.name}</b><small>${d.style}, ${plural(all.length, 'color')}</small></span></button>`;
}
$('li-dlg').addEventListener('close', () => document.documentElement.classList.remove('li-open'));
document.addEventListener('click', e => {
    if (e.target === $('li-dlg')) return $('li-dlg').close();
    const b = e.target.closest('main.li button, #li-dlg button');
    if (!b) return;
    if (b.className === 'li-x') $('li-dlg').close();
    else if (b.dataset.tab) setTab(b.dataset.tab);
    else if (b.dataset.family) { setTab('color'); const s = $('li-' + b.dataset.family); s.scrollIntoView(); s.querySelector('h2').focus({ preventScroll: true }); }
    else if (b.dataset.i) { const inside = $('li-dlg').contains(b); show(+b.dataset.i); if (inside) $('li-dlg').querySelector('[aria-current=true]').focus({ preventScroll: true }); }
});
draw();
}
