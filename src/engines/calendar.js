// Calendar reminders as an .ics file (RFC 5545) that the USER downloads and opens in their own calendar app.
// No server, no background service. Only the lead name and next action go in — never contact details.

const esc = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Fold lines longer than 75 octets (UTF-8), continuation lines start with one space.
function fold(line) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const out = []; let cur = ''; let n = 0;
  for (const ch of line) {
    const len = new TextEncoder().encode(ch).length;
    if (n + len > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
    cur += ch; n += len;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

// events: [{ uid, date: 'YYYY-MM-DD', title, description }] → all-day events with a reminder at 9 a.m. that day.
export function buildIcs(events, { now = new Date() } = {}) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SIDEQUEST//Tracker//MS', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  for (const e of events) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date ?? '')) continue;
    const d = e.date.replace(/-/g, '');
    const next = new Date(`${e.date}T00:00:00Z`); next.setUTCDate(next.getUTCDate() + 1);
    lines.push('BEGIN:VEVENT', `UID:${esc(e.uid)}@sidequest`, `DTSTAMP:${stamp(now)}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, '')}`,
      `SUMMARY:${esc(e.title)}`, ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER;RELATED=START:PT9H', 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

// Follow-up reminders from leads: open leads with a next-action date (optionally from a given day on).
export function leadReminders(leads, { isClosed, from = '' } = {}) {
  return (leads ?? []).filter((l) => l.nextActionDate && !(isClosed?.(l.status)) && (!from || l.nextActionDate >= from))
    .map((l) => ({ uid: `lead-${l.id}-${l.nextActionDate}`, date: l.nextActionDate, title: `SIDEQUEST: ${l.nextAction || 'Susulan'} — ${l.name}`, description: 'Peringatan susulan daripada SIDEQUEST Tracker.' }));
}

export function downloadIcs(text, filename, doc = document) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = doc.createElement('a'); a.href = url; a.download = filename; doc.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
