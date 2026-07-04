import {
  requireCompany,
  authErrorResponse,
} from "@/lib/session";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const session = await requireCompany();

    const company = await db.company.findUnique({
      where: { id: session.id },
      select: { isPro: true, stripeCustomerId: true, stripeSubscriptionId: true },
    });
    if (!company) {
      return Response.json({ error: "Company not found" }, { status: 404 });
    }

    // === Simulated billing portal ===
    return Response.json({
      url: null,
      simulated: true,
      isPro: company.isPro,
      message: "Billing portal simulated — use the cancel button to downgrade",
    });
  } catch (err) {
    return authErrorResponse(err);
  }
}
