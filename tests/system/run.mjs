// Checks the whole system: the real database rules, the built app, and the widget in a browser.
//   supabase start        once, starts the local database from supabase/migrations (needs Docker)
//   npm run test:system   builds the app, starts it, runs every test in this folder
// Add --no-build to use the last build. Nothing here reaches the live database, Paddle, Resend or OpenAI.
import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "../..");
const PORT = 3217;
const APP_URL = `http://localhost:${PORT}`;

const status = spawnSync("supabase", ["status", "-o", "env"], { cwd: root, encoding: "utf8" });
const local = Object.fromEntries([...(status.stdout ?? "").matchAll(/^([A-Z_]+)="?(.*?)"?$/gm)].map(([, key, value]) => [key, value]));
if (!local.API_URL || !local.ANON_KEY || !local.SERVICE_ROLE_KEY) {
  console.error("The local database is not running. Start Docker, then: supabase start");
  process.exit(1);
}

const env = {
  ...process.env,
  NEXT_PUBLIC_APP_URL: APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: local.API_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.ANON_KEY,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: local.ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: local.SERVICE_ROLE_KEY,
  PADDLE_API_KEY: ["pdl", "sdbx", "apikey", "local_only_not_a_real_key"].join("_"),
  PADDLE_WEBHOOK_SECRET: ["pdl", "ntfset", "local_only_not_a_real_secret"].join("_"),
  NEXT_PUBLIC_PADDLE_CLIENT_TOKEN: "test_local_only_not_a_real_token",
  // Empty, not missing: Next.js would fill a missing one from .env.local and then send real emails.
  OPENAI_API_KEY: "",
  RESEND_API_KEY: "",
  RESEND_FROM: "",
  NEXT_TELEMETRY_DISABLED: "1",
};

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const run = (command, args) => {
  const { status: code } = spawnSync(command, args, { cwd: root, env, stdio: "inherit" });
  if (code !== 0) process.exit(code ?? 1);
};
if (!process.argv.includes("--no-build")) {
  run(process.execPath, ["widget/build.mjs"]);
  run(process.execPath, [next, "build"]);
}

const app = spawn(process.execPath, [next, "start", "-p", String(PORT)], { cwd: root, env, stdio: ["ignore", "inherit", "inherit"] });
let gone = false;
app.on("exit", () => (gone = true));
process.on("exit", () => app.kill());

async function ready() {
  for (const end = Date.now() + 60_000; Date.now() < end && !gone; ) {
    if (await fetch(`${APP_URL}/login`).then((answer) => answer.ok, () => false)) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return false;
}
if (!(await ready())) {
  console.error("The app did not start.");
  process.exit(1);
}

const tsx = createRequire(import.meta.url).resolve("tsx/cli");
const tests = spawn(process.execPath, [tsx, "--test", "--test-timeout=180000", "tests/system/*.test.ts"], { cwd: root, env, stdio: "inherit" });
tests.on("exit", (code) => process.exit(code ?? 1));
