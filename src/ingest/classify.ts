export interface Person { id: string; fullName: string; aliases: string[]; dob?: string }
export type DocType =
  'lab_report' | 'prescription' | 'discharge_summary' | 'imaging' | 'vaccination'
  | 'insurance_policy' | 'bill' | 'other';
export interface Guess<T> { value: T | null; confidence: number }

const MONTHS = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function iso(y: number, m: number, d: number): string | null {
  if (y < 100) y += y > 69 ? 1900 : 2000;
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function findDates(text: string): { date: string; label: string }[] {
  const re = /\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})\b|\b(\d{1,2})[\s-]+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,-]+(\d{4}|\d{2})\b/gi;
  const out: { date: string; label: string }[] = [];
  let previousEnd = 0;
  for (const m of text.matchAll(re)) {
    const date = m[1] ? iso(+m[1], +m[2]!, +m[3]!)
      : m[4] ? iso(+m[6]!, +m[5]!, +m[4])
      : iso(+m[9]!, MONTHS.indexOf(m[8]!.toLowerCase()) + 1, +m[7]!);
    const start = Math.max(previousEnd, m.index - 30);
    previousEnd = m.index + m[0].length;
    if (date) out.push({ date, label: text.slice(start, m.index).toLowerCase() });
  }
  return out;
}

export function guessDate(text: string, today: string): Guess<string> {
  const all = findDates(text)
    .filter((d) => !/(dob|birth|expiry|valid (till|upto|to)|next|review)/.test(d.label))
    .filter((d) => d.date <= today);
  const labelled = all.find((d) => /(collect|report|sample|visit|discharge|bill|invoice|date)/.test(d.label));
  if (labelled) return { value: labelled.date, confidence: 0.9 };
  const unique = [...new Set(all.map((d) => d.date))];
  if (unique.length === 1) return { value: unique[0]!, confidence: 0.7 };
  return { value: unique.sort().at(-1) ?? null, confidence: unique.length ? 0.4 : 0 };
}

const norm = (s: string) => ' ' + s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim() + ' ';
export function guessPerson(text: string, people: Person[]): Guess<string> {
  const hay = norm(text);
  const scored = people.map((p) => {
    const full = [p.fullName, ...p.aliases].some((n) => n.trim() && hay.includes(norm(n)));
    const first = norm(p.fullName.split(/\s+/)[0] ?? '');
    const hasFirst = first.trim().length > 2 && hay.includes(first);
    const hasDob = !!p.dob && findDates(text).some((d) => d.date === p.dob);
    const score = (full ? 0.85 : hasFirst ? 0.5 : 0) + (hasDob ? 0.14 : 0);
    return { id: p.id, score };
  }).sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best || best.score === 0 || scored[1]?.score === best.score) return { value: null, confidence: 0 };
  return { value: best.id, confidence: best.score };
}

const RULES: [DocType, RegExp][] = [
  ['discharge_summary', /discharge (summary|card)|date of discharge/g],
  ['insurance_policy', /sum insured|policy (schedule|number|no\b)|premium|insured members?/g],
  ['bill', /invoice|bill (no|amount)|amount (paid|payable)|receipt|gstin/g],
  ['imaging', /x-?ray|ultrasound|sonograph|\bmri\b|\bct\b scan|radiolog|impression:/g],
  ['vaccination', /vaccin|immuni[sz]ation|booster|\bdose [123]\b/g],
  ['lab_report', /reference (range|interval)|h[ae]moglobin|creatinine|cholesterol|pathology|specimen|hba1c|\btsh\b/g],
  ['prescription', /\brx\b|\btab\.|\bcap\.|\bsyp\.|twice daily|after (food|meals)|\b1-0-1\b/g],
];
export function guessType(text: string): Guess<DocType> {
  const hay = text.toLowerCase();
  const scored = RULES.map(([type, re]) => ({ type, hits: new Set(hay.match(re) ?? []).size }))
    .filter((s) => s.hits > 0).sort((a, b) => b.hits - a.hits);
  if (!scored.length) return { value: 'other', confidence: 0.2 };
  const [a, b] = scored;
  const tie = b !== undefined && b.hits === a!.hits;
  return { value: a!.type, confidence: tie ? 0.4 : Math.min(0.9, 0.5 + 0.2 * a!.hits) };
}
