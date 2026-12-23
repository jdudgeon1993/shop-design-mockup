/* DIY accounts: the robot check, the emailed sign-in code and the calls that keep a quote (DL.account).
   Database: customer_accounts + diy_quotes, migration 0028 in the design-lab-pro repo. Load after dl-core.js. */
(function () {
'use strict';
const DL = window.DL, sb = DL.supabase, esc = DL.escapeHtml, START = DL.api.url + '/functions/v1/diy-start';
const OFFLINE = 'We couldn\'t reach our server. Check your connection and try again.';
const fail = (msg, code) => Object.assign(new Error(msg), { code });

// Our own messages (P0001, DL4xx) are written for customers; anything else isn't.
async function rpc(name, args) {
 let r;
 try { r = await sb.rpc(name, args); } catch (e) { throw fail(OFFLINE, 'offline'); }
 if (!r.error) return r.data;
 const c = r.error.code || '';
 if (/^(P0001|DL4)/.test(c)) throw fail(r.error.message, c);
 console.error(name, r.error);
 throw fail(!c ? OFFLINE : 'Something went wrong on our side. Please try again.', c || 'offline');
}

// ---------- the robot check (Cloudflare Turnstile) ----------
let keyP, apiP;
function siteKey() {
 return keyP = keyP || fetch(START, { headers: { apikey: DL.api.key } }).then(async r => {
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.sitekey) throw fail(j.error || 'Online quotes aren\'t open yet. Please call us and we\'ll start your quote with you.', 'closed');
  return j.sitekey;
 }, () => { throw fail(OFFLINE, 'offline'); }).catch(e => { keyP = null; throw e; });
}
function api() {
 return apiP = apiP || new Promise((ok, no) => {
  if (window.turnstile) return ok(window.turnstile);
  const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
  s.onload = () => ok(window.turnstile); s.onerror = () => { apiP = null; s.remove(); no(fail('The robot check didn\'t load. An ad blocker may be stopping it. Please allow it for this page and try again.', 'blocked')); };
  document.head.appendChild(s);
 });
}
// Draws the check once in `host`. token() is '' until the visitor passes; reset() after a token is used.
function robot(host, changed) {
 const me = { token: '', error: '', reset() { me.token = ''; if (id != null) window.turnstile.reset(id); else draw(); } };
 let id = null;
 function draw() {
  me.error = '';
  Promise.all([siteKey(), api()]).then(([k, t]) => {
   if (id != null || !host.isConnected) return;
   host.textContent = '';
   id = t.render(host, { sitekey: k, theme: 'light', size: 'flexible', callback: x => { me.token = x; changed && changed(); }, 'expired-callback': () => { me.token = ''; changed && changed(); }, 'error-callback': () => { me.token = ''; me.error = 'The robot check had a problem. Please refresh the page.'; changed && changed(); } });
  }, e => { me.error = e.message; changed && changed(); });
 }
 draw(); return me;
}
async function start(token, hp, quote) {
 let r;
 try { r = await fetch(START, { method: 'POST', headers: { apikey: DL.api.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ token, hp, quote }) }); } catch (e) { throw fail(OFFLINE, 'offline'); }
 const j = await r.json().catch(() => ({}));
 if (!r.ok || !j.id) throw fail(j.error || 'Something went wrong on our side. Please try again.', 'start');
 return j;
}

// ---------- signing in with an emailed code ----------
const okEmail = v => /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v || '');
let sentTo = '', sentAt = 0;
// Codes only go to people who already have an account or passed the robot check at Start (the auth-email function decides).
async function sendCode(email) {
 const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + '/diy-wizard/?step=quote' } });
 if (error) throw fail(/rate|seconds/i.test(error.message) ? 'We just sent a code. Wait a minute before asking for another.' : /fetch/i.test(error.message) ? OFFLINE : 'We couldn\'t send a code. Check the email and try again.', 'otp');
 sentTo = email; sentAt = Date.now();
}
async function verify(email, token) {
 let r = await sb.auth.verifyOtp({ email, token, type: 'email' });
 if (r.error) r = await sb.auth.verifyOtp({ email, token, type: 'signup' });
 if (r.error) throw fail(/fetch/i.test(r.error.message) ? OFFLINE : 'That code didn\'t work. Check it, or send a new one.', 'otp');
}
// Opens in the page's own dialog. o: {open(html), dialog, title, text, email, known?, before?(email)}. Resolves true once signed in, false if closed.
function signIn(o) {
 return new Promise(done => {
  let email = (o.email || '').trim().toLowerCase(), step = email && sentTo === email && Date.now() - sentAt < 50 * 60000 ? 'code' : 'email', err = '', busy = false, tick;
  const d = o.dialog, q = s => d.querySelector(s), wait = () => Math.max(0, 60 - Math.floor((Date.now() - sentAt) / 1000));
  const end = v => { clearInterval(tick); d.removeEventListener('close', closed); d.removeEventListener('click', click); if (d.open) d.close(); done(v); };
  const closed = () => end(false);
  const say = t => { err = t; const e = q('.err'); if (e) e.textContent = t; };
  const lock = b => { busy = b; const g = q('[data-si]'); if (g) { g.disabled = b; g.textContent = b ? 'One moment…' : step === 'code' ? 'Sign in' : 'Email me a code'; } };
  function draw() {
   o.open(`<h3 id="dlgt">${esc(o.title)}</h3><p>${step === 'code' ? `${o.known ? 'We sent' : 'If this email has a quote with us, we just sent'} a 6-digit code to <b>${esc(email)}</b>. It can take a minute, and it may land in spam.` : esc(o.text)}</p><form novalidate class="pf si">
    ${step === 'code' ? '<label class="full">Your code<input class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="10" id="si-code"></label>' : `<label class="full">Email<input type="email" autocomplete="email" id="si-email" value="${esc(email)}"></label>`}
    <p class="err full" role="alert">${esc(err)}</p><button class="btn gold full" data-si type="submit">${step === 'code' ? 'Sign in' : 'Email me a code'}</button></form>
    ${step === 'code' ? '<div class="sirow"><button type="button" class="lnk" data-again>Send a new code</button><button type="button" class="lnk" data-other>Use a different email</button></div>' : ''}<p class="small mute">No password to remember. You stay signed in on this device for 5 days.</p>`);
   q('form').addEventListener('submit', go);
   if (step === 'code') { const c = q('#si-code'); c.addEventListener('input', () => { c.value = c.value.replace(/\D/g, '').slice(0, 6); if (c.value.length === 6) go(); }); count(); }
   const f = q('#si-code') || (email ? q('[data-si]') : q('#si-email')); if (f) f.focus();
  }
  function count() { const b = q('[data-again]'); if (!b) return; const w = wait(); b.disabled = w > 0; b.textContent = w ? 'Send a new code in ' + w + 's' : 'Send a new code'; }
  async function go(e) {
   if (e) e.preventDefault(); if (busy) return; say('');
   if (step === 'email') {
    email = q('#si-email').value.trim().toLowerCase();
    if (!okEmail(email)) return say('Please type a valid email.');
    lock(true);
    try { if (o.before) await o.before(email); await sendCode(email); step = 'code'; err = ''; busy = false; draw(); } catch (x) { lock(false); say(x.message); }
   } else {
    const c = q('#si-code').value; if (c.length !== 6) return say('Type the 6 digits from the email.');
    lock(true);
    try { await verify(email, c); sentTo = ''; end(true); } catch (x) { lock(false); say(x.message); const i = q('#si-code'); if (i) { i.value = ''; i.focus(); } }
   }
  }
  function click(e) { const t = e.target.closest('button'); if (!t) return; if ('again' in t.dataset || 'other' in t.dataset) { step = 'email'; err = ''; draw(); } }
  d.addEventListener('close', closed); d.addEventListener('click', click); tick = setInterval(count, 1000); draw();
 });
}

const session = async () => { const r = await sb.auth.getSession().catch(() => ({})); return r.data && r.data.session; };
// Who is signed in, their account and saved quotes. A sign-in older than 5 days counts as signed out.
async function me() {
 if (!(await session())) return { signed_in: false };
 const m = await rpc('diy_me', {});
 if (m && m.expired) await sb.auth.signOut({ scope: 'local' }).catch(() => {});
 return m || { signed_in: false };
}
const signOut = () => sb.auth.signOut({ scope: 'local' }).catch(() => {});
DL.account = { rpc, robot, start, signIn, me, signOut, okEmail };
})();
