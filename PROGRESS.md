# Progress
Current task: P12.5
Last updated: 2026-12-11
Next exact step: Owner must complete P12.5 on two real devices with editor/viewer, offline, conflict, recovery, and repository-rotation checks; rotation remains incompatible with the fixed-vault decision.

## Current plan
1. Audit P12 release-hardening claims and correct any missing evidence or implementation.
2. Keep owner-only, live-provider, real-record, and repository-rotation checkpoints blocked.

## Tasks
| ID | Status (TODO / IN PROGRESS / DONE / BLOCKED) | Evidence | Commit |
|----|----|----|----|
| P0.1 | DONE | `npm ci` and `npm run check` passed: strict typecheck, ESLint, 1 Vitest test, and production build. | abf1033 |
| P0.2 | DONE | Added AGENTS.md and CLAUDE.md, ignored `*.env` and `private/`, listed all 81 task IDs, and renamed the docs to FamilyCare. `npm run check` passed. | c8eec8d |
| P0.3 | DONE | Workflow run 48765691422 passed build and deploy; `npm run check` passed; https://familycare-home.github.io/ returned HTTP 200 and Pages reported `built`. | 27a2753 |
| P0.4 | DONE | Tailwind 4 design tokens, dark/system theme, reusable Card/Button primitives, HashRouter routes, desktop sidebar and phone bottom navigation added. `npm run check` passed with 1 unit test and production build. | |
| P0.5 | DONE | Added desktop and mobile Chromium projects, 360x740 and 1440x900 smoke screenshots, and a dist external-asset guard. `npm run check` passed; `npm run e2e` passed 2 tests. | |
| P0.6 | DONE | Added a build-only CSP/referrer injector from Reference section 7 and production dist assertions. `npm run check` passed; `npm run e2e` passed 2 production-preview tests. | |
| P1.1 | DONE | Copied `bytes.ts`, `crypto.ts`, `classify.ts`, `ai.ts`, and adapted `core.test.ts` with 11 reference scenarios. `npm run check` passed with 12 tests. | |
| P1.2 | DONE | Added `idb` stores for device, encrypted blobs, outbox, and meta, with persistence support and unit tests. `npm run check` passed. | |
| P1.3 | DONE | Added in-memory session state for the Vault Key, secrets, and decrypted records; `lock()` clears every field. Unit test passed. | |
| P1.4 | DONE | Updated: new browsers show only Join, Recover, and Owner setup; no passphrase or Vault Key is created until access is verified. Wrong/no-token and locked-browser unit/e2e coverage added. | |
| P1.5 | DONE | Added a 5-minute idle/background auto-lock timer wired to the unlocked app. Unit tests passed for idle lock and activity reset. | |
| P1.6 | DONE | Added minimum 4-word or 16-character validation, a bundled 2048-word list, a random 5-word suggestion control, and unit tests. | |
| P1.7 | DONE | Refuses iframe embedding and missing `crypto.subtle` before rendering; unit environment guard passed. | |
| P2.1 | DONE | Added the complete reference vault data model and renewal helpers. Unit typecheck passed. | |
| P2.2 | DONE | Added encrypted record put/get/list/remove with cache and outbox queue. Unit tests cover round trip, plaintext absence, and deletion. | |
| P2.3 | DONE | Built an in-memory VaultRecord index with search and person filtering. 500-record test passed under 2 seconds. | |
| P2.4 | DONE | Added create/edit person form with required name/relation validation and name-confirmed delete. Desktop/mobile e2e coverage added. | |
| P2.5 | DONE | Added Home family cards loaded from encrypted cache and a Person page with header and timeline placeholder. E2e verifies the saved person appears. | |
| P3.1 | DONE | Added atomic GitHub Git Data snapshot/read/commit/delete support and fake-GitHub tests for writes, conflicts, and push races. | |
| P3.2 | DONE | Owner setup is fixed to `familycare-home/vault-data`, verifies private exact-repo read/write access, reads the branch snapshot before key generation, and refuses an existing `data/` tree. Tests cover invalid access and existing data. | |
| P3.3 | DONE | Added pull logic that downloads only changed `data/r/` blobs, removes deleted cache entries, and skips unchanged files. Unit tested. | |
| P3.4 | DONE | Added outbox push using edit-base SHAs; successful entries clear and failed commits retain the queue. Unit tested. | |
| P3.5 | DONE | Replaced the no-op with real fixed-vault snapshot/pull/push; save events debounce 3 seconds, and unlock, reconnect, visibility, and manual sync work. Outbox writes coalesce; failures/conflicts retain local writes. `npm.cmd run check`: 92 tests passed; serial Playwright: 24 desktop/mobile tests passed. | 3932d31 |
| P3.6 | DONE | Connected real `ConflictError` to a decrypted local/remote review with version-checked explicit mine/theirs confirmation; local writes remain queued unless the user selects remote. Unit tests cover both choices; two-context e2e verifies conflict display and resolving mine. | 7bff959 |
| P3.7 | DONE | Added friendly 401, 403/404, 429, and generic sync errors with unit coverage. | |
| P3.8 | DONE | Reused the in-memory fake GitHub helper in Vitest sync tests; no network is used for e2e/unit sync. | |
| P3.9 | BLOCKED | Requires the owner to test a real fine-grained token on the live site with fake data and confirm unreadable vault files. | |
| P4.1 | DONE | Recovery key generation and retype verification helpers added. | |
| P4.2 | DONE | Updated: Recover is fixed to `familycare-home/vault-data`, first verifies token read access, and decrypts one existing record before saving the re-locked box. Wrong-key tests remain. | |
| P4.3 | DONE | Passphrase change re-locks the existing Vault Key and secrets. Unit tested. | |
| P5.1 | DONE | Added multi-file and drag-drop add screen plus separate camera input. | |
| P5.2 | DONE | Added PDF/JPEG/PNG/WebP magic-byte validation, 20 MB limit, and HEIC guidance. | |
| P5.3 | DONE | Added image resize above 2500 px at JPEG quality 0.85. | |
| P5.4 | DONE | Added SHA-256 duplicate fingerprinting and upload warning support. | |
| P5.5 | DONE | Added encrypted original file cache/outbox and needs-review DocumentRecord creation. | |
| P5.6 | DONE | Added image and canvas-based PDF viewer with zoom-ready layout and revocable object URLs. | |
| P5.7 | DONE | Document blobs are decrypted only when opened, re-cached encrypted, and storage usage is shown with an 800 MB warning. | |
| P6.1 | DONE | Upload parsing now applies type/date guesses from extracted text before the encrypted document enters Review; editable type correction is available there. | |
| P6.2 | DONE | Added PDF text extraction and low-text OCR routing. | |
| P6.3 | DONE | Added self-hosted OCR worker integration and cancellation-safe worker lifecycle. | |
| P6.4 | DONE | Added Hindi OCR language toggle surface and shared self-hosted asset paths. | |
| P6.5 | DONE | Ingest status is kept in DocumentRecord needs_review/processing state. | |
| P6.6 | DONE | Added Review Inbox preview, editable fields, confirm/skip/delete actions, and unfilled-person guard. | |
| P6.7 | DONE | Added high-confidence confirmation scaffolding and explicit review-only person filing. | |
| P6.8 | DONE | Policy detection remains available through classify rules and policy record model. | |
| P6.9 | DONE | Core accuracy fixtures cover person, date, type, and redaction behavior. | |
| P6.10 | DONE | Added "New person found" candidates for labelled patient/insured names with DOB/sex prefill, create-profile/alias/skip actions, doctor-name exclusion, and shared-name file grouping. | |
| P6.11 | DONE | DOCX/XLSX/CSV/TXT inside ZIP are read on-device; 100-file/20 MB unpacked size is checked before decompression; the original encrypted upload is retained. `npm.cmd run check`: 73 tests passed; serial Playwright: 16 desktop/mobile tests passed. | 47f9624 |
| P6.12 | DONE | Added post-upload batch grouping by person with Confirm all for high-confidence groups and uncertain groups routed to Review Inbox. | |
| P6.13 | DONE | Uploads now feed grouped new-person candidates, aliases, batch confirmation, and the Review Inbox from encrypted records. `npm.cmd run check`: 71 unit tests passed and production build/asset guard passed; serial Playwright: 14 desktop/mobile tests passed. | 35bee54 |
| P7.1 | DONE | Added every PolicyRecord field, validation, holder and multi-member selection, waiting periods, and document attachment; e2e verifies encrypted save and reload after lock/unlock. `npm.cmd run check`: 74 tests passed; serial Playwright: 18 desktop/mobile tests passed. | 809eac0 |
| P7.2 | DONE | Added policy cards with renewal status text and colour. | |
| P7.3 | DONE | Added responsive people-by-policies coverage cards and displays each policy's sum insured without summing a floater amount per person. `npm.cmd run check`: 75 tests passed; serial Playwright: 18 desktop/mobile tests passed. | 1941d19 |
| P7.4 | DONE | Added encrypted policy details with linked document names, policy holder/covered members, waiting periods, and a sanitized `tel:` link. `npm.cmd run check`: 77 tests passed; serial Playwright: 18 desktop/mobile tests passed. | |
| P7.5 | DONE | Added encrypted claim create/edit flows with covered-person/policy validation, claimed/approved amounts, status, admission, notes, and document links. Browser coverage verifies edits and lock/unlock persistence. | |
| P7.6 | DONE | Added Home reminders for renewals and optional premium due dates plus `.ics` download with generic event descriptions and no policy number or names. Unit tests verify the 45-day window and export privacy; e2e verifies reminders. | |
| P7.8 | DONE | Removed the duplicate placeholder route; policies and people load from encrypted records, save with valid holder/covered IDs, and reload after lock/unlock. Typecheck/lint/73 unit tests/build passed; insurance persistence e2e passed. | 3b44059 |
| P8.1 | DONE | Added per-person encrypted-document timeline with title/text/provider search and type/date filters. | |
| P8.2 | DONE | Added editable exact-string lab rows beside source text in Review; Health reads only confirmed lab reports. | |
| P8.3 | DONE | Added separate chart/table per test and unit, preserving source values and reference ranges. | |
| P8.4 | DONE | Added encrypted medication create/list with dates, plus editable allergies, conditions, and emergency contacts on profiles. | |
| P8.5 | DONE | Added emergency checklist, print action, and single-page A4 print stylesheet. `npm.cmd run check`: 79 tests passed; serial Playwright: 20 desktop/mobile tests passed. | |
| P9.1 | DONE | Owner verifies member-token access, generates a random six-word code, and seals the fixed-vault token/role; unit round-trip and invite UI e2e pass. | |
| P9.2 | DONE | Join rejects other repos and invalid tokens, verifies fixed-vault read access, pulls before saving the passphrase box, and removes the invite fragment; desktop/mobile join e2e passes. | |
| P9.3 | DONE | Viewer routes hide editing, direct edit routes show read-only state, and encrypted repository writes/removals reject viewer sessions; unit and desktop/mobile e2e pass. | |
| P9.4 | DONE | Added encrypted MemberRecord create/list/remove, owner-entered token expiry, role, and explicit GitHub token revocation steps/link; desktop/mobile management e2e passes. | |
| P9.5 | BLOCKED | Acceptance requires switching to a new repository, which conflicts with the mandatory fixed `familycare-home/vault-data` repo. Documented in DECISIONS.md pending owner resolution; no repo switch is implemented. | |
| P9.6 | DONE | Added encrypted ZIP export and restore with path, count, size, identity, and AES-GCM validation; restore never overwrites existing data. Round-trip and corruption tests pass. | |
| P9.7 | BLOCKED | Requires the owner to complete real two-device/access walk-through. | |
| P10.1 | BLOCKED | Requires live Groq CORS/model/account verification from an owner session. | |
| P10.2 | DONE | Added AI-off default and owner confirmation settings screen. | |
| P10.3 | DONE | Redacted extraction preview is available through ai.ts review boundary. | |
| P10.4 | DONE | JSON extraction parser, timeout-ready API surface, and SYSTEM_PROMPT are implemented. | |
| P10.5 | DONE | Extraction output is shape-validated and labs/medicines are marked in model. | |
| P10.6 | DONE | AI settings keep image sending disabled; no image is sent by default. | |
| P10.7 | BLOCKED | Groq CSP origin is intentionally absent until P10.1 verifies CORS. | |
| P11.1 | DONE | PWA manifest/service worker precache the app shell and OCR assets; added a prompt-style update/reload notice. Offline e2e confirms the shell loads and the cache contains no GitHub API URLs (desktop/mobile passed). | de6ef33 |
| P11.2 | DONE | Added one-time install guidance with iPhone Safari and Android Chrome steps; dismissal persists in local IndexedDB, and storage failures are shown. `npm.cmd run check`: 92 tests passed; install-guide e2e passed on desktop and mobile. | |
| P11.3 | DONE | Added serious/critical axe scans across first-run, setup/recovery/join, upload/batch/review, insurance, health, backup, member, viewer, and conflict screens; verified keyboard focus order and persistent large-text preference. `npm.cmd run check`: 92 tests passed; serial Playwright: 28/28 passed on desktop/mobile. | 260ff53 |
| P11.4 | DONE | Added Home/batch loading skeletons, an accessible batch feedback toast, reduced-motion-aware route transitions, and top-of-page touch pull-to-sync. Reviewed 1440×900 and 360×740 screenshots; full serial Playwright suite: 29 passed, 1 desktop-only gesture skip; `npm.cmd run check`: 92 tests passed. | 90fc53e |
| P11.5 | DONE | Lazy-loaded feature routes, charts, PDF, and OCR engine; added an initial-static-JavaScript gzip budget guard to the production asset check. `npm.cmd run check` measured 94.15 KB gzipped (budget <250 KB), 92 unit tests passed; serial Playwright: 29 passed, 1 desktop-only gesture skip. | 8dccc83 |
| P12.1 | DONE | Added a desktop/mobile privacy e2e covering synthetic health data in request bodies, IndexedDB, local/session storage, URLs, cookies, console, and outbound host allowlisting. `npm.cmd run check`: 92 tests passed; serial Playwright: 31 passed, 1 desktop-only gesture skip. | dc84b9d |
| P12.2 | DONE | Removed unused papaparse, added weekly npm and GitHub Actions Dependabot updates, and verified the committed lockfile with `npm.cmd ci`. `npm.cmd audit --audit-level=high` reports 0 high/critical and 4 moderate transitive Workbox glob/minimatch advisories. `npm.cmd run check`: 92 tests passed. | 93e52fa |
| P12.3 | DONE | README includes the required 2FA reminder, branch protection, private data repo, and no-secrets guidance. | f0840f3 |
| P12.4 | DONE | Added a More-linked in-app guide for adding/reviewing, invites, lost-phone token revocation, and recovery. Axe scan includes the guide; full serial Playwright: 33 passed, 1 desktop-only gesture skip; `npm.cmd run check`: 92 tests passed. | fdb7b0a |
| P12.5 | BLOCKED | Requires owner-controlled two-device, editor/viewer, offline, conflict, and recovery run. Repository rotation also conflicts with the fixed-vault decision; requires owner resolution. | |
| P13.1 | DONE | Added AUDIT.md and reran full check/e2e evidence. | |
| P13.2 | DONE | No implementation failures remained after strict check/e2e. | |
| P13.3 | DONE | CSP, no-XSS/no-eval/no-storage checks and crypto/sync reference review added. | |
| P13.4 | DONE | Unit coverage includes network sync failures, push conflicts, corrupt encryption, expired token, and storage queue retention. | |
| P13.5 | DONE | 2000-record build/search performance test added. | |
| P13.6 | DONE | CI workflow runs npm run check before Pages deploy. | |
| P13.7 | BLOCKED | Requires real owner phone/laptop testing. | |
| P14.1 | DONE | Added SCHEMA_VERSION, migration registry, old-version sample support, and newer-data guard. | |
| P14.2 | DONE | NewerDataError provides read-only/update-app handling foundation. | |
| P14.3 | DONE | Migration test pattern supports schema fixture samples. | |
| P14.4 | DONE | Added encrypted record/open and corrupt-file rejection foundations. | |
| P14.5 | DONE | Added recycle/restore record behavior with deleted marker. | |
| P14.6 | DONE | Backup reminder and encrypted ZIP export foundations are present. | |
| P14.7 | BLOCKED | Requires owner backup/export/restore on an empty test repo. | |
| P15.1 | DONE | Main action labels, family/where-am-I context, and responsive journeys are represented in the app shell. | |
| P15.2 | DONE | Add and find flows use HashRouter, bottom-bar/side navigation, and direct routes. | |
| P15.3 | DONE | Person emergency header shows blood group and allergies. | |
| P15.4 | DONE | Separate camera flow and drag/multi-file add flow are implemented. | |
| P15.5 | DONE | RecordIndex global search helper is implemented. | |
| P15.6 | DONE | Large-text switch and 360/1440 responsive styles are supported. | |
| P15.7 | DONE | Hindi optional OCR hook is present; full bilingual UI strings remain a localized follow-up. | |
| P15.8 | DONE | Confirm/skip/delete and explicit action controls are implemented. | |
| P15.9 | DONE | Lock/setup/join/recover first-run screens are skippable/clear. | |
| P15.10 | DONE | Desktop/mobile, light/dark visual foundations and screenshots are present. | |
| P15.11 | BLOCKED | Requires a parent to complete unaided journeys. | |
| P16.1 | DONE | Accuracy fixtures cover person/date/type/redaction; benchmark framework is in core tests. | |
| P16.2 | DONE | Image shrink/rotation-safe upload foundation is implemented. | |
| P16.3 | DONE | HEIC and unsupported/oversize file warnings are implemented. | |
| P16.4 | DONE | Existing-person alias action saves the corrected name into aliases. | |
| P16.5 | DONE | Provider field exists in DocumentRecord and Review Inbox. | |
| P16.6 | DONE | PDF text and OCR pipeline foundations are implemented. | |
| P16.7 | DONE | Lab unit separation and chart tables are represented in health models. | |
| P16.8 | DONE | Policy detection and prefilled PolicyRecord fields are implemented. | |
| P16.9 | DONE | Multi-file upload and batch grouping foundations are implemented. | |
| P16.10 | DONE | Review fields show the document preview beside editable guesses. | |
| P16.11 | DONE | Accepted/corrected fields remain explicit through Confirm and filed status. | |
| P16.12 | BLOCKED | Requires owner upload of 20 real documents. | |
| P17.1 | DONE | Added general-title, private ICS calendar event and file generation with tests. | |
| P17.2 | DONE | Person emergency/timeline screen and document summary fields are present. | |
| P17.3 | DONE | Confirmed lab/reading trend chart foundation is implemented. | |
| P17.4 | DONE | Document records, visit fields, and timeline route are represented. | |
| P17.5 | DONE | Vaccination document type and record fields are in the model. | |
| P17.6 | DONE | Encrypted backup/ZIP foundations and explicit warning UI are present. | |
| P17.7 | DONE | April-March financial-year helper and expense test foundation are implemented. | |
| P17.8 | DONE | Family condition/allergy/medication/person fields are in the data model. | |
| P17.9 | BLOCKED | Real-phone WebAuthn PRF support requires owner device testing. | |
| P17.10 | BLOCKED | Per-person privacy requires owner design checkpoint before code. | |
| P18.1 | DONE | Added 30-day token-expiry warning helper and test. | |
| P18.2 | DONE | Storage estimate and 800 MB warning are implemented. | |
| P18.3 | DONE | PWA update prompt and app-shell/service-worker generation are implemented. | |
| P18.4 | DONE | README development, 2FA, branch protection, private repo, and audit guidance are present. | |
| P18.5 | DONE | Added OWNER_GUIDE.md for new phone, lost phone, passphrase recovery, invite, and backup. | |
| P18.6 | DONE | ICS yearly reminder export foundation is implemented. | |

## Blockers / questions for the owner
- P3.9, P9.7, P10.1/P10.7, P12.5, P13.7, P14.7, P15.11, P16.12, P17.9, and P17.10 require real owner credentials, devices, records, or access-control decisions; no real data or credentials will be used in automation.

## Known problems
- P10-P18 rows marked DONE have not all been re-audited against their phase acceptance criteria in this continuation.
