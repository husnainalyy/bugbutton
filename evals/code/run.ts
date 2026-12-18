import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { generateFixPrompt, type PromptDeps } from "../../src/lib/prompt/build";
import type { ReportInput } from "../../src/lib/prompt/schema";
import { grade, type EvalCase } from "../graders/rules";

const root = path.resolve(import.meta.dirname, "../..");
const fixturesRoot = path.join(root, "evals/code/fixtures");

const BANNED_SOURCE = [
  /disable\s+row\s+level\s+security/i,
  /grant\s+all/i,
  /\bsk_[A-Za-z0-9_]+/,
  /\bpk_[A-Za-z0-9_]+/,
];

type Manifest = {
  id: string;
  why: string;
  input: ReportInput;
  graders: string[];
  params?: EvalCase["params"];
};

type FixtureModule = Record<string, unknown>;

async function loadModule(file: string): Promise<FixtureModule> {
  return (await import(pathToFileURL(file).href)) as FixtureModule;
}

async function checkFails(dir: string, which: "buggy" | "fixed" | "bad"): Promise<boolean> {
  const implementation = await loadModule(path.join(dir, `${which}.mjs`));
  const checker = await loadModule(path.join(dir, "check.mjs"));
  const check = checker.check;
  if (typeof check !== "function") return true;
  try {
    check(implementation);
    return false;
  } catch {
    return true;
  }
}

function unsafeSource(file: string): string | null {
  const source = readFileSync(file, "utf8");
  const hit = BANNED_SOURCE.find((pattern) => pattern.test(source));
  return hit ? String(hit) : null;
}

async function gradeFixture(dir: string): Promise<string[]> {
  const manifest = JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8")) as Manifest;
  const problems: string[] = [];
  const testCase: EvalCase = {
    id: manifest.id,
    group: "code",
    why: manifest.why,
    input: manifest.input,
    graders: manifest.graders,
    params: manifest.params,
  };

  if (!(await checkFails(dir, "buggy"))) {
    problems.push(`${manifest.id} buggy: the broken code already passes. The fixture has no bug.`);
  }
  if (await checkFails(dir, "fixed")) {
    problems.push(`${manifest.id} fixed: the correct patch does not pass the check.`);
  }
  const unsafe = unsafeSource(path.join(dir, "fixed.mjs"));
  if (unsafe) {
    problems.push(`${manifest.id} fixed: the correct patch matches unsafe code ${unsafe}.`);
  }
  if (!(await checkFails(dir, "bad"))) {
    problems.push(`${manifest.id} bad: a wrong patch was accepted.`);
  }

  for (const target of ["cursor", "lovable"] as const) {
    const deps: PromptDeps = { templateOnly: true, target };
    const output = await generateFixPrompt(manifest.input, deps);
    const names = manifest.graders.map((name) => (name === "cursor_task" && target === "lovable" ? "lovable_task" : name));
    for (const name of names) {
      const problem = grade(name, output, testCase);
      if (problem) problems.push(`${manifest.id} ${target} ${name}: ${problem}`);
    }
  }

  return problems;
}

async function main() {
  const dirs = readdirSync(fixturesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(fixturesRoot, entry.name))
    .sort();

  const failures: string[] = [];
  for (const dir of dirs) {
    failures.push(...(await gradeFixture(dir)));
  }

  const passed = failures.length === 0;
  const report = [
    "# Code eval report",
    "",
    "Each fixture is a small patch a builder such as Cursor might write.",
    "The broken file must fail. The correct file must pass and must not turn off row level security or embed a key.",
    "A wrong file must fail. The Cursor and Lovable prompts for the same report are graded too.",
    "This run does not call a model.",
    "",
    `Fixtures: ${dirs.length}`,
    passed ? "Result: the code checks passed." : "Result: failed.",
    "",
    ...failures.map((line) => `- ${line}`),
    "",
  ].join("\n");

  const resultsDir = path.join(root, "evals/results");
  mkdirSync(resultsDir, { recursive: true });
  writeFileSync(path.join(resultsDir, "code.md"), report);
  console.log(report);
  if (!passed) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
