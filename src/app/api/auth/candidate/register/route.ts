import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  hashPassword,
  signToken,
  AUTH_COOKIE,
  cookieOptions,
} from "@/lib/auth";
import { cookies } from "next/headers";

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      name?: string;
      email?: string;
      password?: string;
      bio?: string;
      location?: string;
    } | null;

    if (!body) return bad("Invalid request body");

    const { name, email, password, bio, location } = body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return bad("Name is required");
    }
    if (!email || typeof email !== "string" || !email.trim()) {
      return bad("Email is required");
    }
    if (!password || typeof password !== "string" || password.length < 6) {
      return bad("Password must be at least 6 characters");
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await db.candidate.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      return bad("A candidate with this email already exists");
    }

    const hashed = await hashPassword(password);
    const candidate = await db.candidate.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashed,
        bio: bio?.trim() || null,
        location: location?.trim() || null,
        skills: "[]",
        experience: "[]",
        education: "[]",
      },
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
        portfolioUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const token = signToken({
      sub: candidate.id,
      role: "candidate",
      email: candidate.email,
      name: candidate.name,
    });

    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE, token, cookieOptions());

    return Response.json(
      {
        role: "candidate",
        user: {
          ...candidate,
          skills: JSON.parse(candidate.skills || "[]"),
          experience: JSON.parse(candidate.experience || "[]"),
          education: JSON.parse(candidate.education || "[]"),
          parsedResume: null,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("candidate register error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
