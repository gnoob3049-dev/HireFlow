import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  comparePassword,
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

    const company = await db.company.findUnique({
      where: { email: normalizedEmail },
    });

    if (!company) {
      return Response.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    }

    const ok = await comparePassword(password, company.password);
    if (!ok) {
      return Response.json(
        { error: "Invalid credentials" },
        { status: 401 },
      );
    }

    const token = signToken({
      sub: company.id,
      role: "company",
      email: company.email,
      name: company.name,
    });

    const cookieStore = await cookies();
    cookieStore.set(AUTH_COOKIE, token, cookieOptions());

    // Note: cookie is set above; nothing else to do.
    return Response.json({
      role: "company",
      user: {
        id: company.id,
        name: company.name,
        email: company.email,
        logo: company.logo,
        website: company.website,
        industry: company.industry,
        size: company.size,
        isPro: company.isPro,
        stripeCustomerId: company.stripeCustomerId,
        stripeSubscriptionId: company.stripeSubscriptionId,
        createdAt: company.createdAt,
        updatedAt: company.updatedAt,
      },
    });
  } catch (err) {
    console.error("company login error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
