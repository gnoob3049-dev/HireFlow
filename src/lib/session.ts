import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { AUTH_COOKIE, verifyToken, type AuthRole } from "@/lib/auth";

export interface SessionUser {
  id: string;
  role: AuthRole;
  email: string;
  name: string;
  isPro?: boolean;
}

/**
 * Get the current authenticated user from the auth cookie.
 * Returns null if not authenticated.
 */
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(AUTH_COOKIE)?.value;
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload) return null;

  // Fetch fresh user data from DB to ensure isPro status is current
  if (payload.role === "company") {
    const company = await db.company.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, isPro: true },
    });
    if (!company) return null;
    return { ...company, role: "company" };
  } else {
    const candidate = await db.candidate.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true },
    });
    if (!candidate) return null;
    return { ...candidate, role: "candidate" };
  }
}

/** Require a company session or throw 401 */
export async function requireCompany(): Promise<SessionUser> {
  const session = await getSession();
  if (!session || session.role !== "company") {
    throw new AuthError("Company authentication required", 401);
  }
  return session;
}

/** Require a candidate session or throw 401 */
export async function requireCandidate(): Promise<SessionUser> {
  const session = await getSession();
  if (!session || session.role !== "candidate") {
    throw new AuthError("Candidate authentication required", 401);
  }
  return session;
}

/** Require any authenticated user */
export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  return session;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
    this.name = "AuthError";
  }
}

/** Helper to build a JSON error response from AuthError */
export function authErrorResponse(error: unknown) {
  if (error instanceof AuthError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error("Unexpected error:", error);
  return Response.json({ error: "Internal server error" }, { status: 500 });
}
