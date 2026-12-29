# CODAQ website

The CODAQ landing page and waitlist. Next.js 16, React 19, Tailwind CSS 4, Motion, Zod, Supabase, Resend, Cloudflare Turnstile.

## Run it on your computer

You need Node 22 or newer.

```
npm ci
npm run dev
```

Open http://localhost:3000. The page works without any keys. The form then says that sign-up isn't switched on yet.

## Before the first real build

**1. Owner values.** Fill in all four in `src/config/site.ts`: domain, contact email, sender address, legal name. `npm run build` stops with a clear message until they are there. For a local test build use `npm run build:preview`, then `npm run start:preview`.

**2. Supabase** (saves the waitlist)
1. Create a project. Choose a region near your visitors, and add that region to the privacy page if your lawyer asks for it.
2. Open the SQL editor. Run `supabase/migrations/0001_waitlist.sql`, then `0002_hourly_cleanup.sql`.
3. In Project settings > API, copy the project URL and the **secret** key into `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.

**3. Resend** (sends the emails)
1. Add your sending domain and create the DNS records it shows. Wait until it says verified.
2. Create an API key with sending access only. Put it in `RESEND_API_KEY`.
3. Keep click and open tracking off for the domain. Click tracking rewrites the private links.

**4. Cloudflare Turnstile** (keeps bots out)
1. Create a widget in Managed mode. Add your domain, and `localhost` if you want to test locally.
2. Copy the site key to `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the secret key to `TURNSTILE_SECRET_KEY`.

**5. Waitlist secret.** Make one with the command in `.env.example`. If you change it later, unsubscribe links in emails already sent stop working.

For local work, copy `.env.example` to `.env.local` and fill it in. That file is ignored by git.

## Put it online (Vercel)

1. Import the repository and set **Root directory** to `website`.
2. Add the six variables from `.env.example` for Production. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is read while building, so build again after changing it.
3. Add your domain, then deploy.
4. Sign up with your own address. Confirm it, sign up again, then unsubscribe.

Leave the secrets out of preview deployments, or give them a separate Supabase project. Set `CODAQ_PREVIEW_ORIGIN` there to the preview address if the owner values are not filled in.

Run it on Vercel only as it is. The limit per IP trusts the address headers that Vercel sets; behind another host, change `visitorIp` in `src/lib/waitlist/actions.ts`.

## Checks

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript, strict |
| `npm run lint` | ESLint |
| `npm test` | Unit tests. The SQL migration runs in a real Postgres in memory (PGlite) |
| `npm run test:e2e` | Builds, then tests the site in Chrome. Add `-- --no-build` to reuse the last build |
| `npm run lighthouse -- http://localhost:3000/` | Mobile Lighthouse against a running production build, three times |

The browser tests use the Chrome on your computer. They replace Supabase, Resend and Cloudflare with local stand-ins, so they never send an email.

## How the waitlist works

1. The form is checked in the browser and again on the server with the same Zod schema, then by Turnstile.
2. `waitlist_begin` counts attempts (3 an hour per address, 10 an hour per IP) and saves the address as pending, in one transaction. Only keyed hashes of the IP and address are kept with attempts, for under 24 hours.
3. Resend sends a link that works once, for 48 hours. Only the hash of its token is stored.
4. The link opens a page with a button. Nothing changes until it is pressed.
5. New and existing addresses see the same message. A confirmed address gets a "you're already on the list" email.
6. Every email has a signed unsubscribe link. One press deletes the record.

Sign-ups never confirmed are deleted 30 days after their link expires.

## Where things are

- `src/config/site.ts`: owner values, page title and description
- `src/components/sections/`: one file for each part of the landing page
- `src/data/shiba_walk.json`: the saved prototype output. The demo reads its values from here
- `src/data/credits.ts`: every image and clip, with its licence. Update it when you change a picture
- `src/lib/wave.ts`: every sound wave on the site
- `scripts/make-images.mjs`: draws the share image and icons
- If you change the consent line by the form, also change `consentVersion` in `src/lib/waitlist/options.ts`
