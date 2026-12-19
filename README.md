# BugButton

Visitors report the bug. You paste the fix.

BugButton adds a "Report a bug" button to a website with one line of code. When a visitor reports a problem, the owner gets a screenshot, the errors from the page, and a prompt they can paste into their AI builder (Lovable, Cursor, Bolt or v0) to fix it. It is made for people who ship apps with AI and do not read the code.

**Live:** https://bugbutton.vercel.app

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

4. Run `npx serve` in that folder and open http://localhost:3000. Press "Save recipe", pull out the tab on the right side, write "Save does nothing" and press Send.
5. Open the report in your dashboard. It holds the screenshot, the error, the failed request, your click and the fix prompt.

**To see the paid side:** report 11 of a month is saved but locked. Choose Pro on the Billing page and pay with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC. Payments run in Stripe's test mode, so nothing is charged.

## Plans

| | Free | Pro: $9 a month or $84 a year |
| --- | --- | --- |
| Sites | 1 | Unlimited |
| Reports a month | 10 | 500 |
| Screenshot, errors and fix prompt | Yes | Yes |
| BugButton badge on the panel | Shown | Removed |
| Ticket board, priorities and notes | No | Yes |
| Ready emails to visitors | No | Yes |

## How it works

1. The widget (about 12 KB gzipped) remembers the last errors, failed requests and clicks in the page. Nothing leaves the page until the visitor presses Send.
2. Passwords, typed text, cookies and login tokens are never collected. Emails, keys and card numbers are taken out of the text in the browser, and again on the server.
3. The server checks the key, the address of the site and the limits, saves the report, and answers. The fix prompt and the emails are made after that.
4. The prompt is written by an OpenAI model. Without a key, or when the model does not answer, a template writes it.

Next.js 16, TypeScript, Tailwind 4, Supabase (Postgres, login, storage), Stripe in test mode, Resend, OpenAI, Vercel. The widget is plain TypeScript in a Shadow DOM.

## Run it on your computer

You need Node 22 or newer and a Supabase project of your own.

```sh
npm install
cp .env.example .env.local        # then fill in the values
npx supabase link                 # pick your project
npx supabase db push              # creates the tables, the rules and the private bucket
npm run dev                       # http://localhost:3000
```

In Supabase, turn off "Confirm email" and add `http://localhost:3000/auth/callback` to the redirect addresses.

| Variable | Needed for |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | The address in the install line and in emails |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Everything. An older project can use `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `SUPABASE_SERVICE_ROLE_KEY` | Receiving reports. Server only |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Prompts by a model. Optional, the template works without |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Payments. A live key is refused |
| `RESEND_API_KEY`, `RESEND_FROM` | Emails. Optional |
| `CRON_SECRET`, `MAIL_POSTAL_ADDRESS` | The daily tips by email. Optional |

For payments, run `npm run stripe:setup` once and keep `npm run stripe:listen` open next to the app.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The app, with a fresh widget |
| `npm run build` | The widget, then the production build |
| `npm run lint`, `npm run typecheck` | Code checks |
| `npm test` | Unit tests |
| `npm run test:system` | The whole app against a local database and a real browser. Needs Docker, see [ci.md](src/doc/ci.md) |
| `npm run eval -- --template` | Grades the fix prompt with 25 cases, without calling a model |
| `npm run eval:code` | Checks that the grader can tell a right patch from a wrong one |
| `npm run emails` | Writes every email to `.next/emails/index.html` to look at |

## Where things are

```
src/app/            pages: landing, login, dashboard, API
src/components/     the landing page and shared pieces
src/lib/            server code: reports, prompts, billing, emails, access
widget/             the button, built into public/widget.js
supabase/           database migrations
tests/system/       tests of the whole app
evals/              tests of the fix prompt
film/               the 15 second film on the landing page, drawn in code
src/doc/            the documents below
```

| Document | What is in it |
| --- | --- |
| [requirements.md](src/doc/requirements.md) | What the product does, for whom, and what it costs |
| [architecture.md](src/doc/architecture.md) | How it is built, and why |
| [design.md](src/doc/design.md) | Colors, type and the look of each part |
| [ci.md](src/doc/ci.md) | Tests, security checks and branches |
| [eval.md](src/doc/eval.md) | How the fix prompt is graded |
| [progress.md](src/doc/progress.md) | What is done, what is not checked yet, and what is open |

## Not built

A demo on the landing page that works without an account, a separate prompt for Lovable and for Cursor on the report page, and "Fix it" pull requests on GitHub.
