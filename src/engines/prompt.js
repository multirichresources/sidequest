// Builds copy-paste prompts for an external AI tool the USER chooses. No API calls, no keys.
// Only data the user already entered is included; the UI shows a privacy notice and lets the user edit.
export const PROMPT_KINDS = ['offer-improve', 'outreach-draft', 'prospect-ideas'];

const bullet = (a) => (a?.length ? a.map((x) => `- ${x}`).join('\n') : '-');

export function buildPrompt(kind, ctx, t) {
  if (!PROMPT_KINDS.includes(kind)) throw new Error(`Unknown prompt kind: ${kind}`);
  const skills = (ctx.skills ?? []).map((s) => `${s.name} (${t('scanner.level.' + s.proficiency)})`);
  const o = ctx.offer ?? {};
  const rules = t('prompt.rules');
  const blocks = {
    'offer-improve': [t('prompt.offer.task'), `${t('prompt.ctx.skills')}\n${bullet(skills)}`,
      `${t('prompt.ctx.offer')}\n${[o.serviceName, o.customer && `${t('offer.customer')}: ${o.customer}`, o.problem && `${t('offer.problem')}: ${o.problem}`, o.scope && `${t('offer.scope')}: ${o.scope}`].filter(Boolean).join('\n') || '-'}`,
      `${t('offer.deliverables')}:\n${bullet(o.deliverables)}`, o.description ? `${t('offer.description')}:\n${o.description}` : ''],
    'outreach-draft': [t('prompt.outreach.task'), `${t('offer.serviceName')}: ${o.serviceName || '-'}`, `${t('offer.customer')}: ${o.customer || '-'}`, `${t('offer.problem')}: ${o.problem || '-'}`, t('prompt.outreach.format')],
    'prospect-ideas': [t('prompt.prospects.task'), `${t('prompt.ctx.skills')}\n${bullet(skills)}`, `${t('offer.serviceName')}: ${o.serviceName || '-'}`, `${t('offer.customer')}: ${o.customer || '-'}`],
  }[kind];
  return [...blocks.filter(Boolean), rules].join('\n\n');
}

// {nama} → value, or a visible "[nama]" placeholder when no value is given.
export function fillTemplate(body, vars = {}) {
  return String(body).replace(/\{(\w+)\}/g, (_, k) => (String(vars[k] ?? '').trim() || `[${k}]`));
}
