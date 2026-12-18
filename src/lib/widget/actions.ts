"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireClaims } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/send";
import { confirmAddressEmail } from "@/lib/email/templates";
import { readAppUrl } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { addressToken, readAddressToken } from "@/lib/widget/address-token";
import { readWidgetConfig, widgetConfigSchema, type WidgetConfig } from "@/lib/widget/config";
import { withinLimit } from "@/lib/widget/site";

const FAILED = "Could not save. Try again.";
const CONFIRMS_A_DAY = 5;
const MAX_ORIGINS = 10;

const idSchema = z.uuid();

/** Reads a site with the owner's session, so a site of someone else is null. */
async function ownSite(id: string) {
  const claims = await requireClaims();
  const supabase = await createClient();
  const { data } = await supabase
    .from("sites")
    .select("id, name, owner_id, allowed_origins, last_rejected_origin")
    .eq("id", idSchema.parse(id))
    .maybeSingle();
  return { claims, supabase, site: data };
}

/** How the button looks. Every value is checked, and a wrong one becomes the normal one. */
export async function saveWidget(id: string, look: WidgetConfig): Promise<{ error: string | null; look: WidgetConfig }> {
  const { supabase, site } = await ownSite(id);
  const next = widgetConfigSchema.parse(readWidgetConfig(look));
  if (!site) return { error: FAILED, look: next };
  const { error } = await supabase.from("sites").update({ widget: next }).eq("id", site.id);
  if (error) return { error: FAILED, look: next };
  revalidatePath("/dashboard", "layout");
  return { error: null, look: next };
}

export type AddressState = { error: string | null; sentTo: string | null; saved: number };

/**
 * Where reports of a site are emailed. The owner's own login address works at once.
 * Any other address has to be confirmed there first, so nobody can sign up a stranger.
 */
export async function saveAddress(id: string, _prev: AddressState, formData: FormData): Promise<AddressState> {
  const fail = (error: string): AddressState => ({ error, sentTo: null, saved: 0 });
  const { claims, site } = await ownSite(id);
  if (!site) return fail(FAILED);
  const login = String(claims.email ?? "").toLowerCase();
  const parsed = z.email().max(254).safeParse(formData.has("login") ? login : String(formData.get("email") ?? "").trim().toLowerCase());
  if (!parsed.success) return fail("Enter a full email address, like name@example.com.");

  const admin = createAdminClient();
  if (parsed.data === login) {
    const { error } = await admin.from("sites").update({ notify_email: null }).eq("id", site.id).eq("owner_id", claims.sub);
    if (error) return fail(FAILED);
    revalidatePath("/dashboard", "layout");
    return { error: null, sentTo: null, saved: Date.now() };
  }
  if (!(await withinLimit(admin, `confirm:${claims.sub}`, CONFIRMS_A_DAY, 86_400))) {
    return fail(`You can change this ${CONFIRMS_A_DAY} times a day. Try again tomorrow.`);
  }
  const href = `${readAppUrl()}/confirm-address?token=${addressToken(site.id, parsed.data)}`;
  const sent = await sendEmail({ to: parsed.data, ...confirmAddressEmail({ siteName: site.name, href }) });
  return sent ? { error: null, sentTo: parsed.data, saved: 0 } : fail("The email could not be sent. Try again in a minute.");
}

/** Pressed by the person who reads that mailbox. They may have no account here: the signed link is the proof. */
export async function confirmAddress(formData: FormData) {
  const found = readAddressToken(formData.get("token"));
  if (!found) redirect("/confirm-address");
  const { error } = await createAdminClient().from("sites").update({ notify_email: found.email }).eq("id", found.site);
  redirect(error ? "/confirm-address" : "/confirm-address?done=1");
}

/** The address that was turned away last. Only that one can be allowed, so nothing is typed wrong. */
export async function allowLastOrigin(id: string): Promise<{ error: string | null }> {
  const { supabase, site } = await ownSite(id);
  const origin = site?.last_rejected_origin;
  if (!site || !origin) return { error: FAILED };
  if (site.allowed_origins.length >= MAX_ORIGINS) return { error: `A site can have at most ${MAX_ORIGINS} addresses.` };
  const { error } = await supabase
    .from("sites")
    .update({ allowed_origins: [...new Set([...site.allowed_origins, origin])] })
    .eq("id", site.id);
  if (error) return { error: FAILED };
  revalidatePath("/dashboard", "layout");
  return { error: null };
}

/** The first address is the site's own and stays. */
export async function removeOrigin(id: string, origin: string): Promise<{ error: string | null }> {
  const { supabase, site } = await ownSite(id);
  if (!site) return { error: FAILED };
  const [main, ...others] = site.allowed_origins;
  const { error } = await supabase
    .from("sites")
    .update({ allowed_origins: [main, ...others.filter((item) => item !== origin)] })
    .eq("id", site.id);
  if (error) return { error: FAILED };
  revalidatePath("/dashboard", "layout");
  return { error: null };
}
