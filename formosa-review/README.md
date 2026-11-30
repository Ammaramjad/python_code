# 福爾摩沙點評 Formosa Review

Taiwan directory for businesses, services, and products. Traditional Chinese is the default; English is a cookie switcher. Sample rows are labelled 範例資料 and are not customer experiences.

## Local

```bash
cd formosa-review
npm install
npm test
npm run dev
```

Leave `DATABASE_URL` unset to use in-memory PGlite and labelled samples. Open `/setup` while no administrator exists and create the first admin (development does not require `ADMIN_BOOTSTRAP_TOKEN`).

## Production

Set `DATABASE_URL` (Cursor hosting does this when `cursor-app.json` requests Postgres). Set `ADMIN_BOOTSTRAP_TOKEN`, then open `/setup` once. Optional: `SITE_URL`, `GA_MEASUREMENT_ID`, `SEARCH_CONSOLE_SITE_URL`, `ANALYTICS_PROPERTY_ID`, `CRON_SECRET`.

`POST /api/agents/tick` with `Authorization: Bearer $CRON_SECRET` runs due AI jobs. Without that secret and an external scheduler, agents run only when an admin presses the button. Approving a draft records a moderation note. It does not publish a review.

Businesses cannot purchase ratings. New reviews stay pending until an admin approves them.
