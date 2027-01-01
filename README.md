# CODAQ website

The CODAQ landing page and waitlist. Next.js 16, React 19, Tailwind CSS 4, Motion, Zod, Neon, Resend, Cloudflare Turnstile.

## Run it on your computer

You need Node 22 or newer.

```
npm ci
npm run dev
```

Open http://localhost:3000. The page works without any keys. The form then says that sign-up isn't switched on yet.

## Switch the waitlist on

You only fill in secrets. The code makes the database tables and the newsletter list itself.

Copy `.env.example` to `.env` and fill in:

| Name | Where to get it |
|---|---|
| `DATABASE_URL` | [Neon](https://console.neon.tech) > your project > Connect > connection string |
| `RESEND_API_KEY` | [Resend](https://resend.com) > API keys, with **Full access**. Also add the domain `codaq.space` under Domains, and the DNS records it shows |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | [Cloudflare](https://dash.cloudflare.com) > Turnstile > add a widget in Managed mode for `codaq.space` (and `localhost` for local tests) |
| `WAITLIST_SECRET` | Leave it empty: the next step makes one. Changing it later breaks unsubscribe links in emails already sent |

Then run:

```
npm run setup
```

It makes the tables, checks every secret, and says what still needs fixing. You can run it as often as you like. `.env` is ignored by git.

Keep click and open tracking off for the domain in Resend: click tracking rewrites the private links.

## Put it online (Vercel)

1. Import the repository.
2. Add the same five names under Settings > Environment Variables, for Production. If you add Neon under Storage instead, Vercel fills in `DATABASE_URL` by itself.
3. Deploy. Every deployment makes missing tables first. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is read while building, so deploy again after changing it.
4. Sign up with your own address, confirm it, then unsubscribe.

Leave the secrets out of preview deployments, or give them a separate Neon branch. Set `CRON_SECRET` (any long random text) if you want only Vercel to be able to start the daily job; without it, calling it does no harm.

The domain, contact address, sender address and legal name are in `src/config/site.ts`.

Run it on Vercel only as it is. The limit per IP trusts the address headers that Vercel sets; behind another host, change `visitorIp` in `src/lib/waitlist/actions.ts`, and call `/api/cron` once a day.

## Send a newsletter or an offer

Everyone who confirms is added to the list **CODAQ waitlist** in Resend.

1. Resend > Broadcasts > Create. Choose the segment **CODAQ waitlist**.
2. Write it, and keep Resend's unsubscribe link in the footer.
3. Send yourself a test, then send.

Someone who unsubscribes there gets no more newsletters but keeps their place in the presale. The link in our own emails deletes everything. To see every booking, open the table `waitlist` in Neon: `status` is `confirmed` for real bookings.

## Checks

| Command | What it does |
|---|---|
| `npm run typecheck` | TypeScript, strict |
| `npm run lint` | ESLint |
| `npm test` | Unit tests. The SQL migrations run in a real Postgres in memory (PGlite) |
| `npm run test:e2e` | Builds, then tests the site in Chrome. Add `-- --no-build` to reuse the last build |
| `npm run lighthouse -- http://localhost:3000/` | Mobile Lighthouse against a running production build, three times |

The browser tests use the Chrome on your computer. They replace Neon, Resend and Cloudflare with local stand-ins, so they never send an email.

## How the waitlist works

1. The form is checked in the browser and again on the server with the same Zod schema, then by Turnstile.
2. `waitlist_begin` counts attempts (3 an hour per address, 10 an hour per IP) and saves the address as pending, in one transaction. Only keyed hashes of the IP and address are kept with attempts, for an hour or until the next daily clean-up.
3. Resend sends a link that works once, for 48 hours. Only the hash of its token is stored.
4. The link opens a page with a button. Nothing changes until it is pressed.
5. After that, the visitor gets a "your place is booked" email and joins the newsletter list in Resend.
6. New and existing addresses see the same message. A confirmed address gets a "you're already on the list" email.
7. Every one of these emails has a signed unsubscribe link. One press deletes the record and the contact in Resend.
8. `/api/cron` runs once a day (`vercel.json`). It repeats step 5 where it failed, and deletes what is too old.

Sign-ups never confirmed are deleted 30 days after their link expires.

## Where things are

- `src/config/site.ts`: owner values, page title and description
- `src/components/sections/`: one file for each part of the landing page
- `db/migrations/`: the database. Add a new numbered file for a change; never edit one that has run
- `public/clips/film-wide.mp4`, `film-tall.mp4`, `film.vtt`: the film for wide screens and for phones, and its captions
- `src/data/shiba_walk.json`: the saved prototype output. The demo reads its values from here
- `src/data/credits.ts`: every image and clip, with its licence. Update it when you change a picture
- `src/lib/wave.ts`: every sound wave on the site
- `scripts/make-images.mjs`: draws the share image and icons
- If you change the consent line by the form, also change `consentVersion` in `src/lib/waitlist/options.ts`
