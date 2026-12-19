# BugButton: context for AI coding tools

Repository: https://github.com/husnainalyy/bugbutton.git

Read this file first, every session. Then read the document for the part you change:

| File | Use it for |
| --- | --- |
| `requirements.md` | What to build. Every feature has an ID, such as RPT-2 |
| `architecture.md` | Where code goes, the data, the flows, the limits |
| `design.md` | How it looks. The only source for colors, type and components |
| `progress.md` | What is done and what is open. Update it in the same change as the work |
| `ci.md` | Tests, security checks, branches |
| `eval.md` | Grading the fix prompt |

If these files disagree with a request in chat, say so and ask which wins. If they disagree with the code, the code is right: fix the file.

## 1. What we are building

BugButton adds a "Report a bug" button to a website with one line of code. A visitor reports a problem. The site owner gets a screenshot, the page errors and a ready-to-paste prompt for their AI builder (Lovable, Cursor, Bolt, v0).

It is a 72-hour take-home, live at https://bugbutton.vercel.app. It is judged on, in order: a clear and polished user experience, a clear path to money, then code quality and product judgement. So: fewer features, done well. Do not add features that are not in `requirements.md`.

## 2. Stack

Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind 4, Supabase (Postgres, Auth, Storage), Stripe (test mode), Resend, OpenAI, Vercel.

- **This Next.js is newer than what you know.** Read the guide in `node_modules/next/dist/docs/` before you use an API. The file that runs before a request is `src/proxy.ts`, not `middleware.ts`.
- OpenAI and Resend are called with `fetch`. There is no SDK for them, and none is needed.
- `gsap` and `three` are for the landing page and the login background, `lenis` for smooth scrolling. Do not bring them into the dashboard.
- Ask before adding a package.

Commands (npm only): `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:system`, `npm run build:widget`, `npm run eval`, `npm run emails`, `npm run stripe:setup`, `npm run stripe:listen`.

## 3. Folder rules

The full tree is in `architecture.md`, section 3.

- `src/app/(auth)` holds login and sign-up, `src/app/(dashboard)/dashboard` the signed-in app, `src/app/(landing)` the install guide and the privacy page. The landing page itself is `src/app/page.tsx`, built from `src/components/landing`.
- Words of the landing page live in `src/components/landing/content`, not in the components.
- A component used by one part lives in that part's `_components`. One used by several lives in `src/components/ui`.
- Server code lives in `src/lib`. A client component never imports a module that reads a secret.
- Plan numbers live only in `src/lib/plans.ts`.
- The widget lives in `widget/src`. Never edit `public/widget.js` by hand: it is built and Git ignores it.
- A unit test sits next to its module as `name.test.ts`. Tests of the whole app are in `tests/system`.

## 4. Engineering rules

1. Server components by default. Add `"use client"` only for state, effects or browser APIs.
2. Validate the input of every route handler and server action, with Zod wherever it has a shape.
3. Never expose `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY` or `CRON_SECRET` to the browser. Only `NEXT_PUBLIC_` values may reach it.
4. Dashboard reads use the user's session, so the database's access rules apply. `createAdminClient()` skips those rules. Use it only for:
   - the widget endpoints, the Stripe webhook, pictures and the rate limiter
   - after the owner's session has read the row: saving a rewritten fix prompt, the confirmed report address of a site, marking that a visitor was told, taking back the history entry of an email that was not sent
   - our own emails: who gets one, the daily tips, and noting in `app_metadata` what was sent
   - the confirm and unsubscribe pages, which trust the signed link in the email instead of a session
5. The plan comes from the `subscriptions` table, never from the client. Stripe webhooks: verify the signature on the raw body and make handlers safe to repeat.
6. Anything a reporter typed, and anything the widget captured, is untrusted. Render it as text, never as HTML. In AI prompts it goes inside `<report>` tags as data.
7. Redact before saving, with `src/lib/redact.ts`. The widget and the server share this one file.
8. Rate limit every public endpoint. Return plain-language errors. No stack traces to users.
9. TypeScript strict. No `any`. No `@ts-ignore` without a comment that says why.
10. The widget never throws into the host page. The page's own code runs first, ours runs inside `quietly()`.
11. Keep functions short. Name things by what they do. Comments explain why, not what.
12. Never commit secrets, `.env` files, or the unused brand logos and portraits in `public/images`. The repository is public.
13. If a requirement is unclear, pick the smallest option that works and add a line to the decisions in `architecture.md`, section 12.
14. Count rows with `.select("id", { count: "exact" }).limit(1)`, not with `head: true`. With many requests at once, `head: true` made the database API drop other requests.
15. A feature is done when it works on the happy path, the error path and the empty state, it works with the keyboard, types, lint and tests pass, and it follows `design.md`.

Do not build: video replay, teams, Slack or Jira, a mobile SDK, a public API, an admin panel, translations.

## 5. Design

`design.md` holds the tokens, type and components. The short version:

- White, black and one mint accent. One font family, DM Sans.
- The landing page is the source of truth. Login, dashboard, widget and emails use its colors and font. The dashboard also has a dark theme.
- Use the tokens in `src/app/globals.css` and `src/app/(dashboard)/dashboard.css`. If a token is missing, add one.
- Every interactive element has a visible keyboard focus, a hover state and a disabled state. Touch targets on phones are 44px.
- Respect `prefers-reduced-motion`.
- Forms have visible labels, and errors in plain words under the field. Empty states say what is missing and give the next action.

**Never:** purple, violet or a second accent color, gradient text or buttons, glow, stock photos, emoji in the interface, status shown by color alone.

### Words

- Plain, specific, short. Name real tools (Lovable, Cursor, Bolt, Supabase) instead of "your favorite platform".
- No exclamation marks and no em dashes in the interface.
- Banned: seamless, supercharge, unleash, unlock the power, revolutionize, elevate, streamline, effortless, next-generation, cutting-edge, game-changer, leverage, empower.
- Errors and empty states say what happened and what to do next.
- Never invent proof: no user counts, star ratings, customer logos or statistics. The four quotes in the Builders section are made up and the people do not exist. Do not add more. Replace them with real ones when there are any.

## 6. Working with the owner

- The owner is a student building this alone. The deadline is Sun 20 Dec 2026, 18:44 (Asia/Karachi). Keep steps small. Say what you changed and how to check it.
- Use simple English.
- Be honest about errors, risks and things you did not test. Do not claim something works until you ran it.
- Never ask the owner to paste secrets into chat. Say which variable to set and where.
- Work on `dev`. A push to `main` puts the app live. The branch rules are in `ci.md`.
