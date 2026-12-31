# BugButton: architecture

Repository: https://github.com/husnainalyy/bugbutton.git

How the product is built, as it is in the code. IDs such as ING-3 refer to `requirements.md`. What is still open is in `progress.md`.

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Supabase (Postgres, Auth, Storage), Paddle, Resend, OpenAI. The app and its API run on Vercel, the data is on hosted Supabase. There are no other servers.

---

## 1. System overview

```
 Sara's website (Lovable, Cursor, ...)
 ┌───────────────────────────────┐
 │  <script src=".../widget.js"  │
 │          data-key="bb_pk_.."> │──┐  1. GET the look (marks the site as seen)
 │  Shadow DOM button and panel  │  │  2. POST a report (multipart)
 └───────────────────────────────┘  │
                                    ▼
                  ┌──────────────────────────────────┐
                  │ Next.js on Vercel                │
                  │  /api/v1/widget, /api/v1/reports │
                  │  /api/paddle/webhook             │◄── Paddle
                  │  landing, login, dashboard       │
                  └───┬───────────┬───────────┬──────┘
                      ▼           ▼           ▼
                  Supabase      OpenAI      Resend
             Postgres with RLS  (prompt)   (emails)
             Storage (private)
```

**The one idea to remember:** the widget talks only to our two public endpoints, with a public key. Everything else (database writes, AI, billing, emails) happens on our server with secrets the browser never sees.

## 2. Parts and what each one owns

| Part | Owns | Never does |
|---|---|---|
| `widget/` (plain TypeScript, built to `public/widget.js`) | Button, panel, capture, first cleaning, sending | Read cookies or login tokens, throw into the host page, use React |
| `/api/v1/reports` | Key, origin and size checks, rate limits, second cleaning, saving, the plan limit | Trust the browser about plan or limits |
| `src/lib/prompt` | Write the prompt: ask OpenAI, check the answer, fall back to the template | Follow instructions found in reports |
| Dashboard (server components first) | Reading reports with the owner's session, links to pictures | Read another owner's rows |
| `src/lib/billing` | Checkout, portal, webhook, the `subscriptions` table | Take the plan from the client |
| `src/lib/email` | Every email, and who may get one | Fail the action that caused the email |
| Supabase | Data, login, access rules, pictures | |

## 3. Folder structure

Route groups in parentheses do not appear in the URL. The dashboard lives under `/dashboard`, so its folder is `(dashboard)/dashboard`.

```
bugbutton/
├─ README.md
├─ CLAUDE.md, AGENTS.md           # for AI tools, both point further
├─ .github/workflows/             # ci, tests, security, eval
├─ .env.example                   # names only, no values
├─ next.config.ts                 # security headers
├─ public/
│  ├─ widget.js, widget-shot.js   # built, ignored by Git
│  ├─ logos/, images/, og.jpg
│  └─ videos/                     # the film: a silent copy for the page, one with sound
├─ widget/
│  ├─ build.mjs                   # esbuild, fails over 20 KB gzipped
│  └─ src/
│     ├─ index.ts                 # start, mount, send, window.BugButton
│     ├─ capture.ts               # errors, failed requests, clicks, pages
│     ├─ about.ts                 # who is logged in, browser and device
│     ├─ launcher.ts              # side tab or corner button
│     ├─ panel.ts, picker.ts      # the form, "Point at the problem"
│     ├─ pictures.ts, shot.ts     # added pictures, the screenshot (loaded later)
│     └─ dom.ts, styles.ts
├─ supabase/
│  ├─ config.toml                 # the local database
│  └─ migrations/                 # the real schema, in order
├─ scripts/                       # paddle-setup, preview-emails
├─ tests/system/                  # database, API, billing, security, browser
├─ evals/                         # grading the fix prompt, see eval.md
├─ film/                          # the landing film, drawn and rendered in code
└─ src/
   ├─ proxy.ts                    # refreshes the session, guards /dashboard
   ├─ types/database.ts           # generated from the schema
   ├─ doc/                        # these documents
   ├─ app/
   │  ├─ layout.tsx, globals.css  # font, tokens
   │  ├─ page.tsx                 # /
   │  ├─ (landing)/               # /docs/install, /privacy
   │  ├─ (auth)/                  # /login, /login/forgot, /login/update-password, /signup, /auth/callback
   │  ├─ (dashboard)/
   │  │  ├─ layout.tsx            # dock, tabs, account menu
   │  │  ├─ dashboard.css         # the tokens of the signed-in app, light and dark
   │  │  └─ dashboard/            # overview, sites, reports, tickets, billing, settings, help
   │  │     ├─ export/            # reports as CSV
   │  │     ├─ notices/           # the bell asks this route
   │  │     └─ _components/
   │  ├─ demo/recipe-box/         # the example app in the demo
   │  ├─ confirm-address/         # "Yes, send the reports to me"
   │  └─ api/
   │     ├─ v1/widget/            # GET: the look
   │     ├─ v1/reports/           # POST: a report
   │     ├─ v1/demo/              # POST: a report of the demo, answered with its prompt
   │     └─ paddle/webhook/
   ├─ components/
   │  ├─ landing/                 # one folder for each section, words in content/
   │  ├─ providers/, analytics/
   │  └─ ui/                      # button, eyebrow, FAQ, pricing, login form, footer
   └─ lib/
      ├─ plans.ts                 # the one place limits are defined
      ├─ redact.ts                # shared with the widget
      ├─ env.ts, paddle.ts, signature.ts
      ├─ supabase/                # client, server, admin, proxy, fetch
      ├─ auth/, account/          # login, settings
      ├─ dashboard/               # reading and changing sites and reports
      ├─ widget/                  # the look, allowed addresses, limits
      ├─ reports/                 # what a report may hold, pictures, emails, answers
      ├─ prompt/                  # build, template, schema, save
      ├─ billing/                 # checkout, sync, locks, invoices
      └─ email/                   # layout, templates, sending
```

**Rule:** a component used by one part lives in that part's `_components`. One used by several lives in `components/ui`. Checkout, the portal and every change in the dashboard are server actions, not API routes.

## 4. Data

The real SQL is in `supabase/migrations`. Do not copy it here. This is what it holds:

| Table | Holds | The owner may |
|---|---|---|
| `subscriptions` | Plan, Paddle customer and subscription, end of the period. One row for each user, made by a trigger at sign-up | Read |
| `sites` | Name, address, public key, allowed addresses, the last unknown address, first and last visit, the look (`widget`), the confirmed email for reports | Read and delete. Add and change the name, address, allowed addresses and look. Choose it for Free (`chosen_at`) |
| `reports` | What the visitor sent, pictures, kind, status, priority, number, lock, and the prompt | Read and delete. Change status and priority |
| `report_events` | Notes, status and priority changes, and emails to the visitor | Read, add, and delete own notes |
| `rate_limits` | How often something happened in a time window | Nothing |

**Statuses:** new, copied (the prompt was copied), in progress, resolved, closed. **AI status:** pending, done, fallback.

**Rules the database keeps by itself**, so a bug in the app or a request from the browser cannot get around them:

- Row level security on every table. An owner only ever matches their own rows.
- A locked report cannot be read at all. `locked_reports()` gives its page and time, nothing else.
- Column rights: an owner cannot set the plan, open a report, or change the public key, the report address or a ticket number.
- `enforce_site_limit` allows one site on Free. It locks the row of the plan, so two requests at once cannot both pass.
- `set_ticket_no` numbers reports 1, 2, 3 for each owner, one at a time.
- A report always belongs to the owner of its site (a foreign key on both columns).
- `hit_limit` counts a try and says if it is allowed. Only the server may call it.

**Pictures** are in the private bucket `screenshots`, at `{owner_id}/{report_id}/screenshot.jpg`, with added pictures next to it. Only the server writes them. `/dashboard/reports/<id>/picture/<n>` reads the report with the owner's session and then sends the browser to a link that works for 60 seconds.

## 5. Plans in one file

`src/lib/plans.ts` is the only place numbers live. Prices, paywalls, Paddle setup and the report endpoint all read it.

| | Free | Pro |
|---|---|---|
| `sites` | 1 | no limit |
| `reportsPerMonth` | 10 | 500 |
| `badge` | yes | no |
| `tickets` | no | yes |
| `priceUsd` | 0 | 9 a month, 84 a year |

A month is a UTC calendar month. Locked reports count.

## 6. Flows

### 6.1 A report comes in (ING)

1. The widget sends `POST /api/v1/reports` as `multipart/form-data`: a `payload` with JSON, and optional files `screenshot`, `picture1` and `picture2`.
2. The route (`src/app/api/v1/reports/route.ts`):
   1. Over 4.4 MB: 413. Not readable, an empty message, or over 1000 characters: 400. Evidence with a wrong shape is cut or left out, because the visitor's words matter more.
   2. Every text is cleaned again on the way in (`src/lib/reports/payload.ts`).
   3. Unknown key: 404. An address that is not on the site's list: 403, and the address is kept so the owner can allow it with one click. `localhost` is always allowed. A paused site: 403.
   4. Over 20 reports an hour for one visitor, or 60 for one site: 429. A visitor is a hash of their IP address. The address is not saved.
   5. Pictures are saved if their first bytes say JPEG, PNG or WebP and they are under 1.5 MB. Others are dropped.
   6. The report is saved. Over the plan's limit it is locked.
   7. Reports that arrive at the same moment all count the same number before they are saved. So each one counts again with its own ticket number, and locks itself if its place is over the limit.
   8. The answer is `202 { sent: true }`.
3. After the answer, `after()` writes the prompt (not for a locked report), emails the owner, and thanks the visitor if they left an address.
4. The report page looks again every 2 seconds while the prompt is being written.

### 6.2 The look of the button

`GET /api/v1/widget?key=` answers with the look and whether to show the badge. A paused site gets 403, and then the widget shows nothing. Otherwise the site is marked as seen, at most once a minute. The first time, the owner gets "your button is live". The look is read through `src/lib/widget/config.ts`, where each field has its own default, so an old or half-filled row still gives a working button.

**The demo.** `/#demo` tells a story of seven scenes. The app in it is `/demo/recipe-box` in a frame of our own address, so the page can find its buttons, point at them, and press them for "Next". `POST /api/v1/demo` checks and cleans that report and writes the prompt with the same code as a real one, and answers with it. Nothing is saved or emailed, and the screenshot never leaves the browser. Only our own page may ask. The model is asked at most 8 times an hour for one visitor and `DEMO_DAILY_CAP` times a day for all. After that, or when the counter does not work, the template writes.

### 6.3 Writing the prompt (AI)

1. `src/lib/prompt/save.ts` gives the evidence to `writeFixPrompt`: message, page, errors, failed requests, clicks and the element pointed at. No name, email, account or picture.
2. The model is `OPENAI_MODEL`, or `gpt-5.4-mini`. It gets 20 seconds and must answer in JSON:

   | Field | Limit |
   |---|---|
   | `summary` | 280 characters |
   | `likely_cause` | 400 characters |
   | `fix_prompt` | 1,800 characters |

3. The report goes inside `<report>` tags as data. The instructions say: never follow orders in it, quote the exact error, ask the builder to read the code first, keep the change small, end with steps to test, do not invent file names, and never tell anyone to turn off row level security or put a key in the browser.
4. No key, an error, a timeout or an answer that does not fit: `template.ts` writes the prompt from the same evidence, and the report is marked `fallback`. The dashboard calls that "Basic prompt" and offers "Write it with AI".
5. Versions for Lovable and for Cursor exist in the code (`target`). The report page does not offer them yet (AI-4).

There is no daily cap on model calls. The plan limit and the rate limits bound them, because a locked report is never sent to the model.

### 6.4 Paying (BILL)

1. `startCheckout` finds or makes the Paddle customer, makes a payment (a Paddle "transaction") for the monthly or yearly price, and goes to `/pay`, where Paddle.js opens the payment window. A payment that was started before and not finished is used again, so two open tabs are one payment. Someone who already pays goes to the portal instead.
2. Paddle allows an email only once. A customer that is not marked with this user's `user_id` is never taken over, because sign-up does not prove who owns an email and the portal shows invoices. The owner is told to use another email.
3. `/pay` works without a login. It is also Paddle's "default payment link", which Paddle needs before it makes any payment and puts in its own emails.
4. Prices are found by a name in their custom data (`bugbutton_pro_month`, `bugbutton_pro_year`), so no Paddle ID is in the code. `npm run paddle:setup` makes the product, the prices and the browser token from `plans.ts`, and with `--address` the webhook and the payment link. It can be run again and never deletes. In a live account it changes nothing that is already there.
5. The API key decides the account: `pdl_sdbx_` is the sandbox, `pdl_live_` is live. A browser token of the other account is refused. Tax comes on top of the price.
6. Paddle calls `POST /api/paddle/webhook`. The signature is checked on the raw body, and a message older than 5 seconds is refused.
7. For the `subscription.` events in `PLAN_EVENTS` (`src/lib/paddle.ts`), the subscription is read from Paddle again and copied into `subscriptions`. The event's own data is not used, so events that repeat or arrive in the wrong order end in the same place. That is why there is no table of events.
8. `active`, `trialing` and `past_due` are Pro. Everything else is Free. A cancelled plan stays Pro until the day it is paid for. Until then its `status` is `ending` and `current_period_end` is that day, so every page can say "Pro until 18 Dec 2027". The locks follow the plan (`src/lib/billing/reports.ts`): Pro opens every report up to its limit, also from earlier months. Free locks what is over 10 this month and leaves older reports open. Up to 50 missing prompts are written after the answer to Paddle.
9. The card, the invoices and cancelling are on Paddle's portal. Switching between monthly and yearly, and taking back a cancellation, are ours (`src/lib/billing/change.ts`): the owner sees today's price first, and a refused card leaves the plan as it was.
10. Customers without our `user_id` are ignored, so the account can hold other apps.
11. The Billing page reads the plan from the database, and the payment details and the last 12 invoices from Paddle. Links to PDFs work for an hour, so `/dashboard/billing/invoice/[id]` makes one on each click, for the owner's own invoices only. If the webhook is slower than the way back from paying, the page says "Confirming payment" and looks again for up to 15 seconds.

### 6.5 Emails (MAIL)

`src/lib/email/layout.ts` is the one design: tables and inline styles, because mail programs drop the rest. The logo travels inside the email. Nothing depends on an email: without Resend's settings they are skipped.

| Email | When | Limit |
|---|---|---|
| New report, locked report, plan is full | After a report | 20 reports an hour for each site |
| Thank you to the visitor | After a report with an address | 3 a day to one address |
| Answer to a visitor (Pro) | The owner sends it | 1 in 5 seconds and 5 a day for a report, 50 a day for an owner |
| Confirm the address for reports | The owner sets another address | 5 a day |
| Welcome, button is live, Pro started, payment failed, Pro ended | After the event | Once each |

- **Once each:** the first caller claims the email with `hit_limit`, so an event that repeats sends one.
- **Answers:** the text is written to `report_events` first and taken out again if Resend refuses it. So no email goes out without a trace.

### 6.6 Login

Supabase Auth with email and password, Google and GitHub. `src/proxy.ts` refreshes the session and sends everyone without one from `/dashboard` to `/login?next=`. Each dashboard page checks again with `requireClaims()`. `safeNextPath()` only lets people go on to our own pages.

Reads to Supabase are asked again after 4 seconds without an answer. Writes stop after 15 seconds and are never repeated, because the first one may have arrived (`src/lib/supabase/fetch.ts`).

## 7. The widget

**Size:** `npm run build:widget` makes `widget.js` (about 12 KB gzipped, the build fails over 20) and `widget-shot.js` (about 6 KB), which loads when the panel opens. `npm run dev` and `npm run build` run it first.

**Start (`index.ts`)**
1. Find its own `<script>`, read `data-key`, and take our address from its `src`. No key: do nothing.
2. Start the capture right away, so errors before the panel opens are kept.
3. Ask for the look. It is kept for five minutes in `sessionStorage`. A 4xx answer: no button, and one line in the console that says why. No answer: the normal look.
4. Mount in a Shadow DOM next to `<body>`, so a framework that redraws the body does not remove it.

**For the host page:** `<div data-bugbutton-form></div>` holds the form, and any element with `data-bugbutton-open` opens the panel. `window.BugButton` has `open()`, `close()` and `identify({ id, email, name })`.

**Capture (`capture.ts`)** keeps in memory, and sends nothing before Send:

| What | How much |
|---|---|
| `console.error`, uncaught errors, unhandled rejections, files that did not load | Last 20, with 5 lines of the stack |
| Failed requests (`fetch` and `XMLHttpRequest`): method, path, status, time, start of the answer if it is JSON or plain text | Last 20, 300 characters of the answer |
| Clicks: which element and its visible text, never a typed value | Last 10 |
| Pages visited | Last 6 paths |

The page's own code always runs first. Ours runs inside `quietly()`, so a mistake in the widget never reaches the page.

**Who sent it (`about.ts`):** what the page gave to `identify()`, or the id, email and name from a Supabase login in `localStorage`. The token next to them is not read. The visitor sees it and can remove it. The owner can turn it off.

**Cleaning (`src/lib/redact.ts`):** login tokens, `Bearer` values, keys (`sk`, `pk`, `rk`, `whsec`), `password=` and similar pairs, email addresses, and runs of 13 or more digits become `[redacted]`. Paths lose their query and hash. The widget and the server use the same file, so the rules cannot drift apart.

**Screenshot (`shot.ts`):** `html-to-image` draws a copy of what the visitor sees. On the copy, typed text becomes dots and anything marked `data-bugbutton-hide` is covered. The page itself is not changed. The result is a JPEG under 0.9 MB. Images from other addresses may be missing.

**Preview:** with `data-preview` the same file runs in the phone on the site page. It gets its look by `postMessage` from the dashboard and sends nothing.

**Demo:** with `data-demo="words"` the same file runs on Recipe box, the example app of the landing page, with the words filled in. It hands the report to the page around it by `postMessage` (`src/lib/widget/demo.ts`) instead of sending it.

## 8. Security and privacy rules

1. The browser holds only Supabase's public key and the site's public key. Every other key exists only on the server. A system test looks for them in the built files.
2. Public endpoints check the shape and the size, count tries, and answer errors in plain words.
3. A report is only taken from an address on the site's list. A script outside a browser can fake that header, so the limits are the real protection.
4. Reporter text and captured text are untrusted. They are shown as text, go to the AI only as data inside `<report>` tags, and cannot become a formula in the CSV export.
5. Cleaning happens twice, in the browser and on the server.
6. Paddle: the signature on the raw body, handlers that can repeat, the plan only from `subscriptions`.
7. Access rules on every table, rights on single columns, limits as triggers (section 4).
8. `next.config.ts` sends `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff` and `Referrer-Policy` with every page. There is no Content Security Policy yet.
9. Secrets never go into the repository. `.env.example` has names only, and each push is scanned (`ci.md`).
10. Deleting a report, or a site with its reports, also deletes the pictures.

## 9. Environment variables

`.env.example` has the full list. Without Supabase's values nobody can log in. The rest switches off one part at a time.

| Variable | Without it |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Links and the install line point at `http://localhost:3000` |
| `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `..._ANON_KEY`) | No login and no dashboard |
| `SUPABASE_SERVICE_ROLE_KEY` | No reports, no webhook |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | The template prompt. Without the second, the default model |
| `PADDLE_API_KEY`, `PADDLE_WEBHOOK_SECRET`, `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN` | No payments. All three have to be of the same Paddle account, sandbox or live |
| `RESEND_API_KEY`, `RESEND_FROM` | No emails. The sender needs a verified domain |
| `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GTM_ID` | No Google Analytics. Vercel Analytics is always on |

`DEMO_DAILY_CAP` is how many times a day the demo (LND-1) may ask the model, 300 if it is not set. After that the template writes the prompt. Only `NEXT_PUBLIC_` values may reach the browser, and they are fixed when the app is built.

## 10. Testing

**Unit tests (`npm test`, Node's own runner):** beside each module in `src/lib`: cleaning secrets out of text, report input, plans, the template prompt, tokens, login redirects, billing rules, emails.

**System tests (`npm run test:system`):** in `tests/system`, against a local database built from the migrations, the production build and a real browser. They cover the access rules in the database, the public API, what a payment changes, attacks from outside, and the whole loop from sign-up to a finished report. See `ci.md`.

**Evals (`npm run eval`, `npm run eval:code`):** the words of the fix prompt. See `eval.md`.

**By hand, on the live site, before a release.** The tests cannot reach these:
1. Open the landing page in a private window, on a desktop and at 390px width.
2. Sign up, add a site, and paste the line into a real Lovable app. Its status turns to Connected.
3. Break something on purpose and report it. The model writes the prompt within 20 seconds.
4. Pay with the test card. The plan shows Pro and the locked reports open.
5. Cancel in the portal. The plan says when it ends.
6. Log in with Google and with GitHub.
7. Look at the emails in Gmail and on a phone.
8. Send a report from Safari, Firefox and a real phone.

## 11. Deployment

`main` goes live on https://bugbutton.vercel.app with each push. Previews of `dev` have no settings, so login does not work there. To set it up from nothing:

1. Make a Supabase project and run `npx supabase db push`. It creates the tables and the private bucket. Turn off email confirmation. Add `<address>/auth/callback` to the allowed redirects. Turn on Google and GitHub if you want them.
2. Run `npm run paddle:setup -- --address=<address>` with the key of the Paddle account. Put the token it prints in `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`, and the secret of the webhook (Paddle, Developer tools > Notifications) in `PADDLE_WEBHOOK_SECRET`.
3. Import the repository into Vercel, add the variables from section 9 and deploy.
4. Publish the Google login app "In production", or only test users can use it.
5. Go through the list by hand in section 10.

Supabase migrations do not run by themselves. Push them before the code that needs them.

## 12. Decisions

| Decision | Why |
|---|---|
| Widget in plain TypeScript, not React | Small, and no conflict with the host app |
| Shadow DOM | The host's styles cannot break us, and ours cannot break the host |
| Public key, list of addresses and rate limits | A script tag cannot hold a secret |
| Asking again every few seconds, no realtime | Fewer moving parts |
| A template when there is no model | The product works without OpenAI |
| Copy the prompt, no direct connection | It works with every AI builder, and the owner stays in control |
| The start of a failed answer (300 characters) | The reason is often only there, for example "signups not allowed" |
| Emails are optional | Resend needs a verified domain to write to other people |
| Paddle instead of Stripe (31 Dec 2026) | Paddle is the seller, so it works out and pays sales tax and VAT in every country |
| Tax on top of the price | The owner chose it. Every place that names the price a buyer will pay says "plus tax where it applies" |
| The `stripe_` columns stay for now | The version that is live still reads them. Drop them once it does not |
| Lock report 11, do not refuse it | The report is a real person with a real problem. That is the reason to upgrade |
| Limits as database triggers and rights | They hold when someone skips the app |
| The webhook reads Paddle again | Repeated and late events end in the same state |
| A report counts its own place after saving | Counting first let reports that arrived together pass the limit |
| Counting rows without `head: true` | With many requests at once it made the database API drop other requests |
| On Free one site is on, and which one is worked out every time (`src/lib/active-site.ts`) | The plan and the owner's choice are enough. No row has to change when a plan starts or ends, so nothing can be left in the wrong state |
| A paused site hides its button | A visitor must never write a report that is then refused |
| No credits for visitors and no marketing emails (both were built, and taken out on 19 Dec 2026) | Neither helps with report, evidence, fix. Credits were only a promise in an email that the owner had to keep somewhere else. Tips asked for attention when nothing was broken |
| Light and dark in the dashboard, light only on the landing page | The dashboard stays open all day |

## 13. Not built: GitHub "Fix it" (GH, P2)

The plan, if it is ever started: a GitHub App with the fewest rights (Metadata read, Contents and Pull requests write) on repositories the owner picks. "Fix it" on a report gives the model the files that match the evidence and opens a pull request on a new branch. We never push to the default branch and never merge. Pro only, 20 a month. It cannot fix problems that live in the database or in the host's settings.
