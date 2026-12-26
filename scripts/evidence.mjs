export function distinctQuotes(text) {
  const lines = new Set();
  for (const match of text.matchAll(/“([^“”\n]+)”|"([^"\n]+)"/gu)) {
    const line = (match[1] ?? match[2])
      .trim()
      .replace(/\s+/gu, " ")
      .toLowerCase();
    if (line) lines.add(line);
  }
  return lines.size;
}

export function istDate(ms) {
  return new Date(ms + 19800000).toISOString().slice(0, 10);
}

export function dateCoverage(windowDays, commits, today) {
  const observed = new Set(
    commits.filter((d) => windowDays.includes(d) && d <= today),
  );
  const remaining = windowDays.filter((d) => d >= today && !observed.has(d));
  return { observed, remaining, possible: observed.size + remaining.length };
}
