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

// ===== GET: public list of active jobs =====
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const params = url.searchParams;

    const search = params.get("search")?.trim() || "";
    const location = params.get("location")?.trim() || "";
    const remoteParam = params.get("remote");
    const remote =
      remoteParam === "true" ? true : remoteParam === "false" ? false : null;
    const type = params.get("type")?.trim() || "";
    const minSalary = params.get("minSalary");
    const maxSalary = params.get("maxSalary");
    const skillsParam = params.get("skills")?.trim() || "";
    const requestedSkills = skillsParam
      ? skillsParam
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
      : [];

    const minSalaryNum = minSalary ? parseInt(minSalary, 10) : null;
    const maxSalaryNum = maxSalary ? parseInt(maxSalary, 10) : null;

    // Build Prisma where clause for simple filters
    const where: {
      isActive: boolean;
      OR?: Array<Record<string, unknown>>;
      location?: { contains: string };
      isRemote?: boolean;
      type?: string;
    } = { isActive: true };

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }
    if (location) {
      where.location = { contains: location };
    }
    if (remote !== null) {
      where.isRemote = remote;
    }
    if (type) {
      where.type = type;
    }

    const jobs = await db.job.findMany({
      where,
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
      orderBy: { createdAt: "desc" },
    });

    // In-memory filter for skills (JSON array stored as String) and salary ranges
    const filtered = jobs.filter((job) => {
      const jobSkills = parseJsonArray<string>(job.skills).map((s) =>
        s.toLowerCase(),
      );

      if (requestedSkills.length > 0) {
        const hasAny = requestedSkills.some((s) => jobSkills.includes(s));
        if (!hasAny) return false;
      }

      // Salary overlap filter:
      // - minSalaryNum: candidate wants at least this → job.salaryMax >= minSalaryNum
      // - maxSalaryNum: candidate wants at most this → job.salaryMin <= maxSalaryNum
      if (minSalaryNum !== null && !Number.isNaN(minSalaryNum)) {
        if (job.salaryMax === null || job.salaryMax < minSalaryNum) {
          return false;
        }
      }
      if (maxSalaryNum !== null && !Number.isNaN(maxSalaryNum)) {
        if (job.salaryMin === null || job.salaryMin > maxSalaryNum) {
          return false;
        }
      }
      return true;
    });

    const result = filtered.map((job) => {
      const { skills, ...rest } = job;
      void skills;
      return {
        ...rest,
        skills: parseJsonArray<string>(job.skills),
        company: job.company,
      };
    });

    return Response.json({ jobs: result });
  } catch (err) {
    console.error("jobs GET error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ===== POST: create job (company only) =====
export async function POST(req: NextRequest) {
  try {
    const session = await requireCompany();

    const body = (await req.json().catch(() => null)) as {
      title?: string;
      description?: string;
      location?: string;
      isRemote?: boolean;
      salaryMin?: number | null;
      salaryMax?: number | null;
      skills?: string[];
      type?: string;
      deadline?: string | null;
    } | null;

    if (!body) return bad("Invalid request body");

    const {
      title,
      description,
      location,
      isRemote,
      salaryMin,
      salaryMax,
      skills,
      type,
      deadline,
    } = body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return bad("Title is required");
    }
    if (
      !description ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return bad("Description is required");
    }

    // Fetch company to check plan
    const company = await db.company.findUnique({
      where: { id: session.id },
      select: { id: true, isPro: true },
    });
    if (!company) {
      return Response.json({ error: "Company not found" }, { status: 404 });
    }

    // Enforce free-plan limit (3 jobs)
    if (!company.isPro) {
      const count = await db.job.count({
        where: { companyId: session.id },
      });
      if (count >= 3) {
        return Response.json(
          {
            error:
              "Free plan limited to 3 job posts. Upgrade to Pro for unlimited.",
          },
          { status: 403 },
        );
      }
    }

    const skillsArr = Array.isArray(skills)
      ? skills.filter((s): s is string => typeof s === "string")
      : [];

    let deadlineDate: Date | null = null;
    if (deadline && typeof deadline === "string" && deadline.trim()) {
      const parsed = new Date(deadline);
      if (!Number.isNaN(parsed.getTime())) {
        deadlineDate = parsed;
      }
    }

    const job = await db.job.create({
      data: {
        companyId: session.id,
        title: title.trim(),
        description: description.trim(),
        location: location?.trim() || null,
        isRemote: typeof isRemote === "boolean" ? isRemote : false,
        salaryMin:
          typeof salaryMin === "number" && !Number.isNaN(salaryMin)
            ? salaryMin
            : null,
        salaryMax:
          typeof salaryMax === "number" && !Number.isNaN(salaryMax)
            ? salaryMax
            : null,
        skills: stringifyJsonArray(skillsArr),
        type: type?.trim() || "Full-time",
        deadline: deadlineDate,
        isActive: true,
      },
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

    const { skills: _skillsStr, ...rest } = job;
    void _skillsStr;
    return Response.json(
      {
        job: {
          ...rest,
          skills: parseJsonArray<string>(job.skills),
          company: job.company,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("jobs POST error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
