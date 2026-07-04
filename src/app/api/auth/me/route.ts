import { db } from "@/lib/db";
import {
  requireUser,
  authErrorResponse,
  AuthError,
} from "@/lib/session";
import { parseJsonArray, parseJsonObject } from "@/lib/json";

export async function GET() {
  try {
    const session = await requireUser();

    if (session.role === "company") {
      const company = await db.company.findUnique({
        where: { id: session.id },
        select: {
          id: true,
          name: true,
          email: true,
          logo: true,
          website: true,
          industry: true,
          size: true,
          isPro: true,
          stripeCustomerId: true,
          stripeSubscriptionId: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      if (!company) {
        return Response.json(
          { error: "Not authenticated" },
          { status: 401 },
        );
      }
      return Response.json({ role: "company", user: company });
    }

    if (session.role === "candidate") {
      const candidate = await db.candidate.findUnique({
        where: { id: session.id },
        select: {
          id: true,
          name: true,
          email: true,
          bio: true,
          location: true,
          skills: true,
          experience: true,
          education: true,
          resumeUrl: true,
          resumeText: true,
          parsedResume: true,
          portfolioUrl: true,
          createdAt: true,
          updatedAt: true,
        },
      });
      if (!candidate) {
        return Response.json(
          { error: "Not authenticated" },
          { status: 401 },
        );
      }
      return Response.json({
        role: "candidate",
        user: {
          ...candidate,
          skills: parseJsonArray<string>(candidate.skills),
          experience: parseJsonArray(candidate.experience),
          education: parseJsonArray(candidate.education),
          parsedResume: parseJsonObject(candidate.parsedResume),
        },
      });
    }

    return Response.json({ error: "Not authenticated" }, { status: 401 });
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("auth/me error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
