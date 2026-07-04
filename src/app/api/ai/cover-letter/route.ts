import {
  requireCandidate,
  authErrorResponse,
} from "@/lib/session";
import { db } from "@/lib/db";
import { parseJsonArray } from "@/lib/json";
import { generateCoverLetter } from "@/lib/ai";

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
    const { jobDescription, companyName } = body as {
      jobDescription?: string;
      companyName?: string;
    };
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
      },
    });
    if (!candidate) {
      return Response.json(
        { error: "Candidate not found" },
        { status: 404 },
      );
    }

    const skills = parseJsonArray<string>(candidate.skills);
    const experience = parseJsonArray<{
      company: string;
      title: string;
      years: number;
    }>(candidate.experience);
    const education = parseJsonArray<{
      degree: string;
      institution: string;
    }>(candidate.education);

    const coverLetter = await generateCoverLetter(
      jobDescription,
      {
        name: candidate.name,
        bio: candidate.bio ?? undefined,
        skills,
        experience,
        education,
      },
      typeof companyName === "string" && companyName.trim()
        ? companyName
        : undefined,
    );

    return Response.json({ coverLetter });
  } catch (err) {
    return authErrorResponse(err);
  }
}
