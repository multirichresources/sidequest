// Portfolio export (pure). Everything user-supplied is HTML-escaped. Sample work is ALWAYS labelled
// as illustrative; real-client entries need the user's confirmation of client consent and are shown
// as self-reported (the app cannot verify them).
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

export function missingPortfolioFields(p) {
  const m = [];
  if (!p?.displayName?.trim()) m.push('displayName');
  if (!p?.headline?.trim()) m.push('headline');
  return m;
}

export function renderPortfolioHtml(d, t) {
  const li = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const sec = (title, body) => (body ? `<section><h2>${esc(title)}</h2>${body}</section>` : '');
  const skills = d.skills?.length ? `<ul>${d.skills.map((s) => `<li>${esc(s.name)} — ${esc(t('scanner.level.' + s.proficiency))} <small>(${esc(t('scanner.evidence.' + s.evidenceStatus))})</small></li>`).join('')}</ul>` : '';
  const o = d.offer;
  const offer = o ? `<h3>${esc(o.serviceName)}</h3><p>${esc(o.description).replace(/\n/g, '<br>')}</p>` : '';
  const s = d.sample;
  const sample = s?.title ? `<div class="sample"><p class="label">${esc(t('portfolio.sampleLabel'))}</p><h3>${esc(s.title)}</h3><p>${esc(s.brief)}</p>${s.approach ? `<p>${esc(s.approach)}</p>` : ''}</div>` : '';
  const pk = d.packages?.length ? `<div class="pkgs">${d.packages.map((k) => `<div class="pkg"><h3>${esc(k.name)}</h3>${k.description ? `<p>${esc(k.description)}</p>` : ''}${k.price !== '' && k.price != null ? `<p class="price">RM${esc(Number(k.price).toFixed(2))}</p>` : ''}</div>`).join('')}</div>` : '';
  const real = d.realWork?.length ? d.realWork.map((w) => `<div class="real"><h3>${esc(w.title)}</h3><p>${esc(w.description)}</p><p class="label">${esc(t('portfolio.realLabel'))}</p></div>`).join('') : '';
  return `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.displayName)} — ${esc(d.headline)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:42rem;margin:2rem auto;padding:0 1rem;color:#14232b;line-height:1.5}h1{margin-bottom:0}.sub{color:#4a5b64;margin-top:.25rem}section{margin-top:1.5rem}.pkgs{display:grid;gap:.75rem}.pkg{border:1px solid #c9d3d8;border-radius:.5rem;padding:.5rem 1rem}.pkg h3{margin:.25rem 0}.price{font-weight:700}.sample,.real{border:1px solid #c9d3d8;border-radius:.5rem;padding:.75rem 1rem;margin:.75rem 0}.label{font-weight:700;color:#b45309;margin:0 0 .25rem}footer{margin-top:2rem;font-size:.8rem;color:#4a5b64}@media print{body{margin:0}}</style></head><body>
<h1>${esc(d.displayName)}</h1><p class="sub">${esc(d.headline)}</p>${d.summary ? `<p>${esc(d.summary).replace(/\n/g, '<br>')}</p>` : ''}
${sec(t('portfolio.secSkills'), skills)}${sec(t('portfolio.secOffer'), offer)}${sec(t('portfolio.secPackages'), pk)}${sec(t('portfolio.secSample'), sample)}${sec(t('portfolio.secReal'), real)}${d.contact ? sec(t('portfolio.secContact'), `<p>${esc(d.contact)}</p>`) : ''}
<footer>${esc(t('portfolio.footer'))}</footer></body></html>`;
}

export function renderPortfolioText(d, t) {
  const out = [`${d.displayName}`, d.headline, ''];
  if (d.summary) out.push(d.summary, '');
  if (d.skills?.length) out.push(t('portfolio.secSkills'), ...d.skills.map((s) => `- ${s.name} (${t('scanner.evidence.' + s.evidenceStatus)})`), '');
  if (d.offer) out.push(t('portfolio.secOffer'), d.offer.serviceName, d.offer.description, '');
  if (d.packages?.length) out.push(t('portfolio.secPackages'), ...d.packages.map((k) => `- ${k.name}${k.price !== '' && k.price != null ? ` (RM${Number(k.price).toFixed(2)})` : ''}${k.description ? `: ${k.description}` : ''}`), '');
  if (d.sample?.title) out.push(`${t('portfolio.secSample')} — ${t('portfolio.sampleLabel')}`, d.sample.title, d.sample.brief, d.sample.approach || '', '');
  if (d.realWork?.length) out.push(t('portfolio.secReal'), ...d.realWork.map((w) => `- ${w.title}: ${w.description} (${t('portfolio.realLabel')})`), '');
  if (d.contact) out.push(t('portfolio.secContact'), d.contact, '');
  out.push(t('portfolio.footer'));
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
