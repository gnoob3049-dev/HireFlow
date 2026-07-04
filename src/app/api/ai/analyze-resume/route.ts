import {
  requireCandidate,
  authErrorResponse,
} from "@/lib/session";
import { db } from "@/lib/db";
import { parseJsonArray } from "@/lib/json";
import { analyzeResume } from "@/lib/ai";

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

export async function POST(request: Request) {
  try {
    const session = await requireCandidate();

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return bad("Invalid request body");
    }
    const { jobDescription } = body as { jobDescription?: string };
    if (!jobDescription || typeof jobDescription !== "string" || !jobDescription.trim()) {
      return bad("jobDescription is required");
    }

    const candidate = await db.candidate.findUnique({
      where: { id: session.id },
      select: {
        name: true,
        bio: true,
        skills: true,
        experience: true,
        education: true,
        resumeText: true,
      },
    });
    if (!candidate) {
      return Response.json(
        { error: "Candidate not found" },
        { status: 404 },
      );
    }

    // Use resumeText if present, otherwise build text from profile
    let resumeText = candidate.resumeText?.trim();
    if (!resumeText) {
      const skills = parseJsonArray<string>(candidate.skills);
      const experience = parseJsonArray(candidate.experience);
      const education = parseJsonArray(candidate.education);
      const parts: string[] = [`Name: ${candidate.name}`];
      if (candidate.bio) parts.push(`Bio: ${candidate.bio}`);
      if (skills.length) parts.push(`Skills: ${skills.join(", ")}`);
      if (experience.length)
        parts.push(`Experience: ${JSON.stringify(experience)}`);
      if (education.length)
        parts.push(`Education: ${JSON.stringify(education)}`);
      resumeText = parts.join("\n");
    }

    if (!resumeText || resumeText.trim().length < 5) {
      return bad("Please add a resume or complete your profile first");
    }

    const analysis = await analyzeResume(resumeText, jobDescription);
    return Response.json({ analysis });
  } catch (err) {
    return authErrorResponse(err);
  }
}
