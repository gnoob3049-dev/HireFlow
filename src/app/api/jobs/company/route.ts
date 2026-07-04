import { db } from "@/lib/db";
import {
  requireCompany,
  authErrorResponse,
  AuthError,
} from "@/lib/session";
import { parseJsonArray } from "@/lib/json";

export async function GET() {
  try {
    const session = await requireCompany();

    const jobs = await db.job.findMany({
      where: { companyId: session.id },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            email: true,
            logo: true,
            website: true,
            industry: true,
            size: true,
            isPro: true,
            createdAt: true,
          },
        },
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const result = jobs.map((job) => {
      const { skills, _count, company, ...rest } = job;
      void skills;
      // company select excludes password already, but ensure typing
      return {
        ...rest,
        skills: parseJsonArray<string>(job.skills),
        applicantCount: _count?.applications ?? 0,
        company,
      };
    });

    return Response.json({ jobs: result });
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("jobs/company GET error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
