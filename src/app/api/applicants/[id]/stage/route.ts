import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  requireCompany,
  authErrorResponse,
  AuthError,
} from "@/lib/session";
import { parseJsonArray } from "@/lib/json";

const ALLOWED_STAGES = [
  "applied",
  "screening",
  "interview",
  "offer",
  "hired",
  "rejected",
] as const;

type Stage = (typeof ALLOWED_STAGES)[number];

function isStage(v: unknown): v is Stage {
  return typeof v === "string" && (ALLOWED_STAGES as readonly string[]).includes(v);
}

function bad(msg: string) {
  return Response.json({ error: msg }, { status: 400 });
}

interface Params {
  params: Promise<{ id: string }>;
}

export async function PUT(req: NextRequest, { params }: Params) {
  try {
    const session = await requireCompany();
    const { id: applicationId } = await params;

    const body = (await req.json().catch(() => null)) as {
      stage?: string;
    } | null;

    if (!body || !body.stage) {
      return bad("Stage is required");
    }
    if (!isStage(body.stage)) {
      return bad(
        `Invalid stage. Allowed values: ${ALLOWED_STAGES.join(", ")}`,
      );
    }

    const application = await db.application.findUnique({
      where: { id: applicationId },
      select: { id: true, companyId: true },
    });
    if (!application) {
      return Response.json(
        { error: "Application not found" },
        { status: 404 },
      );
    }
    if (application.companyId !== session.id) {
      return Response.json(
        { error: "You do not own this application" },
        { status: 403 },
      );
    }

    const updated = await db.application.update({
      where: { id: applicationId },
      data: { stage: body.stage },
    });

    const {
      aiStrengths,
      aiGaps,
      aiInterviewQuestions,
      ...rest
    } = updated;
    void aiStrengths;
    void aiGaps;
    void aiInterviewQuestions;

    return Response.json({
      application: {
        ...rest,
        aiStrengths: parseJsonArray<string>(updated.aiStrengths),
        aiGaps: parseJsonArray<string>(updated.aiGaps),
        aiInterviewQuestions: parseJsonArray<string>(
          updated.aiInterviewQuestions,
        ),
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return authErrorResponse(err);
    }
    console.error("stage update error:", err);
    return Response.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
