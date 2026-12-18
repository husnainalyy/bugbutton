# BugButton CI

Repository: https://github.com/husnainalyy/bugbutton.git

The workflow is `.github/workflows/ci.yml`. It runs on every push and every pull request to `dev`, `staging`, and `main`. A change is ready to merge only when all three jobs are green.

## Jobs

They run in order. A later job does not start if the one before it fails.

1. **Security Scan.** TruffleHog checks the git history for verified secrets. Semgrep runs the default SAST rules and fails the job on a finding.
2. **BugButton Tests.** `npm ci`, then `npm run lint`, then `npm test` (Node's own test runner), then two evals. `npm run eval -- --template --no-judge --runs 1` grades the template Sara gets when the model is off. `npm run eval:code` grades a small patch the way we would grade code written from that prompt: the bug must still fail, the right patch must pass, and a wrong patch must not. Neither command calls OpenAI. The model judge is a separate manual workflow, `.github/workflows/eval.yml`, described in `src/doc/eval.md`.
3. **BugButton Build.** `npm run build`, then `npm run typecheck`, then Trivy. Trivy looks at libraries only and fails the job on a fixed CRITICAL or HIGH vulnerability in the lockfile. Secrets stay with TruffleHog. The eval fixtures contain fake keys on purpose, and a second secret scan would fail the build for that.

The app is Next.js and deploys on Vercel. There is no Docker image, so the build job compiles the app with `next build` and Trivy scans the repository. That is the production build this code actually ships.

## Branches

| Branch | What it is |
| --- | --- |
| `main` | The branch that ships. The landing page is here. |
| `staging` | The branch used to promote a finished slice before `main`. |
| `dev` | The branch for the next work: auth, then the dashboard. |

Open the work on `dev`. Open a pull request into `staging` or `main`. Merge when Security Scan, BugButton Tests, and BugButton Build are green. Do not push past a red check.

The first commit went straight to `main` because the GitHub repository was empty and the landing was already finished. From here, new work goes through a pull request so this pipeline is the merge gate.
