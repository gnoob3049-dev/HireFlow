"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  Clock,
  Crown,
  Plus,
  Sparkles,
  Trophy,
  Users,
  ArrowRight,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { api, type Analytics, type Job, type Application } from "@/lib/api-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/shared/stat-card";
import { ScoreRing } from "@/components/shared/score-ring";
import { StageBadge } from "@/components/shared/stage-badge";
import { EmptyState, LoadingState } from "@/components/shared/empty-state";
import { formatRelative, initials } from "@/lib/format";
import { toast } from "sonner";

type JobWithCount = Job & { applicantCount: number };

export function CompanyDashboardView() {
  const setView = useAppStore((s) => s.setView);
  const company = useAppStore((s) => s.company);

  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [jobs, setJobs] = useState<JobWithCount[]>([]);
  const [recentApplicants, setRecentApplicants] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [jobsLoading, setJobsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setJobsLoading(true);
      try {
        const [analyticsRes, jobsRes] = await Promise.all([
          api.get<{ analytics: Analytics }>("/api/analytics/company").catch(() => null),
          api.get<{ jobs: JobWithCount[] }>("/api/jobs/company").catch(() => null),
        ]);
        if (cancelled) return;
        if (analyticsRes) setAnalytics(analyticsRes.analytics);
        const jobsList = jobsRes?.jobs ?? [];
        setJobs(jobsList);

        // Fetch applicants for up to 3 most recent jobs to display recent applicants
        const recentJobs = jobsList.slice(0, 3);
        const applicantsLists = await Promise.all(
          recentJobs.map((j) =>
            api
              .get<{ applicants: Application[] }>(`/api/jobs/${j.id}/applicants`)
              .then((r) => r.applicants)
              .catch(() => [] as Application[]),
          ),
        );
        if (cancelled) return;
        const flat = applicantsLists
          .flat()
          .sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime())
          .slice(0, 5);
        setRecentApplicants(flat);
      } catch (err) {
        if (!cancelled) {
          toast.error("Failed to load dashboard data");
          console.error(err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setJobsLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Welcome back{company?.name ? `, ${company.name}` : ""}. Here&apos;s your hiring overview.
          </p>
        </div>
        <Button
          onClick={() => setView("company-post-job")}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Post a job
        </Button>
      </div>

      {/* Upgrade banner for free companies */}
      {company && !company.isPro && (
        <Card className="overflow-hidden border-blue-200 bg-gradient-to-r from-blue-50 to-violet-50 dark:border-blue-900 dark:from-blue-950/40 dark:to-violet-950/40">
          <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="font-semibold">Unlock AI-powered hiring with Pro</p>
                <p className="text-sm text-muted-foreground">
                  Unlimited jobs, AI interview questions, advanced analytics, and more.
                </p>
              </div>
            </div>
            <Button
              onClick={() => setView("company-settings")}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Crown className="h-4 w-4" />
              Upgrade to Pro
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats grid */}
      {loading ? (
        <LoadingState label="Loading dashboard..." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Applicants"
            value={analytics?.totalApplicants ?? 0}
            icon={Users}
            accent="blue"
          />
          <StatCard
            label="Active Jobs"
            value={analytics?.jobsActive ?? 0}
            icon={Briefcase}
            accent="green"
          />
          <StatCard
            label="Hired Rate"
            value={`${analytics?.hiredRate ?? 0}%`}
            icon={Trophy}
            accent="violet"
          />
          <StatCard
            label="Avg Time-to-Hire"
            value={`${analytics?.avgTimeToHire ?? 0}d`}
            icon={Clock}
            accent="amber"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Applicants */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Applicants</CardTitle>
            <CardDescription>Latest candidates across all jobs</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <LoadingState label="Loading applicants..." className="py-8" />
            ) : recentApplicants.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No applicants yet"
                description="Once candidates apply, they'll appear here."
              />
            ) : (
              <div className="max-h-96 space-y-2 overflow-y-auto scrollbar-thin pr-1">
                {recentApplicants.map((app) => (
                  <button
                    key={app.id}
                    onClick={() =>
                      setView("company-candidate-report", { applicantId: app.id })
                    }
                    className="flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-left transition-colors hover:bg-accent"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        {initials(app.candidate?.name ?? "?")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {app.candidate?.name ?? "Unknown"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {app.job?.title ?? "—"} · {formatRelative(app.appliedAt)}
                      </p>
                    </div>
                    <ScoreRing score={app.aiScore} size={40} strokeWidth={4} />
                    <StageBadge stage={app.stage} />
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Active Job Listings */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Active Job Listings</CardTitle>
                <CardDescription>Your posted positions</CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setView("company-jobs")}
              >
                View all
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {jobsLoading ? (
              <LoadingState label="Loading jobs..." className="py-8" />
            ) : jobs.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No jobs posted"
                description="Post your first job to start receiving applications."
                action={
                  <Button
                    onClick={() => setView("company-post-job")}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                    Post a job
                  </Button>
                }
              />
            ) : (
              <div className="max-h-96 space-y-2 overflow-y-auto scrollbar-thin pr-1">
                {jobs.slice(0, 6).map((job) => (
                  <div
                    key={job.id}
                    className="flex items-center gap-3 rounded-lg border bg-card p-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{job.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {job.isRemote ? "Remote" : job.location || "—"}
                        {job.type ? ` · ${job.type}` : ""}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                    >
                      {job.applicantCount} applicant{job.applicantCount === 1 ? "" : "s"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setView("company-applicants", { jobId: job.id })
                      }
                    >
                      View
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
