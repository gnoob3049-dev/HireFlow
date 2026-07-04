import {
  requireCompany,
  authErrorResponse,
} from "@/lib/session";
import { db } from "@/lib/db";

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

export async function POST(request: Request) {
  try {
    const session = await requireCompany();

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return bad("Invalid request body");
    }
    const { plan } = body as { plan?: string };
    if (plan !== "pro") {
      return bad("Invalid plan. Only 'pro' is supported.");
    }

    // === Simulated Stripe checkout ===
    // Real Stripe would redirect to a hosted checkout page.
    // Here we just activate Pro immediately.
    const companyId = session.id;
    const stripeCustomerId = `cus_sim_${companyId}`;
    const stripeSubscriptionId = `sub_sim_${companyId}`;

    await db.company.update({
      where: { id: companyId },
      data: {
        isPro: true,
        stripeCustomerId,
        stripeSubscriptionId,
      },
    });

    return Response.json({
      ok: true,
      simulated: true,
      sessionId: `cs_sim_${Date.now()}`,
      url: null,
      message: "Pro activated (simulated checkout)",
    });
  } catch (err) {
    return authErrorResponse(err);
  }
}
