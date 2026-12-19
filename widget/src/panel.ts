import type { WidgetConfig } from "../../src/lib/widget/config";
import { browser, describePage, findAccount, type Account } from "./about";
import { seen } from "./capture";
import { h, icon } from "./dom";
import { pickElement, type Picked } from "./picker";
import { addedPicture, pagePicture } from "./pictures";

export type Draft = {
  message: string;
  kind: string;
  name: string;
  email: string;
  account: Account | null;
  picked: Picked | null;
  screenshot: Blob | null;
  pictures: Blob[];
};
/** Null when it was sent, otherwise a sentence that says what went wrong. */
export type Send = (draft: Draft) => Promise<string | null>;

type Options = {
  config: WidgetConfig;
  badge: string | null;
  root: HTMLElement;
  inline: boolean;
  /** The dashboard's preview takes no pictures and sends nothing. */
  preview: boolean;
  /** Words that are already filled in. Then only Send is left to press. */
  starter?: string;
  send: Send;
  onClose: () => void;
};

const KINDS = [
  ["broken", "It broke"],
  ["looks_wrong", "Looks wrong"],
  ["idea", "Idea"],
] as const;
const MAX_ADDED = 2;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function createPanel({ config, badge, root, inline, preview, starter = "", send, onClose }: Options) {
  let kind: string = KINDS[0][0];
  let screenshot: Blob | null = null;
  let picked: Picked | null = null;
  let pictures: Blob[] = [];
  let account: Account | null = null;
  let shotRound = 0;

  const panel = h("section", { class: `panel ${inline ? "inline" : "float"}`, role: inline ? "form" : "dialog", "aria-label": config.title, "data-side": config.side });

  // What went wrong
  const message = h("textarea", { name: "message", rows: 4, maxlength: 1000, placeholder: "I pressed Save and nothing happened.", "data-short": Boolean(starter), "aria-label": config.title, "aria-describedby": "bb-bad" });
  message.value = starter;
  const problem = h("p", { class: "bad", id: "bb-bad", role: "alert", hidden: true });
  const quiet = () => {
    problem.hidden = true;
    for (const input of [message, email]) input.removeAttribute("aria-invalid");
  };
  const complain = (text: string, field?: HTMLElement) => {
    quiet();
    problem.textContent = text;
    problem.hidden = false;
    field?.setAttribute("aria-invalid", "true");
    field?.focus();
  };
  const kinds = h("div", { class: "kinds", role: "group", "aria-label": "What kind" });
  for (const [id, label] of KINDS) {
    kinds.append(
      h("button", { type: "button", "aria-pressed": id === kind ? "true" : "false", click: (event: MouseEvent) => {
        kind = id;
        for (const other of kinds.children) other.setAttribute("aria-pressed", String(other === event.currentTarget));
      } }, label),
    );
  }

  // Proof: the screen, the thing they point at, and their own pictures
  const shot = h("div", { class: "shot" });
  const pointText = h("span", {}, "Point at the problem");
  const point = h("button", { type: "button", class: "act", click: startPointing }, icon("point"), pointText);
  const file = h("input", { type: "file", accept: "image/png,image/jpeg,image/webp", hidden: true, change: addFile });
  const add = h("button", { type: "button", class: "act", click: () => file.click() }, icon("picture"), h("span", {}, "Add a picture"));
  const added = h("div", { class: "added", hidden: true });
  const proof = h("div", { class: "proof" }, shot, h("div", { class: "do" }, point, add, file));

  function cross(label: string, remove: () => void) {
    const mark = h("i", {}, icon("close", 13));
    return h("button", { type: "button", class: "x", "aria-label": label, click: remove }, mark);
  }
  const paint = (box: HTMLElement, picture: Blob) => {
    const url = URL.createObjectURL(picture);
    box.style.backgroundImage = `url("${url}")`;
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  function showShot(state: "busy" | "none" | "failed" | Blob) {
    shot.toggleAttribute("data-busy", state === "busy");
    shot.style.backgroundImage = "";
    shot.replaceChildren();
    if (state === "busy") return shot.setAttribute("aria-label", "Taking a screenshot");
    shot.removeAttribute("aria-label");
    if (state instanceof Blob) {
      paint(shot, state);
      return shot.append(cross("Take the screenshot out", () => { screenshot = null; showShot("none"); }));
    }
    shot.append(h("button", { type: "button", class: "act", click: () => void takeShot() }, state === "failed" ? "Try again" : "Add screenshot"));
  }

  async function takeShot() {
    if (preview) return shot.replaceChildren("Screenshot, taken by itself");
    const round = ++shotRound;
    screenshot = null;
    showShot("busy");
    const taken = await pagePicture(picked?.element ?? null, config.color);
    if (round !== shotRound) return;
    screenshot = taken;
    showShot(taken ?? "failed");
  }

  async function startPointing() {
    panel.hidden = true;
    const found = await pickElement(root);
    panel.hidden = false;
    if (found) {
      picked = found;
      pointText.textContent = found.text || found.selector;
      point.setAttribute("data-on", "");
      point.setAttribute("aria-label", `Pointing at ${found.text || found.selector}. Choose something else`);
      if (config.screenshot) void takeShot();
      refreshDetails();
    }
    point.focus();
  }

  async function addFile() {
    const chosen = file.files?.[0];
    file.value = "";
    if (!chosen) return;
    const picture = await addedPicture(chosen);
    if (!picture) return complain("That picture could not be added. Try a PNG or a JPEG.");
    quiet();
    pictures = [...pictures, picture];
    showAdded();
  }
  function showAdded() {
    added.hidden = pictures.length === 0;
    add.hidden = pictures.length >= MAX_ADDED;
    added.replaceChildren(
      ...pictures.map((picture, i) => {
        const box = h("div", { class: "shot" }, cross(`Take picture ${i + 1} out`, () => { pictures = pictures.filter((other) => other !== picture); showAdded(); add.focus(); }));
        paint(box, picture);
        return box;
      }),
    );
  }

  // Who
  const name = h("input", { class: "in", name: "name", autocomplete: "name", maxlength: 80, placeholder: "Your name", "aria-label": "Your name, optional" });
  const email = h("input", { class: "in", name: "email", type: "email", inputmode: "email", autocomplete: "email", maxlength: 254, placeholder: "Your email", "aria-label": "Your email, optional" });
  const contact = h("div", { class: "two" }, name, email);
  const contactHint = h("p", { class: "hint" }, "Optional. With an email you get a confirmation, and the owner can write back.");
  const who = h("div", { class: "who" });

  function showWho() {
    const known = account?.name ?? account?.email ?? (account ? "your account" : null);
    who.hidden = !known;
    contact.hidden = contactHint.hidden = Boolean(known) || !config.contact;
    if (!known || !account) return;
    const full = account.name && account.email ? `${account.name}, ${account.email}` : known;
    who.replaceChildren(icon("user"), h("div", { title: full }, `Sending as ${full}`), h("button", { type: "button", click: () => { account = null; showWho(); refreshDetails(); (config.contact ? name : message).focus(); } }, "Remove"));
  }

  // What goes along
  const list = h("dl", {});
  const details = h("details", { toggle: refreshDetails }, h("summary", {}, "What is sent with this", icon("down", 16)), list);
  function refreshDetails() {
    const page = describePage();
    const rows: [string, string | null | undefined][] = [
      ["Page", preview ? "/" : location.pathname],
      ["Pages before", page.trail.length > 1 ? page.trail.slice(0, -1).join(", ") : null],
      ["Device", `${browser()}, ${page.screen}`],
      ["Errors", seen.errors.length ? plural(seen.errors.length, "error") : "None seen"],
      ["Requests", seen.requests.length ? `${seen.requests.length} failed` : "None failed"],
      ["Clicks", seen.clicks.length ? `Your last ${seen.clicks.length}` : "None yet"],
      ["Pointing at", picked ? picked.text || picked.selector : null],
      ["Account", account ? [account.name, account.email].filter(Boolean).join(", ") || "Your account number" : null],
      ["Never sent", "What you typed in fields, passwords, cookies"],
    ];
    list.replaceChildren(...rows.flatMap(([label, value]) => (value ? [h("dt", {}, label), h("dd", {}, value)] : [])));
  }

  for (const field of [message, email]) field.addEventListener("input", () => field.hasAttribute("aria-invalid") && quiet());
  const submit = h("button", { type: "submit", class: "send" }, "Send");
  const form = h(
    "form",
    { novalidate: true, submit: onSubmit },
    h("div", { class: "fields" }, kinds, message, problem, config.screenshot ? proof : h("div", { class: "do" }, point, add, file), added, who, contact, contactHint, details),
    submit, // under the fields, not in them: on a small screen the fields scroll and Send stays in view
    badge ? h("p", { class: "by" }, h("a", { href: badge, target: "_blank", rel: "noopener" }, "Powered by BugButton")) : null,
  );
  const header = h(
    "div",
    { class: "top" },
    h("h2", {}, config.title),
    inline ? null : h("button", { type: "button", class: "round", "aria-label": "Close", click: onClose }, icon("close")),
  );

  async function onSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (submit.disabled) return;
    if (!message.value.trim()) return complain("Write what went wrong first.", message);
    if (!contact.hidden && email.value.trim() && !email.checkValidity()) return complain("That email address does not look right.", email);
    quiet();
    submit.disabled = true;
    submit.textContent = "Sending";
    const failed = await send({
      message: message.value.trim(), kind, account, picked, screenshot, pictures,
      name: contact.hidden ? "" : name.value.trim(),
      email: contact.hidden ? "" : email.value.trim(),
    }).catch(() => "The report could not be sent. Your text is still here, so try again.");
    submit.disabled = false;
    submit.textContent = failed ? "Try again" : "Send";
    if (failed) return complain(failed);
    showSent();
  }

  function showSent() {
    const again = h("button", { type: "button", click: () => { reset(); opened(true); } }, "Report something else");
    panel.replaceChildren(
      ...(inline ? [] : [h("div", { class: "top" }, h("span", {}), h("button", { type: "button", class: "round", "aria-label": "Close", click: () => { onClose(); reset(); } }, icon("close")))]),
      h("div", { class: "done", role: "status" }, h("span", { class: "tick" }, icon("check", 28)), h("p", {}, config.thanks), again),
    );
    again.focus();
  }

  function reset() {
    message.value = starter;
    picked = null;
    pictures = [];
    screenshot = null;
    pointText.textContent = "Point at the problem";
    point.removeAttribute("data-on");
    point.removeAttribute("aria-label");
    showAdded();
    quiet();
    panel.replaceChildren(header, form);
  }

  /** Called each time the panel comes up. Text typed before is still there. */
  function opened(focus: boolean) {
    account = config.account && !preview ? findAccount() : null;
    showWho();
    refreshDetails();
    if (config.screenshot && !screenshot) void takeShot();
    // With the words filled in, the keyboard of a phone would only cover Send.
    if (focus) (starter ? submit : message).focus({ preventScroll: true });
  }

  // Tab stays inside while it floats over the page. Escape closes it.
  panel.addEventListener("keydown", (event) => {
    event.stopPropagation(); // the page's own shortcuts must not fire while someone types here
    if (inline) return;
    if (event.key === "Escape") return onClose();
    if (event.key !== "Tab") return;
    const stops = [...panel.querySelectorAll<HTMLElement>("button, textarea, input, summary, a[href]")].filter((item) => item.getClientRects().length > 0 && !(item as HTMLButtonElement).disabled);
    const active = (panel.getRootNode() as ShadowRoot).activeElement;
    const [first, last] = [stops[0], stops[stops.length - 1]];
    if (event.shiftKey && active === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && active === last) { event.preventDefault(); first?.focus(); }
  });

  panel.append(header, form);
  return { panel, opened };
}
