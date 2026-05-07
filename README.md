This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

Production deploys are owned by GitHub Actions in `.github/workflows/deploy.yml`.
Every push to `main` runs linting, pulls the Vercel Production environment, runs
Drizzle migrations, builds a Vercel artifact, and deploys it to Vercel
Production.

Configure these GitHub repository secrets:

```txt
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID
```

Configure these Vercel Production environment variables:

```txt
APP_BASE_URL
SUPABASE_SESSION_POOLER_URL
AUTH_SECRET
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GEMINI_API_KEY
CRON_SECRET
WHATSAPP_GATEWAY_BASE_URL
WHATSAPP_GATEWAY_API_KEY
WHATSAPP_INBOUND_WEBHOOK_SECRET
```

Use `SUPABASE_SESSION_POOLER_URL` for Supabase deployments. Run
`npm run db:setup` once against the production database before the first deploy
if the `vector` extension is not already enabled.

Messaging AI replies are processed by a Postgres-backed queue. Configure Supabase
Cron to call the worker once per minute after deploying:

```sql
select cron.schedule(
  'message-reply-worker',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://YOUR_APP_BASE_URL/api/jobs/message-replies',
    headers := jsonb_build_object('Authorization', 'Bearer YOUR_CRON_SECRET')
  );
  $$
);
```

Replace `YOUR_APP_BASE_URL` with the production app host and
`YOUR_CRON_SECRET` with the same value configured in Vercel.

Disable Vercel Git auto-deploys for this project to avoid duplicate deployments
from Vercel and GitHub Actions.
