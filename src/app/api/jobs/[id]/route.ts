import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  requireCompany,
  authErrorResponse,
  AuthError,
} from "@/lib/session";
import { parseJsonArray, stringifyJsonArray } from "@/lib/json";

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

interface Params {
  params: Promise<{ id: string }>;
}

// ===== GET: public job detail =====
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params;

    const job = await db.job.findUnique({
      where: { id },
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
      },
    });

    if (!job) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }

    const { skills, company, ...rest } = job;
    void skills;

    return Response.json({
      job: {
        ...rest,
        skills: parseJsonArray<string>(job.skills),
        company,
      },
    });
  } catch (err) {
    console.error("job GET error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ===== PUT: update job (owner only) =====
export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const session = await requireCompany();
    const { id } = await params;

    const existing = await db.job.findUnique({
      where: { id },
      select: { id: true, companyId: true },
    });
    if (!existing) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }
    if (existing.companyId !== session.id) {
      return Response.json(
        { error: "You do not own this job" },
        { status: 403 },
      );
    }

    const body = (await req.json().catch(() => null)) as {
      title?: string;
      description?: string;
      location?: string | null;
      isRemote?: boolean;
      salaryMin?: number | null;
      salaryMax?: number | null;
      skills?: string[];
      type?: string;
      deadline?: string | null;
      isActive?: boolean;
    } | null;

    if (!body) return bad("Invalid request body");

    const data: {
      title?: string;
      description?: string;
      location?: string | null;
      isRemote?: boolean;
      salaryMin?: number | null;
      salaryMax?: number | null;
      skills?: string;
      type?: string;
      deadline?: Date | null;
      isActive?: boolean;
    } = {};

    if (typeof body.title === "string" && body.title.trim()) {
      data.title = body.title.trim();
    }
    if (typeof body.description === "string" && body.description.trim()) {
      data.description = body.description.trim();
    }
    if (body.location !== undefined) {
      data.location =
        typeof body.location === "string" && body.location.trim()
          ? body.location.trim()
          : null;
    }
    if (typeof body.isRemote === "boolean") {
      data.isRemote = body.isRemote;
    }
    if (body.salaryMin !== undefined) {
      data.salaryMin =
        typeof body.salaryMin === "number" && !Number.isNaN(body.salaryMin)
          ? body.salaryMin
          : null;
    }
    if (body.salaryMax !== undefined) {
      data.salaryMax =
        typeof body.salaryMax === "number" && !Number.isNaN(body.salaryMax)
          ? body.salaryMax
          : null;
    }
    if (Array.isArray(body.skills)) {
      const skillsArr = body.skills.filter(
        (s): s is string => typeof s === "string",
      );
      data.skills = stringifyJsonArray(skillsArr);
    }
    if (typeof body.type === "string" && body.type.trim()) {
      data.type = body.type.trim();
    }
    if (body.deadline !== undefined) {
      if (typeof body.deadline === "string" && body.deadline.trim()) {
        const parsed = new Date(body.deadline);
        data.deadline = Number.isNaN(parsed.getTime()) ? null : parsed;
      } else {
        data.deadline = null;
      }
    }
    if (typeof body.isActive === "boolean") {
      data.isActive = body.isActive;
    }

    const updated = await db.job.update({
      where: { id },
      data,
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
      },
    });

    const { skills, company, ...rest } = updated;
    void skills;

    return Response.json({
      job: {
        ...rest,
        skills: parseJsonArray<string>(updated.skills),
        company,
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("job PUT error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ===== DELETE: delete job (owner only) =====
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireCompany();
    const { id } = await params;

    const existing = await db.job.findUnique({
      where: { id },
      select: { id: true, companyId: true },
    });
    if (!existing) {
      return Response.json({ error: "Job not found" }, { status: 404 });
    }
    if (existing.companyId !== session.id) {
      return Response.json(
        { error: "You do not own this job" },
        { status: 403 },
      );
    }

    // Cascade will delete applications automatically (per schema onDelete: Cascade)
    await db.job.delete({ where: { id } });

    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("job DELETE error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
