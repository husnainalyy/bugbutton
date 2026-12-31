import { Environment, LogLevel, Paddle, type Subscription } from "@paddle/paddle-node-sdk";
import { z } from "zod";
import type { Period } from "@/lib/plans";

/** The names our prices have in Paddle, kept in their custom data. `npm run paddle:setup` creates them. */
export const PRICE_KEYS: Record<Period, string> = { month: "bugbutton_pro_month", year: "bugbutton_pro_year" };
export const APP_TAG = "bugbutton";

/** The events that can move a plan. Setup subscribes to these, and the webhook acts on them. */
export const PLAN_EVENTS = [
  "subscription.created",
  "subscription.activated",
  "subscription.updated",
  "subscription.past_due",
  "subscription.paused",
  "subscription.resumed",
  "subscription.canceled",
] as const;

export type PaddleMode = "sandbox" | "live";

/** Sandbox and live are separate accounts. The key says which one it belongs to. */
export function paddleMode(): PaddleMode | null {
  const kind = /^pdl_(sdbx|live)_apikey_/.exec(process.env.PADDLE_API_KEY ?? "")?.[1];
  return kind ? (kind === "live" ? "live" : "sandbox") : null;
}

/** Server only. Null without a key. */
export function createPaddle(): Paddle | null {
  const mode = paddleMode();
  if (!mode) return null;
  return new Paddle(process.env.PADDLE_API_KEY ?? "", {
    environment: mode === "live" ? Environment.production : Environment.sandbox,
    logLevel: LogLevel.none,
  });
}

/** What the browser needs to show the payment page. Null when the token and the key are of different accounts. */
export function browserPaddle(): { token: string; mode: PaddleMode } | null {
  const token = z.string().regex(/^(test|live)_/).safeParse(process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN);
  const mode = paddleMode();
  return token.success && mode && token.data.startsWith("live_") === (mode === "live") ? { token: token.data, mode } : null;
}

const WAIT_MS = 10_000;

/** The Paddle SDK waits for ever. A page and a button should not. */
export async function within<T>(work: Promise<T>, ms = WAIT_MS): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Paddle took too long")), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/** Our own mark on a Paddle customer: the user it belongs to. */
export const userOf = (customData: unknown): string | null => z.object({ user_id: z.string().uuid() }).safeParse(customData).data?.user_id ?? null;

/** Past due keeps Pro: Paddle is still trying the card, and tells us when it gives up. */
const OPEN: ReadonlySet<string> = new Set(["active", "trialing", "past_due"]);
export const isOpen = (subscription: Pick<Subscription, "status"> | null) => Boolean(subscription && OPEN.has(subscription.status));

/** When a cancelled subscription stops. Null while it goes on. Until then it is paid for, so it stays open. */
export function endOf({ scheduledChange }: Pick<Subscription, "scheduledChange">): string | null {
  return scheduledChange && scheduledChange.action !== "resume" ? scheduledChange.effectiveAt : null;
}

/** Our own status in `subscriptions`, next to Paddle's: cancelled, but paid until `current_period_end`. */
export const ENDING = "ending";

/** The subscription that counts: an open one if there is one, otherwise the newest. */
export async function currentSubscription(paddle: Paddle, customer: string): Promise<Subscription | null> {
  const all = await paddle.subscriptions
    .list({ customerId: [customer], status: ["active", "trialing", "past_due", "paused", "canceled"], perPage: 50 })
    .next();
  const newest = all.toSorted((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return newest.find(isOpen) ?? newest[0] ?? null;
}

const keyOf = (customData: unknown) => z.object({ app: z.literal(APP_TAG), key: z.string() }).safeParse(customData).data?.key ?? null;

/** Every active price of ours, by its name. */
export async function ourPrices(paddle: Paddle) {
  const found = new Map<string, Awaited<ReturnType<Paddle["prices"]["get"]>>>();
  for await (const price of paddle.prices.list({ status: ["active"], recurring: true, perPage: 200 })) {
    const key = keyOf(price.customData);
    if (key) found.set(key, price);
  }
  return found;
}

export async function priceId(paddle: Paddle, period: Period): Promise<string> {
  const price = (await ourPrices(paddle)).get(PRICE_KEYS[period]);
  if (!price) throw new Error(`Paddle has no price ${PRICE_KEYS[period]}. Run: npm run paddle:setup`);
  return price.id;
}
