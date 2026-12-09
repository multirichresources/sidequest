// Dashboard facts (pure): each step's one-line status comes ONLY from saved user data. No data → no fact (never a placeholder number).
import { calculatePricing } from './pricing.js';
import { validatePricingInput } from '../core/validation.js';
import { missingOfferFields } from './offer.js';
import { LEAD_STATUSES, summarize } from './leads.js';

export function stepFact(key, project, { ideaTitle } = {}) {
  if (!project) return null;
  switch (key) {
    case 'skills': { const n = project.skills?.skills?.length ?? 0; if (!n) return null; const rated = project.skills.skills.filter((s) => s.rated !== false).length; return { key: 'fact.skills', params: { n, rated } }; }
    case 'opportunities': { const pick = project.opportunities?.suggestions?.find((s) => s.selected); return pick ? { key: 'fact.idea', params: { title: ideaTitle ?? pick.title } } : null; }
    case 'offer': return project.offer?.serviceName ? { key: missingOfferFields(project.offer).length ? 'fact.offerDraft' : 'fact.offer', params: { name: project.offer.serviceName } } : null;
    case 'pricing': { const v = validatePricingInput(project.pricing ?? {}); if (!project.pricing || !v.ok) return null; const r = calculatePricing(v.value); return { key: 'fact.price', params: { price: r.finalPrice.toFixed(2) } }; }
    case 'portfolio': return project.portfolio?.headline ? { key: 'fact.portfolio', params: { headline: project.portfolio.headline } } : null;
    case 'finder': { const pr = (project.prospects ?? []).length; if (pr) return { key: 'fact.finderProspects', params: { n: pr } }; const n = project.outreach?.templates?.length ?? 0; return n ? { key: 'fact.finder', params: { n } } : null; }
    case 'tracker': { const leads = project.leads ?? []; if (!leads.length) return null; const s = summarize(leads); return { key: 'fact.tracker', params: { open: s.open, total: s.total } }; }
    default: return null;
  }
}

// Lead counts per status in pipeline order (only statuses that have leads are returned).
export function pipelineCounts(leads) {
  const s = summarize(leads ?? []);
  return LEAD_STATUSES.map((status) => ({ status, count: s.byStatus[status] })).filter((x) => x.count > 0);
}
