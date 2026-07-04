import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  requireCandidate,
  authErrorResponse,
  AuthError,
} from "@/lib/session";
import { parseJsonArray, parseJsonObject, stringifyJsonArray } from "@/lib/json";
import { scoreCandidate, type ParsedResume } from "@/lib/ai";

interface Params {
  params: Promise<{ id: string }>;
}

interface ExperienceItem {
  company?: string;
  title?: string;
  years?: number;
}
interface EducationItem {
  degree?: string;
  institution?: string;
}

export async function POST(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireCandidate();
    const { id: jobId } = await params;

    // Fetch job (need requirements for AI scoring)
    const job = await db.job.findUnique({
      where: { id: jobId },
      select: {
        id: true,
        companyId: true,
        title: true,
        description: true,
        skills: true,
        isActive: true,
      },
    });
    if (!job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    // Check existing application (unique constraint jobId+candidateId)
    const existing = await db.application.findUnique({
      where: {
        jobId_candidateId: { jobId, candidateId: session.id },
      },
      select: { id: true },
    });
    if (existing) {
      return Response.json(
        { error: "You already applied to this job" },
        { status: 409 },
      );
    }

    // Fetch candidate profile for AI scoring
    const candidate = await db.candidate.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        name: true,
        bio: true,
        skills: true,
        experience: true,
        education: true,
        parsedResume: true,
        resumeText: true,
      },
    });
    if (!candidate) {
      return Response.json(
        { error: "Candidate profile not found" },
        { status: 404 },
      );
    }

    // Build ParsedResume-like candidate data
    let skills: string[] = parseJsonArray<string>(candidate.skills);
    let experience: ExperienceItem[] =
      parseJsonArray<ExperienceItem>(candidate.experience);
    let education: EducationItem[] =
      parseJsonArray<EducationItem>(candidate.education);

    const parsedResume = parseJsonObject<ParsedResume>(candidate.parsedResume);
    if (parsedResume) {
      // Merge parsed resume skills if available
      if (Array.isArray(parsedResume.skills) && parsedResume.skills.length) {
        const merged = new Set<string>([
          ...skills,
          ...parsedResume.skills.filter((s): s is string => typeof s === "string"),
        ]);
        skills = Array.from(merged);
      }
      if (Array.isArray(parsedResume.experience) && parsedResume.experience.length) {
        experience = parsedResume.experience as ExperienceItem[];
      }
      if (Array.isArray(parsedResume.education) && parsedResume.education.length) {
        education = parsedResume.education as EducationItem[];
      }
    }

    const totalYearsExperience =
      (parsedResume?.totalYearsExperience ?? 0) ||
      experience.reduce((sum, e) => sum + (Number(e.years) || 0), 0);

    const candidateData: ParsedResume & { bio?: string; name: string } = {
      name: candidate.name,
      email: parsedResume?.email ?? "",
      phone: parsedResume?.phone ?? "",
      skills,
      experience: experience.map((e) => ({
        company: e.company ?? "",
        title: e.title ?? "",
        years: Number(e.years) || 0,
      })),
      education: education.map((e) => ({
        degree: e.degree ?? "",
        institution: e.institution ?? "",
      })),
      totalYearsExperience,
      bio: candidate.bio ?? undefined,
    };

    const jobSkills = parseJsonArray<string>(job.skills);

    // Score candidate via AI (wrap in try/catch — fail gracefully)
    let aiScore: number | null = null;
    let aiStrengths: string[] = [];
    let aiGaps: string[] = [];
    let aiSummary: string | null = null;

    try {
      const score = await scoreCandidate(
        {
          title: job.title,
          description: job.description,
          skills: jobSkills,
        },
        candidateData,
      );
      aiScore = score.score;
      aiStrengths = score.strengths;
      aiGaps = score.gaps;
      aiSummary = score.summary;
    } catch (err) {
      console.error("AI scoring failed:", err);
      aiScore = null;
      aiSummary = "AI scoring unavailable";
      aiStrengths = [];
      aiGaps = [];
    }

    const application = await db.application.create({
      data: {
        jobId,
        candidateId: session.id,
        companyId: job.companyId,
        aiScore,
        aiStrengths: stringifyJsonArray(aiStrengths),
        aiGaps: stringifyJsonArray(aiGaps),
        aiSummary,
        aiInterviewQuestions: stringifyJsonArray([]),
        stage: "applied",
      },
    });

    const { aiStrengths: _s, aiGaps: _g, aiInterviewQuestions: _q, ...rest } =
      application;
    void _s;
    void _g;
    void _q;

    return Response.json(
      {
        application: {
          ...rest,
          aiStrengths: parseJsonArray<string>(application.aiStrengths),
          aiGaps: parseJsonArray<string>(application.aiGaps),
          aiInterviewQuestions: parseJsonArray<string>(
            application.aiInterviewQuestions,
          ),
        },
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("apply POST error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
