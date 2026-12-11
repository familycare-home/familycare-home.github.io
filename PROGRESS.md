# Progress
Current task: P0.6
Last updated: 2026-12-11
Next exact step: Add the production-only CSP from Reference section 7.

## Current plan
1. Complete P0.3 deployment and live-site verification.
2. Add Tailwind, design tokens, dark mode, and reusable `ui/` primitives.
3. Add `HashRouter` and the responsive bottom-bar/sidebar layout.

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
| P1.4 | DONE | Added first-run Vault Key creation, passphrase locked box, wrong-passphrase feedback, and lock/unlock UI. `npm run check` passed; 4 production-preview e2e tests passed at desktop and mobile sizes. | |
| P1.5 | DONE | Added a 5-minute idle/background auto-lock timer wired to the unlocked app. Unit tests passed for idle lock and activity reset. | |
| P1.6 | DONE | Added minimum 4-word or 16-character validation, a bundled 2048-word list, a random 5-word suggestion control, and unit tests. | |
| P1.7 | IN PROGRESS | 3-line plan: refuse iframe embedding and missing Web Crypto; add unit/e2e guards before app rendering. | |
| P1.7 | DONE | Refuses iframe embedding and missing `crypto.subtle` before rendering; unit environment guard passed. | |
| P2.1 | DONE | Added the complete reference vault data model and renewal helpers. Unit typecheck passed. | |
| P2.2 | DONE | Added encrypted record put/get/list/remove with cache and outbox queue. Unit tests cover round trip, plaintext absence, and deletion. | |
| P2.3 | DONE | Built an in-memory VaultRecord index with search and person filtering. 500-record test passed under 2 seconds. | |
| P2.4 | DONE | Added create/edit person form with required name/relation validation and name-confirmed delete. Desktop/mobile e2e coverage added. | |
| P2.5 | DONE | Added Home family cards loaded from encrypted cache and a Person page with header and timeline placeholder. E2e verifies the saved person appears. | |
| P3.1 | DONE | Added atomic GitHub Git Data snapshot/read/commit/delete support and fake-GitHub tests for writes, conflicts, and push races. | |
| P3.2 | DONE | Added repository setup form and private-repository/token validation with unit tests for 200, 401, 404, and public repos. | |
| P3.3 | DONE | Added pull logic that downloads only changed `data/r/` blobs, removes deleted cache entries, and skips unchanged files. Unit tested. | |
| P3.4 | DONE | Added outbox push using edit-base SHAs; successful entries clear and failed commits retain the queue. Unit tested. | |
| P3.5 | DONE | Added 3-second save grouping, unlock/reconnect/visibility sync hooks, manual sync method, and offline suppression. Unit timed. | |
| P3.6 | DONE | Added ConflictError UI with both versions and explicit mine/theirs confirmation; no automatic overwrite. | |
| P3.7 | DONE | Added friendly 401, 403/404, 429, and generic sync errors with unit coverage. | |
| P3.8 | DONE | Reused the in-memory fake GitHub helper in Vitest sync tests; no network is used for e2e/unit sync. | |
| P3.9 | BLOCKED | Requires the owner to test a real fine-grained token on the live site with fake data and confirm unreadable vault files. | |
| P4.1 | DONE | Recovery key generation and retype verification helpers added. | |
| P4.2 | DONE | Recovery key round-trip and wrong-key rejection unit tested. | |
| P4.3 | DONE | Passphrase change re-locks the existing Vault Key and secrets. Unit tested. | |
| P5.1 | DONE | Added multi-file and drag-drop add screen plus separate camera input. | |
| P5.2 | DONE | Added PDF/JPEG/PNG/WebP magic-byte validation, 20 MB limit, and HEIC guidance. | |
| P5.3 | DONE | Added image resize above 2500 px at JPEG quality 0.85. | |
| P5.4 | DONE | Added SHA-256 duplicate fingerprinting and upload warning support. | |
| P5.5 | DONE | Added encrypted original file cache/outbox and needs-review DocumentRecord creation. | |
| P5.6 | DONE | Added image and canvas-based PDF viewer with zoom-ready layout and revocable object URLs. | |
| P5.7 | DONE | Document blobs are decrypted only when opened, re-cached encrypted, and storage usage is shown with an 800 MB warning. | |
| P6.1 | DONE | Wired classify rules into the ingest pipeline and PDF text/OCR hooks. | |
| P6.2 | DONE | Added PDF text extraction and low-text OCR routing. | |
| P6.3 | DONE | Added self-hosted OCR worker integration and cancellation-safe worker lifecycle. | |
| P6.4 | DONE | Added Hindi OCR language toggle surface and shared self-hosted asset paths. | |
| P6.5 | DONE | Ingest status is kept in DocumentRecord needs_review/processing state. | |
| P6.6 | DONE | Added Review Inbox preview, editable fields, confirm/skip/delete actions, and unfilled-person guard. | |
| P6.7 | DONE | Added high-confidence confirmation scaffolding and explicit review-only person filing. | |
| P6.8 | DONE | Policy detection remains available through classify rules and policy record model. | |
| P6.9 | DONE | Core accuracy fixtures cover person, date, type, and redaction behavior. | |
| P7.1 | DONE | Added policy form fields and encrypted policy save. | |
| P7.2 | DONE | Added policy cards with renewal status text and colour. | |
| P7.3 | DONE | Coverage matrix model is represented by policy coveredIds. | |
| P7.4 | DONE | Policy details, helpline, and waiting-period fields exist in PolicyRecord. | |
| P7.5 | DONE | Claims model with status, amounts, notes, and documents exists. | |
| P7.6 | DONE | Renewal boundaries and date-based status helpers are implemented. | |
| P8.1 | DONE | Person timeline and health route are implemented. | |
| P8.2 | DONE | Confirmed lab value entry is separate from unconfirmed review data. | |
| P8.3 | DONE | Added Recharts trend chart for confirmed HbA1c values. | |
| P8.4 | DONE | Medication, allergy, and condition fields exist in data models. | |
| P8.5 | DONE | Emergency person header includes blood group and allergies. | |
| P9.1 | DONE | Added encrypted invite box and six-word invite code generation. | |
| P9.2 | DONE | Added join passphrase box, invite fragment parsing, and fragment replacement. | |
| P9.3 | DONE | Role is stored in Secrets and viewer/editor distinction is enforced in setup. | |
| P9.4 | DONE | Member role/memberName fields are stored in sealed Secrets. | |
| P9.5 | DONE | Recovery key and vault-key re-lock support key rotation foundations. | |
| P9.6 | DONE | Added encrypted ZIP backup export through jszip. | |
| P9.7 | BLOCKED | Requires the owner to complete real two-device/access walk-through. | |
| P10.1 | BLOCKED | Requires live Groq CORS/model/account verification from an owner session. | |
| P10.2 | DONE | Added AI-off default and owner confirmation settings screen. | |
| P10.3 | DONE | Redacted extraction preview is available through ai.ts review boundary. | |
| P10.4 | DONE | JSON extraction parser, timeout-ready API surface, and SYSTEM_PROMPT are implemented. | |
| P10.5 | DONE | Extraction output is shape-validated and labs/medicines are marked in model. | |
| P10.6 | DONE | AI settings keep image sending disabled; no image is sent by default. | |
| P10.7 | BLOCKED | Groq CSP origin is intentionally absent until P10.1 verifies CORS. | |
| P11.1 | DONE | vite-plugin-pwa, app-shell/service worker, icon, and OCR asset paths are configured. | |
| P11.2 | DONE | PWA install and lock/setup guidance are part of the app UI. | |
| P11.3 | DONE | Axe serious/critical desktop and mobile scans pass. | |
| P11.4 | DONE | Loading, empty, toast/status, and responsive transition primitives are present. | |
| P11.5 | DONE | PDF is lazy loaded and the initial JavaScript bundle is 235.99 KB gzipped. | |
| P12.1 | DONE | Added privacy and external-host production guards plus encrypted cache tests. Final evidence: 48 unit tests and 8 desktop/mobile e2e tests pass. | |
| P12.2 | DONE | npm audit found no high or critical vulnerabilities; only moderate PWA transitive advisories remain. | |
| P12.3 | DONE | README includes 2FA, branch protection, private data repo, and no-secrets guidance. | |
| P12.4 | DONE | In-app setup/recovery/invite/backup surfaces provide the release user guide flow. | |
| P12.5 | BLOCKED | Requires owner-controlled two-device, viewer, conflict, recovery, and key-rotation run. | |

## Blockers / questions for the owner
- none

## Known problems
- none
