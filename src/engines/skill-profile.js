// Skill profile (pure). Everything is derived from the user's OWN self-assessment (1–5) — nothing is invented.
// Skills saved before the wizard existed have no `rated` flag and count as rated.
export const isRated = (s) => s.rated !== false;

export function categoryScores(skills) {
  const groups = new Map();
  for (const s of skills.filter(isRated)) {
    const custom = s.categoryId === 'custom';
    const key = custom ? `custom:${String(s.customCategory).trim().toLowerCase()}` : s.categoryId;
    const g = groups.get(key) ?? { key, id: s.categoryId, label: custom ? s.customCategory : null, count: 0, sum: 0 };
    g.count += 1; g.sum += Number(s.proficiency) || 0; groups.set(key, g);
  }
  return [...groups.values()].map((g) => ({ ...g, avg: Math.round((g.sum / g.count) * 10) / 10 })).sort((a, b) => b.avg - a.avg || b.count - a.count || a.key.localeCompare(b.key));
}

export function topSkills(skills, n = 3) {
  return skills.filter(isRated).sort((a, b) => (b.proficiency - a.proficiency) || ((b.experienceYears || 0) - (a.experienceYears || 0)) || a.name.localeCompare(b.name)).slice(0, n);
}

export function skillSummary(data) {
  const skills = data?.skills ?? [];
  const rated = skills.filter(isRated);
  return {
    total: skills.length, rated: rated.length, unrated: skills.length - rated.length,
    categories: categoryScores(skills), top: topSkills(skills),
    evidence: { self: rated.filter((s) => s.evidenceStatus !== 'evidence-provided').length, provided: rated.filter((s) => s.evidenceStatus === 'evidence-provided').length },
    radarReady: categoryScores(skills).length >= 3,
    // Which radar makes sense: by category when there are 3+ categories; otherwise by individual skill when 3+ skills are rated
    // (common when all skills sit in one field, e.g. all "Digital"); otherwise none.
    radarMode: categoryScores(skills).length >= 3 ? 'category' : rated.length >= 3 ? 'skill' : null,
    skillAxes: topSkills(skills, 8).map((s) => ({ label: s.name, value: Number(s.proficiency) || 0 })),
  };
}

// Wizard progress derived from saved data.
export function scannerProgress(data) {
  const skills = data?.skills ?? [];
  const s1 = skills.length > 0;
  const s2 = s1 && skills.every(isRated);
  const s3 = Boolean(data && Number(data.hoursPerWeek) > 0 && data.workMode && data.startingCapital != null);
  return { s1, s2, s3, s4: s1 && s2 && s3, firstOpen: !s1 ? 1 : !s2 ? 2 : !s3 ? 3 : 4 };
}
