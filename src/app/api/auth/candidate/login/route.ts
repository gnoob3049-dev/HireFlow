import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  comparePassword,
  signToken,
  AUTH_COOKIE,
  cookieOptions,
} from "@/lib/auth";
import { cookies } from "next/headers";
import { parseJsonArray, parseJsonObject } from "@/lib/json";

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      email?: string;
      password?: string;
    } | null;

    if (!body) return bad("Invalid request body");

    const { email, password } = body;

    if (!email || typeof email !== "string" || !email.trim()) {
      return bad("Email is required");
    }
    if (!password || typeof password !== "string") {
      return bad("Password is required");
    }

    const normalizedEmail = email.trim().toLowerCase();

    const candidate = await db.candidate.findUnique({
      where: { email: normalizedEmail },
    });

    if (!candidate) {
      return Response.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    }

    const ok = await comparePassword(password, candidate.password);
    if (!ok) {
      return Response.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    }

    const token = signToken({
      sub: candidate.id,
      role: "candidate",
      email: candidate.email,
      name: candidate.name,
    });

    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE, token, cookieOptions());

    return Response.json({
      role: "candidate",
      user: {
        id: candidate.id,
        name: candidate.name,
        email: candidate.email,
        bio: candidate.bio,
        location: candidate.location,
        skills: parseJsonArray<string>(candidate.skills),
        experience: parseJsonArray(candidate.experience),
        education: parseJsonArray(candidate.education),
        resumeUrl: candidate.resumeUrl,
        parsedResume: parseJsonObject(candidate.parsedResume),
        portfolioUrl: candidate.portfolioUrl,
        createdAt: candidate.createdAt,
        updatedAt: candidate.updatedAt,
      },
    });
  } catch (err) {
    console.error("candidate login error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
