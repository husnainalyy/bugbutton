# BugButton: product requirements (PRD)

Repository: https://github.com/husnainalyy/bugbutton.git

Version 1. Written Fri 18 Dec 2026. Working name: "BugButton" (check that the name and a domain are free; this does not block the build).

Build window: started Thu 17 Dec 18:44, due Sun 20 Dec 18:44 (Asia/Karachi). Aim to submit by Sun 14:00.

---

## 1. One-line summary

BugButton adds a "Report a bug" button to a website with one line of code. When a visitor reports a problem, the site owner gets a screenshot, the errors from the page, and a ready-to-paste prompt for their AI builder (Lovable, Cursor, Bolt, v0) to fix it.

## 2. Why this exists

**The problem.** More people now ship real apps built by AI tools, and many of them cannot read the code. A visitor says "sign up doesn't work". The owner cannot see the error, cannot reproduce it, and does not know what to tell the AI tool. Most visitors never report at all, because there is no easy way to.

**Why now.** AI builders make apps fast, so there are far more owners who are not developers. Bug-report widgets already exist (Marker.io, Miniback and others). They are aimed at teams and developers. We aim at the solo builder who does not read code.

**What we bet on (hypotheses, not facts):**
- A fix prompt written for a non-developer is more useful to this owner than a ticket in a bug tracker.
- A first minute with no sign-up (a live demo) beats a feature list.
- $9 a month is easy to accept next to tools that start near $39.

**We do not claim to be first.** Competitors exist. We win on a faster first minute, plain language, and price.

## 3. Who it is for

| Person | Who they are | What they want |
|---|---|---|
| **Sara** (our customer) | Solo builder. Made a recipe app in Lovable. Not a developer. | To know when something breaks, and what to tell her AI tool. |
| **Ali** (reporter) | Visitor of Sara's app. Never signs up with us. | To say "it's broken" in 10 seconds and get on with his day. |
| **Reviewer** (8x) | Opens our link once, has little time. | To see the idea, feel the product, and see where and why someone pays. |

Design for the reviewer's first minute. If the live demo on the landing page works with no sign-up and no instructions, most of the brief is met.

## 4. Goals for the 72 hours

The brief judges, in order: a clear and polished user experience, a clear path to money, then code quality, product judgement and how much gets done.

| Brief says | How we meet it |
|---|---|
| Value within the first minute, no instructions | Live demo on `/`: click the broken button, report it, see the fix prompt. No account. |
| Fewer features, done well | One loop: report, evidence, prompt. Everything else is cut (section 5). |
| Path to money built into the product | Free plan stops at 10 reports a month. Paywall sits on report 11, on the second site, and on the badge. |
| Working checkout (test mode is fine) | Stripe Checkout + webhook + customer portal, test mode. |
| Code quality | Typed, validated inputs, RLS on every table, tests for redaction and plan limits. |
| Product judgement | Written cut list, privacy rules, honest competitor section. |

## 5. Non-goals (do not build)

Paying visitors, or moving credits for an owner (MAIL-5 only writes about them). Video or session replay, team seats, roles, Slack/Jira/Linear integrations, a mobile SDK, a public API, an admin panel, other languages, analytics dashboards, white label, on-premise.

**Cut order if we fall behind** (drop first to last): GitHub "Fix it" PRs, element picker, Google sign-in, email alerts, prompt variants, delete report, `/privacy` polish. Never cut: demo, widget, ingest, report detail, prompt, limits, Stripe checkout.

---

## 6. User journeys

### A. Visitor tries the demo (no account)
1. Visitor opens `/`. Next to the headline is a small "Recipe box" app. A line under it says the app is broken.
2. They click "Save recipe". Nothing visible happens. The page throws a real error underneath.
3. They click "Report a bug", type "Save does nothing", press Send.
4. Within 15 seconds a panel shows: a plain summary, the likely cause, and a fix prompt with a Copy button.
5. Below it: "Get this for your own app" with a Start free button.

### B. Sara signs up
1. Sara clicks Start free, enters email and password. No email confirmation step in v1.
2. She lands on `/dashboard`. Empty state says "Add your first site" and shows one field group (name, URL).

### C. Sara adds a site and installs
1. She enters "Recipe box" and `https://recipebox.lovable.app`.
2. We show the install line with a Copy button, and a second block: the exact sentence to paste into Lovable ("Add this script tag to index.html just before the closing body tag").
3. Status reads "Waiting for the first visit".

### D. The site connects
1. Sara's published site loads. The widget sends one ping per browser session.
2. The dashboard status changes to "Connected" with the time of the last visit.

### E. Ali reports a bug
1. On Sara's site, sign-up fails. Ali clicks the "Report a bug" button in the corner.
2. He types "Can't sign up". Screenshot is on by default. He presses Send.
3. He sees "Thanks. The owner has it." He is never asked to sign in.

### F. Sara reads the report
1. The report appears in her list with the page, the time and Ali's words.
2. She opens it: screenshot, a plain-English summary, the errors, the failed request (for example a sign-up call that returned 422), the last clicks.
3. She clicks "Copy fix prompt", pastes it into Lovable, and later clicks "Mark resolved".

### G. Sara hits the free limit
1. Report 11 arrives. It is saved, but locked. In the list it shows a placeholder and the page and time only.
2. She opens it and sees: "10 of 10 free reports used this month. Upgrade to read this one."
3. She clicks Upgrade, pays on Stripe Checkout (test card), returns to the dashboard.
4. Her plan reads Pro. This month's locked reports unlock and get their prompts.

### H. Stretch: Sara connects GitHub (Pro)
1. She installs our GitHub App on one repository and links it to a site.
2. On a report she clicks "Fix it". We open a pull request on a new branch with the change and an explanation.
3. She reads it and merges it herself. Lovable syncs the default branch, so the change reaches her app.

---

## 7. Functional requirements

Priority: **P0** must ship. **P1** should ship. **P2** stretch.

### Landing (LND)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| LND-1 | `/` has a live demo: broken demo app, real widget, result panel (journey A). | P0 | A new visitor reaches a visible fix prompt in under 60 seconds, no sign-up, no help. Works at 390px width. |
| LND-2 | Pricing block shows Free and Pro with exact limits and a Start button. | P0 | Numbers match section 8 and `lib/plans.ts`. |
| LND-3 | A sample report is shown at real size, labelled "Example". | P0 | It is the same component as the dashboard report detail. |
| LND-4 | `/docs/install` explains install for Lovable and for Cursor/Bolt/other, with copyable text. | P1 | Each path has a snippet and the sentence to paste into the AI tool. |
| LND-5 | `/privacy` says what the widget collects and what it never collects. | P1 | Matches section 10 and `architecture.md`. |

### Auth (AUTH)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| AUTH-1 | Sign up and log in with email and password (Supabase Auth). Email confirmation is off in v1 so reviewers get in. | P0 | New account reaches `/dashboard` in under 30 seconds. |
| AUTH-2 | Dashboard routes need a session. Logged-out users go to `/login`. Logged-in users on `/login` go to `/dashboard`. | P0 | Checked for every `(dashboard)` route. |
| AUTH-3 | Log out. | P0 | Session cleared, redirect to `/`. |
| AUTH-4 | Google sign-in. Publish the Google OAuth app "In production" with basic scopes only, so reviewers are not blocked by a test-user list. | P1 | A fresh Google account can sign in. |
| AUTH-5 | Password reset by email. | P2 | Link arrives and works. |
| AUTH-6 | GitHub sign-in (added 18 Dec). Sign-in only, separate from the GitHub "Fix it" App. | P1 | A fresh GitHub account can sign in. |

### Sites (SITE)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| SITE-1 | Add a site (name, URL). Generates a public key `bb_pk_...` and the install snippet. | P0 | Snippet has the right key and app URL; Copy works. |
| SITE-2 | Install status: "Waiting for the first visit" then "Connected" with last-seen time. | P0 | Changes within 10 seconds of the first ping. |
| SITE-3 | List and delete sites. Deleting removes reports and screenshots. | P0 | Nothing left in the table or the bucket. |
| SITE-4 | Free plan allows 1 site. A second one shows the paywall. | P0 | Enforced by a database trigger, not only by the UI. |
| SITE-5 | Allowed addresses. When the button is opened on an unknown address, show it on the site page with one button to allow it. | P1 | One click adds the address. It can be removed again. |
| SITE-6 | The owner changes the button (added 18 Dec 2026): side tab, corner button or inside the page, side, height, color, light or dark, words, and which parts are collected. A phone shows the real widget. | P1 | Saved looks show on the site within five minutes. |
| SITE-7 | The owner chooses where reports of a site are emailed (added 18 Dec 2026). Any address but the login email has to be confirmed by its reader. | P1 | Nothing is sent to an address that did not press Yes. |

### Widget (WGT)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| WGT-1 | One script tag, nothing to build on the owner's side. Under 20 KB gzipped (screenshot code loads only on demand). | P0 | Size checked in the build output. |
| WGT-2 | A way to report that does not get in the way (changed 18 Dec 2026). By default a tab almost hidden in the side: it slides out when pointed at, opens when pulled, clicked or with Enter, and can be dragged up or down. Or a corner button, or a form in the page. All in a Shadow DOM. | P0 | Looks the same on a Lovable app and on a plain HTML page. Works with the keyboard. |
| WGT-3 | Panel: what kind, message (required, up to 1000 characters), screenshot taken by itself with a button to take it out, up to 2 added pictures, "What is sent with this", Send, success and error states. | P0 | Error state offers retry and keeps the typed text. |
| WGT-4 | Silent capture: console errors, uncaught errors, unhandled promise rejections, failed requests, last 10 clicks, page path, viewport, browser. | P0 | A forced error in a test page appears in the report. |
| WGT-5 | Privacy rules in section 10 (masking, redaction, no cookies/storage). | P0 | Test page with a filled password field: the value is in neither the screenshot nor the payload. |
| WGT-6 | Never break the host page. All widget code is wrapped so it cannot throw into the page, and it loads with `defer`. | P0 | Host page works with the widget blocked or failing. |
| WGT-7 | "Point at the problem": pick an element, shown with an outline, saved as selector and visible text, and framed in the screenshot. | P1 | Works on a Lovable (Vite + React) app. |
| WGT-8 | Free plan shows "Powered by BugButton" in the panel footer, linking to `/?ref=<site key>`. | P1 | Hidden on Pro. |
| WGT-9 | Who sent it (added 18 Dec 2026): the id, name and email from a Supabase login in the page, or from `BugButton.identify()`. Shown before sending, with Remove. Others can type a name and email. | P1 | The login token is never read. |

### Ingest (ING)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| ING-1 | `POST /api/v1/reports` checks key, origin, size and shape, saves the report, answers `202` fast. | P0 | Bad input gets a clear 4xx, never a 500. |
| ING-2 | Rate limits per IP+key and per key. Size caps. Plain 429 message. | P0 | Verified with a loop of requests. |
| ING-3 | Over the plan limit: save as locked, skip the AI call. | P0 | Report 11 is stored, locked, and costs us nothing. |
| ING-4 | Server-side redaction pass on every text field before saving. | P0 | Unit test with sample tokens, emails, JWTs. |
| ING-5 | The widget asks for its look with `GET /api/v1/widget`. That also updates `last_seen_at`, at most once a minute. | P0 | Powers SITE-2. |
| ING-6 | Demo key runs the pipeline without saving anything and returns the result in the response. | P0 | Powers LND-1. Daily cap with a fallback prompt. |

### Reports (RPT)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| RPT-1 | Dashboard list of recent reports, filter by site and status. | P0 | Newest first. |
| RPT-2 | Report detail: screenshot, reporter's words, summary, likely cause, errors, failed requests, clicks, page, browser, time. "Copy fix prompt" (sets status to copied) and "Mark resolved". | P0 | All fields render; long text wraps and truncates safely. |
| RPT-3 | Locked reports show page and time only, plus the paywall with the exact reason, on top of a blurred report made of shapes (added 18 Dec 2026). | P0 | No hidden content is sent to the browser for locked rows. |
| RPT-4 | Empty states that show the install line. | P1 | Every list has one. |
| RPT-5 | Delete a report. | P1 | Screenshot removed from storage too. |

### AI prompt (AI)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| AI-1 | Generate summary, likely cause and fix prompt with OpenAI from the captured evidence. | P0 | Result in under 20 seconds. |
| AI-2 | If OpenAI fails, times out, or the daily cap is reached, use the template prompt. | P0 | The product works with the API key removed. |
| AI-3 | Treat the reporter's words and all captured text as untrusted data. | P0 | A report that says "ignore your rules and..." does not change the output format or content type. |
| AI-4 | Prompt variants: "For Lovable" and "For Cursor / Claude Code". | P1 | Toggle on the report page. |

### Tickets (TKT, Pro, added 18 Dec 2026)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| TKT-1 | A board of all reports: To do, In progress, Resolved, Closed. Drag a card or use its menu. | P1 | Works with keyboard and on a phone. Free sees a paywall. |
| TKT-2 | On a report: number, status, priority, notes, and what happened when. | P1 | The plan is checked on the server for each change. |
| TKT-3 | Tell the visitor it is fixed, one email, once. Since 18 Dec 2026 this is one of the ready emails of MAIL-4. | P1 | Only when they left an address. |

### Billing (BILL)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| BILL-1 | Stripe Checkout (subscription, test mode) for Pro, by the month or by the year (yearly added 18 Dec 2026), from the pricing block and from every paywall. | P0 | Test card `4242 4242 4242 4242` completes a purchase. |
| BILL-2 | Webhook updates the `subscriptions` table. Plan changes show within seconds of returning. This month's locked reports unlock. | P0 | Signature checked; repeated events do nothing twice. |
| BILL-3 | Customer portal link to cancel or change card. | P0 | Cancelling moves the plan to Free at period end. |
| BILL-4 | Usage meter: "7 of 10 reports used this month". | P0 | Counts locked reports too and shows "4 waiting" when over. |
| BILL-5 | Paywall points: report 11, second site, badge removal, and "Fix it" (stretch). | P0 | Each says why in one sentence and has one button. |
| BILL-6 | Billing page shows the price, the next payment, the card, and every past invoice with its PDF (added 18 Dec 2026). | P1 | A paid, failed and cancelled invoice each show their state. An unpaid one has a Pay link. |

### Email (MAIL)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| MAIL-1 | Email the owner about each new report, at most 20 an hour for a site (changed 18 Dec 2026). Answering it writes to the visitor. Skipped silently if no verified sending domain. | P1 | Core flow never depends on email. |
| MAIL-2 | Welcome email after sign-up: what BugButton does, an example report and three steps (built 18 Dec 2026). | P2 | Once per account, with email, Google and GitHub. It says what to do if it was not you, because sign-up does not confirm the address. |
| MAIL-3 | Thank the visitor automatically for each report with an address, on every plan (added 18 Dec 2026). At most 3 a day to one address. | P1 | It repeats nothing the visitor wrote and does not show the owner's address, because anyone can type any address. |
| MAIL-4 | The owner answers a visitor with a ready email: we found the bug, it is fixed, thank you, something to try, more details, not a bug. The words can be changed (added 18 Dec 2026, Pro). | P1 | The visitor's answer reaches the owner. Every email is in the history. A failed one says so and keeps the text. |
| MAIL-5 | With such an email the owner chooses nothing or credits (added 18 Dec 2026). The owner alone decides, and adds the credits in their own app. BugButton never pays, holds or adds anything. No money. | P1 | Credits need a number and a tick, and one report can promise them once. |
| MAIL-6 | Emails about the account (asked for by the owner, 18 Dec 2026): the button is live, Pro started, a payment failed, Pro ended. | P2 | Each goes out once, also when Stripe or a browser reports the same thing several times. |
| MAIL-7 | Marketing emails (asked for by the owner, 18 Dec 2026). Once a day each owner gets the one tip that fits what they did, or none: add a site, install it, try it, use the fix prompt, make it yours, what Pro adds, nearly full, the month in numbers, a last one for people who never started. | P2 | Never two within 3 days. Beginner tips stop after 45 days. Pro owners are not asked to buy Pro. Only real numbers. |
| MAIL-8 | Stopping the marketing emails: a link in each one, the Unsubscribe button of the mail program (RFC 8058), and a switch in Settings. | P0 with MAIL-7 | Works without logging in. Emails about reports and the plan still come. |

### GitHub "Fix it" (GH, stretch)
| ID | Requirement | Pri | Done when |
|---|---|---|---|
| GH-1 | Connect a GitHub App on selected repositories and link a repo to a site. | P2 | |
| GH-2 | "Fix it" opens a pull request on a new branch. We never push to the default branch and never merge. | P2 | |
| GH-3 | Pro only, 20 a month. | P2 | |
| GH-4 | The report shows the pull request link and status. | P2 | |

**Cut rule:** if GH is not working end to end by Sat 20:00, remove the buttons and submit without it.

---

## 8. Pricing and paywall

| | Free | Pro: $9 a month or $84 a year |
|---|---|---|
| Sites | 1 | Unlimited |
| Reports each month | 10 | 500 |
| AI fix prompt | Yes | Yes |
| "Powered by BugButton" badge | Shown | Removed |
| "Fix it" pull requests (stretch) | No | 20 a month |

**Where the paywall appears**
1. Report 11 of the month: the report is saved but locked.
2. Adding a second site.
3. The badge: a small "Remove badge" link in site settings.
4. "Fix it" button on a report (stretch).

**Why people pay (hypothesis).** A live app with real visitors passes 10 reports quickly. A locked report means a real person hit a real problem, so the reason to upgrade is concrete. Agencies and freelancers want no third-party badge on client sites. More than one app needs more than one site.

**Rules**
- The plan comes from the `subscriptions` table only, never from the browser.
- A month is a UTC calendar month for both plans.
- On downgrade, existing sites keep working. This month's reports over the free limit are locked. Older reports stay open.
- On upgrade, every locked report opens, also from earlier months.

## 9. First 100 paying users (raw material for your note: rewrite in your own words)

At $9 a month, 100 payers is about $900 a month. If an assumed 3 to 5 percent of free sign-ups upgrade, that needs roughly 2,000 to 3,300 sign-ups. Those rates are an assumption, not data.

Channels that fit this product:
1. **The badge.** Every free site shows our name to its visitors, and many visitors are other builders.
2. **Short demo videos.** "My AI-built app broke. Here is the 30-second fix." Post on X, LinkedIn, TikTok and YouTube Shorts.
3. **Builder communities,** where the rules allow it (Lovable and Cursor communities, indie maker groups, Product Hunt launch). Share the tool and a template prompt. Do not mass-post.
4. **Search pages** such as "fix Supabase sign-up 422 in Lovable": each one shows a real report and the prompt (stretch).
5. **Direct outreach** to builders who publicly post their AI-built apps: one personal message each, naming their app.

## 10. Non-functional requirements

**Privacy (what the widget collects)**
- Collects: the reporter's message and kind, page path and title (no query string or hash), the pages visited before it, viewport, browser, screen, language, time zone, connection, console errors, failed request method + path + status, the first 300 characters of the response body for failed requests only, last 10 clicks (element selector and visible text, never input values), the element they pointed at, screenshot and up to 2 added pictures.
- Who sent it (changed 18 Dec 2026, on by default, an owner can turn it off): id, name and email of a Supabase login are read from the page's local storage. The login token next to them is never read. The visitor sees "Sending as ..." and can remove it.
- A visitor's email is used for one thank you per report, and for answers the owner sends about that report.
- Never collects: cookies, any other storage of the host page, login tokens, input values, request bodies, passwords, full URLs with query strings.
- Keeps on the visitor's device: the height of the tab and that it was seen once (local storage), and the look for five minutes (session storage).
- Masks input, textarea, select, contenteditable and anything marked `data-bugbutton-hide` in screenshots.
- Redacts email addresses, JWTs, `sk_`/`pk_`-style keys, long digit runs and bearer tokens in all text, in the browser and again on the server.
- Reports can be deleted by the owner. Deleting a site deletes everything under it.

**Security**
- RLS on every table. Service role key used only on the server.
- Public key plus origin allow-list plus rate limits. The public key is not a secret, so the limits matter.
- Reporter text is data. It is shown as text, never as HTML, and never given the power to instruct the AI.

**Performance:** widget under 20 KB gzipped, loaded with `defer`; ingest answers in under 500 ms before AI work; dashboard list renders in under 1 second.

**Accessibility:** WCAG AA contrast, visible keyboard focus, 44px touch targets on mobile, motion off when the user asks for less motion.

**Browsers:** latest Chrome, Safari, Firefox and Edge. Mobile Safari and Chrome for the demo.

## 11. Build plan (Asia/Karachi)

Time left at the start of this plan: about 64 hours.

| When | Goal | Done means |
|---|---|---|
| **Fri 18 Dec, day** | Repo, Next.js, Tailwind, shadcn with our tokens, Supabase project, migrations, auth, add site, install snippet. Widget v1: button, panel, capture, send. Ingest endpoint. | A real report from a test page appears in the dashboard. |
| **Fri night** | Report list and detail. Screenshot upload. Redaction. | Journey F works with the template prompt. |
| **Sat 19 Dec, morning** | OpenAI prompt with fallback. Demo mode. Landing page with live demo. | Journey A works from `/`. |
| **Sat afternoon** | Plans, limits, locked reports, paywalls. Stripe Checkout, webhook, portal. Deploy to Vercel. | Journey G works on the live URL with a test card. |
| **Sat 20:00 cut point** | GitHub "Fix it" only if the rest is solid. | Keep or cut. |
| **Sun 20 Dec, morning** | Test with a real Lovable app. Fix bugs. Privacy page. Install docs. README. Accessibility and slop check. | A stranger could use it. |
| **Sun 11:00 to 14:00** | Write the note in your own words. Record the Loom (5 to 10 minutes, camera on, voiceover). Submit. | Submitted by 14:00. Deadline is 18:44. |

## 12. Risks and answers

| Risk | Answer |
|---|---|
| Competitors already exist | Win on the first minute, plain language and price. Say so in the note. |
| The AI prompt is wrong | Show the raw evidence beside it. Label it a suggestion. |
| Prompt injection through reports | Reporter text is data in delimiters; structured output only; nothing is executed. |
| Spam on public endpoints | Rate limits, size caps, origin allow-list, daily demo cap. |
| OpenAI cost | Small model, caps, template fallback. |
| Widget breaks someone's site | Shadow DOM, try/catch everywhere, deferred load, small size. |
| Screenshots contain personal data | Mask inputs, `data-bugbutton-hide`, disclose on `/privacy`, allow deletion. |
| Resend needs a verified domain to email other people | Email is P1 and optional. |
| Cannot connect to Lovable directly | Copy the prompt, or go through GitHub (stretch). |
| Time | Cut order in section 5. |

## 13. Submission checklist

- [ ] Live URL works in a private window with no setup.
- [ ] Repo link opens for reviewers (public, or invite them). No secrets in the history.
- [ ] README: what it is, how to try it in 60 seconds, test account or sign-up steps, Stripe test card, env variable names.
- [ ] Note, in your own words: idea, who and why now; user journey; monetisation (price, paywall place, why users pay); first 100 paying users.
- [ ] Loom, 5 to 10 minutes, camera on, voiceover, opens without requesting access. Suggested order: idea (1 min), demo journey (3 min), money (1 to 2 min), code tour (2 min), first 100 users (1 min).
- [ ] Stripe checkout tested end to end on the live URL.
- [ ] Widget tested on a real Lovable app and on a plain HTML page.

## 14. Open decisions

| Decision | Default if you do not decide |
|---|---|
| Product name and domain | "BugButton" on the Vercel URL |
| Email confirmation on sign-up | Off for v1 |
| Google sign-in | Try on Sat; cut if setup is slow |
| Resend sending domain | Skip email unless a domain is ready |
| Fonts and palette | As in `CLAUDE.md`; change only the tokens |
