import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright";
import { admin, APP, newOwner, newReport, newSite, ok, until, type Owner } from "./help";

/* The whole loop in a real browser: an owner signs up and adds a site, a visitor reports a bug, the owner reads it. */
let browser: Browser;
let shop: Server;
let shopUrl: string;
let key = "";

before(async () => {
  // A visitor's site on another address, with a Save button that fails.
  shop = createServer((request, response) => {
    if (request.url?.startsWith("/api/")) return void response.writeHead(500, { "content-type": "application/json" }).end('{"error":"row level security"}');
    response.writeHead(200, { "content-type": "text/html" }).end(`<!doctype html><title>Recipe box</title><h1>New recipe</h1>
<input id="pass" type="password" aria-label="Password"><input id="note" aria-label="Note">
<button id="save" onclick="fetch('/api/recipes?token=in-the-url',{method:'POST'});console.error('Failed to save recipe')">Save recipe</button>
<script src="${APP}/widget.js" data-key="${key}" defer></script>`);
  });
  await new Promise<void>((resolve) => shop.listen(0, "127.0.0.1", resolve));
  shopUrl = `http://127.0.0.1:${(shop.address() as AddressInfo).port}`;
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined });
});
after(async () => {
  await browser?.close();
  shop?.close();
});

/** A clean browser window that remembers what went wrong in it. */
async function openWindow() {
  const context = await browser.newContext();
  context.setDefaultTimeout(30_000);
  const page = await context.newPage();
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  return { page, problems };
}

/** The owner's login, for a browser window. */
const cookiesOf = (owner: Owner) =>
  owner.cookie.split("; ").map((pair) => ({ name: pair.slice(0, pair.indexOf("=")), value: pair.slice(pair.indexOf("=") + 1), url: APP }));

async function report(page: Page, message: string) {
  await page.getByRole("button", { name: "Report a bug" }).click();
  await page.getByPlaceholder("I pressed Save and nothing happened.").fill(message);
  await page.getByRole("button", { name: "Take the screenshot out" }).waitFor(); // the screenshot is ready
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await page.getByText("Thank you. We will take a look.").waitFor();
}

test("sign up, add a site, get a report, read its fix prompt, log out", async () => {
  const { page, problems } = await openWindow();
  const email = `browser-${randomUUID()}@example.com`;

  await page.goto(`${APP}/signup`);
  await page.getByLabel("Email address").fill(email);
  await page.locator('input[name="password"]').fill("a long enough password");
  await page.locator('button[type="submit"].primary').click();
  await page.waitForURL(`${APP}/dashboard`);

  // A new account starts with its own zeros and the form for its first site.
  const figures = page.getByRole("region", { name: "Key figures" }).getByRole("article");
  assert.deepEqual(await figures.locator("h2 + div p:first-child").allInnerTexts(), ["0", "0", "0", "0%"]);
  await page.getByText("No reports yet").waitFor();
  await page.getByText("0 reports so far this year").waitFor();
  await page.getByLabel("Name", { exact: true }).fill("Recipe box");
  await page.getByLabel("Address", { exact: true }).fill(shopUrl);
  await page.getByRole("button", { name: "Add site" }).click();
  await page.waitForURL(/\/dashboard\/sites\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").at(-1) ?? "";
  const site = ok(await admin.from("sites").select("*").eq("id", id).single());
  key = site.public_key;
  assert.ok((await page.content()).includes(key), "the install line shows the key");

  const visitor = await openWindow();
  await visitor.page.goto(shopUrl);
  await visitor.page.locator("#pass").fill("typed-password");
  await visitor.page.locator("#note").fill("typed-note");
  await visitor.page.locator("#save").click();
  await report(visitor.page, "Save does nothing");
  assert.deepEqual(visitor.problems, []);

  const saved = await until("the report with its prompt", async () => {
    const [row] = ok(await admin.from("reports").select("*").eq("site_id", id));
    return row?.fix_prompt ? row : null;
  });
  const row = JSON.stringify(saved);
  assert.match(row, /Failed to save recipe/);
  assert.match(row, /"path":"\/api\/recipes"/);
  assert.match(row, /"text":"Save recipe"/);
  assert.doesNotMatch(row, /typed-password|typed-note|in-the-url/, "what people type is never collected");
  assert.ok(saved.screenshot_path, "the screenshot came along");

  await page.goto(`${APP}/dashboard/reports/${saved.id}`);
  await page.getByRole("heading", { name: "Save does nothing" }).waitFor();
  await page.getByText("Failed to save recipe").first().waitFor();
  const picture = page.getByAltText("Screenshot of the page when the report was sent");
  await until("the screenshot on the page", () => picture.evaluate((image: HTMLImageElement) => image.naturalWidth > 0));
  await page.getByRole("button", { name: "Mark resolved" }).click();
  await until("the new status", async () => ok(await admin.from("reports").select("status").eq("id", saved.id).single()).status === "resolved");
  assert.deepEqual(problems, []);

  await page.context().clearCookies();
  await page.goto(`${APP}/dashboard`);
  await page.waitForURL(/\/login\?next=/);
});

test("a wrong password does not get in, the right one does", async () => {
  const owner = await newOwner();
  await newSite(owner);
  const { page } = await openWindow();
  const login = async (password: string) => {
    await page.getByLabel("Email address").fill(owner.email);
    await page.locator('input[name="password"]').fill(password);
    await page.locator('button[type="submit"].primary').click();
  };
  await page.goto(`${APP}/login?next=/dashboard/reports`);
  await login("not the password");
  await page.getByRole("alert").filter({ hasText: "do not match" }).waitFor();
  await login(owner.password);
  await page.waitForURL(`${APP}/dashboard/reports`);
});

test("a cancelled Pro says until when it stays", async () => {
  const owner = await newOwner("pro");
  await newSite(owner);
  ok(await admin.from("subscriptions").update({ status: "ending", current_period_end: "2027-12-18T09:00:00Z" }).eq("user_id", owner.id).select());
  const { page, problems } = await openWindow();
  await page.context().addCookies(cookiesOf(owner));
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 700 });
    await page.goto(`${APP}/dashboard`);
    await page.getByRole("link", { name: "Pro until 18 Dec 2027" }).waitFor();
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(wide <= width, `the dashboard is ${wide}px wide on a ${width}px screen`);
  }
  await page.getByRole("button", { name: "Your account" }).click();
  await page.getByRole("navigation", { name: "Your account" }).getByText("Pro until 18 Dec 2027").waitFor();
  assert.deepEqual(problems, []);
});

test("on Free with more sites, the owner sees which one is on and can switch", async () => {
  const owner = await newOwner("pro");
  const [first, second] = [await newSite(owner, "Recipe box"), await newSite(owner, "Garden app")];
  const { page, problems } = await openWindow();
  await page.context().addCookies(cookiesOf(owner));

  ok(await admin.from("subscriptions").update({ status: "ending", current_period_end: "2027-12-18T09:00:00Z" }).eq("user_id", owner.id).select());
  await page.goto(`${APP}/dashboard/sites`);
  await page.getByRole("heading", { name: "Pro ends on 18 Dec 2027. Then Recipe box stays on." }).waitFor();

  ok(await admin.from("subscriptions").update({ plan: "free", status: "canceled" }).eq("user_id", owner.id).select());
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(`${APP}/dashboard/sites`);
  await page.getByRole("heading", { name: "Recipe box is on. Free covers one site." }).waitFor();
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= 320, "it fits a phone");
  await page.getByRole("button", { name: "Use this site on Free: Garden app" }).click();
  await page.getByRole("heading", { name: "Garden app is on. Free covers one site." }).waitFor();

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("link", { name: "Recipe box" }).click();
  await page.waitForURL(`${APP}/dashboard/sites/${first.id}`);
  const paused = page.getByRole("region", { name: "This site is paused" });
  await paused.getByRole("button", { name: "Use this site: Recipe box" }).click();
  await paused.waitFor({ state: "detached" });
  await page.goto(`${APP}/dashboard/sites/${second.id}`);
  await paused.waitFor();
  assert.deepEqual(problems, []);
});

test("settings are saved: name, emails, light or dark, password", async () => {
  const owner = await newOwner();
  const { page, problems } = await openWindow();
  await page.context().addCookies(cookiesOf(owner));
  await page.goto(`${APP}/dashboard/settings`);
  const pane = (name: string) => page.getByRole("region", { name, exact: true });
  for (const fact of ["Free plan", "0 of 10", "Email and password"]) await pane("Your account").getByText(fact, { exact: true }).waitFor();

  await pane("Profile").getByLabel("Name").fill("Sara Khan");
  await pane("Profile").getByRole("button", { name: "Save" }).click();
  await pane("Your account").getByRole("heading", { name: "Sara Khan" }).waitFor();
  await pane("Emails").getByRole("switch", { name: "New reports" }).click();
  await page.getByText("Email choices saved").waitFor();
  await pane("Appearance").getByRole("button", { name: "Dark" }).click();

  const next = "another long password";
  const change = async (current: string) => {
    await page.getByLabel("Current password").fill(current);
    await page.getByLabel("New password").fill(next);
    await page.getByRole("button", { name: "Save the new password" }).click();
  };
  await change("not the password");
  await page.getByText("Your current password is not right.").waitFor();
  await change(owner.password);
  await page.getByText("Password changed").waitFor();

  for (const width of [1280, 768, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(`${APP}/dashboard/settings`);
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth)) <= width, `settings fit ${width}px`);
  }
  assert.equal(await page.getByRole("switch", { name: "New reports" }).getAttribute("aria-checked"), "false");
  assert.equal(await page.getByRole("switch", { name: "Monthly limit" }).getAttribute("aria-checked"), "true");
  assert.equal(await page.getByRole("button", { name: "Dark", exact: true }).getAttribute("aria-pressed"), "true");
  assert.deepEqual(problems, []);
});

test("the public pages open without an error", async () => {
  const { page, problems } = await openWindow();
  for (const route of ["/", "/login", "/signup", "/docs/install", "/privacy", "/terms", "/refunds"]) {
    const answer = await page.goto(`${APP}${route}`);
    assert.equal(answer?.status(), 200, route);
    await page.locator("h1").first().waitFor();
  }
  assert.deepEqual(problems, []);
});

test("the public pages fit a phone", async () => {
  const { page } = await openWindow();
  for (const route of ["/", "/login", "/signup", "/docs/install", "/privacy", "/terms", "/refunds"]) {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto(`${APP}${route}`);
    await page.locator("h1").first().waitFor();
    for (const width of [320, 360, 390]) {
      await page.setViewportSize({ width, height: 700 });
      const wide = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(wide <= width, `${route} is ${wide}px wide on a ${width}px phone`);
    }
  }
  // The menu is the only way to sign up from the header of a phone.
  await page.goto(APP);
  const menu = page.getByRole("dialog", { name: "Menu" });
  await until("the menu opens", async () => {
    await page.getByRole("button", { name: "Menu" }).click();
    return menu.isVisible();
  });
  await menu.getByRole("link", { name: "Start free" }).click();
  await page.waitForURL("**/signup");
});

test("the demo shows the whole loop without an account", async () => {
  const before = ok(await admin.from("reports").select("id")).length;
  // Once with the buttons the arrow points at, once with only Next.
  for (const { onlyNext, ...size } of [{ width: 1280, height: 800, onlyNext: false }, { width: 360, height: 640, onlyNext: true }]) {
    const { page, problems } = await openWindow();
    await page.setViewportSize(size);
    await page.goto(APP);
    assert.equal(await page.locator("[data-hero-cta]").getByRole("link").count(), 1, "the demo is the only button in the hero");
    await page.getByRole("link", { name: "Try the demo" }).click();
    const demo = page.getByRole("dialog", { name: "BugButton demo" });
    const scene = (name: string) => demo.getByRole("heading", { name }).waitFor();
    const app = page.frameLocator('iframe[title="Recipe box, an example app"]');
    const press = async (name: string) => {
      const button = app.getByRole("button", { name, exact: true });
      await until(`${name} in view without scrolling`, async () => {
        const place = await button.boundingBox();
        return place && place.y >= 0 && place.y + place.height <= size.height;
      });
      await (onlyNext ? demo.getByRole("button", { name: "Next" }) : button).click();
    };

    await scene("This app has a bug");
    await press("Save recipe");
    await scene("It failed, and the owner has no idea");
    await press("Report a bug");
    await scene("The words are in");
    await app.getByRole("button", { name: "Take the screenshot out" }).waitFor();
    await press("Send");

    await scene("You see what broke");
    await demo.getByAltText("The screenshot that came with the report").waitFor();
    await demo.getByText("POST /api/recipes 500").waitFor();
    await demo.getByRole("button", { name: "Next" }).click();
    await scene("Your fix is written");
    assert.match(await demo.innerText(), /Evidence: Failed to save recipe/, "the prompt holds the error");

    await demo.getByRole("button", { name: "Back" }).click();
    await scene("You see what broke");
    await demo.getByRole("button", { name: "Next" }).click();
    await demo.getByRole("button", { name: "Paste the fix" }).click();
    await scene("Fixed. Save it again");
    await press("Save recipe");
    await scene("10 reports are free");
    assert.equal(await demo.getByRole("link", { name: "Start free" }).getAttribute("href"), "/signup");
    assert.match((await demo.getByRole("link", { name: "Get Pro" }).getAttribute("href")) ?? "", /^\/signup\?next=/);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), size.width);

    await page.goBack();
    await demo.waitFor({ state: "detached" });
    assert.deepEqual(problems, []);
    await page.context().close();
  }
  assert.equal(ok(await admin.from("reports").select("id")).length, before, "the demo saves nothing");
});

test("the demo goes on when Save is pressed before the example app has loaded", async () => {
  const { page, problems } = await openWindow();
  let load = () => {};
  const pressed = new Promise<void>((resolve) => (load = resolve));
  await page.route("**/widget.js", async (route) => {
    await pressed; // a slow network
    await route.continue();
  });
  await page.goto(`${APP}/#demo`, { waitUntil: "commit" });
  const demo = page.getByRole("dialog", { name: "BugButton demo" });
  await page.frameLocator('iframe[title="Recipe box, an example app"]').getByRole("button", { name: "Save recipe", exact: true }).click();
  load();
  await demo.getByRole("heading", { name: "It failed, and the owner has no idea" }).waitFor();
  assert.deepEqual(problems, []);
});

test("an email to a visitor that cannot go out says so, keeps the words and leaves no history", async () => {
  const owner = await newOwner("pro");
  const { id } = await newReport(owner, (await newSite(owner)).id, { reporter_email: "ali@example.com" });
  const { page, problems } = await openWindow();
  await page.context().addCookies(cookiesOf(owner));
  await page.goto(`${APP}/dashboard/reports/${id}`);

  await page.getByLabel("Email", { exact: true }).selectOption({ label: "Ask for more details" });
  const message = page.getByLabel("Message", { exact: true });
  assert.match(await message.inputValue(), /What did you press/, "the ready words are there");
  await message.fill("Which browser do you use?");
  await page.getByRole("button", { name: "Send email" }).click();
  await page.getByText("The email could not be sent. Try again in a minute.").waitFor(); // the tests have no email service
  assert.equal(await message.inputValue(), "Which browser do you use?");
  assert.equal(ok(await admin.from("report_events").select("id").eq("report_id", id)).length, 0);
  assert.deepEqual(problems, []);
});
