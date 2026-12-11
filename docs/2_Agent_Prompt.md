# Agent Prompt

## How to use
1. Put all four files in `docs/` of the public repo.
2. Open your coding agent on that repo.
3. First time: paste **Prompt A**. Every later time (or with a different agent): paste **Prompt B**.
4. Use an agent that can run terminal commands and tests. A chat-only assistant cannot verify anything.

---

## Prompt A: first session

```
You are building "FamilyCare", a private family medical-records web app,
as a static site deployed to GitHub Pages.

READ FIRST, in this order:
1. docs/2_Agent_Prompt.md   (the rules below)
2. docs/1_Plan_and_Design.md
3. docs/3_Build_Phases.md
4. docs/4_Reference_Code.md  (only the section your current task points to)

Then do task P0.1 and continue in order.

THE 10 RULES (never break them)
 1. The site is PUBLIC. No real name, record, token, key or passphrase may ever be
    in the code, tests, commits or logs. Use only the fake family in the Test Data
    section of docs/3_Build_Phases.md.
 2. Anything sent to GitHub's data repo is encrypted with seal() first. No exceptions.
 3. Copy the reference code exactly. Do not write your own cryptography, do not
    "simplify" it, do not change iteration counts, IV handling or file format.
 4. No third-party scripts, fonts, analytics or CDN links at runtime. Self-host all.
 5. Never use dangerouslySetInnerHTML, eval, or new Function.
 6. Never store decrypted data, the Vault Key, the token or the passphrase in
    localStorage, sessionStorage, cookies, URLs or IndexedDB in plain form.
 7. Nothing is filed under a person without the user pressing Confirm.
 8. A task is DONE only when its "Done when" checks pass and you have run them in
    this session. Paste the real result into PROGRESS.md. Never claim a test passed
    without running it. Never delete, skip or weaken a test to make it pass.
 9. One task at a time. Commit after each task. Do not start features that are not
    in the task list.
10. If a document is wrong or impossible (library changed, API changed), do not
    guess. Check the official documentation, write what you found and your choice
    in DECISIONS.md, and continue. If the choice would weaken security or privacy,
    stop and ask me.

HOW TO WORK ON EACH TASK
 a. Read PROGRESS.md. Pick the first task that is not DONE.
 b. Mark it IN PROGRESS and write your 3-line plan.
 c. Write the test first where the task has a test.
 d. Write the code. Keep files under about 200 lines; one component per file.
 e. Run: npm run check   (typecheck + lint + unit tests + build)
    and, when the task says so, npm run e2e
 f. Commit: "P3.2: <what>"
 g. Update PROGRESS.md (status, evidence, next step). Commit it.

SAVING TOKENS
 - Do not print whole files back to me. Do not re-read all docs every task.
 - Search for the symbol you need instead of opening every file.
 - Update PROGRESS.md after EVERY small step, not at the end, because the session
   can stop at any moment.
 - If you are running low: commit work (as "WIP P3.2" if unfinished), write exact
   next actions in PROGRESS.md, and stop.

START NOW with P0.1. Ask me only if something blocks you.
```

---

## Prompt B: resume (any agent, any later session)

```
Continue the "FamilyCare" project in this repository.

1. Read docs/2_Agent_Prompt.md (follow THE 10 RULES and HOW TO WORK).
2. Read PROGRESS.md and DECISIONS.md.
3. Run: git status && git log --oneline | head -15 && npm ci && npm run check
4. If check fails, fixing it is your first task.
5. If the last task is IN PROGRESS or WIP, finish that one. Do not trust the notes
   blindly: verify against the code and tests.
6. Otherwise take the next task from docs/3_Build_Phases.md.

Then keep going task by task.
```

---

## Files the agent keeps (created in P0.2)

### `AGENTS.md` (repo root)
```
Read docs/2_Agent_Prompt.md and PROGRESS.md before doing anything.
The 10 rules there are mandatory.
```
Also create `CLAUDE.md` with the same two lines, so different tools pick it up.

### `PROGRESS.md`
```
# Progress
Current task: P0.1
Last updated: <date time>
Next exact step: <one sentence a stranger could follow>

## Tasks
| ID | Status (TODO / IN PROGRESS / DONE / BLOCKED) | Evidence | Commit |
|----|----|----|----|
| P0.1 | TODO | | |

## Blockers / questions for the owner
- none

## Known problems
- none
```

### `DECISIONS.md`
```
# Decisions
| Date | Decision | Why | Source link |
```

---

## Your quick check after any session
1. Ask: "Show the output of `npm run check`."
2. Open `PROGRESS.md`. Every DONE row needs evidence and a commit.
3. Open the live site on your phone and try the phase's "You can now" line.
4. Search the repo for your family's names. There should be no hits.
