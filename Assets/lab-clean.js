// COPY of design-lab-pro/app/lab/clean.js (PRO writes articles with it; this site cleans them again before showing). Keep the two in step.
// Inside the Lab: the words of an article, kept safe and tidy. Used by PRO's editor (on paste and on save) and by
// shopdesignlab.com (again, before showing an article), so the same small set of tags is all that can ever reach a page.
// Paste from ChatGPT, Word or Google Docs: their formatting becomes plain headings, bold, italics, lists, quotes, links
// and pictures; their fonts, colours, sizes and hidden junk are dropped. ChatGPT's "copy" button gives Markdown
// (# Heading, **bold**, - item): that is turned into the same tags. Same file on both sites; keep them in step.
// 12/16 layout blocks: a few named classes survive too (CLASSES below), so PRO's Insert menu can add tip boxes, buttons,
// picture sizes, two pictures side by side and a larger intro paragraph. Any other class is dropped.

const KEEP = new Set(['P', 'H2', 'H3', 'STRONG', 'EM', 'MARK', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'A', 'IMG', 'FIGURE', 'FIGCAPTION', 'HR', 'BR', 'ASIDE']);
/* the only classes that survive, per tag: the layout blocks PRO's Insert menu makes */
// 12/16 v3: no more "wide" pictures (every picture stays in the text column); the Style menu adds brand text colours
// (span.tc-*), a highlight (<mark>), centred lines (.center) and a pull quote (blockquote.pull).
export const CLASSES = { FIGURE: ['left', 'right', 'pair'], ASIDE: ['lab-box', 'tip', 'note', 'key'], P: ['lead', 'lab-btnrow', 'center'], H2: ['center'], H3: ['center'], A: ['lab-btn'], BLOCKQUOTE: ['pull'], SPAN: ['tc-gold', 'tc-sage', 'tc-clay'] };
const classesOf = n => ((n.getAttribute && n.getAttribute('class')) || '').split(/\s+/).filter(Boolean);
function keepClass(n, el, tag) {
  const ok = CLASSES[tag]; if (!ok) return;
  const c = classesOf(n).filter(x => ok.includes(x));
  if (c.length) el.setAttribute('class', [...new Set(c)].join(' '));
}
const RENAME = { B: 'STRONG', I: 'EM', H1: 'H2', H4: 'H3', H5: 'H3', H6: 'H3' };
const DROP = new Set(['SCRIPT', 'STYLE', 'META', 'LINK', 'TITLE', 'HEAD', 'IFRAME', 'OBJECT', 'EMBED', 'SVG', 'MATH', 'NOSCRIPT', 'TEMPLATE', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'FORM', 'VIDEO', 'AUDIO', 'CANVAS', 'XML']);
const BLOCK = new Set(['P', 'H2', 'H3', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'FIGURE', 'HR', 'ASIDE']);
const BOXES = new Set(['DIV', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER', 'MAIN', 'ASIDE', 'TABLE', 'TBODY', 'THEAD', 'TR', 'TD', 'TH', 'DL', 'DT', 'DD', 'CENTER']);

/* a link may go to a page on our site, a web address, an email or a phone number; nothing else (no javascript:) */
export function safeHref(h) {
  h = String(h || '').trim();
  if (/^\/(?!\/)/.test(h) || /^#[\w-]*$/.test(h)) return h;
  if (/^(https?:|mailto:|tel:)/i.test(h)) { try { return new URL(h).href } catch (e) { return '' } }
  if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(h)) return 'https://' + h; /* "shopdesignlab.com/samples" typed without https */
  return '';
}
/* pictures only from the web (https); pasted data: images from Word are dropped (upload them instead) */
export const safeSrc = s => /^https:\/\/[^\s"'<>]+$/i.test(String(s || '').trim()) ? String(s).trim() : '';
const INTERNAL = /^(\/|#|https:\/\/(www\.)?shopdesignlab\.com)/i;

function styleSays(el) {
  const s = (el.getAttribute && el.getAttribute('style') || '').toLowerCase();
  const w = (s.match(/font-weight\s*:\s*(\w+)/) || [])[1];
  return { bold: w === 'bold' || +w >= 600, notBold: w === 'normal' || (+w && +w < 600), italic: /font-style\s*:\s*italic/.test(s) };
}

function walk(src, dst, doc, inList) {
  for (const n of [...src.childNodes]) {
    if (n.nodeType === 3) { dst.appendChild(doc.createTextNode(n.nodeValue.replace(/ /g, ' '))); continue }
    if (n.nodeType !== 1) continue;
    let tag = n.tagName.toUpperCase().replace(/^.*:/, '');
    if (DROP.has(tag)) continue;
    const look = styleSays(n);
    if (tag === 'B' && look.notBold) { walk(n, dst, doc, inList); continue } /* Google Docs wraps everything in a "not bold" <b> */
    if (tag === 'SPAN') {
      /* a brand colour from PRO's Style menu stays; any other span is unwrapped (its bold or italic kept) */
      const tc = classesOf(n).find(c => CLASSES.SPAN.includes(c));
      if (tc) { const sp = doc.createElement('span'); sp.setAttribute('class', tc); dst.appendChild(sp); walk(n, sp, doc, inList); continue }
      if (look.bold || look.italic) {
        let host = dst;
        if (look.bold) { const b = doc.createElement('strong'); host.appendChild(b); host = b }
        if (look.italic) { const i = doc.createElement('em'); host.appendChild(i); host = i }
        walk(n, host, doc, inList);
      } else walk(n, dst, doc, inList);
      continue;
    }
    tag = RENAME[tag] || tag;
    if (tag === 'P' && inList) { walk(n, dst, doc, inList); dst.appendChild(doc.createElement('br')); continue } /* <li><p>…</p></li> */
    /* a tip box is an <aside class="lab-box tip|note|key">; any other aside is just a box of words */
    const isTipBox = tag === 'ASIDE' && classesOf(n).includes('lab-box') && !inList;
    if (BOXES.has(tag) && !isTipBox) {
      const hasBlock = n.querySelector && n.querySelector('p,h1,h2,h3,h4,h5,h6,ul,ol,li,blockquote,div,table,figure,hr,section,article');
      if (hasBlock || inList || ['TD', 'TH', 'DT', 'DD'].includes(tag)) { walk(n, dst, doc, inList); if (!hasBlock && !inList) dst.appendChild(doc.createTextNode(' ')) }
      else { const p = doc.createElement('p'); walk(n, p, doc, false); dst.appendChild(p) }
      continue;
    }
    if (!KEEP.has(tag)) { walk(n, dst, doc, inList); continue }
    const el = doc.createElement(tag.toLowerCase());
    if (tag === 'A') {
      const href = safeHref(n.getAttribute('href'));
      if (!href) { walk(n, dst, doc, inList); continue }
      el.setAttribute('href', href);
      if (!INTERNAL.test(href)) { el.setAttribute('target', '_blank'); el.setAttribute('rel', 'noopener noreferrer') }
    }
    if (tag === 'IMG') {
      const src2 = safeSrc(n.getAttribute('src'));
      if (!src2) continue;
      el.setAttribute('src', src2); el.setAttribute('alt', (n.getAttribute('alt') || '').slice(0, 200)); el.setAttribute('loading', 'lazy');
      dst.appendChild(el); continue;
    }
    keepClass(n, el, tag);
    if (tag === 'ASIDE' && !/\b(tip|note|key)\b/.test(el.getAttribute('class') || '')) el.setAttribute('class', 'lab-box tip');
    if (tag === 'ASIDE') el.setAttribute('role', 'note'); /* a box in the article, not a page landmark */
    walk(n, el, doc, inList || tag === 'LI' || tag === 'UL' || tag === 'OL');
    dst.appendChild(el);
  }
}

const isInline = n => n.nodeType === 3 || (n.nodeType === 1 && !BLOCK.has(n.tagName));
const blank = n => !n.textContent.replace(/[\s​]+/g, '') && !(n.querySelector && n.querySelector('img,hr')) && !['IMG', 'HR', 'BR'].includes(n.tagName);

/* wrap loose words into paragraphs, drop empty bits and the stray <br> at the ends of blocks */
function tidy(box, doc) {
  let p = null;
  for (const n of [...box.childNodes]) {
    if (isInline(n)) {
      if (n.nodeType === 3 && !n.nodeValue.trim() && !p) { n.remove(); continue }
      if (n.nodeType === 1 && n.tagName === 'BR' && !p) { n.remove(); continue }
      if (n.nodeType === 1 && n.tagName === 'IMG') { p = null; const f = doc.createElement('figure'); box.insertBefore(f, n); f.appendChild(n); continue }
      if (!p) { p = doc.createElement('p'); box.insertBefore(p, n) }
      p.appendChild(n);
    } else { p = null; if (n.tagName === 'BLOCKQUOTE' || n.tagName === 'ASIDE') tidy(n, doc) }
  }
  box.querySelectorAll('p,h2,h3,li,strong,em,mark,span,a,blockquote,figcaption,ul,ol,aside').forEach(n => { if (blank(n)) n.remove() });
  box.querySelectorAll('p,h2,h3,li,figcaption').forEach(n => {
    while (n.lastChild && ((n.lastChild.nodeType === 1 && n.lastChild.tagName === 'BR') || (n.lastChild.nodeType === 3 && !n.lastChild.nodeValue.trim()))) n.lastChild.remove();
    while (n.firstChild && n.firstChild.nodeType === 1 && n.firstChild.tagName === 'BR') n.firstChild.remove();
  });
  box.querySelectorAll('p img').forEach(img => { const p = img.closest('p'); if (p.textContent.trim()) return; const f = doc.createElement('figure'); p.replaceWith(f); f.appendChild(img) });
  box.querySelectorAll('figure').forEach(f => {
    if (!f.querySelector('img')) return f.replaceWith(...f.childNodes);
    /* a picture pair needs two pictures; a size class means nothing on a pair */
    const c = classesOf(f), n = f.querySelectorAll('img').length;
    if (c.includes('pair') && n < 2) f.classList.remove('pair');
    if (c.includes('pair') && n >= 2) f.setAttribute('class', 'pair');
    if (!f.getAttribute('class')) f.removeAttribute('class');
  });
  /* a button row holds only its button */
  box.querySelectorAll('p.lab-btnrow').forEach(p => { if (!p.querySelector('a.lab-btn')) p.removeAttribute('class') });
  box.querySelectorAll('a.lab-btn').forEach(a => { if (!a.closest('p.lab-btnrow')) a.removeAttribute('class') });
}

/* the one door: any HTML in, safe tidy HTML out */
export function clean(input) {
  const doc = document.implementation.createHTMLDocument('');
  const parsed = new DOMParser().parseFromString('<!doctype html><body>' + String(input || ''), 'text/html');
  const box = doc.createElement('div');
  walk(parsed.body, box, doc, false);
  tidy(box, doc);
  return box.innerHTML.replace(/(&nbsp;|\s)+<\/(p|li|h2|h3)>/g, '</$2>').trim();
}

/* ---------- Markdown (what ChatGPT's copy button gives) ---------- */
export const looksLikeMarkdown = t => /^(#{1,6} |\s*[-*+] |\s*\d+[.)] |> |---\s*$)/m.test(t) || /\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\s]+\)/.test(t);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function inline(s) {
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, src) => `<img alt="${alt}" src="${src}">`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, href) => `<a href="${href}">${t}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, (m, a, b) => `<strong>${a || b}</strong>`);
  s = s.replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,!?;:]|$)|(^|[\s(])_([^_\s][^_]*)_(?=[\s).,!?;:]|$)/g, (m, a, b, c, d) => `${a || c || ''}<em>${b || d}</em>`);
  return s;
}
export function markdown(text) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n'), out = [];
  let para = [], list = null, quote = [];
  const flush = () => {
    if (para.length) { out.push('<p>' + para.map(inline).join('<br>') + '</p>'); para = [] }
    if (list) { out.push(`<${list.tag}>` + list.items.map(i => '<li>' + inline(i) + '</li>').join('') + `</${list.tag}>`); list = null }
    if (quote.length) { out.push('<blockquote><p>' + quote.map(inline).join('<br>') + '</p></blockquote>'); quote = [] }
  };
  for (const raw of lines) {
    const line = raw.trimEnd(); let m;
    if (!line.trim()) { flush(); continue }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { flush(); out.push((m[1].length <= 2 ? '<h2>' : '<h3>') + inline(m[2].replace(/\s#+$/, '')) + (m[1].length <= 2 ? '</h2>' : '</h3>')); continue }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { flush(); out.push('<hr>'); continue }
    if ((m = line.match(/^>\s?(.*)$/))) { if (para.length || list) { const q = quote; quote = []; flush(); quote = q } quote.push(m[1]); continue }
    if ((m = line.match(/^\s*([-*+])\s+(.*)$/)) || (m = line.match(/^\s*(\d+)[.)]\s+(.*)$/))) {
      const tag = /\d/.test(m[1]) ? 'ol' : 'ul';
      if (!list || list.tag !== tag) { flush(); list = { tag, items: [] } }
      list.items.push(m[2]); continue;
    }
    if (list && /^\s{2,}\S/.test(raw)) { list.items[list.items.length - 1] += ' ' + line.trim(); continue }
    if (list || quote.length) flush();
    para.push(line.trim());
  }
  flush();
  return clean(out.join('\n'));
}

/* ---------- small helpers ---------- */
export const plain = h => { const d = new DOMParser().parseFromString('<body>' + String(h || ''), 'text/html'); return (d.body.textContent || '').replace(/\s+/g, ' ').trim() };
export const words = h => (plain(h).match(/\S+/g) || []).length;
export const readingMinutes = h => Math.max(1, Math.min(120, Math.round(words(h) / 230) || 1));
export const slugify = t => String(t || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '') || 'article';
/* where the site's call-to-action buttons go (PRO shows the same list) */
export const CTAS = {
  designer: { title: 'Plan it with a designer', text: 'Tell us about your space and a Design Lab designer will help you choose with confidence.', label: 'Work with a designer', href: '/connect/?topic=designer' },
  diy: { title: 'Ready to pick your cabinets?', text: 'Choose your line, door style and finish, build your list, and we’ll send you a quote.', label: 'Start in the DIY Shop', href: '/diy-wizard/' },
  samples: { title: 'See it in person first', text: 'Order finish chips or sample doors and see the colours in your own light.', label: 'Order samples', href: '/samples/' },
  collections: { title: 'Start from a finished design', text: 'Curated Collections are complete rooms our designers put together, ready to make your own.', label: 'See Curated Collections', href: '/collections/' },
  closets: { title: 'Closets, done right', text: 'Walk-ins, reach-ins and pantries in the same finishes as your cabinetry.', label: 'Explore closets', href: '/closets/' },
  none: null,
  custom: { title: '', text: '', label: '', href: '' },
};
export const ctaFor = a => {
  if (!a || a.cta === 'none') return null;
  const base = CTAS[a.cta] || CTAS.designer;
  const c = { title: a.cta_title || base.title, text: a.cta_text || base.text, label: a.cta_label || base.label, href: safeHref(a.cta_href || base.href) };
  return c.label && c.href ? c : null;
};
