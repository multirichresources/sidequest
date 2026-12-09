// Offer helpers (pure). `t` is the i18n function so text stays out of the engine.
export const splitLines = (text) => [...new Set(String(text ?? '').split(/\n/).map((x) => x.trim()).filter(Boolean))].slice(0, 20);

export function missingOfferFields(o) {
  const m = [];
  if (!o) return ['serviceName', 'customer', 'problem', 'scope', 'deliverables', 'turnaround'];
  if (!o.serviceName?.trim()) m.push('serviceName');
  if (!o.customer?.trim()) m.push('customer');
  if (!o.problem?.trim()) m.push('problem');
  if (!o.scope?.trim()) m.push('scope');
  if (!o.deliverables?.length) m.push('deliverables');
  if (!o.turnaround?.trim()) m.push('turnaround');
  return m;
}

export function generateOfferDescription(o, t) {
  const list = (a) => a.map((x) => `- ${x}`).join('\n');
  const parts = [
    t('offerdesc.intro', { service: o.serviceName, customer: o.customer }),
    t('offerdesc.problem', { problem: o.problem }),
    t('offerdesc.scope', { scope: o.scope }),
    `${t('offerdesc.deliverables')}\n${list(o.deliverables)}`,
    t('offerdesc.turnaround', { turnaround: o.turnaround }),
  ];
  if (o.exclusions?.length) parts.push(`${t('offerdesc.exclusions')}\n${list(o.exclusions)}`);
  if (o.requirements?.length) parts.push(`${t('offerdesc.requirements')}\n${list(o.requirements)}`);
  return parts.join('\n\n');
}
