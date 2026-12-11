# Progress
Current task: P0.3
Last updated: 2026-12-11
Next exact step: Authorize the GitHub CLI token's workflow scope, then push and verify the Pages workflow and live URL.

## Current plan
1. Add the GitHub Pages deploy workflow using current action majors and Node 26.
2. Verify workflow syntax and run `npm run check`.
3. Check whether GitHub Pages deployment can be verified from this repository.

## Tasks
| ID | Status (TODO / IN PROGRESS / DONE / BLOCKED) | Evidence | Commit |
|----|----|----|----|
| P0.1 | DONE | `npm ci` and `npm run check` passed: strict typecheck, ESLint, 1 Vitest test, and production build. | abf1033 |
| P0.2 | DONE | Added AGENTS.md and CLAUDE.md, ignored `*.env` and `private/`, listed all 81 task IDs, and renamed the docs to FamilyCare. `npm run check` passed. | c8eec8d |
| P0.3 | BLOCKED | Workflow uses current action majors and Node 26; `npm run check` passed. GitHub rejected the push because the OAuth token lacks the `workflow` scope, so a new workflow run and updated live site cannot yet be verified. | 27a2753 |
| P0.4 | TODO | | |
| P0.5 | TODO | | |
| P0.6 | TODO | | |
| P1.1 | TODO | | |
| P1.2 | TODO | | |
| P1.3 | TODO | | |
| P1.4 | TODO | | |
| P1.5 | TODO | | |
| P1.6 | TODO | | |
| P1.7 | TODO | | |
| P2.1 | TODO | | |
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
| P5.6 | TODO | | |
| P5.7 | TODO | | |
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
- P0.3: The GitHub CLI OAuth token needs the `workflow` scope to push `.github/workflows/deploy.yml`.

## Known problems
- none
