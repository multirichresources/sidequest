import { REACTIONS, VALIDATION_TARGET } from '../data/validation.js';

// Talks recorded for one idea. Counts only; no score and no conclusion about demand.
export function summarizeTalks(talks = [], ideaId) {
  const mine = talks.filter((x) => x.ideaId === ideaId);
  const by = Object.fromEntries(REACTIONS.map((r) => [r, mine.filter((x) => x.reaction === r).length]));
  return { total: mine.length, target: VALIDATION_TARGET, done: mine.length >= VALIDATION_TARGET, ...by };
}

export function validateTalk(input = {}) {
  const errors = {};
  const who = String(input.who ?? '').trim(); const note = String(input.note ?? '').trim();
  const reaction = REACTIONS.includes(input.reaction) ? input.reaction : '';
  if (!who) errors.who = 'required'; else if (who.length > 80) errors.who = 'tooLong';
  if (note.length > 1000) errors.note = 'tooLong';
  return { ok: Object.keys(errors).length === 0, errors, value: { who, note, reaction } };
}
