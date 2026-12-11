# Quality and Safety (P13, P14)

The migration and calendar code below was type-checked in strict mode and its 5 tests passed on Node 22.
It has not been run inside the app, and the calendar file has not been imported into a real calendar.

## P13 - Prove version 1 works
Use a **fresh agent session** for P13.1 to P13.4, ideally a different agent from the one that built the app.

| ID | Do | Done when |
|---|---|---|
| P13.1 | Audit: for every DONE task, run its "Done when" check again. Write `AUDIT.md`: pass, fail or not testable | Every task listed with evidence |
| P13.2 | Fix every failure, worst first | Audit all pass |
| P13.3 | Security review against Plan section 6 and the 10 rules. Search for `dangerouslySetInnerHTML`, `eval`, `localStorage`, `console.log`, outside URLs; compare `crypto.ts` and `sync.ts` with the reference | Findings written and fixed |
| P13.4 | Failure tests: network drops during upload and push; tab closed mid-OCR; storage full; expired token; corrupt file in repo (show it, keep the rest working) | No data lost, clear message |
| P13.5 | Load test: 2,000 fake records and 300 files | Unlock under 5 s on a mid-range phone profile; lists stay smooth (virtualise) |
| P13.6 | CI runs `check` and `e2e` on every push; deploy only if both pass | A failing test blocks deploy |
| P13.7 | **Owner checkpoint:** try on the real phones in the family; list every problem | Problems fixed or recorded |

## P14 - Data that survives updates
| ID | Do | Done when |
|---|---|---|
| P14.1 | Copy `migrate.ts` and tests. Add `schemaVersion` to every record written | Tests pass |
| P14.2 | Run `migrate` after decrypting. On `NewerDataError`, switch to read-only and show "Update the app", with a reload button | e2e with a newer record |
| P14.3 | Keep one sample vault per schema version in `test/fixtures`; test that today's app opens all of them | Test in CI |
| P14.4 | "Check my vault": download and decrypt every file; report unreadable or orphaned ones. Never delete automatically | Test with one corrupt file |
| P14.5 | Recycle bin: deleting sets `deleted: true` for 30 days; restore; permanent delete asks again | e2e |
| P14.6 | Backup reminder if the last export is over 90 days old; restore wizard that previews counts first | e2e |
| P14.7 | **Owner checkpoint:** export, restore into an empty test repo, compare counts | Counts match |

## Code

### `src/core/migrate.ts`
```ts
/** Raise this by 1 whenever the shape of a stored record changes, and add a step below. */
export const SCHEMA_VERSION = 1;

export type Stored = Record<string, unknown> & { schemaVersion?: number };
/** steps[n] turns a version-n record into version n+1. Steps must never drop user data. */
export type Steps = Record<number, (r: Stored) => Stored>;
export const STEPS: Steps = {};

export class NewerDataError extends Error {
  constructor(public found: number) { super('APP_OUT_OF_DATE'); }
}

/** Call on every record after decrypting. Records saved before versioning count as 1. */
export function migrate(record: Stored, target = SCHEMA_VERSION, steps: Steps = STEPS): Stored {
  let version = record.schemaVersion ?? 1;
  if (version > target) throw new NewerDataError(version);
  let out: Stored = structuredClone(record);
  while (version < target) {
    const step = steps[version];
    if (!step) throw new Error(`NO_MIGRATION_FROM_${version}`);
    out = step(out);
    version += 1;
  }
  return { ...out, schemaVersion: version };
}
```

### `src/core/ics.ts (used in P17)`
```ts
export interface CalendarEvent {
  uid: string;
  date: string;          // YYYY-MM-DD, all-day event
  title: string;         // keep private details out: calendars sync to other services
  remindDaysBefore?: number;
  repeat?: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
}

const esc = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (c) => '\\' + c);

const compact = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, '');

/** Lines longer than 75 bytes are folded without splitting a character. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let out = '', size = 0;
  for (const ch of line) {
    const n = encoder.encode(ch).length;
    if (size + n > 75) { out += '\r\n '; size = 1; }
    out += ch;
    size += n;
  }
  return out;
}

export function toIcs(events: CalendarEvent[], now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FamilyCare//EN'];
  for (const e of events) {
    const start = new Date(`${e.date}T00:00:00Z`);
    const end = new Date(start.getTime() + 86_400_000);
    lines.push('BEGIN:VEVENT', `UID:${esc(e.uid)}`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(start)}`, `DTEND;VALUE=DATE:${compact(end)}`,
      `SUMMARY:${esc(e.title)}`);
    if (e.repeat) lines.push(`RRULE:FREQ=${e.repeat}`);
    if (e.remindDaysBefore !== undefined) {
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`,
        `TRIGGER:-P${e.remindDaysBefore}D`, 'END:VALARM');
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
```

### `test/v2.test.ts`
```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { migrate, NewerDataError, type Steps } from '../src/migrate';
import { toIcs } from '../src/ics';

test('old records are upgraded step by step without touching the original', () => {
  const steps: Steps = { 1: (r) => ({ ...r, tags: [] }), 2: (r) => ({ ...r, pinned: false }) };
  const old = { id: 'a', note: 'keep me' };
  assert.deepEqual(migrate(old, 3, steps),
    { id: 'a', note: 'keep me', tags: [], pinned: false, schemaVersion: 3 });
  assert.deepEqual(old, { id: 'a', note: 'keep me' });
});

test('an out-of-date app refuses newer data; a missing step is an error', () => {
  assert.throws(() => migrate({ schemaVersion: 5 }, 1), NewerDataError);
  assert.throws(() => migrate({ schemaVersion: 1 }, 2, {}), /NO_MIGRATION_FROM_1/);
});

test('unknown fields survive', () => {
  assert.equal(migrate({ extra: 1 }).extra, 1);
});

test('calendar file: all-day event, escaping, reminder, CRLF', () => {
  const s = toIcs([{ uid: 'u1', date: '2026-12-31', title: 'Renew; policy, now', remindDaysBefore: 7 }],
    new Date('2026-12-11T10:00:00Z'));
  for (const line of ['DTSTAMP:20261211T100000Z', 'DTSTART;VALUE=DATE:20261231',
    'DTEND;VALUE=DATE:20270101', 'SUMMARY:Renew\\; policy\\, now', 'TRIGGER:-P7D']) {
    assert.ok(s.includes(line + '\r\n'), line);
  }
  assert.ok(!s.replace(/\r\n/g, '').includes('\n'));
});

test('long non-English titles fold within 75 bytes and unfold intact', () => {
  const title = 'दवा की याद '.repeat(20).trim();
  const s = toIcs([{ uid: 'u', date: '2026-01-01', title, repeat: 'DAILY' }]);
  for (const line of s.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75);
  assert.ok(s.replace(/\r\n /g, '').includes(`SUMMARY:${title}`));
  assert.ok(s.includes('RRULE:FREQ=DAILY'));
});
```

Fix the import paths to match the project folders. Under Vitest, import `test` from `vitest`.
