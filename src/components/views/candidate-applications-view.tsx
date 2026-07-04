"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  Video,
  Building2,
  FileText,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

import { useAppStore } from "@/stores/app-store";
import { api, type InterviewSlot } from "@/lib/api-client";
import {
  formatRelative,
  formatDateTime,
  initials,
} from "@/lib/format";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

import { StageBadge } from "@/components/shared/stage-badge";
import { EmptyState, LoadingState } from "@/components/shared/empty-state";
import type { ApplicationStage } from "@/lib/api-client";

interface AppliedJobRecord {
  jobId: string;
  title: string;
  companyName: string;
  appliedAt: string;
  aiScore: number | null;
  stage: ApplicationStage;
}

const APPLIED_KEY = "hireflow_applied_jobs";

function getApplied(): AppliedJobRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(APPLIED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed as AppliedJobRecord[];
  } catch {
    return [];
  }
}

export function CandidateApplicationsView() {
  const setView = useAppStore((s) => s.setView);

  const [applied, setApplied] = useState<AppliedJobRecord[]>([]);
  const [slots, setSlots] = useState<InterviewSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(true);

  const refreshApplied = useCallback(() => {
    setApplied(getApplied());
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

  const fetchSlots = useCallback(async () => {
    setLoadingSlots(true);
    try {
      const res = await api.get<{ slots: InterviewSlot[] }>(
        "/api/interview-slots",
      );
      setSlots(res.slots ?? []);
    } catch {
      /* silent */
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  // Open invitations (not yet scheduled)
  const invitations = slots.filter((s) => s.status !== "scheduled");
  // Confirmed interviews
  const confirmed = slots.filter((s) => s.status === "scheduled");

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          My Applications
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track every application and confirm your interview slots.
        </p>
      </div>

      {/* Stat strip */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Applications</p>
              <p className="text-lg font-bold">{applied.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Pending invitations
              </p>
              <p className="text-lg font-bold">{invitations.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Scheduled interviews
              </p>
              <p className="text-lg font-bold">{confirmed.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Applications list */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">
              Applications ({applied.length})
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              className="text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950"
              onClick={() => setView("candidate-job-search")}
            >
              Find more <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            {applied.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="You haven't applied to any jobs yet"
                description="Browse open roles and submit your first application. AI will score it instantly."
                action={
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => setView("candidate-job-search")}
                  >
                    <Briefcase className="h-4 w-4" /> Browse jobs
                  </Button>
                }
              />
            ) : (
              <div className="max-h-[28rem] space-y-2 overflow-y-auto scrollbar-thin pr-1">
                {applied.map((a) => (
                  <button
                    key={a.jobId}
                    onClick={() =>
                      setView("candidate-job-detail", { jobId: a.jobId })
                    }
                    className="flex w-full items-center gap-3 rounded-lg border border-border bg-background p-3 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/30"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      {initials(a.companyName)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{a.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {a.companyName} · Applied{" "}
                        {formatRelative(a.appliedAt)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StageBadge stage={a.stage} />
                      {a.aiScore != null && (
                        <Badge
                          variant="outline"
                          className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                        >
                          Score {a.aiScore}
                        </Badge>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Interview invitations + scheduled */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Interviews</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingSlots ? (
              <LoadingState label="Loading interviews..." />
            ) : slots.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="No interview invitations yet"
                description="When a company invites you to interview, proposed times will appear here for you to confirm."
              />
            ) : (
              <div className="max-h-[36rem] space-y-3 overflow-y-auto scrollbar-thin pr-1">
                {invitations.map((slot) => (
                  <InvitationCard
                    key={slot.id}
                    slot={slot}
                    onScheduled={() => {
                      toast.success("Interview scheduled!", {
                        description:
                          "We've confirmed your time with the company.",
                      });
                      fetchSlots();
                    }}
                  />
                ))}
                {confirmed.map((slot) => (
                  <ConfirmedCard key={slot.id} slot={slot} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function InvitationCard({
  slot,
  onScheduled,
}: {
  slot: InterviewSlot;
  onScheduled: () => void;
}) {
  const [selected, setSelected] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  async function confirm(): Promise<void> {
    if (!selected) {
      toast.error("Please pick a time slot first.");
      return;
    }
    setSubmitting(true);
    try {
      await api.put(`/api/interview-slots/${slot.id}`, {
        selectedTime: selected,
        status: "scheduled",
      });
      onScheduled();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to confirm time",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const jobTitle = slot.job?.title ?? "Interview";
  const companyName = slot.job?.company?.name ?? "Company";

  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/20">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <Clock className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{jobTitle}</p>
          <p className="truncate text-xs text-muted-foreground">
            <Building2 className="mr-1 inline h-3 w-3" />
            {companyName}
          </p>
        </div>
        <Badge
          variant="outline"
          className="border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
        >
          Action needed
        </Badge>
      </div>

      <div className="mt-3">
        <p className="mb-2 text-xs font-medium text-muted-foreground">
          Choose a time:
        </p>
        <RadioGroup
          value={selected}
          onValueChange={setSelected}
          className="gap-2"
        >
          {slot.proposedTimes.map((t) => (
            <Label
              key={t}
              htmlFor={`slot-${slot.id}-${t}`}
              className="flex cursor-pointer items-center gap-3 rounded-md border border-border bg-background px-3 py-2 text-sm transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/30 has-[:checked]:border-emerald-400 has-[:checked]:bg-emerald-50 dark:has-[:checked]:border-emerald-700 dark:has-[:checked]:bg-emerald-950/50"
            >
              <RadioGroupItem
                id={`slot-${slot.id}-${t}`}
                value={t}
                className="border-emerald-400 text-emerald-600"
              />
              <span className="flex-1">{formatDateTime(t)}</span>
            </Label>
          ))}
        </RadioGroup>
      </div>

      <Button
        size="sm"
        className="mt-3 w-full bg-emerald-600 hover:bg-emerald-700"
        onClick={confirm}
        disabled={submitting || !selected}
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Confirming...
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4" /> Confirm time
          </>
        )}
      </Button>
    </div>
  );
}

function ConfirmedCard({ slot }: { slot: InterviewSlot }) {
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CalendarClock className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {slot.job?.title ?? "Interview"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            <Building2 className="mr-1 inline h-3 w-3" />
            {slot.job?.company?.name ?? "Company"}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {slot.selectedTime ? formatDateTime(slot.selectedTime) : "—"}
          </p>
        </div>
        <Badge className="border-emerald-200 bg-emerald-100 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" /> Scheduled
        </Badge>
      </div>
      {slot.meetingLink && (
        <a
          href={slot.meetingLink}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex items-center justify-center gap-2 rounded-md border border-emerald-300 bg-emerald-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-700 dark:border-emerald-800"
        >
          <Video className="h-3.5 w-3.5" />
          Join meeting
          <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}
