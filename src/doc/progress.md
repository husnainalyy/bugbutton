# BugButton progress

What is done and what is left. Updated in the same change as the work it describes.

The full rules for each ID (AUTH-1, SITE-2, ...) are in `requirements.md` section 7. The original timetable is in `requirements.md` section 11. Deadline: Sun 20 Dec 2026, 18:44 (Asia/Karachi). Aim to submit by 14:00.

`[x]` done and checked. `[~]` built, but not finished or not checked. `[ ]` not started.

Last updated: Fri 18 Dec 2026.

## 0. Foundation

- [x] Landing page (the live demo is step 7)
- [x] CI: security scan, lint, evals, build
- [x] Supabase project linked, `subscriptions` table live
- [x] `sites` and `reports` tables live, with row level security
- [ ] Commit the auth, dashboard and Supabase work on `dev`

## 1. Auth

- [x] AUTH-1 Email sign-up and login: run on the live project, sign-up took about 2 seconds
- [x] AUTH-2 Dashboard needs a session. Signed-in users on `/login` go to `/dashboard`
- [x] AUTH-3 Log out
- [~] AUTH-4 Google sign-in (P1): provider is on in Supabase, not tested by us
- [~] AUTH-5 Password reset (P2): built, the email has not been tested
- [~] AUTH-6 GitHub sign-in (P1): provider is on in Supabase, not tested by us

The test account is kept until the interview. Its email and password are in `.env.local` (`TEST_ACCOUNT_*`).

## 2. Dashboard, part one: sites

- [x] Dashboard like `src/app/(dashboard)/template.md`: tiles, gauge, month chart, heatmap, devices, latest reports, light and dark
- [x] Dock: add a site, settings, help center, notifications, light or dark, log out. On phones it is the bottom bar
- [x] A new account sees the full dashboard with made-up numbers, marked "Sample numbers, no site yet" at the top right, until it adds a site
- [x] Our black, white and mint in the dashboard, light and dark
- [x] Avatar menu: settings, billing, sites, help, log out. "Add site" next to the Dashboard title opens Sites
- [x] Demo data on the test account: 4 made-up sites and 91 made-up reports, plus the owner's real Lovable app (Peachy Calculator). On Pro since 18 Dec, set by hand in the database, not by Stripe. Dates are fixed, so the "this month" numbers are only full in December 2026
- [x] Settings: name, light or dark, email choices, test email, password
- [x] Notifications: new reports show up within 15 seconds without a reload, with a pop-up. Opening the bell marks them read. Emails for new reports wait for step 4
- [x] Site page: figures, reports, install line, and a phone preview of the button, on a drawing or on the real site. The real widget (step 3) has to match that preview
- [x] Help center with search
- [x] Edit a site, export reports as CSV
- [x] A lost Supabase connection no longer holds a page: a read is asked again after 4 seconds, a write stops after 15 and is never repeated
- [x] SITE-1 Add a site, get the key and the install line with Copy
- [x] SITE-2 Status: "Waiting for the first visit", then "Connected" (checked by setting the visit in the database, the widget ping is step 4)
- [x] SITE-3 List and delete sites
- [x] SITE-4 Paywall on a second site, also when the form was already open
- [ ] SITE-5 Allow an unknown origin in one click (P1)

## 3. Widget

- [ ] WGT-1, 2, 3, 6 Button, panel and send, in a Shadow DOM, never breaking the host page
- [ ] WGT-4 Capture errors, failed requests and clicks
- [ ] WGT-5 Masking and redaction
- [ ] Screenshot
- [ ] WGT-7 Point at the problem (P1)
- [ ] WGT-8 "Powered by BugButton" on the free plan (P1)

## 4. Report endpoint

- [ ] ING-1 Accept a report
- [ ] ING-2 Rate limits (needs a table)
- [ ] ING-3 Lock report 11 and skip the AI call
- [ ] ING-4 Redact again on the server, with tests
- [ ] ING-5 Ping
- [ ] Private `screenshots` bucket

## 5. Dashboard, part two: reports

Checked with temporary reports written straight to the database. Real ones need steps 3 and 4.

- [x] RPT-1 Report list with filters
- [~] RPT-2 Report detail, Copy fix prompt, Mark resolved: works, the screenshot comes with the widget
- [x] RPT-3 Locked report view, the hidden text is never sent to the browser
- [x] RPT-4 Empty states
- [~] RPT-5 Delete a report (P1): works, the screenshot has to go too once there are screenshots

## 6. AI fix prompt

- [x] AI-2 Template prompt when there is no model
- [x] AI-1 Model call: `gpt-5.4-mini` by default, 2 to 6 seconds. "Write it with AI" on a report with a basic prompt works
- [~] AI-3 Reports treated as data: one injection case passes on the model, the full eval has only run on the template
- [~] AI-4 Lovable and Cursor versions (P1): written, no toggle yet

## 7. Landing demo

- [ ] LND-1, ING-6 Live demo on `/`, no account
- [x] LND-2 Pricing section: sites, reports and how to pay always agree on one plan, price and button. Choosing Pro survives sign-up and login. The same component is on Billing
- [x] Signed-in people see their avatar and "Dashboard" on the landing page instead of the sign-up links
- [ ] LND-3 Example report at real size
- [ ] LND-4, 5 `/docs/install` and `/privacy` (P1)

## 8. Billing

- [x] Stripe sandbox: "New business", chosen by the owner on 18 Dec. It also holds another app (FollowUp Timer), so leave everything there that is not tagged `bugbutton`
- [x] BILL-1 Checkout, $9 a month or $84 a year: paid with the test card, a declined card stays on Free
- [x] BILL-2 Webhook: real test events move the plan within seconds, open locked reports and write their prompts
- [x] BILL-3 Customer portal: switch to yearly, cancel at the end of the period, invoices and card
- On this computer, payments only reach the app while `npm run stripe:listen` runs. The deployed app needs its own webhook endpoint
- [x] BILL-4 Usage meter
- [x] BILL-5 Paywalls lead to Billing with Pro already chosen
- [x] BILL-6 Payment details and billing history: price, next payment, card, every invoice with its PDF. Payment (three quarters) sits beside Monthly reports (a quarter), then the plans, then the history, both full width. Every state checked in a browser with a stand-in for Stripe
- [x] A card changed on Stripe's page is also used for renewals (`customer.updated`): run with a real test card change. The deployed webhook endpoint needs this event too

## 9. Ship

- [ ] Deploy to Vercel on the owner's own account
- [~] MAIL-1 New report email (P1): `daamia.com` is verified, the test email works, the report email is written and goes out once the report endpoint calls it
- [ ] Test on a real Lovable app and a plain HTML page
- [ ] README, note, Loom, submit

Not planned unless everything above is solid by Sat 20:00: GitHub "Fix it" pull requests (GH-1 to GH-4).
