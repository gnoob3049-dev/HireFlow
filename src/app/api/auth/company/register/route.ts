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
      website?: string;
      industry?: string;
      size?: string;
    } | null;

    if (!body) return bad("Invalid request body");

    const { name, email, password, website, industry, size } = body;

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

    const existing = await db.company.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (existing) {
      return bad("A company with this email already exists");
    }

    const hashed = await hashPassword(password);
    const company = await db.company.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashed,
        website: website?.trim() || null,
        industry: industry?.trim() || null,
        size: size?.trim() || null,
        isPro: false,
      },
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
        updatedAt: true,
      },
    });

    const token = signToken({
      sub: company.id,
      role: "company",
      email: company.email,
      name: company.name,
    });

    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE, token, cookieOptions());

    return Response.json({ role: "company", user: company }, { status: 201 });
  } catch (err) {
    console.error("company register error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
