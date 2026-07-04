import {
  requireCompany,
  authErrorResponse,
} from "@/lib/session";
import { db } from "@/lib/db";

export async function POST() {
  try {
    const session = await requireCompany();

    await db.company.update({
      where: { id: session.id },
      data: {
        isPro: false,
        stripeSubscriptionId: null,
      },
    });

    return Response.json({ ok: true, isPro: false });
  } catch (err) {
    return authErrorResponse(err);
  }
}
