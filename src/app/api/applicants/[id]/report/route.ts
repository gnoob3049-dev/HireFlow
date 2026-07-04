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
    const { id: applicationId } = await params;

    const application = await db.application.findUnique({
      where: { id: applicationId },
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
            resumeText: true,
            parsedResume: true,
            portfolioUrl: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        job: {
          select: {
            id: true,
            companyId: true,
            title: true,
            description: true,
            location: true,
            isRemote: true,
            salaryMin: true,
            salaryMax: true,
            skills: true,
            type: true,
            deadline: true,
            isActive: true,
            createdAt: true,
          },
        },
      },
    });

    if (!application) {
      return Response.json(
        { error: "Application not found" },
        { status: 404 },
      );
    }
    if (application.companyId !== session.id) {
      return Response.json(
        { error: "You do not own this application" },
        { status: 403 },
      );
    }

    const {
      aiStrengths,
      aiGaps,
      aiInterviewQuestions,
      candidate,
      job,
      ...appRest
    } = application;
    void aiStrengths;
    void aiGaps;
    void aiInterviewQuestions;

    // Strip JSON-string fields from candidate & job, replace with parsed versions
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

    const { skills: _js, ...jobRest } = job;
    void _js;

    return Response.json({
      application: {
        ...appRest,
        aiStrengths: parseJsonArray<string>(application.aiStrengths),
        aiGaps: parseJsonArray<string>(application.aiGaps),
        aiInterviewQuestions: parseJsonArray<string>(
          application.aiInterviewQuestions,
        ),
      },
      candidate: {
        ...candidateRest,
        skills: parseJsonArray<string>(candidate.skills),
        experience: parseJsonArray(candidate.experience),
        education: parseJsonArray(candidate.education),
        parsedResume: parseJsonObject(candidate.parsedResume),
      },
      job: {
        ...jobRest,
        skills: parseJsonArray<string>(job.skills),
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("applicant report error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
