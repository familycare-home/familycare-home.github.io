# Decisions

| Date | Decision | Why | Source link |
|---|---|---|---|
| 2026-12-11 | Use TypeScript 6.0.3 with typescript-eslint 8.75.0 instead of the reference's TypeScript 7.0.2. | The current typescript-eslint peer range supports TypeScript `<6.1.0`; npm rejected TypeScript 7.0.2. Version 6.0.3 is within the declared supported range. | https://github.com/typescript-eslint/typescript-eslint/blob/v8.75.0/packages/typescript-estree/package.json |
| 2026-12-11 | Leave Groq AI integration blocked for owner verification. | The browser CORS, current model IDs, and account Zero Data Retention setting require live provider documentation/account verification. | https://console.groq.com/docs |
