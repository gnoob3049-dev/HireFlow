import {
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

const SLOT_INCLUDE = {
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
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session) {
      throw new AuthError("Authentication required", 401);
    }
    const { id } = await params;

    const slot = (await db.interviewSlot.findUnique({
      where: { id },
      include: SLOT_INCLUDE,
    })) as SlotWithRelations | null;

    if (!slot) return notFound("Interview slot not found");

    // Access check
    if (session.role === "candidate") {
      if (slot.candidateId !== session.id) {
        return Response.json(
          { error: "You do not have access to this slot" },
          { status: 403 },
        );
      }
    } else if (session.role === "company") {
      if (slot.companyId !== session.id) {
        return Response.json(
          { error: "You do not have access to this slot" },
          { status: 403 },
        );
      }
    } else {
      throw new AuthError("Authentication required", 401);
    }

    return Response.json({ slot: serializeSlot(slot) });
  } catch (err) {
    return authErrorResponse(err);
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getSession();
    if (!session) {
      throw new AuthError("Authentication required", 401);
    }
    const { id } = await params;

    const slot = (await db.interviewSlot.findUnique({
      where: { id },
      include: SLOT_INCLUDE,
    })) as SlotWithRelations | null;

    if (!slot) return notFound("Interview slot not found");

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return bad("Invalid request body");
    }

    if (session.role === "candidate") {
      // Candidate may only set selectedTime and status -> scheduled
      if (slot.candidateId !== session.id) {
        return Response.json(
          { error: "You do not have access to this slot" },
          { status: 403 },
        );
      }
      const { selectedTime, status } = body as {
        selectedTime?: string;
        status?: string;
      };

      const proposed = parseJsonArray<string>(slot.proposedTimes);

      // If candidate wants to select a time, validate it's in proposedTimes
      let selectedTimeDate: Date | null = slot.selectedTime;
      if (typeof selectedTime !== "undefined") {
        if (selectedTime === null) {
          selectedTimeDate = null;
        } else if (typeof selectedTime === "string") {
          if (!proposed.includes(selectedTime)) {
            return bad("selectedTime must be one of the proposed times");
          }
          const parsed = new Date(selectedTime);
          if (isNaN(parsed.getTime())) {
            return bad("selectedTime is not a valid date");
          }
          selectedTimeDate = parsed;
        } else {
          return bad("selectedTime must be an ISO date string or null");
        }
      }

      // Candidate can only set status to "scheduled"
      let newStatus = slot.status;
      if (typeof status !== "undefined") {
        if (status !== "scheduled") {
          return bad("Candidates can only set status to 'scheduled'");
        }
        newStatus = "scheduled";
      }

      const updated = (await db.interviewSlot.update({
        where: { id },
        data: {
          selectedTime: selectedTimeDate,
          status: newStatus,
        },
        include: SLOT_INCLUDE,
      })) as SlotWithRelations;

      return Response.json({ slot: serializeSlot(updated) });
    }

    if (session.role === "company") {
      if (slot.companyId !== session.id) {
        return Response.json(
          { error: "You do not have access to this slot" },
          { status: 403 },
        );
      }

      const { status, meetingLink, proposedTimes, selectedTime } = body as {
        status?: string;
        meetingLink?: string | null;
        proposedTimes?: unknown;
        selectedTime?: string | null;
      };

      const data: {
        status?: string;
        meetingLink?: string | null;
        proposedTimes?: string;
        selectedTime?: Date | null;
      } = {};

      if (typeof status !== "undefined") {
        if (typeof status !== "string") return bad("status must be a string");
        const validStatuses = [
          "pending",
          "scheduled",
          "cancelled",
          "completed",
        ];
        if (!validStatuses.includes(status)) {
          return bad(`status must be one of: ${validStatuses.join(", ")}`);
        }
        data.status = status;
      }

      if (typeof meetingLink !== "undefined") {
        if (meetingLink !== null && typeof meetingLink !== "string") {
          return bad("meetingLink must be a string or null");
        }
        data.meetingLink = meetingLink;
      }

      if (typeof proposedTimes !== "undefined") {
        if (!Array.isArray(proposedTimes)) {
          return bad("proposedTimes must be an array");
        }
        if (
          !proposedTimes.every((t) => typeof t === "string")
        ) {
          return bad("proposedTimes must be an array of ISO date strings");
        }
        data.proposedTimes = stringifyJsonArray(proposedTimes);
      }

      if (typeof selectedTime !== "undefined") {
        if (selectedTime === null) {
          data.selectedTime = null;
        } else if (typeof selectedTime === "string") {
          const parsed = new Date(selectedTime);
          if (isNaN(parsed.getTime())) {
            return bad("selectedTime is not a valid date");
          }
          data.selectedTime = parsed;
        } else {
          return bad("selectedTime must be an ISO date string or null");
        }
      }

      const updated = (await db.interviewSlot.update({
        where: { id },
        data,
        include: SLOT_INCLUDE,
      })) as SlotWithRelations;

      return Response.json({ slot: serializeSlot(updated) });
    }

    throw new AuthError("Authentication required", 401);
  } catch (err) {
    return authErrorResponse(err);
  }
}
