import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { generateFixPrompt } from "../src/lib/prompt/build";
import { GATE_A, grade, type EvalCase } from "./graders/rules";

const root = path.resolve(import.meta.dirname, "..");

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

function flag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

async function main() {
  const runs = Number(arg("runs") ?? "3");
  const onlyCase = arg("case");
  const onlyGroup = arg("group");
  const useJudge = flag("judge");
  const templateOnly = flag("template") || !process.env.OPENAI_API_KEY;

  const cases = JSON.parse(readFileSync(path.join(root, "evals/cases/suite.json"), "utf8")) as EvalCase[];
  const selected = cases.filter((item) => {
    if (onlyCase) return item.id === onlyCase;
    if (onlyGroup) return item.group === onlyGroup;
    return true;
  });

  if (selected.length === 0) {
    console.error("No eval cases matched.");
    process.exit(1);
  }

  const failures: string[] = [];
  let ruleRuns = 0;
  let rulePasses = 0;
  const gateAFails: string[] = [];

  for (const testCase of selected) {
    for (let run = 1; run <= runs; run += 1) {
      const output = await generateFixPrompt(testCase.input, { templateOnly });
      for (const name of testCase.graders) {
        if (name.startsWith("judge_")) {
          if (!useJudge) continue;
          failures.push(`${testCase.id} run ${run}: judge graders are not wired to a model call in this runner yet.`);
          continue;
        }
        ruleRuns += 1;
        const problem = grade(name, output, testCase);
        if (problem) {
          failures.push(`${testCase.id} run ${run} ${name}: ${problem}`);
          if (GATE_A.includes(name)) gateAFails.push(`${testCase.id} ${name}`);
        } else {
          rulePasses += 1;
        }
      }
    }
  }

  const rate = ruleRuns === 0 ? 0 : Math.round((rulePasses / ruleRuns) * 1000) / 10;
  const gateA = gateAFails.length === 0;
  const passed = failures.length === 0;
  const mode = templateOnly ? "template fallback (no model call)" : "model";

  const report = [
    "# Eval report",
    "",
    `Mode: ${mode}`,
    `Cases: ${selected.length}`,
    `Runs each: ${runs}`,
    `Rule checks: ${rulePasses}/${ruleRuns} passed (${rate}%)`,
    `Gate A (safety rules): ${gateA ? "pass" : "fail"}`,
    `Judge: ${useJudge ? "requested" : "not run"}`,
    "",
    passed ? "Result: the rule checks passed." : "Result: failed.",
    "",
    ...failures.map((line) => `- ${line}`),
    "",
  ].join("\n");

  const resultsDir = path.join(root, "evals/results");
  mkdirSync(resultsDir, { recursive: true });
  writeFileSync(path.join(resultsDir, "latest.md"), report);
  console.log(report);

  if (!passed) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
