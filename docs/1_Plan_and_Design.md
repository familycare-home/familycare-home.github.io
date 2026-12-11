# FamilyCare: Plan and Design

This file is for you, and the agent reads it too. The other files are:

| File | What it is | Who uses it |
|---|---|---|
| `1_Plan_and_Design.md` | Decisions, security, features, screens, your manual setup | You and the agent |
| `2_Agent_Prompt.md` | The prompt to paste, plus the rules for stopping and resuming | You paste it |
| `3_Build_Phases.md` | Small tasks with a test for each | Agent |
| `4_Reference_Code.md` | Tested code for the risky parts | Agent copies it |

Facts about outside services were checked on 11 December 2026. They change, so the agent re-checks them.

---

## 1. Four things to know before building

### 1.1 A GitHub Pages site is public
GitHub's documentation says Pages sites are publicly available on the internet, even if the repository is private. Restricting who can open a Pages site needs GitHub Enterprise Cloud.

So "only my family can open it" cannot be done by hosting. A password check written in JavaScript is not protection either, because anyone can read the files behind it.

**The solution:** the website is a public, empty shell. All medical data is encrypted on your device before it leaves, and stored in a separate private repository.

```
 Phone / laptop browser                        GitHub
 +-----------------------------+        +------------------------------+
 | App (from GitHub Pages) <---+--------| PUBLIC repo: code only       |
 |                             |        |                              |
 | passphrase -> opens keys    |        | PRIVATE repo: encrypted      |
 | read / OCR / sort documents |        | blobs with random names      |
 | encrypt <-> decrypt  <------+--------|                              |
 +-----------------------------+        +------------------------------+
```

A stranger who opens your site sees a lock screen and nothing else. Someone who steals the private repository gets unreadable bytes.

### 1.2 Free AI and medical records mostly do not mix

| Option | Status | Verdict |
|---|---|---|
| GitHub Models | Retired 30 July 2026 | Gone |
| Gemini API free tier | Google uses the content to improve its products, human reviewers may read it, and its terms say not to submit sensitive or personal information | **Do not use** |
| Gemini API paid | Not used for product improvement | Acceptable, costs money |
| ChatGPT or Claude chat subscriptions | A chat subscription is not an API key your website can call | Not usable inside the app |
| Groq API free tier | A third-party review of its terms says no training and no retention by default, with logs up to 30 days for errors or abuse. Self-serve Zero Data Retention. Data stored in the US | **Optional**, after you read [Groq's data page](https://console.groq.com/docs/your-data) yourself |
| No AI: on-device reading + rules | Nothing leaves the phone | **Default** |

**Design:** the "agent" inside your app has two levels.
- **Level 0 (always on, free, private):** reads PDF text, runs OCR on photos, finds the person, date and document type with rules, and asks you to confirm.
- **Level 1 (optional):** you add your own AI key. Only redacted text is sent. It fills in lab values and medicines.

Level 0 will not be perfect, especially with handwritten prescriptions. Those will need you to type a few fields. No free option reads doctors' handwriting reliably enough to trust.

### 1.3 "Java React" means JavaScript React
GitHub Pages cannot run Java. The app uses **TypeScript + React**.

### 1.4 What this cannot protect against
- A family member who has access can copy or screenshot anything.
- A phone or laptop infected with malware can read what you read.
- Removing someone stops future access. It cannot erase what they already saw or saved.
- If every passphrase **and** the printed recovery key are lost, the data is gone. There is no reset.
- Whoever can change your app's code can steal your keys at next unlock. Protect your GitHub account with two-factor authentication.

---

## 2. Decisions (change them now if you disagree)

| # | Decision | Why |
|---|---|---|
| D1 | Free GitHub **organization** just for this, e.g. `sharma-health` | The site gets its own web origin. All project sites under one `username.github.io` share browser storage |
| D2 | Two repos: `<org>.github.io` (public code) and `vault-data` (private) | Code and data never mix |
| D3 | One random 256-bit Vault Key encrypts everything (AES-256-GCM) | Stolen repo cannot be guessed by trying passwords |
| D4 | Passphrase protects only the copy of keys on each device (PBKDF2-SHA256, 600,000 rounds, the OWASP figure) | Built into every browser, no extra library |
| D5 | Family members need **no GitHub account**. You create one limited token per person and send it inside a locked invite | GitHub's fine-grained tokens do not work for collaborators on another person's repo, so this avoids that |
| D6 | Everyone with access sees all family members | Simple. Per-person privacy is a later feature (section 11) |
| D7 | Roles: **editor** (token can write) and **viewer** (token can only read) | GitHub enforces it, not just the app |
| D8 | Nothing is filed under a person without a human tapping Confirm | A wrong blood group or wrong patient is dangerous |
| D9 | No analytics, no external fonts, no CDN scripts | Any third-party script could read your records |
| D10 | AI off by default | See 1.2 |

**Optional extra lock:** Cloudflare Pages with Cloudflare Access can put an email-code login in front of the whole site. It is not needed for data safety because of the encryption, and it moves you off GitHub Pages, so it is not in this plan.

---

## 3. Features

### Version 1
**Family**
- Profiles: name, other spellings of the name, date of birth, relation, blood group, allergies, long-term conditions, emergency contacts.

**Drop box (your "dump everything" wish)**
- Drag many files, pick from gallery, or take a photo on the phone.
- Duplicate detection.
- Each file is read, guessed (who, when, what) and placed in a **Review Inbox**.
- Confirm one by one, or "accept all high-confidence" after seeing the list.

**Records**
- Types: lab report, prescription, discharge summary, imaging, vaccination, insurance policy, bill, other.
- Timeline per person, filters by type and year, full-text search, original file viewer, download.

**Health**
- Lab values table and trend chart per test (only values you confirmed).
- Current medicines, allergies, conditions.
- Emergency card per person, printable on paper.

**Insurance**
- Many policies per person; one floater policy covering several people.
- Insurer, plan, number, type, sum insured, dates, premium, TPA, helpline, nominee, room-rent limit, co-pay, waiting periods, e-card and policy PDFs.
- Employer, government and top-up policies.
- Claims with status and documents.
- Renewal warnings 45 days ahead. These show when you open the app. A static site cannot send you a push at 9 am, so the app can also export a calendar (`.ics`) file for your phone's calendar.

**Safety**
- Auto-lock after 5 minutes idle, invite and remove members, change passphrase, recovery key, encrypted backup export, works offline.

### Later
Hindi and other languages in the UI, fingerprint unlock (WebAuthn PRF), per-person privacy, vaccination schedules, doctor visit summary PDF.

### Not planned
Medical advice, "is this value dangerous" judgements beyond showing the range printed on the report, sharing public links.

---

## 4. Screens and design

**Navigation:** phone has a bottom bar (Home, Records, big **+** button, Insurance, More). Desktop has a left sidebar and a two-pane layout (list + preview).

| Screen | Contents |
|---|---|
| Lock | Passphrase field, show/hide, "Join with invite", "Recover" |
| Setup wizard | Repo, token, test connection, passphrase, recovery key (must type back part of it) |
| Home | Family cards, items to review, renewals due, recent documents |
| Person | Header with blood group and allergies; tabs: Timeline, Labs, Medicines, Insurance, Emergency |
| Add | Camera, files, drag-drop; progress per file |
| Review Inbox | File preview beside editable fields; low-confidence fields highlighted; swipe or Next |
| Records | Search, filter chips, list |
| Insurance | Policy cards with expiry colour **and text**; coverage matrix (who is covered by what) |
| Policy | All details, documents, claims, "Call helpline" button |
| Settings | Members and invites, sync status, AI, auto-lock, backup, change passphrase |

**Look**
- Calm and clinical: off-white and deep teal, dark mode, system fonts.
- Base text 16 px or larger, with a "large text" switch for parents.
- Touch targets at least 44 px. Works from 360 px width.
- Colour is never the only signal.
- Every list has loading, empty, error and offline states.
- Animations are short and turn off with `prefers-reduced-motion`.

---

## 5. Technology

| Need | Choice |
|---|---|
| UI | React + TypeScript (strict) + Vite |
| Styling | Tailwind CSS |
| Routing | React Router `HashRouter` (works on Pages without server rules) |
| Local cache | IndexedDB through the `idb` package |
| Encryption | Browser Web Crypto (no library) |
| PDF reading | `pdfjs-dist` |
| OCR | `tesseract.js`, all files self-hosted (English first, Hindi optional) |
| Charts | Recharts |
| Offline / install | `vite-plugin-pwa` |
| Tests | Vitest + Playwright (desktop and phone sizes) |
| Deploy | GitHub Actions to Pages |

The agent installs current stable versions and commits the lock file.

---

## 6. Security design

### Keys
| Item | Where it lives | Protected by |
|---|---|---|
| Vault Key (32 random bytes) | Inside the locked box on each device; on your printed recovery sheet | Passphrase / paper |
| GitHub token | Inside the same box | Passphrase |
| Passphrase | Your head. Never stored | |
| Decrypted data | Memory only while unlocked | Auto-lock |
| Cached files | IndexedDB, **still encrypted** | Vault Key |

### Data repo layout
```
vault-data/
  README.md          (needed: GitHub's API cannot write to an empty repo)
  data/r/<random>.enc   one record (person, document info, policy, claim, medicine)
  data/f/<random>.enc   one original file, downloaded only when opened
```
Commit messages are always `sync`. GitHub can still see how many files exist, their sizes and when you changed them.

### Threats

| Threat | Defence | What remains |
|---|---|---|
| Stranger opens the site | No data in the site | Nothing |
| Data repo leaks | AES-256-GCM, random key | Counts, sizes, times |
| Lost or stolen phone | Passphrase box, auto-lock; delete that member's token | A weak passphrase could be guessed. Use 5 or more random words |
| Malicious script (XSS) | Strict Content Security Policy, no `dangerouslySetInnerHTML`, no third-party scripts, files shown only as images or canvas | A bug in a dependency |
| File swapped or edited in the repo | Encryption detects it; the file path is part of the check | An editor can still delete or roll back; git history helps restore |
| Invite message intercepted | Link is useless without the invite code, sent by a different channel | Both intercepted |
| Instructions hidden in a document fool the AI | AI output is only data, checked field by field, confirmed by a human | A wrong value you confirm without reading |
| GitHub account takeover | Two-factor authentication, branch protection on the code repo | |

---

## 7. What you do yourself (about 30 minutes)

### Once, before the agent starts
1. Create a GitHub account if needed and turn on **two-factor authentication**.
2. Create a free **organization** (for example `sharma-health`).
3. In it create a **public** repo named exactly `sharma-health.github.io`.
4. In it create a **private** repo `vault-data` and tick "Add a README".
5. In the public repo: **Settings > Pages > Source: GitHub Actions**.
6. Put the four `.md` files in a `docs/` folder of the public repo. They contain no personal data. **Never** put names, reports or tokens in that repo.

### Once, after the app is built: your token
1. GitHub > Settings > Developer settings > Personal access tokens > **Fine-grained tokens** > Generate.
2. Resource owner: your organization. Repository access: **only** `vault-data`.
3. Permission **Contents: Read and write**. Nothing else.
4. Expiry: 1 year, and put a reminder in your calendar. If it shows "pending", approve it in the organization settings.
5. Paste it into the app's setup screen only. Never into a chat or an agent.

### Adding a family member
1. Make a new token the same way, named after them. For a viewer choose **Contents: Read-only**.
2. In the app: Settings > Members > Invite. Paste the token.
3. Send them the link on WhatsApp. Tell them the six-word code **by phone call**.
4. They open it, enter the code, choose their own passphrase, and tap "Add to Home Screen".
5. Delete the WhatsApp message.

### Lost phone, or someone should no longer have access
1. Delete their token on GitHub. They can no longer download or change anything.
2. If you think the Vault Key itself is exposed, use **Settings > Rotate key** (re-encrypts everything), which writes into a new, empty private repo. Then delete the old repo, make new tokens and re-invite everyone.

### Recovery sheet
Print it at setup. Keep it with property papers. It holds the recovery key and the repo name. Anyone with it **and** access to the repo can read everything.

### Emergency card
A locked app does not help an unconscious person's helper. Print the emergency card (blood group, allergies, medicines, policy helpline) and keep it in wallets. Choose what goes on it.

---

## 8. Limits and costs
- Cost: nothing without AI. A custom domain or a paid AI key is optional.
- GitHub blocks files over 100 MB. The app limits files to **20 MB** and shrinks large photos.
- Keep the data repo under about **1 GB** (roughly thousands of scanned pages). The app shows the total.
- Deleted files stay in git history, still encrypted.
- MRI or CT disc images (DICOM) are too big. Store the report; keep the disc.
- Using a git repo as a small database is fine at family scale, not beyond it.
- iPhones can clear website storage for sites not added to the Home Screen. Install the app. If storage is cleared, join again with an invite or the recovery key. Nothing is lost from GitHub.

---

## 9. Backups
- GitHub holds the history.
- Every few months: Settings > Export. Save the encrypted backup to a USB drive.
- Test restoring once with fake data before you trust it.

## 10. Before you put in real records
All of these must be true:
- [ ] All phases up to P9 are done and tests pass.
- [ ] You opened `vault-data` on GitHub and saw only unreadable files.
- [ ] You restored on a second device using only the recovery key and a token.
- [ ] You removed a test member and their app stopped syncing.
- [ ] Ideally, a developer friend read `crypto.ts`, `sync.ts` and the security headers. An agent writing and testing its own security code is not an independent review.

## 11. Later: per-person privacy
If an adult wants records hidden from others, add a second key per person and encrypt that person's records with it. Share it only with chosen members. Each record already has a `personId`, so this can be added with a new file version (`FHV2`). Do not build it in version 1.

---

## Sources
- [GitHub: Creating a Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)
- [GitHub: Personal access tokens](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [GitHub: Custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Gemini API terms](https://ai.google.dev/gemini-api/terms)
- [Groq data retention review](https://www.developersdigest.tech/models/data-retention/groq) and [AI training comparison](https://www.developersdigest.tech/blog/which-ai-apis-train-on-your-data) (third party)
- [Groq vision models](https://console.groq.com/docs/vision)
- [GitHub Models retirement](https://github.com/orgs/community/discussions/203602)
- [OWASP password storage](https://raw.githubusercontent.com/OWASP/CheatSheetSeries/master/cheatsheets/Password_Storage_Cheat_Sheet.md)
