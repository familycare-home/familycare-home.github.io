# FamilyCare after Version 1: Guide and Continuous Prompt

Version 1 is phases P0 to P12 (`3_Build_Phases.md`). These files add P13 to P18.
**Do not start them until P12 is DONE.**

| File | Phase | What it gives you |
|---|---|---|
| `6_Quality_and_Safety.md` | P13, P14 | Proof that version 1 works; data that survives updates |
| `7_UX_Polish.md` | P15 | Faster and easier, especially for parents |
| `8_Smarter_Reader.md` | P16 | Fewer fields to correct after uploading |
| `9_Family_Features.md` | P17, P18 | Health and insurance extras; long-term care |

Order matters. P13 and P14 come first: adding features to an unproven base, or changing how data is saved without migrations, can damage real records.

## Extra rules (added to THE 10 RULES)
11. Any change to a stored record's shape raises `SCHEMA_VERSION`, adds a migration step and a test using an old-version sample.
12. The app gives no medical judgement: no diagnosis, no dose advice, no "normal/abnormal" beyond the range printed on that report.
13. Do not invent features. Ideas go in `IDEAS.md` for the owner to choose.
14. Never test against the owner's real vault. Use a separate test repo and the fake family.

## Where the agent must stop and wait
- A test or security check fails three times for the same task.
- A change would weaken security or privacy, or needs a new outside service.
- A migration would delete or rewrite user data in a way that cannot be undone.
- An **Owner checkpoint** task.

## Continuous prompt (paste this)
```
Continue FamilyCare. Read PROGRESS.md, then the rules in
docs/2_Agent_Prompt.md and docs/5_After_V1_Guide.md.

Work through the tasks in order (3_Build_Phases.md up to P12, then files
6 to 9), one at a time, without asking me between tasks.
For each task: read only the sections it needs, plan in 3 lines, write the
test, write the code, run the checks, commit, update PROGRESS.md.

Stop only at an Owner checkpoint, one of the "must stop" cases, when all
tasks are DONE, or when you are running out of quota. Before stopping,
write the next exact step in PROGRESS.md.

If one task is blocked and later ones do not depend on it, mark it BLOCKED
with the reason and continue. Never skip a P13 or P14 task.
```

"Continuously" still ends when the agent's quota runs out. After it resets, or in another agent, paste the same prompt again. Add the P13 to P18 tasks to `PROGRESS.md` the first time.

## Your checkpoints
| After | You do |
|---|---|
| P13 | Try every main action on your phone and a laptop |
| P14 | Export a backup and restore it with test data |
| P15 | Watch a parent add a photo without your help |
| P16 | Upload 20 documents and count the corrections |
| P17, P18 | Pick which `IDEAS.md` items are worth doing |
