# Family Features and Long-term Care (P17, P18)

Each feature follows rule 11 (migrations) and rule 12 (no medical judgement).

## P17 - Health and insurance extras
In order of usefulness. Stop after any task; each works alone.

| ID | Do | Done when |
|---|---|---|
| P17.1 | Calendar export with `ics.ts` for renewals, premiums, follow-ups and medicine times. Titles stay general ("Medicine time"), no policy numbers | Import tested by owner on Android and iPhone |
| P17.2 | Doctor visit summary: choose person and period; printable page of conditions, allergies, medicines, recent labs | Print screenshot |
| P17.3 | Home readings: blood pressure, sugar, weight, with charts. Values only | e2e |
| P17.4 | Visits and follow-ups: date, doctor, notes, linked documents | e2e |
| P17.5 | Vaccination record with next due date typed by the user | Test |
| P17.6 | Claim kit: checklist the user can edit, pick documents, download one zip with a clear warning that it is **not encrypted** | e2e |
| P17.7 | Medical expenses per person and financial year (April to March), claimed and paid back; CSV export with the same warning | Test year boundary |
| P17.8 | Family medical history (who had what), entered by the user | e2e |
| P17.9 | Fingerprint or face unlock with WebAuthn PRF where the device supports it; passphrase still works. Spike first and record results | Tested on real phones |
| P17.10 | Per-person privacy (Plan section 11). Write the design in `DECISIONS.md` first | **Owner checkpoint** before any code |

## P18 - Keep it healthy for years
| ID | Do | Done when |
|---|---|---|
| P18.1 | Token expiry warning 30 days ahead, with renewal steps | Test |
| P18.2 | Storage screen: size per type, largest files, warning at 800 MB; steps to start a fresh repo with current data only | Test |
| P18.3 | App version and "What changed" screen; safe update prompt for the installed app | e2e update from the previous build |
| P18.4 | Monthly dependency check; update in a branch, run all tests, merge only if green | Written routine in README |
| P18.5 | `OWNER_GUIDE.md`: new phone, lost phone, forgotten passphrase, new member, handing the owner role to someone else if you cannot manage it | Owner can follow each |
| P18.6 | Yearly restore drill and security review reminder | Calendar export |

## Ideas that are deliberately left out
Chatbot giving health advice, public share links, automatic fetching from hospital or insurer accounts, anything needing your own server. Each adds risk or cost.
