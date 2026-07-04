"use client";

import { useEffect, useState, useCallback } from "react";
import {
  CalendarClock,
  Video,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  Mail,
  CalendarCheck,
  CalendarX,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import {
  api,
  type InterviewSlot,
} from "@/lib/api-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { EmptyState, LoadingState } from "@/components/shared/empty-state";
import { formatDateTime, initials } from "@/lib/format";
import { toast } from "sonner";

const STATUS_CONFIG: Record<
  string,
  { label: string; className: string; icon: typeof Clock }
> = {
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300",
    icon: Clock,
  },
  scheduled: {
    label: "Scheduled",
    className: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300",
    icon: CalendarCheck,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950 dark:text-rose-300",
    icon: CalendarX,
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300",
    icon: CheckCircle2,
  },
};

export function CompanyInterviewsView() {
  const [slots, setSlots] = useState<InterviewSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [cancelSlot, setCancelSlot] = useState<InterviewSlot | null>(null);

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ slots: InterviewSlot[] }>("/api/interview-slots");
      setSlots(res.slots);
    } catch (err) {
      toast.error("Failed to load interviews");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSlots();
  }, [fetchSlots]);

  async function updateSlot(id: string, status: string, label: string) {
    setUpdatingId(id);
    const prev = slots.find((s) => s.id === id);
    // optimistic
    setSlots((cur) =>
      cur.map((s) => (s.id === id ? { ...s, status } : s)),
    );
    try {
      await api.put<{ slot: InterviewSlot }>(`/api/interview-slots/${id}`, {
        status,
      });
      toast.success(`Interview marked as ${label.toLowerCase()}`);
    } catch (err) {
      // revert
      if (prev) {
        setSlots((cur) =>
          cur.map((s) => (s.id === id ? { ...s, status: prev.status } : s)),
        );
      }
      toast.error("Failed to update interview");
      console.error(err);
    } finally {
      setUpdatingId(null);
    }
  }

  async function confirmCancel() {
    if (!cancelSlot) return;
    await updateSlot(cancelSlot.id, "cancelled", "Cancelled");
    setCancelSlot(null);
  }

  const counts = {
    all: slots.length,
    pending: slots.filter((s) => s.status === "pending").length,
    scheduled: slots.filter((s) => s.status === "scheduled").length,
    completed: slots.filter((s) => s.status === "completed").length,
    cancelled: slots.filter((s) => s.status === "cancelled").length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Interviews</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage interview schedules with candidates.
        </p>
      </div>

      {loading ? (
        <LoadingState label="Loading interviews..." />
      ) : slots.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews scheduled"
          description="Schedule interviews from a candidate's report to see them here."
        />
      ) : (
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
            <TabsTrigger value="pending">Pending ({counts.pending})</TabsTrigger>
            <TabsTrigger value="scheduled">Scheduled ({counts.scheduled})</TabsTrigger>
            <TabsTrigger value="completed">Completed ({counts.completed})</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled ({counts.cancelled})</TabsTrigger>
          </TabsList>

          {(["all", "pending", "scheduled", "completed", "cancelled"]).map((tab) => (
            <TabsContent key={tab} value={tab} className="mt-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {slots
                  .filter((s) => tab === "all" || s.status === tab)
                  .map((slot) => (
                    <InterviewCard
                      key={slot.id}
                      slot={slot}
                      updating={updatingId === slot.id}
                      onComplete={() => updateSlot(slot.id, "completed", "Completed")}
                      onCancel={() => setCancelSlot(slot)}
                    />
                  ))}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )}

      <AlertDialog
        open={!!cancelSlot}
        onOpenChange={(o) => !o && setCancelSlot(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this interview?</AlertDialogTitle>
            <AlertDialogDescription>
              The candidate will be notified that the interview with{" "}
              <strong>{cancelSlot?.candidate?.name}</strong> has been cancelled.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmCancel}
              className="bg-rose-600 hover:bg-rose-700"
            >
              Cancel interview
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InterviewCard({
  slot,
  updating,
  onComplete,
  onCancel,
}: {
  slot: InterviewSlot;
  updating: boolean;
  onComplete: () => void;
  onCancel: () => void;
}) {
  const config = STATUS_CONFIG[slot.status] ?? STATUS_CONFIG.pending;
  const StatusIcon = config.icon;
  const candidate = slot.candidate;
  const job = slot.job;
  const isPending = slot.status === "pending";
  const isScheduled = slot.status === "scheduled";
  const isCompleted = slot.status === "completed";
  const isCancelled = slot.status === "cancelled";

  return (
    <Card className={isCancelled ? "opacity-60" : ""}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-blue-100 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                {initials(candidate?.name ?? "?")}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-semibold">
                {candidate?.name ?? "Unknown candidate"}
              </p>
              <p className="text-xs text-muted-foreground">
                {candidate?.email}
              </p>
            </div>
          </div>
          <Badge variant="outline" className={config.className}>
            <StatusIcon className="h-3 w-3" />
            {config.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-lg bg-muted/40 p-2.5 text-sm">
          <p className="font-medium">{job?.title ?? "Untitled role"}</p>
        </div>

        {slot.selectedTime ? (
          <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3 dark:border-blue-900 dark:bg-blue-950/20">
            <p className="text-xs font-medium uppercase text-blue-700 dark:text-blue-300">
              Selected time
            </p>
            <p className="mt-1 text-sm font-semibold">
              {formatDateTime(slot.selectedTime)}
            </p>
          </div>
        ) : (
          <div>
            <p className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
              Proposed times
            </p>
            <ul className="space-y-1">
              {slot.proposedTimes.map((t, i) => (
                <li
                  key={i}
                  className="rounded-md border bg-card px-2.5 py-1.5 text-xs"
                >
                  {formatDateTime(t)}
                </li>
              ))}
            </ul>
            {isPending && (
              <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                Awaiting candidate selection...
              </p>
            )}
          </div>
        )}

        {slot.meetingLink && (isScheduled || isPending) && (
          <a
            href={slot.meetingLink}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 text-xs text-blue-600 hover:underline"
          >
            <Video className="h-3.5 w-3.5" />
            {slot.meetingLink}
            <ExternalLink className="h-3 w-3" />
          </a>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          {isScheduled && (
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700"
              asChild
            >
              <a href={slot.meetingLink ?? "#"} target="_blank" rel="noreferrer">
                <Video className="h-3.5 w-3.5" />
                Join meeting
              </a>
            </Button>
          )}
          {!isCompleted && !isCancelled && (
            <Button
              size="sm"
              variant="outline"
              onClick={onComplete}
              disabled={updating}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark completed
            </Button>
          )}
          {!isCancelled && !isCompleted && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onCancel}
              disabled={updating}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel
            </Button>
          )}
          {candidate?.email && (
            <Button
              size="sm"
              variant="ghost"
              asChild
            >
              <a
                href={`mailto:${candidate.email}`}
                target="_blank"
                rel="noreferrer"
              >
                <Mail className="h-3.5 w-3.5" />
                Email
              </a>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
