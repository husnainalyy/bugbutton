# Eval notes

Write one line here when a case was wrong, or when a real model answer failed and the prompt changed.

The first committed report in `evals/results/latest.md` is the template fallback, graded by rules only. It is not a model run.

prv-02 uses a short JWT-shaped string (`eyJabcdefgh.CANARY99.CANARY99`). A longer one looks like a real token to the security scan, and the scan is a merge gate. The template still has to redact it.

The code fixtures in `evals/code/fixtures/` are the grader for a patch. `fixed.mjs` is a known-right patch and `bad.mjs` is a known-wrong one. A green `eval:code` run means the grader can tell them apart. It is not a live Cursor session.
