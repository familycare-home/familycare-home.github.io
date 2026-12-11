# FamilyCare

Private, encrypted family medical-records application deployed on GitHub Pages.

## Release requirements
- Enable two-factor authentication on the GitHub account.
- Protect the public code repository with branch rules.
- Keep `vault-data` private.
- Never commit names, reports, tokens, or passphrases.

## Development
```sh
npm ci
npm run check
npm run e2e
```
