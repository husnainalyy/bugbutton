import type { User } from "@supabase/supabase-js";
import type { Subscription } from "@paddle/paddle-node-sdk";
import { activeSite } from "@/lib/active-site";
import { money, onDay } from "@/lib/dashboard/format";
import { readAppUrl } from "@/lib/env";
import { PLANS } from "@/lib/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import { readWidgetConfig } from "@/lib/widget/config";
import { withinLimit, type WidgetSite } from "@/lib/widget/site";
import { sendEmail, type Email } from "./send";
import { connectedEmail, paymentFailedEmail, proEndedEmail, proStartedEmail, welcomeEmail } from "./templates";

type Admin = ReturnType<typeof createAdminClient>;

const DAY = 86_400;
/** Sign-up is open to everyone, so a script must not use up the emails that reports need. */
const WELCOMES_AN_HOUR = 30;

/** True for the first caller only. Two requests at the same moment must not send the same email twice. */
const claim = (admin: Admin, key: string) => withinLimit(admin, `once:${key}`, 1, DAY);

/**
 * Sends an email once in the life of an account. What was sent is kept in `app_metadata`, which the owner
 * cannot change. It is written down before sending, so a failing database can never mean the same email again.
 */
async function sendOnce(admin: Admin, user: User, key: string, email: Omit<Email, "to">): Promise<boolean> {
  if (!user.email || !(await claim(admin, `${user.id}:${key}`))) return false;
  const noted = await admin.auth.admin.updateUserById(user.id, { app_metadata: { [key]: new Date().toISOString() } });
  if (noted.error) return false;
  if (await sendEmail({ ...email, to: user.email })) return true;
  await admin.auth.admin.updateUserById(user.id, { app_metadata: { [key]: null } });
  return false;
}

/** Runs after the answer, so a problem here only reaches the log. */
async function quietly(name: string, work: () => Promise<unknown>) {
  try {
    await work();
  } catch (error) {
    console.error(name, error instanceof Error ? error.message : error);
  }
}

/** Called on every way into a new account. Accounts older than a day, and repeated calls, get nothing. */
export function sendWelcome(userId: string) {
  return quietly("welcome email", async () => {
    const admin = createAdminClient();
    const { user } = (await admin.auth.admin.getUserById(userId)).data;
    if (!user || user.app_metadata.mail_welcome || Date.now() - Date.parse(user.created_at) > DAY * 1000) return;
    if (!(await withinLimit(admin, "welcome", WELCOMES_AN_HOUR, 3600))) return;
    await sendOnce(admin, user, "mail_welcome", welcomeEmail({ appUrl: readAppUrl() }));
  });
}

async function emailOf(admin: Admin, userId: string) {
  const { data } = await admin.auth.admin.getUserById(userId);
  return data.user?.email ?? null;
}

/** For the visit that connected the site. */
export function sendConnected(site: WidgetSite) {
  return quietly("connected email", async () => {
    const admin = createAdminClient();
    const to = await emailOf(admin, site.owner_id);
    if (!to || !(await claim(admin, `live:${site.id}`))) return;
    const { label, color } = readWidgetConfig(site.widget);
    await sendEmail({ to, ...connectedEmail({ appUrl: readAppUrl(), siteId: site.id, siteName: site.name, siteUrl: site.url, label, color }) });
  });
}

export type PlanChange = { userId: string; kind: "started" | "failed" | "ended"; subscription: Subscription | null };

/** Paddle reports one change in several events, sometimes at the same moment. One of them sends the email. */
export function sendPlanChange({ userId, kind, subscription }: PlanChange) {
  return quietly("plan email", async () => {
    const admin = createAdminClient();
    const item = subscription?.items[0];
    const until = subscription?.currentBillingPeriod?.endsAt;
    const to = await emailOf(admin, userId);
    if (!to || !(await claim(admin, `${kind}:${subscription?.id ?? userId}:${until ?? ""}`))) return;

    const appUrl = readAppUrl();
    if (kind === "ended") {
      const { data: sites, error } = await admin.from("sites").select("id, name, chosen_at, first_seen_at, created_at").eq("owner_id", userId);
      if (error) throw new Error(error.message);
      return void (await sendEmail({ to, ...proEndedEmail({ appUrl, active: activeSite(sites)?.name ?? null, paused: Math.max(0, sites.length - PLANS.free.sites) }) }));
    }
    if (!subscription || !item) return;
    const price = `${money(item.price.unitPrice.amount, item.price.unitPrice.currencyCode)} a ${subscription.billingCycle.interval}, plus tax where it applies`;
    await sendEmail({ to, ...(kind === "started" ? proStartedEmail({ appUrl, price, nextOn: until ? onDay(until) : "See Billing" }) : paymentFailedEmail({ appUrl, price })) });
  });
}
