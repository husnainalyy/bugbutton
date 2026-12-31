/**
 * Prepares a Paddle account for BugButton: the product, its two prices, the browser token, the webhook and the
 * payment page. The amounts come from src/lib/plans.ts. Safe to run again: it adds what is missing.
 * It never deletes or archives anything, and in a live account it never changes what is already there.
 *
 *   npm run paddle:setup                                    product, prices and browser token
 *   npm run paddle:setup -- --address=https://example.com   also the webhook and the payment page on that address
 *   add --live to use a live key
 */
import type { Paddle } from "@paddle/paddle-node-sdk";
import { APP_TAG, createPaddle, ourPrices, paddleMode, PLAN_EVENTS, PRICE_KEYS } from "../src/lib/paddle";
import { PERIODS, PLANS, type Period } from "../src/lib/plans";

const NAME = "BugButton Pro";
const live = paddleMode() === "live";

async function ensureProduct(paddle: Paddle) {
  for await (const product of paddle.products.list({ status: ["active"], perPage: 200 })) {
    if ((product.customData as { app?: string } | null)?.app === APP_TAG) return product;
  }
  return paddle.products.create({
    name: NAME,
    description: `Unlimited sites, ${PLANS.pro.reportsPerMonth} reports a month, no BugButton badge.`,
    // "saas" is what BugButton is, and the live account is approved for it. A new sandbox only has "standard".
    taxCategory: live ? "saas" : "standard",
    customData: { app: APP_TAG },
  });
}

async function ensurePrice(paddle: Paddle, productId: string, period: Period) {
  const key = PRICE_KEYS[period];
  const unitPrice = { amount: String(PLANS.pro.priceUsd[period] * 100), currencyCode: "USD" as const };
  const saved = (await ourPrices(paddle)).get(key);
  if (!saved) {
    return paddle.prices.create({
      productId,
      name: period === "month" ? "Monthly" : "Yearly",
      description: `${NAME}, paid by the ${period}`,
      unitPrice,
      billingCycle: { interval: period, frequency: 1 },
      taxMode: "external", // tax comes on top
      quantity: { minimum: 1, maximum: 1 },
      customData: { app: APP_TAG, key },
    });
  }
  const same = saved.unitPrice.amount === unitPrice.amount && saved.unitPrice.currencyCode === unitPrice.currencyCode && saved.taxMode === "external";
  if (same) return saved;
  if (live) throw new Error(`The live price ${saved.id} (${key}) is not the same as in src/lib/plans.ts. Look at it in Paddle: this script does not change live prices.`);
  return paddle.prices.update(saved.id, { unitPrice, taxMode: "external" });
}

async function ensureToken(paddle: Paddle) {
  const [saved] = (await paddle.clientTokens.list({ status: ["active"] }).next()).filter((token) => token.name === "BugButton");
  return saved ?? paddle.clientTokens.create({ name: "BugButton", description: "Opens the payment window on /pay" });
}

/** A webhook that is there stays as it is: a new one has another secret, and the app would refuse its messages. */
async function ensureWebhook(paddle: Paddle, address: string) {
  const destination = `${address}/api/paddle/webhook`;
  const saved = (await paddle.notificationSettings.list({ perPage: 200 })).find((item) => item.destination === destination);
  if (!saved) {
    return paddle.notificationSettings.create({ description: "BugButton plans", type: "url", destination, subscribedEvents: [...PLAN_EVENTS], trafficSource: "all" });
  }
  const missing = PLAN_EVENTS.filter((name) => !saved.subscribedEvents.some((event) => event.name === name));
  if (missing.length > 0 || !saved.active) console.warn(`Webhook ${saved.id} is ${saved.active ? "missing " + missing.join(", ") : "off"}. Change that in Paddle.`);
  return saved;
}

async function ensurePayPage(paddle: Paddle, address: string) {
  const wanted = `${address}/pay`;
  const { defaultUrl } = await paddle.settings.getCheckoutUrl();
  if (defaultUrl === wanted) return wanted;
  if (defaultUrl) {
    console.warn(`Paddle's default payment link is ${defaultUrl}. It was left as it is. To use this app, set it to ${wanted} under Checkout > Checkout settings.`);
    return defaultUrl;
  }
  return (await paddle.settings.updateCheckoutUrl({ defaultUrl: wanted })).defaultUrl;
}

function readAddress(): string | null {
  const given = process.argv.find((word) => word.startsWith("--address="))?.slice("--address=".length);
  if (!given) return null;
  const url = new URL(given);
  if (url.protocol !== "https:") throw new Error("The address has to start with https://");
  return url.origin;
}

async function main() {
  const paddle = createPaddle();
  if (!paddle) throw new Error("Put a Paddle API key (pdl_sdbx_apikey_...) in PADDLE_API_KEY in .env.local first.");
  if (live && !process.argv.includes("--live")) throw new Error("This is a live key. Add --live if you mean your live account.");
  const address = readAddress();

  console.log(`Account   ${live ? "LIVE" : "sandbox"}`);
  const product = await ensureProduct(paddle);
  console.log(`Product   ${product.id}`);
  for (const period of PERIODS) {
    const price = await ensurePrice(paddle, product.id, period);
    console.log(`Price     ${price.id}: $${Number(price.unitPrice.amount) / 100} a ${period}, plus tax`);
  }
  console.log(`Token     ${(await ensureToken(paddle)).token}   put it in NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`);
  if (!address) return console.log("No --address given, so the webhook and the payment page were left alone.");

  const webhook = await ensureWebhook(paddle, address);
  console.log(`Webhook   ${webhook.id} to ${webhook.destination}`);
  console.log("          Copy its secret from Paddle, Developer tools > Notifications, into PADDLE_WEBHOOK_SECRET");
  console.log(`Pay page  ${await ensurePayPage(paddle, address)}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
