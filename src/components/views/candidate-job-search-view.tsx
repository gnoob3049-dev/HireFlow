"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Search,
  MapPin,
  X,
  CheckCircle2,
  Building2,
  Sparkles,
  Filter,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { useAppStore } from "@/stores/app-store";
import { api, type Job } from "@/lib/api-client";
import {
  formatSalary,
  formatRelative,
  initials,
} from "@/lib/format";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { EmptyState, LoadingState } from "@/components/shared/empty-state";

const JOB_TYPES = [
  "Full-time",
  "Part-time",
  "Contract",
  "Internship",
  "Temporary",
];

interface Filters {
  search: string;
  location: string;
  remote: boolean;
  type: string;
  minSalary: string;
  maxSalary: string;
  skills: string[];
}

const DEFAULT_FILTERS: Filters = {
  search: "",
  location: "",
  remote: false,
  type: "",
  minSalary: "",
  maxSalary: "",
  skills: [],
};

function buildQuery(f: Filters): string {
  const params = new URLSearchParams();
  if (f.search.trim()) params.set("search", f.search.trim());
  if (f.location.trim()) params.set("location", f.location.trim());
  if (f.remote) params.set("remote", "true");
  if (f.type) params.set("type", f.type);
  if (f.minSalary) params.set("minSalary", f.minSalary);
  if (f.maxSalary) params.set("maxSalary", f.maxSalary);
  if (f.skills.length > 0) params.set("skills", f.skills.join(","));
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export function CandidateJobSearchView() {
  const setView = useAppStore((s) => s.setView);
  const candidate = useAppStore((s) => s.candidate);

  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [skillInput, setSkillInput] = useState("");
  const appliedIdsRef = useRef<Set<string>>(new Set());

  const refreshApplied = useCallback(() => {
    try {
      const raw = window.localStorage.getItem("hireflow_applied_jobs");
      const parsed = raw ? JSON.parse(raw) : [];
      appliedIdsRef.current = new Set(
        Array.isArray(parsed)
          ? parsed.map((p: { jobId: string }) => p.jobId)
          : [],
      );
    } catch {
      appliedIdsRef.current = new Set();
    }
  }, []);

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

  const fetchJobs = useCallback(
    async (f: Filters) => {
      setLoading(true);
      try {
        const res = await api.get<{ jobs: Job[] }>(
          `/api/jobs${buildQuery(f)}`,
        );
        setJobs(res.jobs ?? []);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to load jobs",
        );
        setJobs([]);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Initial load + debounce on search/location/skills
  useEffect(() => {
    const t = setTimeout(() => {
      fetchJobs(filters);
    }, 300);
    return () => clearTimeout(t);
  }, [
    filters.search,
    filters.location,
    filters.skills.join(","),
    filters.remote,
    filters.type,
    filters.minSalary,
    filters.maxSalary,
  ]);

  function addSkill(): void {
    const v = skillInput.trim().replace(/,$/, "");
    if (!v) return;
    if (filters.skills.some((s) => s.toLowerCase() === v.toLowerCase())) {
      setSkillInput("");
      return;
    }
    setFilters((f) => ({ ...f, skills: [...f.skills, v] }));
    setSkillInput("");
  }

  function removeSkill(s: string): void {
    setFilters((f) => ({
      ...f,
      skills: f.skills.filter((x) => x !== s),
    }));
  }

  function handleSkillKey(e: React.KeyboardEvent<HTMLInputElement>): void {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill();
    } else if (e.key === "Backspace" && !skillInput && filters.skills.length) {
      removeSkill(filters.skills[filters.skills.length - 1]);
    }
  }

  function clearFilters(): void {
    setFilters(DEFAULT_FILTERS);
    setSkillInput("");
    toast.success("Filters cleared");
  }

  const candidateSkills = candidate?.skills ?? [];
  function isMatchingSkill(skill: string): boolean {
    return candidateSkills.some(
      (cs) => cs.toLowerCase() === skill.toLowerCase(),
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Find Jobs</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search open roles and let AI score your application instantly.
        </p>
      </div>

      {/* Filter bar */}
      <Card className="mt-6">
        <CardContent className="p-4 sm:p-5">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="lg:col-span-3">
              <Label htmlFor="search" className="text-xs font-medium">
                Search
              </Label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Job title, keyword, or description"
                  value={filters.search}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, search: e.target.value }))
                  }
                  className="pl-9"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="location" className="text-xs font-medium">
                Location
              </Label>
              <div className="relative mt-1">
                <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="location"
                  placeholder="City or region"
                  value={filters.location}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, location: e.target.value }))
                  }
                  className="pl-9"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-medium">Employment type</Label>
              <Select
                value={filters.type}
                onValueChange={(v) =>
                  setFilters((f) => ({ ...f, type: v === "any" ? "" : v }))
                }
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Any type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any type</SelectItem>
                  {JOB_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-medium">Salary range (USD)</Label>
              <div className="mt-1 flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  placeholder="Min"
                  value={filters.minSalary}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, minSalary: e.target.value }))
                  }
                />
                <span className="text-muted-foreground">–</span>
                <Input
                  type="number"
                  min={0}
                  placeholder="Max"
                  value={filters.maxSalary}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, maxSalary: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="flex items-center gap-3 self-end pb-1">
              <Switch
                id="remote"
                checked={filters.remote}
                onCheckedChange={(v) =>
                  setFilters((f) => ({ ...f, remote: v }))
                }
              />
              <Label
                htmlFor="remote"
                className="cursor-pointer text-sm font-medium"
              >
                Remote only
              </Label>
            </div>

            <div className="lg:col-span-2">
              <Label className="text-xs font-medium">Skills</Label>
              <div className="mt-1 flex flex-wrap items-center gap-2 rounded-md border border-input bg-transparent px-2 py-1.5 shadow-xs focus-within:ring-2 focus-within:ring-ring/50">
                {filters.skills.map((s) => (
                  <Badge
                    key={s}
                    className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                  >
                    {s}
                    <button
                      type="button"
                      onClick={() => removeSkill(s)}
                      className="ml-1 rounded-sm hover:bg-emerald-200/60 dark:hover:bg-emerald-900"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                <input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleSkillKey}
                  onBlur={addSkill}
                  placeholder={
                    filters.skills.length
                      ? "Add skill..."
                      : "Type a skill and press Enter"
                  }
                  className="min-w-[120px] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted-foreground"
                />
              </div>
            </div>

            <div className="flex items-end gap-2">
              <Button
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                onClick={() => fetchJobs(filters)}
              >
                <Filter className="h-4 w-4" />
                Search
              </Button>
              <Button
                variant="outline"
                onClick={clearFilters}
                title="Clear filters"
              >
                <RotateCcw className="h-4 w-4" />
                Clear
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results header */}
      <div className="mt-6 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {loading ? (
            "Searching..."
          ) : (
            <>
              <span className="font-semibold text-foreground">
                {jobs.length}
              </span>{" "}
              {jobs.length === 1 ? "job" : "jobs"} found
            </>
          )}
        </p>
      </div>

      {/* Results grid */}
      {loading ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-xl" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={Briefcase}
            title="No jobs match your filters"
            description="Try broadening your search, removing skills, or adjusting the salary range."
            action={
              <Button
                variant="outline"
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                onClick={clearFilters}
              >
                <RotateCcw className="h-4 w-4" /> Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {jobs.map((job) => {
            const applied = appliedIdsRef.current.has(job.id);
            return (
              <JobCard
                key={job.id}
                job={job}
                applied={applied}
                isMatchingSkill={isMatchingSkill}
                onView={() =>
                  setView("candidate-job-detail", { jobId: job.id })
                }
              />
            );
          })}
        </div>
      )}

      {/* Loading state sentinel for refetch */}
      {loading && jobs.length > 0 && (
        <div className="mt-4">
          <LoadingState label="Updating results..." />
        </div>
      )}

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/30">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">
          When you apply, our AI instantly scores your resume against the job
          description. You'll see your match score right away.
        </p>
      </div>
    </div>
  );
}

function JobCard({
  job,
  applied,
  isMatchingSkill,
  onView,
}: {
  job: Job;
  applied: boolean;
  isMatchingSkill: (s: string) => boolean;
  onView: () => void;
}) {
  const company = job.company;
  return (
    <Card
      className="group cursor-pointer transition-all hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
      onClick={onView}
    >
      <CardContent className="flex h-full flex-col p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-sm font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {company ? initials(company.name) : "?"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-1 font-semibold leading-tight">
                {job.title}
              </h3>
              {applied && (
                <Badge className="shrink-0 border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" /> Applied
                </Badge>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1 truncate text-sm text-muted-foreground">
              <Building2 className="h-3.5 w-3.5" />
              {company?.name ?? "Company"}
              {company?.industry && (
                <>
                  <span>·</span>
                  <span className="truncate">{company.industry}</span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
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
          <Badge variant="outline">{job.type}</Badge>
          <span className="font-medium text-foreground">
            {formatSalary(job.salaryMin, job.salaryMax)}
          </span>
        </div>

        {job.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {job.skills.slice(0, 5).map((s) => {
              const match = isMatchingSkill(s);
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
            {job.skills.length > 5 && (
              <Badge variant="outline" className="text-muted-foreground">
                +{job.skills.length - 5}
              </Badge>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="text-xs text-muted-foreground">
            Posted {formatRelative(job.createdAt)}
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="text-emerald-700 hover:bg-emerald-50 group-hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-950"
            onClick={(e) => {
              e.stopPropagation();
              onView();
            }}
          >
            View details
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
