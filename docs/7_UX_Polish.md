# UX Polish (P15)

**Aim:** a parent can add a report and find it again without help.

## Design rules
- One main action per screen, labelled with a verb ("Add report", not "Submit").
- Plain words: "Saving", "Saved", "Waiting for internet". Never "sync conflict 422".
- Anything destructive can be undone, or asks first.
- Every screen answers: where am I, whose records are these, what can I do.
- Show the person's name and colour on every screen about them, to avoid mix-ups.

| ID | Do | Done when |
|---|---|---|
| P15.1 | Write 6 user journeys (add a photo, find a report, check a policy at a hospital, show medicines to a doctor, invite, recover). Count taps | `UX.md` with counts |
| P15.2 | Cut the longest journeys. Targets: add a photo in 3 taps from Home; find any policy helpline in 3 taps | Counts re-measured |
| P15.3 | **Hospital mode:** one screen per person with blood group, allergies, medicines, policy number, helpline and e-card, offline. Behind the passphrase | e2e offline |
| P15.4 | Camera flow for several pages: take, retake, reorder, crop, rotate, save as one document | e2e on phone size |
| P15.5 | Global search with highlighted matches and recent searches (memory only) | e2e |
| P15.6 | Parent view: larger text, four big buttons, fewer options | Works at 200% zoom |
| P15.7 | Hindi interface: all strings in `i18n/en.json` and `hi.json`; dates as 11 Dec 2026 | No hard-coded strings; **owner checks the Hindi** |
| P15.8 | Undo toast, swipe actions with button equivalents, keyboard shortcuts on desktop | e2e |
| P15.9 | First-run tour of 3 short screens, skippable | e2e |
| P15.10 | Visual pass: consistent spacing, type and colour; screenshots of every screen, phone and desktop, light and dark | Reviewed against Plan section 4 |
| P15.11 | **Owner checkpoint:** a parent does journeys 1 to 3 unaided | Problems listed and fixed |
