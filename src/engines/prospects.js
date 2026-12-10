// Manual prospect records (Client Finder). Pure helpers. A prospect is something the user typed; nothing here finds or invents prospects.
import { norm } from './matching.js';

export function filterProspects(list, { q = '', category = '', source = '', showMoved = false } = {}) {
  const needle = norm(q);
  return (list ?? []).filter((p) => (showMoved || !p.moved)
    && (!category || p.category === category) && (!source || p.source === source)
    && (!needle || norm(p.name).includes(needle) || norm(p.notes).includes(needle)))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)) || a.name.localeCompare(b.name));
}

// Moving a prospect to the Tracker creates a New Lead with the same facts and marks the prospect as moved (it is kept, never deleted).
export function prospectToLead(prospect, id, nowIso) {
  return { id, name: prospect.name, contact: '', channel: prospect.source || '', status: 'new', notes: prospect.notes || '', nextAction: '', nextActionDate: '', createdAt: nowIso, updatedAt: nowIso, closedAt: null, history: [{ status: 'new', at: nowIso }] };
}

export const distinct = (list, key) => [...new Set((list ?? []).map((p) => p[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));

// Search links the USER opens in their own browser (Google's documented URL formats). SIDEQUEST never fetches,
// reads or stores the results — the user adds the prospects they judge relevant.
export function searchLinks(type, area) {
  const query = [type, area].map((x) => String(x ?? '').trim()).filter(Boolean).join(' ');
  if (!String(type ?? '').trim()) return null;
  const q = encodeURIComponent(query);
  return { query, maps: `https://www.google.com/maps/search/?api=1&query=${q}`, web: `https://www.google.com/search?q=${q}` };
}
