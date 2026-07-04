import {
  requireCompany,
  authErrorResponse,
} from "@/lib/session";
import { db } from "@/lib/db";

function fmtDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const PIPELINE_STAGES = ["applied", "screening", "interview", "offer", "hired"];
const ALL_STAGES = [
  "applied",
  "screening",
  "interview",
  "offer",
  "hired",
  "rejected",
];

export async function GET() {
  try {
    const session = await requireCompany();

    // Fetch all applications for this company with their jobs
    const applications = await db.application.findMany({
      where: { companyId: session.id },
      select: {
        id: true,
        stage: true,
        appliedAt: true,
        updatedAt: true,
        job: { select: { id: true, title: true } },
      },
    });

    const jobs = await db.job.findMany({
      where: { companyId: session.id },
      select: { id: true, title: true, isActive: true },
    });

    const totalApplicants = applications.length;
    const jobsActive = jobs.filter((j) => j.isActive).length;

    // Hired stats
    const hiredApps = applications.filter((a) => a.stage === "hired");
    const hiredCount = hiredApps.length;
    const hiredRate =
      totalApplicants > 0
        ? Math.round((hiredCount / totalApplicants) * 100)
        : 0;
    const conversionRate = hiredRate;

    // Avg time to hire (in days)
    let avgTimeToHire = 0;
    if (hiredApps.length > 0) {
      const totalDays = hiredApps.reduce((sum, a) => {
        const diffMs = a.updatedAt.getTime() - a.appliedAt.getTime();
        const days = diffMs / (1000 * 60 * 60 * 24);
        return sum + (days > 0 ? days : 0);
      }, 0);
      avgTimeToHire = Math.round((totalDays / hiredApps.length) * 10) / 10;
    }

    // Top source: job title with the most applicants
    const jobCounts = new Map<string, number>();
    for (const a of applications) {
      const key = a.job?.title ?? "Unknown";
      jobCounts.set(key, (jobCounts.get(key) ?? 0) + 1);
    }
    let topSource = "Direct";
    let topCount = 0;
    for (const [title, count] of jobCounts) {
      if (count > topCount) {
        topCount = count;
        topSource = title;
      }
    }

    // Stage counts (all stages)
    const stageCounts: Record<string, number> = {};
    for (const s of ALL_STAGES) stageCounts[s] = 0;
    for (const a of applications) {
      const s = a.stage;
      if (typeof stageCounts[s] === "number") {
        stageCounts[s] += 1;
      } else {
        stageCounts[s] = 1;
      }
    }

    // Stage funnel (exclude rejected)
    const stageFunnel = PIPELINE_STAGES.map((stage) => ({
      stage,
      count: stageCounts[stage] ?? 0,
    }));

    // Applicants over time (last 30 days)
    const today = new Date();
    const todayMidnight = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );
    const dayMap = new Map<string, number>();
    for (let i = 29; i >= 0; i--) {
      const d = new Date(todayMidnight);
      d.setDate(d.getDate() - i);
      dayMap.set(fmtDate(d), 0);
    }
    for (const a of applications) {
      const appliedDay = new Date(
        a.appliedAt.getFullYear(),
        a.appliedAt.getMonth(),
        a.appliedAt.getDate(),
      );
      const key = fmtDate(appliedDay);
      if (dayMap.has(key)) {
        dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
      }
    }
    const applicantsOverTime = Array.from(dayMap.entries()).map(([date, count]) => ({
      date,
      count,
    }));

    const analytics = {
      totalApplicants,
      jobsActive,
      hiredRate,
      avgTimeToHire,
      topSource,
      conversionRate,
      stageCounts,
      stageFunnel,
      applicantsOverTime,
    };

    return Response.json({ analytics });
  } catch (err) {
    return authErrorResponse(err);
  }
}
