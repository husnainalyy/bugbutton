# BugButton progress

What is done and what is left. Updated in the same change as the work it describes.

The full rules for each ID (AUTH-1, SITE-2, ...) are in `requirements.md` section 7.

`[x]` done and checked. `[~]` built, but not finished or not checked. `[ ]` not started.

Last updated: Sat 19 Dec 2026.

## 0. Foundation

- [x] Landing page, with the demo of step 7
- [x] CI in three workflows: security, tests and build. All green on `dev`
- [x] Supabase project linked, `subscriptions` table live
- [x] `sites` and `reports` tables live, with row level security
- [x] Auth, dashboard, billing, widget, demo and README are live on `main`
- [x] README, and every document in `src/doc`, brought in line with the product (19 Dec)

## 1. Auth

- [x] AUTH-1 Email sign-up and login: run on the live project, sign-up took about 2 seconds
- [x] AUTH-2 Dashboard needs a session. Signed-in users on `/login` go to `/dashboard`
- [x] AUTH-3 Log out
- [~] AUTH-4 Google sign-in (P1): provider is on in Supabase, not tested by us
- [~] AUTH-5 Password reset (P2): built, the email has not been tested
- [~] AUTH-6 GitHub sign-in (P1): provider is on in Supabase, not tested by us

There is a test account on the live project. Its email and password are in `.env.local` (`TEST_ACCOUNT_*`).

## 2. Dashboard, part one: sites

- [x] Dashboard: tiles, gauge, month chart, heatmap, devices, latest reports, light and dark
- [x] Dock: add a site, settings, help center, notifications, light or dark, log out. On phones it is the bottom bar
- [x] A new account sees its own zeros, with the form for its first site on top. The made-up numbers are gone since 19 Dec: every new account had the same ones, and they looked like another person's data
- [x] Our black, white and mint in the dashboard, light and dark
- [x] Avatar menu: settings, billing, sites, help, log out. "Add site" next to the Dashboard title opens Sites
- [x] All accounts, sites and reports were deleted on 19 Dec for a fresh start, with the demo data and the test account
- [x] Settings on one page since 20 Dec, no tabs: account card (plan, reports this month, sites, how you log in), name, light or dark shown as small pictures, email choices, test email, password
- [x] Notifications: new reports show up within 15 seconds without a reload, with a pop-up. Opening the bell marks them read.
- [x] Site page, calmer since 18 Dec: plain panels, no black or mint blocks. "Your button" with the phone preview beside it (Place always open, the rest in rows), then Settings in rows, then Reports with their figures in one line. A row shows its value and opens on its own
- [x] Help center with search
- [x] Edit a site, export reports as CSV
- [x] A lost Supabase connection no longer holds a page: a read is asked again after 4 seconds, a write stops after 15 and is never repeated
- [x] SITE-1 Add a site, get the key and the install line with Copy
- [x] SITE-2 Status: "Waiting for the first visit", then "Connected" (the real widget does it, also in the system tests)
- [x] SITE-3 List and delete sites
- [x] SITE-4 Paywall on a second site, also when the form was already open
- [x] SITE-5 Allow an unknown address in one click, and remove it again
- [x] SITE-6 Make it yours: side tab, corner button or in the page, with color, words and what is collected. The phone shows the real widget
- [x] SITE-8 When Pro ends, one site stays on and the others pause (19 Dec). The owner chooses under Sites, also before Pro ends. Needs the migration `20261219120000_chosen_site.sql` on the live database before the code
- [x] SITE-7 Reports go to an address the owner chooses, after it was confirmed there

## 3. Widget

11.7 KB gzipped, plus 5.7 KB for the screenshot that loads when the panel opens.

- [x] WGT-1, 2, 3, 6 Side tab, corner button and form in the page, panel and send, in a Shadow DOM
- [x] WGT-4 Errors, failed requests, clicks, and the circumstances (screen, language, time zone, pages before)
- [x] WGT-5 Masking and redaction: typed text is in neither the report nor the screenshot
- [x] Screenshot by itself, and up to 2 added pictures
- [x] WGT-7 Point at the problem
- [x] WGT-8 "Powered by BugButton" on the free plan
- [x] WGT-9 Who sent it: from a Supabase login in the page, or typed
- [~] Only run in Chromium. Safari, Firefox and a real phone are not tested
- A public site cannot load the widget from `localhost`: Chrome blocks that. On the deployed app this is not a problem

## 4. Report endpoint

- [x] ING-1 Accept a report. Wrong input gets a clear 4xx
- [x] ING-2 Rate limits: 20 an hour for one visitor (more than the free plan holds, so one tester can reach the paywall), 60 for one site
- [x] ING-3 Lock report 11 and skip the AI call, also when many arrive at once
- [x] ING-4 Redact again on the server
- [x] ING-5 The look, which also marks the site as connected
- [x] Private `screenshots` bucket

## 5. Dashboard, part two: reports

Checked with reports sent through the real widget.

- [x] RPT-1 Report list with filters
- [x] RPT-2 Report detail: screenshot, who sent it, what they pointed at, circumstances, Copy fix prompt, Mark resolved
- [x] RPT-3 Locked report view, the hidden text is never sent to the browser
- [x] RPT-4 Empty states
- [x] RPT-5 Delete a report, its pictures go too
- [x] TKT-1 Ticket board for Pro: To do, In progress, Resolved, Closed. Drag or use the menu
- [x] TKT-2 Priority, notes and history on a report
- [x] TKT-3 Tell the visitor it is fixed, once
- [~] "It is fixed" on an open report: one button marks it resolved and sends (19 Dec). Before, the button was switched off. Not yet run with a real email
- [x] MAIL-4 Answer the visitor with one of six ready emails, words can be changed (Pro)

## 6. AI fix prompt

- [x] AI-2 Template prompt when there is no model
- [x] AI-1 Model call: `gpt-5.4-mini` by default, 2 to 6 seconds. "Write it with AI" on a report with a basic prompt works
- [~] AI-3 Reports treated as data: one injection case passes on the model, the full eval has only run on the template
- [~] AI-4 Lovable and Cursor versions (P1): written, no toggle yet

## 7. Landing demo

- [x] LND-1, ING-6 Live demo on `/`, no account (19 Dec): "Try the demo" in the hero opens it, and `/#demo` links to it. A story of seven scenes with an arrow on the thing to press, Next and Back: break the example app, report it with the real widget, read the report, get a fix prompt written by the AI (about 5 seconds), see the app fixed, see what Pro opens. Pressing Save before the example app has loaded works too. Run in Chrome on desktop and phone sizes, not on a real phone
- [x] LND-2 Pricing section: sites, reports and how to pay always agree on one plan, price and button. Choosing Pro survives sign-up and login. The same component is on Billing
- [x] Landing page on phones and tablets (19 Dec): no sideways scroll from 320px, 44px to press, sign-up in the menu, whole stats row and cards, film that follows a turned phone. Looked at in Chrome at 320 to 844px wide, not on a real phone. A system test now checks the widths
- [x] Signed-in people see their avatar and "Dashboard" on the landing page instead of the sign-up links
- [ ] LND-3 Example report at real size
- [x] The hero has one button, "Try the demo" (19 Dec). "Start free" and the dashboard are in the header
- [x] The bar in the hero throws dots you can see, on every touch and while a phone scrolls (19 Dec). Before, they were faint, and a phone got none
- [x] Our own 15 second film in the video slot under the hero, in place of another studio's showreel. The slot plays a silent copy, full screen plays it with sound. Visitors who ask for less motion see its end card as a still in the slot. Drawn in `film/index.html`, rendered with `film/render.mjs`
- [x] LND-4, 5 `/docs/install` and `/privacy` (P1)

## 8. Billing

**Moved from Stripe to Paddle on 31 Dec 2026.** Run on the real Paddle sandbox the same day, against a local database.

- [x] Paddle code: payment page, webhook, portal, switch with its price first, Keep Pro, invoices, setup script. Unit tests, system tests and a walk through the built app in a browser, all with a stand-in for Paddle
- [x] Paddle sandbox (31 Dec), in the real payment window: a refused card stays on Free, a good one is Pro in 8 seconds and opens the locked reports, 19% German VAT comes on top ($9 is $10.71), the PDF, the switch to yearly with the unused time taken off, cancelling on Paddle's page, Keep Pro, buying again, and back to Free when it ends. The card page opens, a new card was not saved. Not tried: a renewal, a failed renewal, a refund
- [x] On `main` since 31 Dec, with the migration `20261231120000_paddle_billing.sql` on the live database
- [ ] Set the three Paddle values on Vercel. Until then Billing says that payments are not set up, and nothing is charged
- [ ] Paddle live account: details and `bugbutton.click` are in review since 31 Dec. After approval: a live key, `npm run paddle:setup -- --live --address=https://bugbutton.click`, the three values on Vercel, bank details under Payouts
- [x] `/terms`, `/refunds` and a contact email in the footer (31 Dec). Paddle checks for these before it approves an account. The seller, the email and the 14 days are in `src/lib/contact.ts`
- [ ] Drop the `stripe_` columns once `main` does not read them
- [x] BILL-1 Checkout, $9 a month or $84 a year: paid with the test card, a declined card stays on Free
- [x] BILL-2 Webhook: real test events move the plan within seconds, open locked reports and write their prompts
- [x] BILL-3 Customer portal: switch to yearly, cancel at the end of the period, invoices and card. After cancelling, the header, the account menu and Billing say until when Pro stays (19 Dec)
- [x] BILL-4 Usage meter
- [x] Whole path on the real Lovable app with a new account (18 Dec, app on localhost, Stripe test mode): sign up, connect, 10 open reports, 11 and 12 locked and blurred, emails and notifications, declined card, paid card, both reports open with their prompts. The words of a locked report are not in the pages, the emails, the export or the database answer
- [x] BILL-5 Paywalls lead to Billing with Pro already chosen: report 11, second site, tickets, answers to visitors. The badge has none of its own
- [x] BILL-6 Payment details and billing history: price, next payment, card, every invoice with its PDF. Payment (three quarters) sits beside Monthly reports (a quarter), then the plans, then the history, both full width. Every state checked in a browser with a stand-in for Stripe

## 9. Ship

- [x] Deployed to Vercel on the owner's own account (`husnainalyy`, project `bugbutton`), 18 Dec: https://bugbutton.vercel.app. Settings are stored for production only, so previews of `dev` have none. Run on the live site: sign-up, connecting the real Lovable page, 12 reports, locks and emails. Stripe reaches the live webhook and the plan changes
- [x] Own address https://bugbutton.click (31 Dec): bought at Spaceship, A records for `@` and `www` point to Vercel. The old address keeps working, so buttons that load from it do too
- Vercel puts `main` live on each push to it. Work goes in on `dev`, then through a pull request into `main` once the checks are green. `staging` is kept on the same commit
- [~] Supabase sends Google, GitHub and password reset back to the live site, and to localhost while developing (checked 18 Dec). A real Google or GitHub login on the live site is still to be tried by hand
- [ ] Pay by hand on the live site with the test card. Paddle in sandbox first
- [ ] The Lovable app still loads the button from localhost. Change its address to the live one
- [~] MAIL-1 New report email (P1): goes out for each report, answering it writes to the visitor. Resend accepted the test emails, a real inbox is not checked
- [~] MAIL-3 Automatic thank you to the visitor, on every plan. MAIL-3 and 4 were run in a browser with a stand-in for Resend, so a real inbox is not checked
- [x] One design for all emails, from the dashboard, with the logo inside the email. `npm run emails` writes every email to `.next/emails/index.html` to look at
- [x] MAIL-2 Welcome and MAIL-6 account emails (button is live, Pro started, payment failed, Pro ended): run with real sign-up, connection and Stripe test events on Resend's test addresses, each arrived once
- [x] Security and tests run on every push (`src/doc/ci.md`): secrets, unsafe code, weak packages and the workflows themselves, then unit tests and system tests against a real local database, the built app and a browser
- [x] Found by the system tests and fixed: reports that arrived at the same moment could open more than the 10 free ones. Pages can no longer be framed by another site
- [ ] Look at the emails in a real inbox (Gmail, Outlook, Apple Mail)
- [~] Test on a real Lovable app and a plain HTML page: the HTML page runs on every push. The Lovable app has to be tried with the live address
- [x] The four made up quotes under "Builders" are off the landing page (31 Dec). The section comes back with real ones

Cut on 19 Dec, because they did not help with report, evidence, fix: credits for visitors (MAIL-5) and marketing emails with their unsubscribe page (MAIL-7, MAIL-8). `CRON_SECRET` and `MAIL_POSTAL_ADDRESS` can be removed on Vercel.

Later, once everything above is solid: GitHub "Fix it" pull requests (GH-1 to GH-4).
