import { PLANS } from "@/lib/plans";

const { free, pro } = PLANS;

/** The demo, told as a story: one sentence, one thing to press. `say` gets no full stop of its own color. */
export const demo = {
  label: "BugButton demo",
  who: { visitor: "You are a visitor", owner: "Now you are the owner", price: "What it costs" },
  address: "recipe-box.example/recipes/new",
  scenes: {
    try: { who: "visitor", say: "This app has a bug. Try to save.", arrow: "Press here" },
    tell: { who: "visitor", say: "It failed, and the owner has no idea.", arrow: "Tell them" },
    send: { who: "visitor", say: "The words are in. Just send it.", arrow: "Send it" },
    read: { who: "owner", say: "You see what broke, and where.", arrow: "Now the fix" },
    fix: { who: "owner", say: "Your fix is written. Paste it.", arrow: "Paste it" },
    again: { who: "visitor", say: "Fixed. Save it again.", arrow: "Try now" },
    pay: { who: "price", say: `${free.reportsPerMonth} reports are free. Then $${pro.priceUsd.month} a month.`, arrow: "Your turn" },
  },
  writing: "AI is writing your fix.",
  failed: "The fix did not come through.",
  next: "Next",
  back: "Back",
  paste: "Paste the fix",
  wait: "Writing",
  retry: "Try again",
  close: "Close the demo",
  pay: {
    used: "Reports this month",
    count: `${free.reportsPerMonth} of ${free.reportsPerMonth}`,
    locked: `Report ${free.reportsPerMonth + 1}`,
    where: "/checkout, just now",
    why: "It is saved, but locked. Someone is stuck at your checkout, and you cannot read why.",
    opens: "Pro opens it",
    list: [`${pro.reportsPerMonth} reports a month`, "All your sites, not just one", "Ready emails to answer visitors", "No BugButton badge"],
    pro: `Get Pro, $${pro.priceUsd.month} a month`,
    start: "Start free",
    startSignedIn: "Add your site",
  },
} as const;
