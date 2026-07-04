import {
  requireCompany,
  getSession,
  authErrorResponse,
  AuthError,
} from "@/lib/session";
import { db } from "@/lib/db";
import {
  parseJsonArray,
  stringifyJsonArray,
} from "@/lib/json";

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

function notFound(msg = "Not found") {
  return Response.json({ error: msg }, { status: 404 });
}

interface SlotWithRelations {
  id: string;
  jobId: string;
  candidateId: string;
  companyId: string;
  applicationId: string | null;
  proposedTimes: string;
  selectedTime: Date | null;
  status: string;
  meetingLink: string | null;
  createdAt: Date;
  updatedAt: Date;
  job?: {
    id: string;
    title: string;
    company?: { id: string; name: string; logo: string | null } | null;
  } | null;
  candidate?: {
    id: string;
    name: string;
    email: string;
    bio: string | null;
    skills: string;
    experience: string;
    education: string;
    resumeUrl: string | null;
    location: string | null;
  } | null;
}

function serializeSlot(slot: SlotWithRelations) {
  return {
    id: slot.id,
    jobId: slot.jobId,
    candidateId: slot.candidateId,
    companyId: slot.companyId,
    applicationId: slot.applicationId,
    proposedTimes: parseJsonArray<string>(slot.proposedTimes),
    selectedTime: slot.selectedTime ? slot.selectedTime.toISOString() : null,
    status: slot.status,
    meetingLink: slot.meetingLink,
    createdAt: slot.createdAt.toISOString(),
    updatedAt: slot.updatedAt.toISOString(),
    job: slot.job
      ? {
          id: slot.job.id,
          title: slot.job.title,
          company: slot.job.company
            ? {
                id: slot.job.company.id,
                name: slot.job.company.name,
                logo: slot.job.company.logo,
              }
            : null,
        }
      : null,
    candidate: slot.candidate
      ? {
          id: slot.candidate.id,
          name: slot.candidate.name,
          email: slot.candidate.email,
          bio: slot.candidate.bio,
          skills: parseJsonArray<string>(slot.candidate.skills),
          experience: parseJsonArray(slot.candidate.experience),
          education: parseJsonArray(slot.candidate.education),
          resumeUrl: slot.candidate.resumeUrl,
          location: slot.candidate.location,
        }
      : null,
  };
}

function generateMeetingLink(): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `https://meet.example.com/${rand}`;
}

export async function POST(request: Request) {
  try {
    const session = await requireCompany();

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return bad("Invalid request body");
    }
    const {
      applicationId,
      jobId,
      candidateId,
      proposedTimes,
      meetingLink,
    } = body as {
      applicationId?: string;
      jobId?: string;
      candidateId?: string;
      proposedTimes?: unknown;
      meetingLink?: string;
    };

    if (!jobId || typeof jobId !== "string") {
      return bad("jobId is required");
    }
    if (!candidateId || typeof candidateId !== "string") {
      return bad("candidateId is required");
    }
    if (
      !Array.isArray(proposedTimes) ||
      proposedTimes.length === 0 ||
      !proposedTimes.every((t) => typeof t === "string")
    ) {
      return bad("proposedTimes must be a non-empty array of ISO date strings");
    }

    // Verify the job belongs to the company
    const job = await db.job.findUnique({
      where: { id: jobId },
      select: { id: true, companyId: true },
    });
    if (!job) return notFound("Job not found");
    if (job.companyId !== session.id) {
      return Response.json(
        { error: "You do not have access to this job" },
        { status: 403 },
      );
    }

    // Verify candidate exists
    const candidate = await db.candidate.findUnique({
      where: { id: candidateId },
      select: { id: true },
    });
    if (!candidate) return notFound("Candidate not found");

    // Verify application (if provided) belongs to this job + candidate + company
    let applicationRecord: { id: string } | null = null;
    if (applicationId) {
      applicationRecord = await db.application.findUnique({
        where: { id: applicationId },
        select: { id: true, jobId: true, candidateId: true, companyId: true },
      });
      if (!applicationRecord) return notFound("Application not found");
      if (applicationRecord.companyId !== session.id) {
        return Response.json(
          { error: "You do not have access to this application" },
          { status: 403 },
        );
      }
      if (
        applicationRecord.jobId !== jobId ||
        applicationRecord.candidateId !== candidateId
      ) {
        return bad("Application does not match the provided job and candidate");
      }
    }

    const slot = await db.interviewSlot.create({
      data: {
        jobId,
        candidateId,
        companyId: session.id,
        applicationId: applicationId ?? null,
        proposedTimes: stringifyJsonArray(proposedTimes),
        status: "pending",
        meetingLink:
          typeof meetingLink === "string" && meetingLink.trim()
            ? meetingLink
            : generateMeetingLink(),
      },
      include: {
        job: { select: { id: true, title: true, company: { select: { id: true, name: true, logo: true } } } },
        candidate: {
          select: {
            id: true,
            name: true,
            email: true,
            bio: true,
            skills: true,
            experience: true,
            education: true,
            resumeUrl: true,
            location: true,
          },
        },
      },
    });

    return Response.json({ slot: serializeSlot(slot) });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      throw new AuthError("Authentication required", 401);
    }

    let slots: SlotWithRelations[];

    if (session.role === "company") {
      slots = (await db.interviewSlot.findMany({
        where: { companyId: session.id },
        include: {
          job: {
            select: {
              id: true,
              title: true,
              company: { select: { id: true, name: true, logo: true } },
            },
          },
          candidate: {
            select: {
              id: true,
              name: true,
              email: true,
              bio: true,
              skills: true,
              experience: true,
              education: true,
              resumeUrl: true,
              location: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      })) as SlotWithRelations[];
    } else if (session.role === "candidate") {
      slots = (await db.interviewSlot.findMany({
        where: { candidateId: session.id },
        include: {
          job: {
            select: {
              id: true,
              title: true,
              company: { select: { id: true, name: true, logo: true } },
            },
          },
          candidate: {
            select: {
              id: true,
              name: true,
              email: true,
              bio: true,
              skills: true,
              experience: true,
              education: true,
              resumeUrl: true,
              location: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      })) as SlotWithRelations[];
    } else {
      throw new AuthError("Authentication required", 401);
    }

    return Response.json({ slots: slots.map(serializeSlot) });
  } catch (err) {
    return authErrorResponse(err);
  }
}
