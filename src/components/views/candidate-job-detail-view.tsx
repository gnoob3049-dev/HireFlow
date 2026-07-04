"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Globe,
  Loader2,
  MapPin,
  Sparkles,
  Users,
  Wand2,
  FileText,
  PartyPopper,
  Briefcase,
} from "lucide-react";
import { toast } from "sonner";

import { useAppStore } from "@/stores/app-store";
import { api, type Job, type Application } from "@/lib/api-client";
import {
  formatSalary,
  formatDate,
  formatRelative,
  initials,
} from "@/lib/format";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

import { ScoreRing } from "@/components/shared/score-ring";
import { EmptyState } from "@/components/shared/empty-state";

interface AppliedJobRecord {
  jobId: string;
  title: string;
  companyName: string;
  appliedAt: string;
  aiScore: number | null;
  stage: "applied" | "screening" | "interview" | "offer" | "hired" | "rejected";
}

const APPLIED_KEY = "hireflow_applied_jobs";

function getAppliedSet(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(APPLIED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      (parsed as AppliedJobRecord[]).map((p) => p.jobId),
    );
  } catch {
    return new Set();
  }
}

function recordApplication(rec: AppliedJobRecord): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(APPLIED_KEY);
    const existing: AppliedJobRecord[] = raw ? JSON.parse(raw) : [];
    if (existing.some((j) => j.jobId === rec.jobId)) return;
    const next = [rec, ...existing];
    window.localStorage.setItem(APPLIED_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("hireflow:applied-change"));
  } catch {
    /* ignore */
  }
}

export function CandidateJobDetailView() {
  const jobId = useAppStore((s) => s.params.jobId);
  const setView = useAppStore((s) => s.setView);
  const candidate = useAppStore((s) => s.candidate);

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);
  const [applying, setApplying] = useState(false);
  const [lastApp, setLastApp] = useState<Application | null>(null);

  const refreshApplied = useCallback(() => {
    setApplied(getAppliedSet().has(jobId ?? ""));
  }, [jobId]);

  useEffect(() => {
    refreshApplied();
    const onChange = () => refreshApplied();
    window.addEventListener("hireflow:applied-change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("hireflow:applied-change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refreshApplied]);

  useEffect(() => {
    if (!jobId) {
      setError("Job ID is missing.");
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    api
      .get<{ job: Job }>(`/api/jobs/${jobId}`)
      .then((res) => {
        if (active) setJob(res.job);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load job",
          );
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [jobId]);

  async function handleApply(): Promise<void> {
    if (!job) return;
    setApplying(true);
    try {
      const res = await api.post<{ application: Application }>(
        `/api/jobs/${job.id}/apply`,
      );
      const app = res.application;
      recordApplication({
        jobId: job.id,
        title: job.title,
        companyName: job.company?.name ?? "Company",
        appliedAt: app.appliedAt ?? new Date().toISOString(),
        aiScore: app.aiScore,
        stage: app.stage ?? "applied",
      });
      setApplied(true);
      setLastApp(app);
      toast.success("Application submitted!", {
        description:
          app.aiScore != null
            ? `AI scored your profile ${app.aiScore}/100.`
            : "AI is scoring your profile.",
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Apply failed";
      if (msg.toLowerCase().includes("already")) {
        toast.error("You already applied to this job.");
        setApplied(true);
      } else {
        toast.error(msg);
      }
    } finally {
      setApplying(false);
    }
  }

  function analyzeFit(): void {
    if (!job) return;
    window.localStorage.setItem("hireflow_pending_jd", job.description);
    setView("candidate-resume-analyzer");
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <Button
          variant="ghost"
          size="sm"
          className="mb-4"
          onClick={() => setView("candidate-job-search")}
        >
          <ArrowLeft className="h-4 w-4" /> Back to search
        </Button>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <Button
          variant="ghost"
          size="sm"
          className="mb-4"
          onClick={() => setView("candidate-job-search")}
        >
          <ArrowLeft className="h-4 w-4" /> Back to search
        </Button>
        <EmptyState
          icon={Briefcase}
          title="Job not found"
          description={error ?? "This job may have been removed."}
          action={
            <Button
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={() => setView("candidate-job-search")}
            >
              Browse jobs
            </Button>
          }
        />
      </div>
    );
  }

  const company = job.company;
  const candidateSkills = candidate?.skills ?? [];

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <Button
        variant="ghost"
        size="sm"
        className="mb-4 text-muted-foreground"
        onClick={() => setView("candidate-job-search")}
      >
        <ArrowLeft className="h-4 w-4" /> Back to search
      </Button>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main */}
        <div className="space-y-6 lg:col-span-2">
          {/* Title card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-base font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {company ? initials(company.name) : "?"}
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                    {job.title}
                  </h1>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1 font-medium text-foreground">
                      <Building2 className="h-4 w-4" />
                      {company?.name ?? "Company"}
                    </span>
                    {job.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-4 w-4" />
                        {job.location}
                      </span>
                    )}
                    <span>·</span>
                    <span>Posted {formatRelative(job.createdAt)}</span>
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{job.type}</Badge>
                    {job.isRemote && (
                      <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                        Remote
                      </Badge>
                    )}
                    <Badge variant="outline" className="font-medium">
                      {formatSalary(job.salaryMin, job.salaryMax)}
                    </Badge>
                    {job.deadline && (
                      <Badge
                        variant="outline"
                        className="text-muted-foreground"
                      >
                        <Calendar className="h-3 w-3" />
                        Apply by {formatDate(job.deadline)}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Job description</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none whitespace-pre-line text-sm leading-relaxed text-foreground/90 dark:prose-invert">
                {job.description}
              </div>
            </CardContent>
          </Card>

          {/* Required skills */}
          {job.skills.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Required skills
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((s) => {
                    const match = candidateSkills.some(
                      (cs) => cs.toLowerCase() === s.toLowerCase(),
                    );
                    return (
                      <Badge
                        key={s}
                        variant="outline"
                        className={
                          match
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                            : ""
                        }
                      >
                        {match && <CheckCircle2 className="h-3 w-3" />}
                        {s}
                      </Badge>
                    );
                  })}
                </div>
                {candidateSkills.length > 0 && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    <CheckCircle2 className="mr-1 inline h-3 w-3 text-emerald-600" />
                    Skills highlighted in green match your profile.
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* AI score celebration after apply */}
          {lastApp && (
            <Card className="border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 dark:border-emerald-800 dark:from-emerald-950/40 dark:to-teal-950/30">
              <CardContent className="flex items-center gap-5 p-6">
                <ScoreRing score={lastApp.aiScore} size={84} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <PartyPopper className="h-4 w-4 text-emerald-600" />
                    <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                      Application submitted!
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                    Our AI analyzed your profile and scored your match for this
                    role.
                    {lastApp.aiSummary && (
                      <span className="mt-1 block">
                        “{lastApp.aiSummary}”
                      </span>
                    )}
                  </p>
                  {lastApp.aiStrengths.length > 0 && (
                    <p className="mt-2 text-xs font-medium text-emerald-900 dark:text-emerald-200">
                      Strengths: {lastApp.aiStrengths.slice(0, 3).join(" · ")}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Apply card */}
          <Card className="sticky top-4">
            <CardContent className="space-y-4 p-5">
              <div>
                <h3 className="text-sm font-semibold">Apply for this job</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatSalary(job.salaryMin, job.salaryMax)} · {job.type}
                </p>
              </div>

              {applied ? (
                <Alert className="border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4" />
                  <AlertTitle>Application submitted</AlertTitle>
                  <AlertDescription className="text-emerald-700 dark:text-emerald-300">
                    You've applied to this role. Track your status from the
                    Applications page.
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  <Button
                    size="lg"
                    className="w-full bg-emerald-600 hover:bg-emerald-700"
                    onClick={handleApply}
                    disabled={applying}
                  >
                    {applying ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4" />
                        Apply now
                      </>
                    )}
                  </Button>
                  <div className="flex items-start gap-2 rounded-md bg-emerald-50/60 p-3 text-xs text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                      AI will score your application automatically against this
                      job description — usually within a few seconds.
                    </span>
                  </div>
                </>
              )}

              <Button
                variant="outline"
                className="w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                onClick={analyzeFit}
              >
                <Wand2 className="h-4 w-4" />
                Analyze my fit
              </Button>
            </CardContent>
          </Card>

          {/* Company card */}
          {company && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">About the company</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    {initials(company.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {company.name}
                    </p>
                    {company.industry && (
                      <p className="truncate text-xs text-muted-foreground">
                        {company.industry}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 text-xs">
                  {company.size && (
                    <div className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="text-muted-foreground">Team size:</span>
                      <span className="font-medium">{company.size}</span>
                    </div>
                  )}
                  {company.website && (
                    <a
                      href={
                        company.website.startsWith("http")
                          ? company.website
                          : `https://${company.website}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 text-emerald-700 hover:underline dark:text-emerald-300"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span className="truncate">{company.website}</span>
                    </a>
                  )}
                  {company.email && (
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="truncate text-muted-foreground">
                        {company.email}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Job meta */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Job details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <Row label="Type" value={job.type} />
              <Row
                label="Location"
                value={
                  job.location
                    ? `${job.location}${job.isRemote ? " (Remote)" : ""}`
                    : job.isRemote
                      ? "Remote"
                      : "—"
                }
              />
              <Row
                label="Salary"
                value={formatSalary(job.salaryMin, job.salaryMax)}
              />
              <Row label="Posted" value={formatRelative(job.createdAt)} />
              {job.deadline && (
                <Row label="Deadline" value={formatDate(job.deadline)} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
