# BugButton CI

Repository: https://github.com/husnainalyy/bugbutton.git

Three workflows run side by side on every push and every pull request to `dev`, `staging` and `main`.

| Workflow | Required check | What it answers |
| --- | --- | --- |
| `security.yml` | Security Scan | Is there a leaked secret, unsafe code or a weak package? |
| `tests.yml` | BugButton Tests | Does each part work, and do they work together? |
| `ci.yml` | BugButton Build | Does it lint, build and typecheck? |

None of them needs a secret. `eval.yml` is separate: it grades the live model, costs credit and is started by hand (`src/doc/eval.md`).

## Security

It also runs every Monday, because new weaknesses are found in code that did not change. Every step runs even when one fails, so one run shows everything.

- **TruffleHog** looks for working secrets in the whole git history. `--fail` matters: without it, it prints the secret and the job stays green.
- **Semgrep** looks for unsafe code.
- **npm audit** and **Trivy** look for known HIGH and CRITICAL weaknesses in the packages. Trivy only fails when a fixed version exists.
- **npm signatures** checks that each package is the one its maker published.
- **actionlint** and **zizmor** check the workflows themselves.
- **CodeQL** is its own job. It follows visitor input through the code. Findings are listed on GitHub under Security > Code scanning. They do not turn the job red.

Scanner versions are pinned in `security.yml`, and every action is pinned to a commit.

## Tests

"BugButton Tests" is green only when both jobs before it are.

**Unit Tests** run `npm test`, then two evals that do not call OpenAI. `npm run eval -- --template --no-judge --runs 1` grades the template prompt. `npm run eval:code` grades a small patch: the bug must still fail, the right patch must pass, and a wrong patch must not.

**System Tests** start a real Supabase from `supabase/migrations`, build the app, start it and test it from outside:

| File in `tests/system` | What it checks |
| --- | --- |
| `database.test.ts` | Access rules, the site limit, ticket numbers, private pictures |
| `api.test.ts` | Widget and report endpoints, cleaning, limits, Stripe signature, daily run, unsubscribe, export |
| `billing.test.ts` | Pro opens locked reports, the end of Pro locks them again |
| `security.test.ts` | Login on every dashboard page, other people's data, locked words, redirects, headers, secrets in browser files |
| `browser.test.ts` | Sign up, add a site, send a report with the widget, read it, log in with a wrong and a right password |

On your own computer, with Docker running:

```sh
supabase start
npx playwright install chromium   # or put BROWSER_CHANNEL=chrome before the next line
npm run test:system
supabase stop
```

They refuse to run on any address but localhost. The keys for Stripe, Resend and OpenAI are replaced, also when `.env.local` has real ones, so no email goes out and nothing is charged.

Not covered, because the tests never leave the machine: Stripe's payment page, Google and GitHub login, how emails look in an inbox, and what the live model writes.

## Branches

| Branch | What it is |
| --- | --- |
| `main` | The branch that ships. The landing page is here. |
| `staging` | The branch used to promote a finished slice before `main`. |
| `dev` | The branch for the next work: auth, then the dashboard. |

Open the work on `dev`. Open a pull request into `staging` or `main`. Merge when Security Scan, BugButton Tests, and BugButton Build are green. GitHub requires exactly these three names before `main`, so keep them when a workflow changes. Do not push past a red check.

The first commit went straight to `main` because the GitHub repository was empty and the landing was already finished. From here, new work goes through a pull request so this pipeline is the merge gate.
