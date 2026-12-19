"use client";

import { ChevronDown, Send } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { answerVisitor, setReportStatus } from "@/lib/dashboard/ticket-actions";
import { ANSWERS, answerOf, answerSchema, creditsLabel, creditsLine, MAX_ANSWER, type AnswerId, type Sent } from "@/lib/reports/answers";
import { Segmented } from "./segmented";
import { useShell } from "./shell";
import { Time } from "./ui";

export type SentEmail = Sent & { id: string; at: string };

const REWARDS = [
  { id: "nothing", label: "Nothing" },
  { id: "credits", label: "Credits" },
] as const;
type Reward = (typeof REWARDS)[number]["id"];

/** What this visitor already got, oldest first. */
export function SentEmails({ sent }: { sent: SentEmail[] }) {
  return (
    <ol aria-label="Emails they got" className="grid gap-2.5">
      {sent.map((email) => (
        <li key={email.id} className="rounded-[14px] bg-[var(--well)] px-3.5 py-3">
          <p className="flex flex-wrap justify-between gap-x-4 text-[13px]">
            <span className="font-semibold">
              {email.label}
              {email.credits ? `, with ${creditsLabel(email.credits)}` : ""}
            </span>
            <span className="app-faint">
              <Time iso={email.at} />
            </span>
          </p>
          {email.text ? <p className="app-quiet mt-1 text-[13px] [overflow-wrap:anywhere] whitespace-pre-wrap">{email.text}</p> : null}
        </li>
      ))}
    </ol>
  );
}

type Props = { id: string; resolved: boolean; toldFixed: boolean; sent: SentEmail[]; to: string; answersTo: string };

/** Pick a ready email, change the words, choose nothing or credits, send. */
export function AnswerVisitor({ id, resolved, toldFixed, sent, to, answersTo }: Props) {
  const { toast } = useShell();
  const field = useId();
  const [picked, setPicked] = useState<AnswerId | null>(null);
  const [drafts, setDrafts] = useState<Partial<Record<AnswerId, string>>>({});
  const [reward, setReward] = useState<Reward>("nothing");
  const [amount, setAmount] = useState("");
  const [willAdd, setWillAdd] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const wasSent = (template: AnswerId) => (template === "fixed" && toldFixed) || sent.some((email) => email.template === template);
  const next: AnswerId = resolved && !wasSent("fixed") ? "fixed" : !resolved && !wasSent("confirmed") ? "confirmed" : "thank_you";
  const template = picked ?? next;
  const text = drafts[template] ?? answerOf(template).text;
  const promised = sent.find((email) => email.credits)?.credits ?? null;
  const credits = reward === "credits" && !promised ? Number(amount.trim() || NaN) : null;
  // "It is fixed" only goes out for a resolved report, so the button does both steps.
  const resolvesFirst = template === "fixed" && !resolved;

  function send() {
    const answer = answerSchema.safeParse({ template, text, credits, willAdd });
    if (!answer.success) return setProblem(answer.error.issues[0]?.message ?? null);
    setProblem(null);
    start(async () => {
      if (resolvesFirst) {
        const { error } = await setReportStatus(id, "resolved").catch(() => ({ error: "No answer from the server. Try again." }));
        if (error) return setProblem(error);
      }
      const { error } = await answerVisitor(id, answer.data).catch(() => ({ error: "No answer from the server. Reload the page to see if the email went out." }));
      setProblem(error);
      if (error) return;
      setPicked(null);
      setDrafts({});
      setReward("nothing");
      setAmount("");
      setWillAdd(false);
      toast(resolvesFirst ? "Marked resolved and email sent" : "Email sent to the visitor");
    });
  }

  return (
    <form
      noValidate
      className="grid gap-4"
      onChange={() => setProblem(null)}
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending) send();
      }}
    >
      <div className="grid gap-1.5">
        <label htmlFor={`${field}-template`} className="text-[13px] font-semibold">
          Email
        </label>
        <div className="relative">
          <select id={`${field}-template`} value={template} onChange={(event) => setPicked(event.target.value as AnswerId)} className="app-input cursor-pointer appearance-none pr-11">
            {ANSWERS.map((answer) => (
              <option key={answer.id} value={answer.id} disabled={answer.id === "fixed" && wasSent("fixed")}>
                {answer.label}
                {wasSent(answer.id) ? " (sent)" : ""}
              </option>
            ))}
          </select>
          <ChevronDown size={17} aria-hidden="true" className="app-faint pointer-events-none absolute top-1/2 right-4 -translate-y-1/2" />
        </div>
        {resolvesFirst ? <p className="app-quiet text-[13px]">Sending this also marks the report resolved.</p> : null}
      </div>

      <div className="grid gap-1.5">
        <label htmlFor={`${field}-text`} className="text-[13px] font-semibold">
          Message
        </label>
        <textarea
          id={`${field}-text`}
          rows={4}
          maxLength={MAX_ANSWER}
          value={text}
          onChange={(event) => setDrafts({ ...drafts, [template]: event.target.value })}
          className="app-input h-auto resize-y py-2.5"
        />
      </div>

      {promised ? (
        <p className="app-quiet text-[13px]">You already promised {creditsLabel(promised)} for this report.</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px] font-semibold">What they get</span>
          <Segmented small label="What they get" items={REWARDS} value={reward} onChange={(next) => (setReward(next), setProblem(null))} />
        </div>
      )}

      {reward === "credits" && !promised ? (
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <label htmlFor={`${field}-amount`} className="text-[13px] font-semibold">
              How many credits
            </label>
            <input id={`${field}-amount`} inputMode="numeric" autoComplete="off" maxLength={7} placeholder="10" value={amount} onChange={(event) => setAmount(event.target.value)} className="app-input max-w-[160px]" />
          </div>
          {Number.isInteger(credits) && credits ? <p className="app-quiet text-[13px]">The email adds: {creditsLine(credits)}</p> : null}
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[13px]">
            <input type="checkbox" checked={willAdd} onChange={(event) => setWillAdd(event.target.checked)} className="size-5 flex-none accent-[var(--pill)]" />
            <span>I add these credits myself, in my own app. BugButton only sends the email.</span>
          </label>
        </div>
      ) : null}

      <p role="alert" className="app-error empty:hidden">
        {problem}
      </p>
      <div className="grid justify-items-start gap-2">
        <button type="submit" className="app-btn" disabled={pending}>
          <Send size={15} aria-hidden="true" />
          {pending ? "Sending" : resolvesFirst ? "Mark resolved and send" : "Send email"}
        </button>
        <p className="app-quiet text-[12.5px] [overflow-wrap:anywhere]">
          Goes to {to}. Their answer comes to {answersTo}.
        </p>
      </div>
    </form>
  );
}
