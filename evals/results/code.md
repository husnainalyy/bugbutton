# Code eval report

Each fixture is a small patch a builder such as Cursor might write.
The broken file must fail. The correct file must pass and must not turn off row level security or embed a key.
A wrong file must fail. The Cursor and Lovable prompts for the same report are graded too.
This run does not call a model.

Fixtures: 5
Result: the code checks passed.

