import { db } from "@/lib/db";

export async function POST(request: Request) {
  try {
    // Read raw body, then parse JSON — Stripe webhooks use raw body for signature
    // verification, but since this is simulated we just JSON.parse.
    const raw = await request.text();
    let payload: unknown = null;
    try {
      payload = raw ? JSON.parse(raw) : null;
    } catch {
      payload = null;
    }

    if (payload && typeof payload === "object") {
      const evt = payload as { type?: string; data?: { object?: { customer?: string } } };
      if (evt.type === "customer.subscription.deleted") {
        const customerId = evt.data?.object?.customer;
        if (customerId && typeof customerId === "string") {
          const company = await db.company.findFirst({
            where: { stripeCustomerId: customerId },
            select: { id: true },
          });
          if (company) {
            await db.company.update({
              where: { id: company.id },
              data: {
                isPro: false,
                stripeSubscriptionId: null,
              },
            });
            console.log(
              `[stripe-webhook] Downgraded company ${company.id} (subscription deleted)`,
            );
          } else {
            console.log(
              `[stripe-webhook] No company found for customer ${customerId}`,
            );
          }
        }
      }
      console.log(`[stripe-webhook] Received event: ${evt.type ?? "unknown"}`);
    }

    return Response.json({ received: true });
  } catch (err) {
    console.error("Stripe webhook error:", err);
    return Response.json(
      { error: "Webhook handler failed" },
      { status: 500 },
    );
  }
}
