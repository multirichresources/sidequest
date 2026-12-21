// "Draf pantas": turn the chosen idea + earlier steps into editable drafts for Offer, Pricing and Portfolio.
// Pure. Rules: only fill what is still empty (never overwrite the user's own work); mark every draft `autoDraft: true`
// until the user saves it; never invent prices, rates, demand, customers or results — the hourly rate stays the user's input.
import { SERVICE_CATALOGUE } from '../data/service-catalogue.js';
import { missingOfferFields } from './offer.js';
import { calculatePricing } from './pricing.js';
import { validatePricingInput } from '../core/validation.js';
import { topSkills } from './skill-profile.js';

const svcOf = (id) => SERVICE_CATALOGUE.find((x) => x.id === id);
const blank = (v) => v == null || String(v).trim() === '' || (Array.isArray(v) && v.length === 0);
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
export const isEmptyOffer = (o) => !o || ['serviceName', 'customer', 'problem', 'scope', 'deliverables', 'turnaround', 'description'].every((k) => blank(o[k]));
export const isEmptyPortfolio = (p) => !p || ['headline', 'summary'].every((k) => blank(p[k])) && !(p.sample?.title) && !(p.packages?.length) && !(p.realWork?.length);

export function buildDrafts(project, { profileName = '', ideaTitle } = {}) {
  const chosen = project?.opportunities?.suggestions?.find((s) => s.selected);
  if (!chosen) return { ok: false, reason: 'noIdea', drafted: [], skipped: [] };
  const svc = chosen.serviceId ? svcOf(chosen.serviceId) : null;
  const serviceName = ideaTitle || chosen.title;
  const customer = svc ? (svc.customers[0] ?? '') : ''; // one audience reads naturally ("… untuk pemilik kedai"); the user can widen it
  const problem = svc?.problem || chosen.description || '';
  const tasks = svc?.tasks ?? [];
  const out = { ok: true, drafted: [], skipped: [] };

  // ---- Offer ----
  if (isEmptyOffer(project.offer)) {
    out.offer = { serviceName, customer, problem, scope: tasks.length ? `${tasks.join(', ')}.` : '', deliverables: [...tasks], turnaround: '', exclusions: [], requirements: [], description: '', autoDraft: true };
    out.drafted.push('offer');
  } else out.skipped.push('offer');
  const offer = out.offer ?? project.offer;

  // ---- Pricing: only safe defaults; time and rate stay the user's numbers ----
  if (!project.pricing) { out.pricing = { hoursPerJob: '', hourlyRate: '', jobsPerMonth: '', targetMarginPct: 20, chosenPrice: '', expenses: [], autoDraft: true }; out.drafted.push('pricing'); }
  else out.skipped.push('pricing');

  // ---- Portfolio ----
  if (isEmptyPortfolio(project.portfolio)) {
    const v = validatePricingInput(project.pricing ?? {});
    const price = project.pricing && v.ok ? calculatePricing(v.value).finalPrice : '';
    const firstCustomer = svc?.customers?.[0] ?? '';
    out.portfolio = {
      displayName: project.portfolio?.displayName || profileName, contact: project.portfolio?.contact ?? '',
      headline: cut(customer ? `${offer.serviceName} untuk ${customer}` : offer.serviceName, 120),
      summary: cut([customer ? `Saya membantu ${customer}.` : '', offer.problem ? `Masalah yang saya bantu selesaikan: ${offer.problem}` : ''].filter(Boolean).join(' '), 800),
      skillIds: topSkills(project.skills?.skills ?? [], 3).map((s) => s.id), includeOffer: true,
      sample: offer.serviceName ? { title: cut(`Contoh: ${offer.serviceName}${firstCustomer ? ` untuk ${firstCustomer}` : ''}`, 120), brief: cut(`Senario rekaan: ${offer.problem || 'pelanggan perlukan bantuan dalam bidang ini.'}`, 800), approach: tasks.length ? cut(`Cara saya akan selesaikannya: ${tasks.join(', ').toLowerCase()}.`, 800) : '' } : { title: '', brief: '', approach: '' },
      packages: offer.deliverables?.length ? [{ id: 'pkg_draft', name: 'Pakej Asas', description: cut(offer.deliverables.join(', '), 300), price }] : [],
      realWork: [], autoDraft: true,
    };
    out.drafted.push('portfolio');
  } else out.skipped.push('portfolio');
  return out;
}

// Free time → a suggested number of jobs a month (4 weeks). Returns '' when it cannot be worked out.
export function suggestJobsPerMonth(hoursPerWeek, hoursPerJob) {
  const hw = Number(hoursPerWeek), hj = Number(hoursPerJob);
  if (!(hw > 0) || !(hj > 0)) return '';
  return Math.max(1, Math.floor((hw * 4) / hj));
}
