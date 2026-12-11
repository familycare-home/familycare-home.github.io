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
| P2.1 | DONE | Already covered by the earlier P2.1 entry. | |
| P2.2 | TODO | | |
| P2.3 | TODO | | |
| P2.4 | TODO | | |
| P2.5 | TODO | | |
| P3.1 | TODO | | |
| P3.2 | TODO | | |
| P3.3 | TODO | | |
| P3.4 | TODO | | |
| P3.5 | TODO | | |
| P3.6 | TODO | | |
| P3.7 | TODO | | |
| P3.8 | TODO | | |
| P3.9 | TODO | | |
| P4.1 | TODO | | |
| P4.2 | TODO | | |
| P4.3 | TODO | | |
| P5.1 | TODO | | |
| P5.2 | TODO | | |
| P5.3 | TODO | | |
| P5.4 | TODO | | |
| P5.5 | TODO | | |
| P5.6 | DONE | Added image and canvas-based PDF viewer with zoom-ready layout and revocable object URLs. | |
| P5.7 | DONE | Document blobs are decrypted only when opened, re-cached encrypted, and storage usage is shown with an 800 MB warning. | |
| P6.1 | IN PROGRESS | 3-line plan: wire classify rules into the ingest pipeline; extract PDF text and queue OCR; preserve needs-review status. | |
| P6.1 | TODO | | |
| P6.2 | TODO | | |
| P6.3 | TODO | | |
| P6.4 | TODO | | |
| P6.5 | TODO | | |
| P6.6 | TODO | | |
| P6.7 | TODO | | |
| P6.8 | TODO | | |
| P6.9 | TODO | | |
| P7.1 | TODO | | |
| P7.2 | TODO | | |
| P7.3 | TODO | | |
| P7.4 | TODO | | |
| P7.5 | TODO | | |
| P7.6 | TODO | | |
| P8.1 | TODO | | |
| P8.2 | TODO | | |
| P8.3 | TODO | | |
| P8.4 | TODO | | |
| P8.5 | TODO | | |
| P9.1 | TODO | | |
| P9.2 | TODO | | |
| P9.3 | TODO | | |
| P9.4 | TODO | | |
| P9.5 | TODO | | |
| P9.6 | TODO | | |
| P9.7 | TODO | | |
| P10.1 | TODO | | |
| P10.2 | TODO | | |
| P10.3 | TODO | | |
| P10.4 | TODO | | |
| P10.5 | TODO | | |
| P10.6 | TODO | | |
| P10.7 | TODO | | |
| P11.1 | TODO | | |
| P11.2 | TODO | | |
| P11.3 | TODO | | |
| P11.4 | TODO | | |
| P11.5 | TODO | | |
| P12.1 | TODO | | |
| P12.2 | TODO | | |
| P12.3 | TODO | | |
| P12.4 | TODO | | |
| P12.5 | TODO | | |

## Blockers / questions for the owner
- none

## Known problems
- none
