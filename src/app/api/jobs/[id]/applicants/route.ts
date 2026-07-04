import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  requireCompany,
  authErrorResponse,
  AuthError,
} from "@/lib/session";
import { parseJsonArray, parseJsonObject } from "@/lib/json";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireCompany();
    const { id: jobId } = await params;

    // Verify the job belongs to this company
    const job = await db.job.findUnique({
      where: { id: jobId },
      select: { id: true, companyId: true, title: true },
    });
    if (!job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }
    if (job.companyId !== session.id) {
      return Response.json(
        { error: "You do not own this job" },
        { status: 403 },
      );
    }

    const applications = await db.application.findMany({
      where: { jobId },
      include: {
        candidate: {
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
            parsedResume: true,
            portfolioUrl: true,
            createdAt: true,
          },
        },
      },
      orderBy: [{ aiScore: "desc" }, { appliedAt: "desc" }],
    });

    const applicants = applications.map((app) => {
      const {
        aiStrengths,
        aiGaps,
        aiInterviewQuestions,
        candidate,
        ...rest
      } = app;
      void aiStrengths;
      void aiGaps;
      void aiInterviewQuestions;

      const {
        skills: _cs,
        experience: _ce,
        education: _ed,
        parsedResume: _pr,
        ...candidateRest
      } = candidate;
      void _cs;
      void _ce;
      void _ed;
      void _pr;

      return {
        ...rest,
        aiStrengths: parseJsonArray<string>(app.aiStrengths),
        aiGaps: parseJsonArray<string>(app.aiGaps),
        aiInterviewQuestions: parseJsonArray<string>(
          app.aiInterviewQuestions,
        ),
        candidate: {
          ...candidateRest,
          skills: parseJsonArray<string>(candidate.skills),
          experience: parseJsonArray(candidate.experience),
          education: parseJsonArray(candidate.education),
          parsedResume: parseJsonObject(candidate.parsedResume),
        },
      };
    });

    return Response.json({ applicants });
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("applicants list error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
