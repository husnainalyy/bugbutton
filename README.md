<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/logos/bugbutton-logo-dark.svg">
  <img src="public/logos/bugbutton-logo.svg" alt="BugButton" width="300">
</picture>

### Visitors report the bug. You paste the fix.

One line of code adds a "Report a bug" button to any website. Each report comes with a screenshot, the errors from the page, and a prompt to paste into Lovable, Cursor, Bolt or v0.

[![Build](https://github.com/husnainalyy/bugbutton/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/husnainalyy/bugbutton/actions/workflows/ci.yml) [![Tests](https://github.com/husnainalyy/bugbutton/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/husnainalyy/bugbutton/actions/workflows/tests.yml) [![Security](https://github.com/husnainalyy/bugbutton/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/husnainalyy/bugbutton/actions/workflows/security.yml)

**[Open the live app](https://bugbutton.vercel.app)** · [Watch the 15 second film](https://bugbutton.vercel.app/videos/bugbutton-film.mp4) · [Install guide](https://bugbutton.vercel.app/docs/install) · [Privacy](https://bugbutton.vercel.app/privacy)

<img src=".github/images/report.webp" alt="A report in the dashboard: what the visitor wrote, the screenshot, the error, the failed request and the fix prompt" width="900">

</div>

## Contents

- [What it is](#what-it-is)
- [Try it in a few minutes](#try-it-in-a-few-minutes)
- [What you get](#what-you-get)
- [Plans](#plans)
- [Add the button to a site](#add-the-button-to-a-site)
- [How it works](#how-it-works)
- [Privacy and security](#privacy-and-security)
- [Run it on your computer](#run-it-on-your-computer)
- [Settings](#settings)
- [Commands](#commands)
- [Tests and checks](#tests-and-checks)
- [Put it online](#put-it-online)
- [API](#api)
- [Where things are](#where-things-are)
- [When something does not work](#when-something-does-not-work)
- [Status](#status)
- [Contributing](#contributing)
- [License](#license)

## What it is

**The problem.** More and more people ship real apps built by AI tools, and many of them do not read the code. A visitor says "sign up doesn't work". The owner cannot see the error, cannot repeat it, and does not know what to tell the AI tool.

**What BugButton does.** The visitor presses a button and writes what went wrong. The page already knows the rest: the error, the request that failed, the last clicks. BugButton turns that into a plain summary and a fix prompt. The owner pastes the prompt into the tool that built the app.

**Who it is for.** People who build alone with Lovable, Cursor, Bolt or v0. Other bug report tools exist, and most are made for teams of developers. This one is made for an owner who is not a developer.

| The visitor sees this | The owner sees this |
| --- | --- |
| <img src=".github/images/widget.webp" alt="The report panel open on a recipe website" width="440"> | <img src=".github/images/dashboard.webp" alt="The dashboard with reports over time, devices and the latest reports" width="440"> |

## Try it in a few minutes

1. [Make a free account](https://bugbutton.vercel.app/signup). An email and a password are enough, and there is no email to confirm. The dashboard shows sample numbers until you add a site.
2. Add a site with the address `http://localhost:3000`. Copy the install line from its page.
3. Save this as `index.html` in an empty folder and replace the last comment with your line:

   ```html
   <!doctype html>
   <title>Recipe box</title>
   <h1>New recipe</h1>
   <button onclick="fetch('/api/recipes', { method: 'POST' }).then((r) => { if (!r.ok) console.error('Failed to save recipe') })">Save recipe</button>
   <!-- your BugButton line -->
   ```

4. Run `npx serve` in that folder and open the address it prints. Press "Save recipe", pull out the tab on the right side, write "Save does nothing" and press Send.
5. Open the report in your dashboard. It holds the screenshot, the error, the failed request, your click and the fix prompt.

**To see the paid side:** report 11 of a month is saved but locked. Choose Pro on the Billing page and pay with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC. Payments run in Stripe's test mode, so nothing is charged.

## What you get

**For the visitor**

- A tab in the side of the page, a button in the corner, or a form inside the page. No account needed.
- A screenshot that is already there, and that they can take out. They can add two more pictures and point at the part that is broken.
- A thank you by email, if they left an address.

**For the owner**

- **One page for each report:** their words, the screenshot, the errors, the failed requests, the last clicks, and the browser and device.
- **A fix prompt** with a Copy button, and a short summary in plain words.
- **The look of the button:** place, color, light or dark, words, and what it may collect. A phone on the page shows the real button while you change it.
- **A dashboard** with reports over time, devices, and new reports within 15 seconds. Light and dark, on a phone too.
- **Emails** for each new report. Answer one to write straight to the visitor.
- **CSV export** of all reports.

**On Pro, also**

- A ticket board with priorities, notes and history.
- Six ready emails to answer a visitor, with words you can change.

## Plans

| | Free | Pro: $9 a month or $84 a year |
| --- | --- | --- |
| Sites | 1 | Unlimited |
| Reports a month | 10 | 500 |
| Screenshot, errors and fix prompt | Yes | Yes |
| BugButton badge on the panel | Shown | Removed |
| Ticket board, priorities and notes | No | Yes |
| Ready emails to visitors | No | Yes |

Reports over the limit are never thrown away. They are saved and locked, and they open when the owner moves to Pro. Every number comes from one file, [`src/lib/plans.ts`](src/lib/plans.ts).

## Add the button to a site

Each site in the dashboard has its own line. Put it just before `</body>`, on every page:

```html
<script src="https://bugbutton.vercel.app/widget.js" data-key="bb_pk_..." defer></script>
```

If an AI tool builds the app, press **Copy the message** on the site's page and paste that into its chat. The key is public by design. It only says which site a report belongs to, and it works only on the addresses you allow.

The look is set in the dashboard, so the line never changes. These extras are optional:

| In your page | What it does |
| --- | --- |
| `<button data-bugbutton-open>` | Any element with this attribute opens the panel |
| `<div data-bugbutton-form></div>` | Shows the form at this place in the page |
| `<div data-bugbutton-hide>` | This part is covered in the screenshot |
| `BugButton.open()`, `BugButton.close()` | Opens and closes the panel from your code |
| `BugButton.identify({ id, email, name })` | Says who is logged in. `null` forgets it |

An app that uses Supabase login does not need `identify()`. The widget finds the name and email by itself, the visitor sees them before sending and can take them out, and the owner can turn it off.

## How it works

```mermaid
flowchart LR
  W["<b>Someone's website</b><br/>widget.js: button and panel"]
  subgraph app["BugButton on Vercel"]
    API["Public endpoints<br/>/api/v1"]
    D["Dashboard and billing"]
  end
  AI["OpenAI<br/>fix prompt"]
  M["Resend<br/>emails"]
  DB[("Supabase<br/>data, login, pictures")]
  S["Stripe<br/>checkout and webhook"]
  W -- "look and reports" --> API
  API --> AI
  API --> M
  API --> DB
  D --> DB
  D <--> S
```

What happens to one report:

```mermaid
sequenceDiagram
  actor V as Visitor
  participant W as Widget
  participant A as BugButton API
  participant D as Database
  participant M as OpenAI
  actor O as Owner
  W->>W: Remembers the last errors, failed requests and clicks
  V->>W: Writes what went wrong, presses Send
  W->>W: Takes out emails, keys and card numbers
  W->>A: Report and screenshot
  A->>A: Checks key, address and limits, cleans again
  A->>D: Saves the report, locked if over the plan
  A-->>V: Thank you
  A->>M: Evidence as data, without name or email
  M-->>A: Summary, likely cause, fix prompt
  A->>D: Saves the prompt
  O->>D: Opens the report, copies the prompt
```

- **Nothing leaves the page before Send.** The widget is about 12 KB gzipped, plain TypeScript, and lives in a Shadow DOM, so it and the page cannot break each other's styles.
- **The visitor never waits for the model.** The prompt and the emails are made after the answer.
- **It works without a model.** Without a key, or when the model does not answer, a template writes the prompt from the same evidence.

**Built with** Next.js 16 (App Router), React 19, TypeScript, Tailwind 4, Supabase (Postgres, login, storage), Stripe, Resend, OpenAI and Vercel. The reasons behind each choice are in [architecture.md](src/doc/architecture.md).

## Privacy and security

- **Never collected:** passwords, anything people type into the page, cookies and login tokens. Typed text becomes dots in the screenshot.
- **Cleaned twice.** Emails, keys, tokens and card numbers are taken out of captured text in the browser, and again on the server, by the same file ([`redact.ts`](src/lib/redact.ts)).
- **Owners only see their own data.** Row level security is on for every table, and plan limits are kept by the database too.
- **Pictures are private.** A link to one works for 60 seconds.
- **Visitor text is never trusted.** It is shown as text, and the model gets it as data, not as instructions.
- **Public endpoints are limited.** Address check, size limit, and a number of tries for each visitor and site. Only a hash of the visitor's IP address is used for counting.
- **The Stripe webhook** checks the signature, and reads the subscription from Stripe again instead of trusting the event.

Found a security problem? Please keep the details out of public issues. [Open an issue](https://github.com/husnainalyy/bugbutton/issues/new) that only asks for a private contact.

## Run it on your computer

You need [Node](https://nodejs.org) 22 or newer, and a database: either a free [Supabase](https://supabase.com) project, or Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development) to run one on your computer.

```sh
git clone https://github.com/husnainalyy/bugbutton.git
cd bugbutton
npm install
cp .env.example .env.local        # then fill in the values, see Settings
```

**With a Supabase project**

```sh
npx supabase link                 # pick your project
npx supabase db push              # makes the tables, the rules and the private bucket
npm run dev                       # http://localhost:3000
```

In Supabase, turn off "Confirm email" and add `http://localhost:3000/auth/callback` to the redirect addresses.

**With Docker**

```sh
supabase start                    # makes the same database on your computer
supabase status -o env            # copy API_URL, ANON_KEY and SERVICE_ROLE_KEY into .env.local
npm run dev
```

**Payments, optional.** Put a Stripe test key in `.env.local` and run `npm run stripe:setup` once. Then keep `npm run stripe:listen` open next to the app (it needs the [Stripe CLI](https://docs.stripe.com/stripe-cli)) and put the secret it prints in `STRIPE_WEBHOOK_SECRET`.

## Settings

Only the three Supabase values are needed. Each of the others switches on one part.

| Variable | What it is for | Without it |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Database and login | The app does not work |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Public key. `NEXT_PUBLIC_SUPABASE_ANON_KEY` works too | The app does not work |
| `SUPABASE_SERVICE_ROLE_KEY` | Receiving reports. **Secret** | No reports |
| `NEXT_PUBLIC_APP_URL` | The address in the install line and in emails | `http://localhost:3000` |
| `OPENAI_API_KEY` | Prompts by a model. **Secret** | The template writes them |
| `OPENAI_MODEL` | Which model | `gpt-5.4-mini` |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Payments. **Secret.** Test keys only, a live key is refused | No payments |
| `RESEND_API_KEY`, `RESEND_FROM` | Emails. **Secret.** The sender needs a verified domain | No emails |
| `CRON_SECRET` | The daily tips by email. **Secret**, at least 16 characters | No tips |
| `MAIL_POSTAL_ADDRESS` | Shown under the tips. Many countries ask for it | No address shown |
| `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GTM_ID` | Google Analytics or Tag Manager | Off |

Values that start with `NEXT_PUBLIC_` reach the browser and are fixed when the app is built. The others stay on the server.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The app, with a fresh widget |
| `npm run build`, `npm start` | The widget and the production build, then runs it |
| `npm run lint`, `npm run typecheck` | Code checks |
| `npm test` | Unit tests |
| `npm run test:system` | The whole app against a local database and a real browser. Needs Docker |
| `npm run eval -- --template` | Grades the fix prompt with 25 cases, without calling a model |
| `npm run eval:code` | Checks that the grader can tell a right patch from a wrong one |
| `npm run build:widget` | Only the widget. Fails over 20 KB gzipped |
| `npm run emails` | Writes every email to `.next/emails/index.html` to look at |
| `npm run stripe:setup`, `npm run stripe:listen` | Makes the prices in Stripe, and sends its events to your computer |

## Tests and checks

Every push and pull request to `dev`, `staging` and `main` runs three workflows. All three must be green before anything reaches `main`.

| Workflow | What it checks |
| --- | --- |
| **Build** | Lint, production build, types |
| **Tests** | Unit tests, the fix prompt evals, and system tests: a real database from the migrations, the built app and a browser. They cover access rules, the API, billing, attacks from outside, phone widths, and the whole loop from sign-up to a finished report |
| **Security** | Leaked secrets in the whole history, unsafe code, weak packages, and the workflows themselves. Also every Monday |

None of them needs a secret, so they also run on a fork. To run the system tests yourself:

```sh
supabase start
npx playwright install chromium
npm run test:system
```

They only run against localhost, and never send an email or charge a card. More in [ci.md](src/doc/ci.md) and [eval.md](src/doc/eval.md).

## Put it online

The app is made for Vercel and a hosted Supabase project.

1. **Database.** Run `npx supabase link` and `npx supabase db push`. Turn off "Confirm email" and add `<address>/auth/callback` to the redirect addresses. Google and GitHub login are optional.
2. **Payments.** Run `npm run stripe:setup`. In Stripe, add a webhook to `<address>/api/stripe/webhook` with the events listed in [`scripts/stripe-listen.sh`](scripts/stripe-listen.sh).
3. **App.** Import the repository into Vercel, add the variables from [Settings](#settings) and deploy. [`vercel.json`](vercel.json) starts the daily run for the tips.
4. **Check it.** Sign up, add a site, send a report from it, and pay with the test card.

Database changes do not run by themselves. Push new migrations before the code that needs them.

## API

The widget uses two public endpoints. They need a site's public key and an address on that site's list. `localhost` is always allowed.

| Endpoint | What it does | Answer |
| --- | --- | --- |
| `GET /api/v1/widget?key=` | How the button looks. Also marks the site as connected | `200 { config, badge }` |
| `POST /api/v1/reports` | Sends a report as `multipart/form-data`: `payload` with JSON, and `screenshot`, `picture1`, `picture2` if there are any | `202 { sent: true }` |

Errors come back as `{ "error": "..." }` in plain words:

| Status | Meaning |
| --- | --- |
| `400` | Not readable, no message, or a message over 1000 characters |
| `403` | This address is not allowed for the site. The owner can allow it with one click |
| `404` | Unknown key |
| `413` | Over 4.4 MB |
| `429` | Over 20 reports an hour from one visitor, or 60 for one site |
| `503` | Something failed on our side. The visitor's text stays in the panel |

The exact shape of `payload` is in [`payload.ts`](src/lib/reports/payload.ts). There is no public API for reading reports. Use the CSV export.

## Where things are

```
src/app/            pages: landing, login, dashboard, API
src/components/     the landing page and shared pieces
src/lib/            server code: reports, prompts, billing, emails, access
widget/             the button, built into public/widget.js
supabase/           database migrations
tests/system/       tests of the whole app
evals/              tests of the fix prompt
scripts/            Stripe setup and the email preview
film/               the film on the landing page, drawn in code
src/doc/            the documents below
```

| Document | What is in it |
| --- | --- |
| [requirements.md](src/doc/requirements.md) | What the product does, for whom, and what it costs |
| [architecture.md](src/doc/architecture.md) | How it is built, the data, the flows, and why |
| [design.md](src/doc/design.md) | Colors, type and the look of each part |
| [ci.md](src/doc/ci.md) | Tests, security checks and branches |
| [eval.md](src/doc/eval.md) | How the fix prompt is graded |
| [progress.md](src/doc/progress.md) | What is done, what is not checked yet, and what is open |

## When something does not work

| What you see | What to do |
| --- | --- |
| No button on the page | Look in the browser console. A line that starts with `BugButton:` says why, for example that the address is not allowed yet. Allow it on the site's page |
| The site stays on "Waiting for the first visit" | Publish the app and open it once. `https://myapp.com` and `https://www.myapp.com` are two different addresses |
| The old look still shows | A browser keeps the look for five minutes |
| The page has a Content Security Policy | Allow BugButton's address in `script-src` and `connect-src`, and inline styles in `style-src` |
| Pictures are missing in the screenshot | Browsers do not let a page copy some images from other addresses |
| The report says "Basic prompt" | The template wrote it, because the model has no key or did not answer. Press "Write it with AI" to try again |
| A local payment does not change the plan | Keep `npm run stripe:listen` open, and check `STRIPE_WEBHOOK_SECRET` |
| A changed `NEXT_PUBLIC_` value does nothing | Build or deploy again |

## Status

The app is live, and everything above works. This is what you should know:

- **Payments are in test mode.** No real card can be charged.
- **Tested in Chrome only.** Safari, Firefox and real phones have not been checked yet.
- **Not built yet:** a demo on the landing page that works without an account, separate prompts for Lovable and for Cursor, and "Fix it" pull requests on GitHub.

[progress.md](src/doc/progress.md) has the full list.

## Contributing

1. Work on a branch from `dev`, and open the pull request into `dev`.
2. Run `npm run lint`, `npm run typecheck` and `npm test` first.
3. Add a test for what you change, and update the document that describes it.

`main` is what is live, so nothing is pushed to it directly. Questions and bugs go to [Issues](https://github.com/husnainalyy/bugbutton/issues). The rules for code, words and design are in [src/doc/CLAUDE.md](src/doc/CLAUDE.md).

## License

This repository has no license yet, so all rights are reserved. You can read the code, but not reuse it without asking.
