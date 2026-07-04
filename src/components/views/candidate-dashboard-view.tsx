"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Briefcase,
  CalendarClock,
  FileText,
  MapPin,
  Sparkles,
  UserCircle,
  ArrowRight,
  CheckCircle2,
  Building2,
  Video,
} from "lucide-react";
import { toast } from "sonner";

import { useAppStore } from "@/stores/app-store";
import { api, type Job, type InterviewSlot } from "@/lib/api-client";
import {
  formatRelative,
  formatSalary,
  formatDateTime,
  initials,
  truncate,
} from "@/lib/format";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

import { StatCard } from "@/components/shared/stat-card";
import { StageBadge } from "@/components/shared/stage-badge";
import { EmptyState, LoadingState } from "@/components/shared/empty-state";

import type { ApplicationStage } from "@/lib/api-client";

// ---- Local helpers (applied-jobs tracking lives in localStorage) ----

export interface AppliedJobRecord {
  jobId: string;
  title: string;
  companyName: string;
  appliedAt: string;
  aiScore: number | null;
  stage: ApplicationStage;
}

const APPLIED_KEY = "hireflow_applied_jobs";

export function getAppliedJobs(): AppliedJobRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(APPLIED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as AppliedJobRecord[];
  } catch {
    return [];
  }
}

export function addAppliedJob(rec: AppliedJobRecord): void {
  if (typeof window === "undefined") return;
  const existing = getAppliedJobs();
  if (existing.some((j) => j.jobId === rec.jobId)) return;
  const next = [rec, ...existing];
  window.localStorage.setItem(APPLIED_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("hireflow:applied-change"));
}

export function hasApplied(jobId: string): boolean {
  return getAppliedJobs().some((j) => j.jobId === jobId);
}

// ---- Profile completion ----

function computeCompletion(c: {
  bio?: string | null;
  skills?: string[];
  experience?: unknown[];
  education?: unknown[];
  resumeUrl?: string | null;
}): { percent: number; missing: string[] } {
  const missing: string[] = [];
  let pct = 0;
  if (c.bio && c.bio.trim().length > 0) pct += 20;
  else missing.push("bio");
  if ((c.skills?.length ?? 0) >= 3) pct += 20;
  else missing.push("3+ skills");
  if ((c.experience?.length ?? 0) >= 1) pct += 20;
  else missing.push("experience");
  if ((c.education?.length ?? 0) >= 1) pct += 20;
  else missing.push("education");
  if (c.resumeUrl) pct += 20;
  else missing.push("resume");
  return { percent: pct, missing };
}

export function CandidateDashboardView() {
  const setView = useAppStore((s) => s.setView);
  const candidate = useAppStore((s) => s.candidate);

  const [applied, setApplied] = useState<AppliedJobRecord[]>(() =>
    getAppliedJobs(),
  );
  const [slots, setSlots] = useState<InterviewSlot[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(true);

  const refreshApplied = useCallback(() => {
    setApplied(getAppliedJobs());
  }, []);

  useEffect(() => {
    const onChange = () => refreshApplied();
    window.addEventListener("hireflow:applied-change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("hireflow:applied-change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refreshApplied]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingSlots(true);
      try {
        const res = await api.get<{ slots: InterviewSlot[] }>(
          "/api/interview-slots",
        );
        if (active) setSlots(res.slots ?? []);
      } catch {
        /* silent */
      } finally {
        if (active) setLoadingSlots(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadingJobs(true);
      try {
        const res = await api.get<{ jobs: Job[] }>("/api/jobs");
        if (active) setJobs((res.jobs ?? []).slice(0, 6));
      } catch {
        /* silent */
      } finally {
        if (active) setLoadingJobs(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const completion = useMemo(
    () =>
      computeCompletion({
        bio: candidate?.bio,
        skills: candidate?.skills,
        experience: candidate?.experience,
        education: candidate?.education,
        resumeUrl: candidate?.resumeUrl,
      }),
    [candidate],
  );

  const scheduledInterviews = useMemo(
    () =>
      slots.filter(
        (s) => s.status === "scheduled" && s.selectedTime,
      ),
    [slots],
  );

  const candidateSkills = candidate?.skills ?? [];

  function matchCount(job: Job): number {
    if (!candidateSkills.length) return 0;
    return job.skills.filter((s) =>
      candidateSkills.some(
        (cs) => cs.toLowerCase() === s.toLowerCase(),
      ),
    ).length;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome back, {candidate?.name?.split(" ")[0] ?? "Candidate"} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your applications and discover new opportunities.
          </p>
        </div>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700"
          onClick={() => setView("candidate-job-search")}
        >
          <Briefcase className="h-4 w-4" />
          Find jobs
        </Button>
      </div>

      {/* Profile completion */}
      <Card className="mt-6">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <UserCircle className="h-5 w-5 text-emerald-600" />
              <h2 className="text-sm font-semibold">
                Profile completion
              </h2>
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
              >
                {completion.percent}%
              </Badge>
            </div>
            <Progress
              value={completion.percent}
              className="mt-3 h-2 bg-emerald-100 dark:bg-emerald-950"
            />
            <div className="mt-2 h-4">
              {completion.percent < 100 ? (
                <p className="text-xs text-muted-foreground">
                  Add{" "}
                  <span className="font-medium text-foreground">
                    {completion.missing.join(", ")}
                  </span>{" "}
                  to reach 100%.
                </p>
              ) : (
                <p className="text-xs font-medium text-emerald-600">
                  Your profile is complete — great job!
                </p>
              )}
            </div>
          </div>
          {completion.percent < 100 && (
            <Button
              variant="outline"
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
              onClick={() => setView("candidate-profile")}
            >
              Complete your profile
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Applications Sent"
          value={applied.length}
          icon={FileText}
          accent="green"
        />
        <StatCard
          label="Interviews Scheduled"
          value={scheduledInterviews.length}
          icon={CalendarClock}
          accent="blue"
        />
        <StatCard
          label="Profile Completion"
          value={`${completion.percent}%`}
          icon={UserCircle}
          accent="violet"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Application tracker */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Application tracker</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950"
              onClick={() => setView("candidate-applications")}
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {applied.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="No applications yet"
                description="Apply to jobs and they'll show up here with live status tracking."
                action={
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => setView("candidate-job-search")}
                  >
                    <Briefcase className="h-4 w-4" /> Browse jobs
                  </Button>
                }
              />
            ) : (
              <div className="max-h-96 space-y-2 overflow-y-auto scrollbar-thin pr-1">
                {applied.slice(0, 6).map((a) => (
                  <button
                    key={a.jobId}
                    onClick={() =>
                      setView("candidate-job-detail", { jobId: a.jobId })
                    }
                    className="flex w-full items-center gap-3 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/30"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {initials(a.companyName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {a.title}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {a.companyName} · {formatRelative(a.appliedAt)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StageBadge stage={a.stage} />
                      {a.aiScore != null && (
                        <span className="text-[10px] font-medium text-muted-foreground">
                          Score {a.aiScore}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Job recommendations */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">
              Recommended for you
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950"
              onClick={() => setView("candidate-job-search")}
            >
              More <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {loadingJobs ? (
              <LoadingState label="Loading recommendations..." />
            ) : jobs.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No jobs available"
                description="Check back later for new opportunities."
              />
            ) : (
              <div className="max-h-96 space-y-2 overflow-y-auto scrollbar-thin pr-1">
                {jobs.map((job) => {
                  const matched = matchCount(job);
                  return (
                    <button
                      key={job.id}
                      onClick={() =>
                        setView("candidate-job-detail", { jobId: job.id })
                      }
                      className="flex w-full flex-col gap-2 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/30"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {job.title}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {job.company?.name ?? "Company"}
                          </p>
                        </div>
                        {matched > 0 && (
                          <Badge className="shrink-0 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                            {matched} match{matched > 1 ? "es" : ""}
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {job.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {job.location}
                          </span>
                        )}
                        {job.isRemote && (
                          <Badge
                            variant="outline"
                            className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                          >
                            Remote
                          </Badge>
                        )}
                        <span>{formatSalary(job.salaryMin, job.salaryMax)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming interviews */}
      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Upcoming interviews</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            className="text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950"
            onClick={() => setView("candidate-applications")}
          >
            Manage <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          {loadingSlots ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : scheduledInterviews.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No scheduled interviews"
              description="When a company schedules an interview, it'll appear here with the meeting link."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {scheduledInterviews.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-start gap-3 rounded-lg border border-border bg-background p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <CalendarClock className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {slot.job?.title ?? "Interview"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      <Building2 className="mr-1 inline h-3 w-3" />
                      {slot.job?.company?.name ?? "Company"}
                    </p>
                    <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      {slot.selectedTime
                        ? formatDateTime(slot.selectedTime)
                        : "—"}
                    </p>
                    {slot.meetingLink && (
                      <a
                        href={slot.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-300"
                      >
                        <Video className="h-3 w-3" /> Join meeting
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* AI tip footer */}
      <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-4 dark:border-emerald-900 dark:from-emerald-950/40 dark:to-teal-950/30">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
            AI tip
          </p>
          <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/80">
            {completion.percent < 100
              ? `Complete your profile to get better AI-matched job recommendations and higher match scores. Missing: ${truncate(
                  completion.missing.join(", "),
                  80,
                )}.`
              : "Your profile is in great shape. Use the Resume Analyzer to fine-tune your fit for each role."}
          </p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900"
          onClick={() => setView("candidate-resume-analyzer")}
        >
          Analyze resume
        </Button>
      </div>

      <p className="mt-4 flex items-center justify-center gap-1 text-center text-xs text-muted-foreground">
        <CheckCircle2 className="h-3 w-3 text-emerald-500" />
        Applications are scored automatically by our AI within seconds.
      </p>
    </div>
  );
}
