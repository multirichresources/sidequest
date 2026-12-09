// Lead (prospect) logic. Pure. Statuses are the seven required by the spec.
export const LEAD_STATUSES = ['new', 'contacted', 'replied', 'interested', 'negotiation', 'won', 'lost'];
export const CLOSED_STATUSES = ['won', 'lost'];
export const isClosed = (status) => CLOSED_STATUSES.includes(status);

// Local calendar date as YYYY-MM-DD (what <input type="date"> uses).
export function todayStr(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function applyStatus(lead, status, nowIso = new Date().toISOString()) {
  if (!LEAD_STATUSES.includes(status)) throw new Error(`Unknown status: ${status}`);
  if (lead.status === status) return lead;
  return { ...lead, status, updatedAt: nowIso, closedAt: isClosed(status) ? nowIso : null, history: [...(lead.history ?? []), { status, at: nowIso }] };
}

export const isOverdue = (lead, today = todayStr()) => Boolean(lead.nextActionDate) && !isClosed(lead.status) && lead.nextActionDate < today;

export function summarize(leads) {
  const byStatus = Object.fromEntries(LEAD_STATUSES.map((s) => [s, 0]));
  for (const l of leads) if (l.status in byStatus) byStatus[l.status]++;
  const total = leads.length;
  const closed = byStatus.won + byStatus.lost;
  return { total, byStatus, open: total - closed, closed };
}

// Open leads first (overdue, then soonest next action, undated last), closed leads at the end.
export function sortLeads(leads, today = todayStr()) {
  const rank = (l) => (isClosed(l.status) ? 3 : isOverdue(l, today) ? 0 : l.nextActionDate ? 1 : 2);
  return [...leads].sort((a, b) => rank(a) - rank(b)
    || (a.nextActionDate || '9999').localeCompare(b.nextActionDate || '9999')
    || String(b.updatedAt).localeCompare(String(a.updatedAt)));
}
