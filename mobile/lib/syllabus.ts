/**
 * Syllabus importer: finds dated lines in pasted text so they can become tasks with reminders.
 * Pure; checked by lib/syllabus.check.ts. The student reviews every row before anything is saved.
 */
export type FoundDeadline = { title: string; due: string };

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MON = String.raw`(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?`;
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (y: number, m: number, d: number) => { const t = new Date(Date.UTC(y, m - 1, d)); return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : null; };
const month = (s: string) => MONTHS.indexOf(s.slice(0, 3).toLowerCase()) + 1;
const year = (s: string | undefined) => (s === undefined ? undefined : Number(s) < 100 ? 2000 + Number(s) : Number(s));

/** Each pattern returns [year or undefined, month, day]. Slash dates are read US-style: month/day. */
const PATTERNS: [RegExp, (m: RegExpExecArray) => [number | undefined, number, number]][] = [
  [/\b(\d{4})-(\d{2})-(\d{2})\b/, (m) => [Number(m[1]), Number(m[2]), Number(m[3])]],
  [new RegExp(String.raw`\b${MON}\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(\d{4})\b)?`, 'i'), (m) => [year(m[3]), month(m[1]), Number(m[2])]],
  [new RegExp(String.raw`\b(\d{1,2})(?:st|nd|rd|th)?\s+${MON}(?:,?\s+(\d{4})\b)?`, 'i'), (m) => [year(m[3]), month(m[2]), Number(m[1])]],
  [/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?\b/, (m) => [year(m[3]), Number(m[1]), Number(m[2])]],
];

/**
 * One row per line that contains a real date; the rest of the line becomes the title.
 * A date with no year takes this year, or next year if that would be more than 60 days ago
 * (a spring syllabus pasted in December).
 * ponytail: line-based and first-date-only; "3/4 of your grade" reads as March 4. The review step is the guard.
 */
export function parseSyllabus(text: string, today: string): FoundDeadline[] {
  const now = new Date(`${today}T00:00:00Z`);
  if (Number.isNaN(now.getTime())) return [];
  const out: FoundDeadline[] = [];
  const seen = new Set<string>();
  for (const raw of text.split(/\r?\n/).slice(0, 2000)) {
    const line = raw.slice(0, 300);
    for (const [re, read] of PATTERNS) {
      const m = re.exec(line);
      if (!m) continue;
      const [y, mo, d] = read(m);
      let due = ymd(y ?? now.getUTCFullYear(), mo, d);
      if (due && y === undefined && (now.getTime() - new Date(`${due}T00:00:00Z`).getTime()) / 864e5 > 60) due = ymd(now.getUTCFullYear() + 1, mo, d);
      if (!due) continue;
      const title = (line.slice(0, m.index) + ' ' + line.slice(m.index + m[0].length)).replace(/\s+/g, ' ').replace(/^[\s\-–—:|,.()•*]+|[\s\-–—:|,.()•*]+$/g, '').slice(0, 120) || 'Deadline';
      const key = `${due}|${title.toLowerCase()}`;
      if (!seen.has(key)) { seen.add(key); out.push({ title, due }); }
      break;
    }
    if (out.length >= 60) break;
  }
  return out.sort((a, b) => a.due.localeCompare(b.due));
}
