# Decisions

| Date | Decision | Why | Source link |
|---|---|---|---|
| 2026-12-11 | Use TypeScript 6.0.3 with typescript-eslint 8.75.0 instead of the reference's TypeScript 7.0.2. | The current typescript-eslint peer range supports TypeScript `<6.1.0`; npm rejected TypeScript 7.0.2. Version 6.0.3 is within the declared supported range. | https://github.com/typescript-eslint/typescript-eslint/blob/v8.75.0/packages/typescript-estree/package.json |
| 2026-12-11 | Leave Groq AI integration blocked for owner verification. | The browser CORS, current model IDs, and account Zero Data Retention setting require live provider documentation/account verification. | https://console.groq.com/docs |
| 2026-12-11 | FamilyCare is fixed to one private vault: `familycare-home/vault-data`. | Every device and invite must operate on one family vault; the public app must not allow arbitrary repositories or passphrase-only first access. | Repository configuration in `src/core/family.ts` |
| 2026-12-11 | New browsers start at verified access actions only: Join, Recover, or Owner setup. | Passphrase creation is not allowed until a token has verified access to the fixed vault. This prevents unverified visitors and wrong-token browser states from reaching app screens. | P1.4/P3.2/P4.2/P9.2 |
| 2026-12-11 | Owner setup requires read plus write access; Recover and Join require read access. | GitHub verification occurs against `familycare-home/vault-data` before a Vault Key or passphrase box is persisted. | P3.2/P4.2/P9.2 |
| 2026-12-11 | XLSX files use a read-only ZIP/XML parser with `jszip`; no SheetJS or ExcelJS dependency is used. | The available SheetJS package and ExcelJS transitive dependencies had high-severity advisories. The browser-only parser preserves originals and avoids unpatched archive readers. | P6.11 |
