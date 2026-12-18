import { z } from "zod";
import { pathOnly, redact } from "@/lib/redact";

/** Captured text: cut to size, then cleaned. Too long is not a reason to lose a report. */
const captured = (max: number) => z.string().transform((value) => redact(value.slice(0, max * 2)).slice(0, max));
const path = z.string().transform(pathOnly);
const small = captured(80).optional().catch(undefined);
const list = <T extends z.ZodType>(item: T, max: number) =>
  z.array(z.unknown()).catch([]).transform((items) => items.slice(-max).flatMap((value) => item.safeParse(value).data ?? []));

const contact = z.string().trim().toLowerCase().email().max(254);

export const payloadSchema = z.object({
  key: z.string(),
  message: z.string().trim().min(1, "Write what went wrong first.").max(1000, "Use at most 1000 characters.").transform(redact),
  kind: z.enum(["broken", "looks_wrong", "idea"]).catch("broken"),
  name: z.string().trim().max(80).optional().catch(undefined),
  email: z.union([z.literal(""), contact], { error: "That email address does not look right." }).optional(),
  account: z
    .object({
      id: z.string().max(120).optional().catch(undefined),
      email: contact.optional().catch(undefined),
      name: z.string().trim().max(80).optional().catch(undefined),
    })
    .nullish()
    .catch(null),
  page: path.catch("/"),
  viewport: z.object({ width: z.number().int().min(0).max(20000), height: z.number().int().min(0).max(20000) }).nullish().catch(null),
  errors: list(captured(600), 20),
  requests: list(
    z.object({
      method: captured(10).optional(),
      path: path.optional(),
      status: z.number().int().min(0).max(999).optional(),
      ms: z.number().int().min(0).max(600_000).optional(),
      body: captured(300).optional(),
    }),
    20,
  ),
  clicks: list(z.object({ selector: captured(160).optional(), text: captured(40).optional() }), 10),
  picked: z.object({ selector: captured(200), text: captured(120).optional() }).nullish().catch(null),
  context: z
    .object({
      title: captured(120).optional().catch(undefined),
      from: path.optional().catch(undefined),
      trail: list(path, 6),
      language: small,
      timezone: small,
      screen: small,
      network: small,
      theme: small,
      online: z.boolean().optional().catch(undefined),
      touch: z.boolean().optional().catch(undefined),
      loadMs: z.number().int().min(0).max(600_000).optional().catch(undefined),
      secondsOnPage: z.number().int().min(0).max(10_000_000).optional().catch(undefined),
      scroll: z.number().int().min(0).max(100).optional().catch(undefined),
    })
    .catch({ trail: [] }),
});

export type Payload = z.infer<typeof payloadSchema>;
