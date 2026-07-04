import {
  requireCompany,
  authErrorResponse,
  AuthError,
} from "@/lib/session";
import { db } from "@/lib/db";
import {
  parseJsonArray,
  stringifyJsonArray,
} from "@/lib/json";
import {
  generateInterviewQuestions,
  type ParsedResume,
} from "@/lib/ai";

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

function notFound(msg = "Not found") {
  return Response.json({ error: msg }, { status: 404 });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ appId: string }> },
) {
  try {
    const session = await requireCompany();
    const { appId } = await params;

    // Pro-only feature
    if (!session.isPro) {
      throw new AuthError(
        "AI interview questions are a Pro feature. Upgrade to unlock.",
        403,
      );
    }

    const url = new URL(request.url);
    const force = url.searchParams.get("force") === "1";

    const application = await db.application.findUnique({
      where: { id: appId },
      include: {
        job: true,
        candidate: {
          select: {
            id: true,
            name: true,
            bio: true,
            skills: true,
            experience: true,
            education: true,
            resumeText: true,
            parsedResume: true,
          },
        },
      },
    });

    if (!application) {
      return notFound("Application not found");
    }
    if (application.companyId !== session.id) {
      return Response.json(
        { error: "You do not have access to this application" },
        { status: 403 },
      );
    }

    // Return existing questions if present and not forcing regenerate
    const existing = parseJsonArray<string>(application.aiInterviewQuestions);
    if (existing.length > 0 && !force) {
      return Response.json({ questions: existing });
    }

    // Build candidate data from JSON fields
    const skills = parseJsonArray<string>(application.candidate.skills);
    const experience = parseJsonArray<{
      company: string;
      title: string;
      years: number;
    }>(application.candidate.experience);
    const education = parseJsonArray<{
      degree: string;
      institution: string;
    }>(application.candidate.education);

    const jobSkills = parseJsonArray<string>(application.job.skills);

    const candidateData: ParsedResume & {
      name: string;
      bio?: string;
    } = {
      name: application.candidate.name,
      email: "",
      phone: "",
      skills,
      experience,
      education,
      totalYearsExperience: experience.reduce(
        (sum, e) => sum + (typeof e.years === "number" ? e.years : 0),
        0,
      ),
      bio: application.candidate.bio ?? undefined,
    };

    const questions = await generateInterviewQuestions(
      {
        title: application.job.title,
        description: application.job.description,
        skills: jobSkills,
      },
      candidateData,
    );

    await db.application.update({
      where: { id: appId },
      data: { aiInterviewQuestions: stringifyJsonArray(questions) },
    });

    return Response.json({ questions });
  } catch (err) {
    return authErrorResponse(err);
  }
}
