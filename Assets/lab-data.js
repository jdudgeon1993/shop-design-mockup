// Inside the Lab: what the site reads. Articles are written and published in Design Lab PRO; the site only ever sees
// published articles whose time has come, through the database's lab_live() (no drafts, no scheduled ones, no names
// of who edited). Shared by the list page and the article page.
const URL = 'https://nutgbxgnkvvruaoloqch.supabase.co';
export const sb = () => window.DL && window.DL.supabase;
export const media = path => !path ? '' : /^https:\/\//.test(path) ? path : URL + '/storage/v1/object/public/lab-media/' + path;
export async function articles() {
  const { data, error } = await sb().rpc('lab_live');
  if (error) throw error;
  return data || [];
}
export async function article(slug) {
  const { data, error } = await sb().rpc('lab_live', { p_slug: slug });
  if (error) throw error;
  return (data || [])[0] || null;
}
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const day = d => new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
export const link = a => '/inside-the-lab/article/?a=' + encodeURIComponent(a.slug);
/* one article card (the list and "Keep reading") */
export function card(a, feature = false) {
  const img = media(a.cover_path);
  return `<a class="${feature ? 'lab-feature' : 'lab-card'}" href="${link(a)}">
    <span class="lab-img${img ? '' : ' none'}" ${img ? `style="background-image:url('${esc(img)}')"` : ''} ${a.cover_alt && img ? `role="img" aria-label="${esc(a.cover_alt)}"` : 'aria-hidden="true"'}></span>
    <span class="lab-cardtext">${a.category ? `<span class="kicker">${esc(a.category)}</span>` : ''}
      <h2>${esc(a.title)}</h2>${a.summary ? `<p>${esc(a.summary)}</p>` : ''}
      <p class="lab-meta">${day(a.publish_at)} · ${a.reading_minutes || 1} min read</p></span></a>`;
}
