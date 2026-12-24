/* "Order your sample door": one small pop-up for DIY and Curated (DL.sample.open).
   Shows the door they chose, asks where to ship it, then hands over to QuickBooks' own page to pay.
   Database: sample_offer + sample_order, migration 0031 in the design-lab-pro repo. Load after account.js. */
(function () {
'use strict';
const DL = window.DL, AC = DL.account, esc = DL.escapeHtml, t = v => (v || '').trim(), digits = v => t(v).replace(/\D/g, '');
const CSS = `
.dls{width:min(720px,calc(100vw - 24px));max-width:none;max-height:calc(100dvh - 24px);padding:0;border:0;border-radius:20px;background:var(--surface);color:var(--text);font:400 15.5px/1.5 var(--font-body);overflow:auto}
.dls::backdrop{background:rgba(43,33,27,.55)}
.dls *{box-sizing:border-box}
.dls .in{display:grid;grid-template-columns:230px minmax(0,1fr)}
.dls .door{background-color:var(--sunk);background-size:cover;background-position:center;min-height:100%;display:grid;place-items:center}
.dls .door svg{width:70%;height:auto}
.dls form,.dls .ok{padding:24px 26px 22px;display:grid;gap:12px;align-content:start}
.dls h2{font:400 28px/1.1 var(--font-display);margin:0;padding-right:40px}
.dls p{margin:0}
.dls .x{position:absolute;right:10px;top:10px;width:44px;height:44px;border:0;border-radius:50%;background:var(--surface);color:inherit;font-size:24px;line-height:1;cursor:pointer}
.dls .saved{background:#e8f0e6;color:#23512e;border-radius:12px;padding:10px 14px;margin-right:36px;font-size:14.5px}
.dls .row{display:flex;justify-content:space-between;gap:16px;border-top:1px solid rgba(var(--ink),.16);border-bottom:1px solid rgba(var(--ink),.16);padding:10px 0}
.dls .f{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}
.dls label{display:grid;gap:4px;font-size:13px;font-weight:600;grid-column:1/-1;margin:0;letter-spacing:0;text-transform:none}
.dls label.a{grid-column:span 3}.dls label.b{grid-column:span 1}.dls label.c{grid-column:span 2}
.dls input{font:400 16px var(--font-body);width:100%;min-height:44px;padding:9px 11px;border:1px solid rgba(var(--ink),.35);border-radius:10px;background:var(--bg);color:inherit}
.dls input[aria-invalid=true]{border-color:var(--danger)}
.dls .hp{position:absolute;left:-9999px}
.dls .err{color:var(--danger);font-weight:600;font-size:14px}.dls .err:empty{display:none}
.dls .go{font:600 16px var(--font-body);min-height:50px;padding:12px 24px;border:0;border-radius:999px;background:var(--gold);color:var(--on-gold);cursor:pointer;text-align:center;text-decoration:none;display:block;text-transform:none;letter-spacing:0;width:100%}
.dls .go:disabled{opacity:.6;cursor:default}
.dls .no{font:600 15px var(--font-body);min-height:44px;border:0;background:none;color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer;justify-self:center;padding:0 16px}
.dls small{font-size:13px;color:rgba(var(--ink),.75);text-align:center}
.dls :focus-visible{outline:2px solid var(--gold);outline-offset:2px}
@media(max-width:620px){.dls .in{grid-template-columns:minmax(0,1fr)}.dls .door{min-height:0;height:120px;background-position:center top}.dls .door svg{width:auto;height:112px}.dls form,.dls .ok{padding:18px 18px 16px}.dls h2{font-size:25px}.dls label.a{grid-column:1/-1}.dls label.b{grid-column:span 2}.dls label.c{grid-column:span 4}}`;
let dlg, busy = false;
function box() {
 if (dlg) return dlg;
 const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s);
 dlg = document.createElement('dialog'); dlg.className = 'dls'; dlg.setAttribute('aria-labelledby', 'dls-t'); document.body.appendChild(dlg);
 dlg.addEventListener('click', e => { if (!busy && (e.target === dlg || e.target.closest('[data-no]'))) dlg.close(); });
 dlg.addEventListener('cancel', e => { if (busy) e.preventDefault(); });
 return dlg;
}
const inp = (k, l, v, cls, more) => `<label class="${cls || ''}">${l}<input name="${k}" value="${esc(v || '')}" ${more || ''}></label>`;

/* o: { finish_id, look, pic?, svg?, hex?, saved? (html above the title), who? {name,email,phone}, address? {line1,...},
        ask? true when we don't know them yet: also asks name, email, phone and the robot check,
        quote(contact, address, robot) -> {id, secret}, done?(result, address), nurse?(error) -> true when it dealt with it }
   Resolves with the result once ordered, or null for "Not now". */
async function open(o) {
 const d = box(); if (d.open) return null;
 const offer = await AC.rpc('sample_offer', { p_finish: o.finish_id });
 if (!offer) throw new Error('A sample of this door isn\'t available right now. Please contact us and we\'ll help.');
 const now = offer.pays_now, a = o.address || {}, w = o.who || {}, price = offer.price != null ? DL.formatMoney(offer.price) : '';
 const pic = o.pic ? ` style="background-image:url('${esc(o.pic)}')"` : o.svg ? '' : ` style="background-color:${esc(o.hex || offer.hex || '#cbb79a')}"`;
 d.innerHTML = `<div class="in"><div class="door" role="img" aria-label="${esc(o.look)} door"${pic}>${o.pic ? '' : o.svg || ''}</div><form novalidate>
  ${o.saved ? `<p class="saved">${o.saved}</p>` : ''}
  <h2 id="dls-t" tabindex="-1">Order your sample door</h2>
  <p><b>${esc(o.look)}</b>. See the real color in your own home. We need your signed sample before we can order your cabinets.</p>
  ${now ? `<div class="row"><span>Sample door, shipped</span><b>${price}</b></div>` : ''}
  <div class="f">${o.ask ? inp('name', 'Your name', w.name, '', 'autocomplete="name"') + inp('email', 'Email', w.email, 'a', 'type="email" autocomplete="email"') + inp('phone', 'Phone', w.phone, 'a', 'type="tel" autocomplete="tel"') : ''}
   ${inp('line1', 'Ship it to', a.line1, '', 'autocomplete="address-line1" placeholder="Street address"')}${inp('line2', 'Apartment or suite (optional)', a.line2, '', 'autocomplete="address-line2"')}
   ${inp('city', 'City', a.city, 'a', 'autocomplete="address-level2"')}${inp('state', 'State', a.state, 'b', 'autocomplete="address-level1" maxlength="2"')}${inp('zip', 'ZIP', a.zip, 'c', 'autocomplete="postal-code" inputmode="numeric" maxlength="10"')}</div>
  ${o.ask ? '<div data-bot><small>Loading the robot check…</small></div><label class="hp" aria-hidden="true">Leave this empty<input name="hp" tabindex="-1" autocomplete="off"></label>' : ''}
  <p class="err" role="alert"></p>
  <button class="go" type="submit">${now ? 'Pay for my sample' : 'Order my sample'}</button>
  <small>${now ? 'You\'ll pay on QuickBooks\' secure page.' : 'We\'ll contact you about payment, then send your sample.'}</small>
  <button class="no" type="button" data-no>Not now</button></form></div><button type="button" class="x" data-no aria-label="Close">×</button>`;
 const f = d.querySelector('form'), err = f.querySelector('.err'), go = f.querySelector('.go'), say = (m, k) => { err.textContent = m; f.querySelectorAll('input').forEach(i => i.toggleAttribute('aria-invalid', false)); if (k && f.elements[k]) { f.elements[k].setAttribute('aria-invalid', 'true'); f.elements[k].focus(); } else if (m) err.scrollIntoView({ block: 'nearest' }); };
 const bot = o.ask ? AC.robot(f.querySelector('[data-bot]'), () => { if (bot && bot.error) say(bot.error); else if (bot && bot.token) say(''); }) : null;
 let result = null, quote = null;
 return new Promise(end => {
  d.addEventListener('close', () => { d.innerHTML = ''; end(result); }, { once: true });
  d.showModal(); d.scrollTop = 0; d.querySelector('h2').focus({ preventScroll: true });
  f.addEventListener('submit', async e => {
   e.preventDefault(); if (busy) return; say('');
   const v = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, t(x)])), to = { line1: v.line1, line2: v.line2, city: v.city, state: v.state.toUpperCase(), zip: v.zip };
   if (o.ask) {
    if (!v.name) return say('Please add your name.', 'name');
    if (!AC.okEmail(v.email)) return say('Please add a valid email.', 'email');
    if (digits(v.phone).length < 10) return say('Please add a phone number with its area code.', 'phone');
   }
   if (!to.line1) return say('Please add the street address.', 'line1');
   if (!to.city) return say('Please add the city.', 'city');
   if (!/^[A-Z]{2}$/.test(to.state)) return say('Use the two-letter state, like CO.', 'state');
   if (!/^\d{5}(-\d{4})?$/.test(to.zip)) return say('Please add a 5-digit ZIP code.', 'zip');
   if (bot && !quote && !bot.token) return say(bot.error || 'Please finish the robot check.');
   const was = go.textContent; busy = true; go.disabled = true; go.textContent = 'One moment…';
   const free = () => { busy = false; go.disabled = false; go.textContent = was; };
   try {
    quote = quote || await o.quote({ name: v.name, email: (v.email || '').toLowerCase(), phone: v.phone }, to, { token: bot && bot.token, hp: v.hp });
    const r = await AC.rpc('sample_order', { p_id: quote.id, p_secret: quote.secret || null, p_job: null, p: { address: to, finish_id: o.finish_id } });
    result = r; busy = false; if (o.done) o.done(r, to);
    if (r.pay_url && /^https:\/\//.test(r.pay_url)) { go.textContent = 'Opening QuickBooks…'; location.href = r.pay_url; return; }
    d.querySelector('.in').innerHTML = `<div class="door"${pic}>${o.pic ? '' : o.svg || ''}</div><div class="ok"><h2 id="dls-t" tabindex="-1">We got your sample order</h2><p><b>${esc(o.look)}</b>, going to ${esc(to.line1)}, ${esc(to.city)}.</p><p>We'll contact you about payment, then send your sample. Your project number is <b>DL-${esc(String(r.number))}</b>.</p><button type="button" class="go" data-no>Done</button></div>`;
    d.querySelector('h2').focus();
   } catch (x) {
    free(); if (bot && !quote) bot.reset();
    if (o.nurse && await o.nurse(x, () => d.close())) return;
    say(x.message || 'That didn\'t work. Please try again.');
   }
  });
 });
}
DL.sample = { open };
})();
