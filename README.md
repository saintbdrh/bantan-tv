# Bantan TV

Next.js streaming site for Bantan TV — Figma design implementation.

## Quick start

```bash
npm install
cp .env.example .env.local       # optional local settings (no secrets in .env files)
cp .dev.vars.example .dev.vars   # settings for `npm run preview` (incl. a local AUTH_SECRET)
npm run db:migrate:local         # creates the local D1 database (once)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). `npm run preview` runs the production build inside the Cloudflare Workers runtime (http://localhost:8787).

## Hosting: Cloudflare Workers

The site runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare) (previously Vercel). Setup and DNS cutover steps: **[docs/CLOUDFLARE_MIGRATION.md](docs/CLOUDFLARE_MIGRATION.md)**.

| Piece | Where it lives |
|---|---|
| Pages + API routes | Worker `bantan-tv` (`wrangler.jsonc`, entry `custom-worker.ts`) |
| Page / Sheet cache (5 min) | Sheet data and the R2 media index are cached for 5 minutes; movie pages render at request time so the Worker can read R2 |
| Accounts + ad bookings | D1 database `bantan-tv-db` (`migrations/`) |
| Poster resizing (`next/image`) | Cloudflare Images binding, cached at the edge for a day |
| Movie catalog, posters, backdrops and trailers | R2 bucket `bantan-data`, read through the `MEDIA_BUCKET` binding (`lib/r2.ts`); movies are listed from `movies/<title>/` |

Deploys run automatically from GitHub (Workers Builds): build command `npx opennextjs-cloudflare build`, deploy command `npx opennextjs-cloudflare deploy`. Manual deploy: `npm run deploy`.

Settings are Worker variables/secrets (dashboard → Worker → Settings → Variables and Secrets); the full list is in `.env.example`. After changing bindings in `wrangler.jsonc`, run `npm run cf-typegen`.

## EPG + Media API

Configured in `lib/epg.ts`:

```
https://script.google.com/macros/s/AKfycbzkouzKciSgXM4HARmTD7kt24Rsq5eIBHzFSGdtyLJsOQqo_Y30Q8JGOhfuFFCIR0nOLg/exec?with_media=1
```

- `?with_media=1` — weekly EPG and schedule data
- `?media=all` — legacy Drive media catalog; the website's movie catalog and artwork come from R2

See **[docs/MEDIA_FOLDER_GUIDE.md](docs/MEDIA_FOLDER_GUIDE.md)** for Drive folder layout.

### When a movie airs (`lib/schedule.ts`)

The movie page lists this week's broadcasts with exact times, read from the same schedule response. Each row's `цаг` is the programme's start time and it runs until the next row starts; times that go backwards belong to the next day (after midnight). Names look like `Феррари ( FERRARI ) +12`: the English title in brackets is matched to the Drive folder name (case, punctuation, a leading "The" and small typos such as "Nigth owl" are ignored), the Mongolian title and age rating are shown too. If a folder name differs too much from the schedule name, put the schedule name in the movie info sheet's «Хөтөлбөр дээрх нэр» column.

### Film data: genres, synopsis, IMDb (`lib/movie-library.ts`, `lib/movie-info.ts`)

Each movie's genres, Mongolian title, synopsis, age rating, IMDb score and year come from, in this order:

1. **The TV's film list** — tab «Movie list монгол» of the «BantanTV_2.0 EPG» sheet (genres «Ангилал», synopsis «Товч агуулга», «IMDb оноо», «Насны ангилал», «Он»). A copy ships with the site in `lib/movie-library-data.ts`, so it works without any sharing setting. Refresh the copy after big changes to the list: download the sheet as .xlsx and run `python3 scripts/build-movie-library.py "BantanTV_2.0 EPG.xlsx"`, then deploy. To follow the list live instead, publish that one tab (File → Share → Publish to web → «Movie list монгол» → CSV) and set `MOVIE_LIBRARY_CSV_URL` to the link.
2. **The weekly schedule** — from the week of 2026-10-12 the schedule tabs have «rating» (IMDb) and «Товч агуулга» columns, read for every movie that airs that week. The age rating is taken from the schedule first (the rating the channel broadcasts with).
3. **The website's movie info sheet** — "Bantan TV — Вэбсайтын кино мэдээлэл" (drafted descriptions for the team to review), read only when shared as "Anyone with the link can view" (`MOVIE_INFO_CSV_URL`).
4. `lib/catalog.ts` and the schedule's category, as before.

Genre names are mapped in `lib/genres.ts` (the channel's spellings, e.g. «тулаант» → Adventure, «драм» → Drama). `lib/genre-overrides.ts` still wins for a single movie. Films are matched by title, tolerating small typos; names too different to match (e.g. the Drive folder "the Roundup 3") are listed in `ALIASES` in the build script.

## Design

### Community features

- `/games`: Bantan Blocks (Tetris), keyboard and touch controls, pause/resume, guest practice, account best scores and a top-ten leaderboard. D1 stores runs; the server recalculates scores from a deterministic replay rather than accepting a submitted score. This is a casual leaderboard, not a prize or tournament anti-cheat system.
- `/trees`: create one public Christmas tree per account, share `/trees/<id>`, and leave ornaments and public wishes on any tree. Each tree has 25 positions including one exclusive star; each account can place at most five ornaments per tree. Authors can remove their own ornaments; the tree owner can remove any ornament. Names and wishes are public; account email addresses are not returned by the tree or leaderboard APIs.
- `/account`: signed-in account links and logout. Email/password signup and login use D1, password hashing and signed httpOnly cookies. New passwords require 8–128 characters; existing accounts can still log in. Auth APIs have bounded inputs, origin checks and D1-backed rate limits. Resend sends a six-digit email verification code during signup only. Login never sends emails; incomplete signups return to the signup flow with their original email and password. Codes expire in ten minutes, are stored as keyed hashes, allow five guesses and are single-use. Resending waits sixty seconds and invalidates the previous code. Existing session cookies do not grant access for unverified addresses. Password recovery uses Resend reset links. SMS delivery is not connected.
- Partner logo marquee below the collaboration banner: the 13 user-approved partners are listed in `lib/partners.ts`, with all 13 local logo assets in `public/partners/`. The final four marks were supplied directly by Bantan TV. Asset sources are recorded in `docs/partner-logos.md`. Motion pauses on hover/focus and is disabled for reduced-motion preferences.

Apply the D1 migrations (including `0002_community.sql`, `0003_email_verification.sql`, and `0004_password_reset.sql`) locally with `npm run db:migrate:local`. Before deploying these changes, apply it to production with `npm run db:migrate:remote` and ensure the Worker has a strong `AUTH_SECRET` secret. No new Cloudflare services are required; community data uses the existing D1 binding. `.dev.vars` is ignored by Git and is only for local secrets.

Validation: `npm test` runs the deterministic game/scoring tests (Node 22.18+). With the local server running, `npm run test:integration` checks auth, score persistence, public tree data, ownership, quotas and concurrent star claims against **local D1 only**. It inserts clearly named, verified local QA fixtures for community tests; it does not send emails. Set `BANTAN_TEST_URL=http://127.0.0.1:8787` to exercise a local Wrangler preview instead; non-local hosts are rejected by the test script.

Figma tokens: background `#050505`, accent `#FF2000`, brand stripes orange/yellow/cyan, container `1440px`.

Pages: Home, Кино, Цуврал, Нэвтрүүлэг, Хөтөлбөр, Шууд, About, Advertise, Auth, Movie detail — all share Navbar, Footer, and the same dark UI system.


## Auth & bookings

- **Auth**: accounts in the D1 table `users`, httpOnly session cookie (`bantan_session`, HMAC-signed with `AUTH_SECRET`). APIs: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/session`. `AUTH_SECRET` is required in production — without it login/sign-up refuse to run.
- **Ad bookings**: `POST /api/bookings` saves to the D1 table `bookings` first, then forwards to `BOOKING_WEBHOOK_URL` (Apps Script / email worker) when set and records the result in `status`. TVC video is **not** uploaded — only the chosen file name is stored.
- Read the data in the Cloudflare dashboard (D1 → bantan-tv-db → Console), e.g. `SELECT * FROM bookings ORDER BY created_at DESC;`
- Canonical auth routes: `/login`, `/signup` (`/auth` redirects to `/login`).
- `/search` and `/watch/[id]` are live routes.

## Admin page (`/admin`)

- **Who can open it**: verified accounts whose email is in the Worker variable `ADMIN_EMAILS` (comma-separated; Worker → Settings → Variables and Secrets). Others are sent to `/login` or see "no access". Admins get an "Админ" link on `/account`. Locally, `ADMIN_DEV=1` in `.env.local` opens it without an account; it is ignored by any production build.
- **Тойм (overview)**: accounts (total, verified, new in 7/30 days, daily chart), page views and visitors per day, most-viewed pages, Tetris/tree activity and ad bookings. Days are Ulaanbaatar days.
- **Нүүр трейлер**: choose and order up to 12 home-hero slides; "Автомат руу буцаах" goes back to the automatic pick (movies with trailers, own R2 trailers first). Saved in the D1 table `site_settings`; the home page uses it on the next load. Titles later removed from R2 are skipped.
- **Хэрэглэгчид / Зар захиалга**: searchable account list (no passwords) and the latest bookings.
- **Page views**: `components/PageViewTracker.tsx` posts each page change to `/api/track`, which adds 1 to `page_views_daily` (day, path). A day cookie (`bantan_seen`) marks a browser as already counted, so `visitors` ≈ distinct browsers per day. No IP, account or device is stored; bots, `/admin` and `/api` are skipped.
- **Before deploying**: `npm run db:migrate:remote` (migration `0007_admin.sql`), then set `ADMIN_EMAILS`. Without the migration the home page falls back to the automatic hero and the overview shows "—" for traffic.
- Local `next dev` has no movies (the local R2 bucket is empty), so the trailer list there is empty; choose hero slides on the deployed site.

## Movie quiz (`/quiz`)

- **Daily challenge**: the same 10 questions for everyone each Ulaanbaatar day, one attempt per signed-in player, today's top 10 on the page. The set is built from the catalogue on the first request of the day and stored in D1 (`quiz_daily`), so later catalogue changes don't change it. Runs live in `quiz_runs` (migration `0008_quiz.sql`).
- **Cheat-resistant**: the browser gets questions without answers; `/api/quiz` starts each question's 15-second clock on the server, grades answers, refuses repeats/skips (409) and counts late answers (over 15 s + 1.5 s grace) as timed out. Reloading keeps the clock running.
- **Question bank** (`quiz_questions`, migration `0009_quiz_bank.sql`): general movie trivia (Hollywood, Korean, Asian, animation, Mongolian, classics, Oscars…) with a difficulty and an optional "Мэдсэн үү?" fact shown after answering. 60 starter questions (`lib/quiz-seed.ts`) are inserted once on first use. Admins add/edit/disable questions on **/admin → Сорил**, which also shows each question's right-answer rate and today's set.
- **Daily set**: 3 easy, 4 medium, 3 hard, least recently used first, choices shuffled. If the bank runs short it is topped up with Bantan catalogue questions (plot, poster, Mongolian title). Editing the bank changes tomorrow's quiz, not today's (stored in `quiz_daily`).
- **Practice**: random bank rounds (never today's daily questions), played in the browser, for guests too, nothing saved.
- **Scoring** (`lib/quiz.ts`): 100 per right answer, +10 per second left, +50 from the third right answer in a row. After each daily answer players see the fact and "X% answered right".
- `npm test` covers determinism, the easy→hard pick and rotation, admin input validation, every starter question, and scoring.

## Performance & media (v2)

- **Caching**: Sheet responses and the R2 media index are cached for 5 minutes (`EPG_REVALIDATE_SECONDS` in `lib/epg.ts` and `lib/r2.ts`). Movie pages render at request time because the R2 binding is only available in the Worker runtime.
- **Schedule time**: "Now on air" and the live highlight always use Ulaanbaatar time (UTC+8), also on servers running in UTC.
- **Images**: posters and hero backdrops use `next/image` (resized to WebP, lazy-loaded) via the Cloudflare Images binding; each resized copy is cached at the edge for a day (`custom-worker.ts`). Allowed hosts live in `next.config.mjs` and `lib/images.ts`; unknown hosts are shown unoptimized rather than failing. Widths are limited (`deviceSizes`/`imageSizes`) to keep within the 5,000 free transformations a month.
- **Trailers**: the hero waits for its image, then plays the trailer; it pauses when scrolled away or the tab is hidden, and is skipped for reduced-motion / data-saver users.
  - Sound is on, with no mute button (`lib/sound.ts`). Each trailer first tries to start with sound. Browsers that refuse sound before the visitor interacts with the page (most phones and Safari) play it muted, and the first tap, click or key press anywhere turns sound on.
  - R2 trailers (bucket `bantan-data`) are used first: a movie's own folder (`movies/<title>/`), then the web-size copy in `web/`, then the original upload in `bantan/`. Set `R2_PUBLIC_URL` to the bucket's custom domain (e.g. `https://media.bantan.tv`) so they are served from it instead of the rate-limited `*.r2.dev` address.
  - Movies can be added without Google Drive: a folder `movies/<Movie title>/` in the bucket with a poster, a wide image and a trailer (see [docs/MEDIA_FOLDER_GUIDE.md](docs/MEDIA_FOLDER_GUIDE.md#adding-a-movie-without-google-drive-cloudflare-r2)). Keep trailers web-size (720p, 10–30 MB) so the bucket stays within the free 10 GB.
  - Best quality: host your own `.mp4` files and set `MEDIA_BASE_URL` (see `.env.example`). The site looks for `<MEDIA_BASE_URL>/trailers/<movie-id>.mp4`, where `<movie-id>` is the slug in the `/movie/<id>` URL. Titles without a file fall back to the Drive/YouTube trailer.
  - Encode trailers as H.264 mp4, about 720p, under ~8 MB, with `-movflags +faststart` so they start instantly.

## Trailers: skipping the blank intro, swipe, auto-advance (v3)

- **Blank first seconds on Drive trailers**: the Drive `/preview` player cannot start at a chosen second, so the site now tries to stream the Drive file in a normal `<video>` and jumps past the intro (`DRIVE_SKIP_SECONDS` in `lib/trailer.ts`, default 3; override with `NEXT_PUBLIC_DRIVE_TRAILER_SKIP_SECONDS`, `0` disables). If Drive refuses to stream a file, it silently falls back to the old Drive player (which still shows the blank intro).
- **Permanent fix**: cut the intro off the files themselves. Re-encode (not `-c copy`) so the cut is exact:
  `ffmpeg -ss 3 -i in.mp4 -c:v libx264 -crf 22 -c:a aac -movflags +faststart out.mp4`
  Own-hosted files (`MEDIA_BASE_URL`) are never skipped, so trimmed files play from 0:00.
- **Hero**: stops as soon as you scroll down, moves to the next slide when a trailer ends (20 s timer for Drive-player/YouTube fallbacks, which cannot report their end), swipe left/right on phones.
- **Genres**: `lib/genres.ts` holds the genre list (Mongolian labels + English/Mongolian spellings the sheet may use). The site reads the sheet's category/genre column and maps it. For titles the sheet does not cover, add them in `lib/genre-overrides.ts`.

## Resend email verification

Local secrets belong in ignored `.dev.vars` (never in `.env*`, source code, or the browser):

```dotenv
RESEND_API_KEY=<your sending key>
EMAIL_FROM=Bantan TV <noreply@bantan.tv>
```

The sender must use a verified Resend domain. API-key display names are informational; the email sender comes from `EMAIL_FROM`. Restart the local server after changing `.dev.vars`. In production set `RESEND_API_KEY` as a Worker secret and `EMAIL_FROM` as a Worker variable/secret, retain the existing strong `AUTH_SECRET`, and apply `npm run db:migrate:remote` before deploying. Never deploy or migrate production as part of the local tests.

Signup returns HTTP 202 with a challenge, not a session. Verified login returns a session immediately without sending an email; unverified login returns HTTP 403 and directs the user to finish signup. The signup screen can resume an incomplete registration using its original password. `/api/auth/verify-email` consumes the code and issues the signed cookie. `/api/auth/resend-verification` rotates the code with a cooldown and send cap. If mail delivery fails, the UI reports the failure and permits a bounded retry; it does not report the account as verified. Email ownership verification happens once; later logins use email and password.

`npm run test:auth` runs a local Next.js server at port 3002 against local D1 and an in-memory Resend substitute; no email leaves the machine. Stop the regular Next.js development server first (both share `.next/dev`). The test covers delivery failure, session gating, expiry, cooldown, rotation, concurrent consumption, guess limits, signup-only verification, password reset, concurrent single-use reset links, old-password rejection, and revocation of all old sessions. The fake endpoint is restricted to development, loopback, and the literal test key. It cannot replace Resend in a production build. `npm test` also checks code hashing and deterministic Tetris scoring.

## Password recovery

The login screen links to `/forgot-password`. Requests to `/api/auth/forgot-password` return the same generic response for existing and unknown accounts, and send a Resend email only when an account exists. Rate limits and a sixty-second cooldown bound mail requests. Production links always use `https://www.bantan.tv`; local development links use localhost. Request headers cannot override the production destination.

Reset links expire after thirty minutes, are single-use, and carry a random 256-bit token in the URL fragment so the token does not appear in HTTP access logs or referrers. Only the token hash is stored in D1. `/reset-password` submits the token with the new password to `/api/auth/reset-password`. Successful reset atomically changes the password, increments the session version to revoke existing sessions, invalidates other recovery links and outstanding signup codes, and confirms email ownership. It does not auto-login; the user signs in with the new password. Failed mail delivery never creates a usable reset token.

Apply migration `0004_password_reset.sql` to the target D1 database before deploying. Local testing never migrates the production database or sends real email.

## Sharing Christmas trees

Each tree has a “Хуваалцах” dialog for Instagram Stories and Threads. Story PNGs (1080×1920) are rendered on the device with Canvas from current public ornament positions and the title. Wishes, author names and email addresses are excluded. Native file sharing is available on supporting devices, with PNG download and copy-link fallbacks. Instagram still requires the user to add the copied URL as a Link sticker; a website cannot inject Spotify-style native attribution links.

The Threads button uses the official `https://www.threads.com/intent/post` composer with text and a URL attachment. The page provides its tree-specific title, description and canonical URL plus shared pre-rendered Bantan Christmas artwork (1200×630). Threads controls final preview appearance and caching. The link artwork is general branded artwork, not a snapshot of the user's decorations. Existing `/trees/[id]/share-image` URLs redirect to it after validating that the tree exists.

No runtime PNG rasterization is required on Workers Free. The earlier private image Worker remains as an optional legacy renderer; normal site deployment and sharing no longer call or deploy it. No plan upgrade is required for this flow.

With the local app running on port 3002 and local D1 migrations applied, `npm run test:sharing` creates disposable local fixtures and checks static artwork dimensions, the old image URL, missing trees and crawler metadata. Verify browser-generated Story dimensions and native sharing separately on supported devices. No production fixtures or social posts are created.

### Bantan TV community tree

`/trees/bantan-tv` is the official shared tree, featured above personal trees on `/trees`. It has 196 places, a full-tree overview, and a zoomable board for choosing positions. Its built-in lights and small baubles are visual decoration, not fabricated visitor wishes. A shortcut finds a free place and opens the wish editor. Signed-in visitors can leave five decorations and remove their own; quotas and slot claims are enforced atomically in D1.

Migration `0005_community_tree.sql` adds a separate community ornament table. It does not change personal trees or create a synthetic user account. Apply migrations before deploying the site. Run `npm run test:community-tree` against local Next dev on port 3002 to check persistence, authorization, quotas, concurrent claims and personal-tree limits.

The Story share button starts link copying and native image sharing in the same tap, without awaiting the clipboard before opening the share sheet. Devices without file sharing download the PNG instead. If clipboard access fails, the dialog retains a copy button and selectable URL. Adding Instagram's actual Link sticker remains a manual step.

### Tetris rotation and landing rules

Rules v2 use fixed rotation pivots, SRS wall/floor kicks for both directions (up/X clockwise, Z/Ctrl counterclockwise), a 9-tick/540 ms landing delay, and at most 15 grounded movement/rotation resets. Soft drop cannot force an early lock; Space/hard drop deliberately locks immediately. The board has stronger cell/center-column guides, an optional ghost landing piece and a lock timer. Successful rotated T placements use a three-corner T-spin test with 400/800/1200/1600 points for zero/one/two/three cleared lines, multiplied by level; mini classification and back-to-back bonuses are not implemented.

Migration `0006_tetris_rules.sql` records the replay rules on each run. Existing runs and clients that omit `rulesVersion` use the preserved v1 engine. New clients explicitly request v2, and the server dispatches replays using the stored version, not a finish-request override. Completed scores remain unchanged. Tests cover floor/wall kicks, both rotations, lock timing/reset caps, a T-spin double, deterministic replay and both API versions.

### Subtle Christmas decoration

`HolidayDetails` adds a decorative SVG Santa hat to the existing header logo and a small pine beside the footer logo. The header has a static warm-light trim. `HolidaySnow` adds 22 tiny CSS snow particles (11 on phones), pauses in hidden tabs, respects reduced motion, and offers a local snow toggle. Snow is omitted on games, movie viewing and admin routes. These components do not replace brand assets, change the content layout or add animation libraries. Remove the seasonal component imports and associated CSS to retire the theme.
