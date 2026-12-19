import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { answerSchema, readSent, writeSent } from "../reports/answers";
import { sendEmail } from "./send";
import { answerEmail, lockedReportEmail, newReportEmail, receivedEmail } from "./templates";

const BAD = `<img src=x onerror="alert(1)">`;
const SITE = { siteName: "Recipe box", siteUrl: "https://recipebox.example" };
const report = { appUrl: "https://app.example", reportId: "r1", ticket: 7, siteName: "Recipe box", page: "/new", message: "Save does nothing", from: "", hasPicture: true };

beforeEach(() => {
  process.env.RESEND_API_KEY = "unit-test";
  process.env.RESEND_FROM = "BugButton <reports@app.example>";
});
afterEach(() => {
  mock.restoreAll();
  delete process.env.RESEND_API_KEY;
  delete process.env.RESEND_FROM;
});

/** Catches what would go to Resend. Nothing is sent. */
function catchMail(status = 200) {
  const sent: Record<string, unknown>[] = [];
  mock.method(globalThis, "fetch", async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)));
    return new Response("{}", { status });
  });
  mock.method(console, "error", () => undefined);
  return sent;
}

test("what visitors write goes into an email as text, never as markup", () => {
  const emails = [
    newReportEmail({ ...report, message: BAD, siteName: BAD, page: BAD, from: BAD }),
    lockedReportEmail({ appUrl: report.appUrl, siteName: BAD, page: BAD }),
    receivedEmail({ siteName: BAD, siteUrl: "https://recipebox.example" }),
    answerEmail({ ...SITE, siteName: BAD, template: "fixed", text: BAD, message: BAD }),
  ];
  for (const { html } of emails) assert.ok(!html.includes("<img src=x"));
});

test("a subject stays one line", () => {
  const { subject } = newReportEmail({ ...report, siteName: "Box\r\nBcc: everyone@example.com", message: "a\nb" });
  assert.doesNotMatch(subject, /[\r\n]/);
});

test("the email about a locked report does not give its words away", () => {
  const { subject, html, text } = lockedReportEmail({ appUrl: report.appUrl, siteName: "Recipe box", page: "/new" });
  assert.ok(![subject, html, text].join().includes(report.message));
});

test("a site name cannot change who the email comes from", async () => {
  const sent = catchMail();
  await sendEmail({ to: "a@example.com", subject: "s", html: "h", text: "t", fromName: `Box" <boss@bank.example>, "` });
  assert.match(String(sent[0].from), /^"[^"<>@]* via BugButton" <reports@app\.example>$/);
});

test("a failed email never breaks the product", async () => {
  const mail = { to: "a@example.com", subject: "s", html: "h", text: "t" };
  catchMail(500);
  assert.equal(await sendEmail(mail), false);
  mock.restoreAll();
  mock.method(console, "error", () => undefined);
  mock.method(globalThis, "fetch", async () => { throw new Error("offline"); });
  assert.equal(await sendEmail(mail), false);
  delete process.env.RESEND_API_KEY;
  assert.equal(await sendEmail(mail), false);
});

test("an answer is read back as it was sent, also one from before credits were taken out", () => {
  const answer = { template: "fixed", text: "It works again.\nThank you." } as const;
  assert.ok(answerSchema.safeParse(answer).success);
  for (const text of ["", " ", "x".repeat(801)]) assert.ok(!answerSchema.safeParse({ ...answer, text }).success);
  const sent = { template: "fixed", label: "It is fixed", text: answer.text };
  assert.deepEqual(readSent(writeSent(answer)), sent);
  assert.deepEqual(readSent(`fixed 50\n${answer.text}`), sent);
});
