import { z } from "zod";
import { applyPlan } from "@/lib/billing/apply";
import { createPaddle, PLAN_EVENTS } from "@/lib/paddle";

/** Up to 50 prompts are written after the answer has gone out. */
export const maxDuration = 120;

/** The only part of an event we use. The subscription itself is read from Paddle again. */
const eventSchema = z.object({
  event_type: z.enum(PLAN_EVENTS),
  data: z.object({ customer_id: z.string().startsWith("ctm_") }),
});

/** Null for a body that is not JSON. */
function parsed(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const paddle = createPaddle();
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  if (!paddle || !secret) return Response.json({ error: "Paddle is not set up on this server." }, { status: 503 });

  const body = await request.text(); // the signature covers the raw body
  const signature = request.headers.get("paddle-signature") ?? "";
  const genuine = await paddle.webhooks.isSignatureValid(body, secret, signature).catch(() => false);
  if (!genuine) return Response.json({ error: "The signature does not match." }, { status: 400 });

  const event = eventSchema.safeParse(parsed(body));
  if (!event.success) return Response.json({ received: true }); // not about a plan

  try {
    await applyPlan(paddle, event.data.data.customer_id);
  } catch (error) {
    console.error("paddle webhook", event.data.event_type, error instanceof Error ? error.message : error);
    return Response.json({ error: "Could not save this event." }, { status: 500 }); // Paddle sends it again
  }
  return Response.json({ received: true });
}
