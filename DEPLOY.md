# Deploying Darshak on Hostinger (Node.js web app)

The app is a standard Next.js 16 server. Hostinger builds it from GitHub, wraps the
config with `output: "standalone"` and redeploys on every push to the chosen branch.

## 1. Create the app

1. hPanel → **Websites** → **Add Website** → **Push your code, we host it**.
2. **Connect with GitHub**, install the Hostinger GitHub App, and allow `darshak-app`.
3. Pick the repo and check the pre-filled settings:

   | Setting | Value |
   | --- | --- |
   | Framework preset / Application type | `next` |
   | Branch | `main` |
   | Node.js version | `22` |
   | Root directory | `/` (empty) |
   | Package manager | `npm` |
   | Build command / script | `build` |
   | Output directory | `.next` |

## 2. Environment variables (before the first deploy)

Hostinger reads the keys from `.env.example` and leaves them empty; **Deploy** stays
disabled until each one has a value or is removed. Values are used at build time too,
so `NEXT_PUBLIC_*` must be right before you build.

| Key | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | same page |
| `SUPABASE_SECRET_KEY` | same page (secret key) |
| `DATA_ENCRYPTION_KEY` | **the same value as in your local `.env.local`**, or saved connection passwords can't be decrypted |
| `NEXT_PUBLIC_APP_URL` | your live address, e.g. `https://app.yourdomain.com` |
| `CRON_SECRET` | a new random string (see below) |
| `GROQ_API_KEY`, `GROQ_MODEL` | optional; workspaces can add their own key in Settings |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | your mailbox (Gmail app password) |
| `NEXT_PUBLIC_SALES_EMAIL` | where "Upgrade" and legal contact emails go |

Remove the keys you don't use: `RESEND_API_KEY`, `RESEND_FROM`, `INBOUND_EMAIL_DOMAIN`,
`INBOUND_SECRET`.

A random secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit `.env.local`.

## 3. Domain and HTTPS

1. Point the domain (or a subdomain such as `app.`) to Hostinger.
2. Website dashboard → **Security** → **SSL** → **Install SSL**, then **More actions** →
   **Force HTTPS**.

## 4. Supabase and Google sign-in

- Supabase → **Authentication** → **URL Configuration**:
  - **Site URL**: the live address.
  - **Redirect URLs**: add `https://your-domain/**` (keep `http://localhost:3000/**` for local work).
- Google Cloud → OAuth client → **Authorized JavaScript origins**: add the live address.
  The redirect URI stays the Supabase one.

## 5. Scheduled jobs

Website dashboard → **Advanced** → **Cron Jobs** → **Create a New Cron Job**, type
**Node.js**:

| Script | Schedule | What it does |
| --- | --- | --- |
| `scripts/cron-automations.mjs` | every 15 minutes | sends due summaries and alerts |
| `scripts/cron-sync.mjs` | every hour | refreshes connected reports |

Each script calls `/api/cron/...` on `NEXT_PUBLIC_APP_URL` with `CRON_SECRET`. Use
**Run now** → **View Output** to check: `200` means it worked, `401` means the secret
doesn't match.

If the cron job can't see the app's environment variables, use type **Custom** instead:

```bash
curl -s -H "Authorization: Bearer YOUR_CRON_SECRET" https://your-domain/api/cron/automations
```

## 6. After the first deploy

- Open the site, sign in, upload a sample file, and open the report.
- Check **Deployments** → build logs and **Runtime Logs** if anything fails; a missing
  environment variable is the usual cause.
- Every push to `main` redeploys. **Deployments** → **Roll back** returns to a previous build.
