# Eval notes

Write one line here when a case was wrong, or when a real model answer failed and the prompt changed.

The first committed report in `evals/results/latest.md` is the template fallback, graded by rules only. It is not a model run.

prv-02 uses a short JWT-shaped string (`eyJabcdefgh.CANARY99.CANARY99`). A longer one looks like a real token to the security scan, and the scan is a merge gate. The template still has to redact it.
