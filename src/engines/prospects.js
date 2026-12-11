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
// status 'contacted' is used only when the user says "I've sent it" — the app never sends anything itself.
export function prospectToLead(prospect, id, nowIso, status = 'new') {
  const history = [{ status: 'new', at: nowIso }, ...(status === 'new' ? [] : [{ status, at: nowIso }])];
  return { id, name: prospect.name, contact: prospect.phone ? `+${prospect.phone}` : '', channel: prospect.source || '', status, notes: prospect.notes || '', nextAction: '', nextActionDate: '', createdAt: nowIso, updatedAt: nowIso, closedAt: null, history };
}

// A message for one prospect, filled ONLY from data the user already gave (prospect name, profile name, the Offer).
// Anything unknown stays as [placeholder] and is listed in `missing`, so the user fills it in before sending.
export function prospectMessage({ template, prospect, profileName = '', offer = {}, vars = {} }) {
  const values = { ...vars, nama: prospect?.name ?? '', pengirim: profileName || vars.pengirim || '', perkhidmatan: offer?.serviceName || vars.perkhidmatan || '', pelanggan: offer?.customer || vars.pelanggan || '', masalah: offer?.problem || vars.masalah || '' };
  const missing = [...new Set([...String(template).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => !String(values[k] ?? '').trim()))];
  const textOut = String(template).replace(/\{(\w+)\}/g, (_, k) => String(values[k] ?? '').trim() || `[${k}]`);
  return { text: textOut, missing };
}

// wa.me opens WhatsApp with the text ready; the USER picks the chat (or it opens that number) and presses Send.
export function whatsappLink(message, phone = '') {
  const q = `text=${encodeURIComponent(String(message ?? ''))}`;
  return phone ? `https://wa.me/${phone}?${q}` : `https://wa.me/?${q}`;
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
