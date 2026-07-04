"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  ArrowLeft,
  Eye,
  MapPin,
  Users,
  LayoutGrid,
  List,
  GripVertical,
} from "lucide-react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDraggable,
  useDroppable,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useAppStore } from "@/stores/app-store";
import {
  api,
  type Application,
  type Job,
  type ApplicationStage,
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScoreRing } from "@/components/shared/score-ring";
import {
  StageBadge,
  PIPELINE_STAGES,
  stageLabel,
} from "@/components/shared/stage-badge";
import { EmptyState, LoadingState } from "@/components/shared/empty-state";
import { formatRelative, formatDate, initials } from "@/lib/format";
import { toast } from "sonner";

const ALL_STAGES: ApplicationStage[] = [
  ...PIPELINE_STAGES,
  "rejected",
];

export function CompanyApplicantsView() {
  const setView = useAppStore((s) => s.setView);
  const params = useAppStore((s) => s.params);
  const jobId = params.jobId;

  const [job, setJob] = useState<Job | null>(null);
  const [applicants, setApplicants] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState<string>("all");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const handleDragCancel = useCallback(() => setActiveId(null), []);

  const fetchAll = useCallback(async () => {
    if (!jobId) return;
    setLoading(true);
    try {
      const [jobRes, appsRes] = await Promise.all([
        api.get<{ job: Job }>(`/api/jobs/${jobId}`),
        api.get<{ applicants: Application[] }>(`/api/jobs/${jobId}/applicants`),
      ]);
      setJob(jobRes.job);
      setApplicants(appsRes.applicants);
    } catch (err) {
      toast.error("Failed to load applicants");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const activeApplicant = useMemo(
    () => applicants.find((a) => a.id === activeId) ?? null,
    [applicants, activeId],
  );

  function handleDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }

  async function handleDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const { active, over } = e;
    if (!over) return;
    const appId = String(active.id);
    const newStage = String(over.id) as ApplicationStage;
    if (!ALL_STAGES.includes(newStage)) return;

    const current = applicants.find((a) => a.id === appId);
    if (!current || current.stage === newStage) return;

    const prevStage = current.stage;
    // optimistic
    setApplicants((prev) =>
      prev.map((a) => (a.id === appId ? { ...a, stage: newStage } : a)),
    );
    try {
      await api.put<{ application: Application }>(
        `/api/applicants/${appId}/stage`,
        { stage: newStage },
      );
      toast.success(`Moved to ${stageLabel(newStage)}`);
    } catch (err) {
      // revert
      setApplicants((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, stage: prevStage } : a)),
      );
      toast.error("Failed to move applicant");
      console.error(err);
    }
  }

  if (!jobId) {
    return (
      <EmptyState
        icon={Users}
        title="No job selected"
        description="Select a job to view its applicants."
        action={
          <Button onClick={() => setView("company-jobs")}>Browse jobs</Button>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="mb-3 -ml-2"
          onClick={() => setView("company-jobs")}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to jobs
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {job?.title ?? "Applicants"}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              {job && (
                <>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {job.isRemote ? "Remote" : job.location || "—"}
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {applicants.length} applicant{applicants.length === 1 ? "" : "s"}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading applicants..." />
      ) : applicants.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No applicants yet"
          description="Once candidates apply to this job, they'll appear here for review."
        />
      ) : (
        <Tabs defaultValue="pipeline" className="w-full">
          <TabsList>
            <TabsTrigger value="pipeline">
              <LayoutGrid className="h-4 w-4" />
              Pipeline (Kanban)
            </TabsTrigger>
            <TabsTrigger value="ranked">
              <List className="h-4 w-4" />
              Ranked list
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pipeline" className="mt-4">
            <KanbanBoard
              applicants={applicants}
              sensors={sensors}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
              activeApplicant={activeApplicant}
              onView={(id) =>
                setView("company-candidate-report", { applicantId: id })
              }
            />
          </TabsContent>

          <TabsContent value="ranked" className="mt-4">
            <RankedListView
              applicants={applicants}
              stageFilter={stageFilter}
              setStageFilter={setStageFilter}
              onView={(id) =>
                setView("company-candidate-report", { applicantId: id })
              }
            />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

// ===== Kanban =====

function KanbanBoard({
  applicants,
  sensors,
  onDragStart,
  onDragEnd,
  onDragCancel,
  activeApplicant,
  onView,
}: {
  applicants: Application[];
  sensors: ReturnType<typeof useSensors>;
  onDragStart: (e: DragStartEvent) => void;
  onDragEnd: (e: DragEndEvent) => void;
  onDragCancel: () => void;
  activeApplicant: Application | null;
  onView: (id: string) => void;
}) {
  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
    >
      <div className="flex gap-4 overflow-x-auto pb-2">
        {ALL_STAGES.map((stage) => {
          const items = applicants.filter((a) => a.stage === stage);
          return (
            <KanbanColumn
              key={stage}
              stage={stage}
              items={items}
              onView={onView}
            />
          );
        })}
      </div>
      <DragOverlay>
        {activeApplicant ? (
          <KanbanCard applicant={activeApplicant} dragging />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function KanbanColumn({
  stage,
  items,
  onView,
}: {
  stage: ApplicationStage;
  items: Application[];
  onView: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div className="flex w-72 shrink-0 flex-col">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <StageBadge stage={stage} />
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {items.length}
          </span>
        </div>
      </div>
      <div
        ref={setNodeRef}
        className={`flex min-h-[200px] flex-1 flex-col gap-2 rounded-xl border bg-muted/30 p-2 transition-colors ${
          isOver ? "border-blue-400 bg-blue-50/50 dark:bg-blue-950/30" : ""
        }`}
      >
        <div className="max-h-[70vh] space-y-2 overflow-y-auto scrollbar-thin">
          {items.length === 0 ? (
            <div className="flex h-24 items-center justify-center text-xs text-muted-foreground">
              Drop here
            </div>
          ) : (
            items.map((app) => (
              <KanbanCard
                key={app.id}
                applicant={app}
                onView={onView}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function KanbanCard({
  applicant,
  dragging = false,
  onView,
}: {
  applicant: Application;
  dragging?: boolean;
  onView?: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: applicant.id,
      data: { stage: applicant.stage },
    });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
  };

  const skills = applicant.candidate?.skills ?? [];
  const topSkills = skills.slice(0, 3);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative cursor-default rounded-lg border bg-card p-3 shadow-sm transition-shadow hover:shadow-md ${
        dragging ? "ring-2 ring-blue-500" : ""
      }`}
    >
      <div className="flex items-start gap-2">
        <button
          className="mt-0.5 cursor-grab touch-none text-muted-foreground/50 hover:text-muted-foreground active:cursor-grabbing"
          {...attributes}
          {...listeners}
          aria-label="Drag handle"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <Avatar className="h-8 w-8">
          <AvatarFallback className="bg-blue-100 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
            {initials(applicant.candidate?.name ?? "?")}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {applicant.candidate?.name ?? "Unknown"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {formatRelative(applicant.appliedAt)}
          </p>
        </div>
        <ScoreRing score={applicant.aiScore} size={36} strokeWidth={3} />
      </div>
      {topSkills.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1 pl-6">
          {topSkills.map((s) => (
            <Badge
              key={s}
              variant="outline"
              className="bg-blue-50/50 px-1.5 py-0 text-[10px] font-normal text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
            >
              {s}
            </Badge>
          ))}
        </div>
      )}
      {onView && (
        <button
          onClick={() => onView(applicant.id)}
          className="mt-2 ml-6 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
        >
          <Eye className="h-3 w-3" />
          View report
        </button>
      )}
    </div>
  );
}

// ===== Ranked List View =====

function RankedListView({
  applicants,
  stageFilter,
  setStageFilter,
  onView,
}: {
  applicants: Application[];
  stageFilter: string;
  setStageFilter: (s: string) => void;
  onView: (id: string) => void;
}) {
  const sorted = useMemo(() => {
    const filtered =
      stageFilter === "all"
        ? applicants
        : applicants.filter((a) => a.stage === stageFilter);
    return [...filtered].sort((a, b) => {
      const sa = a.aiScore ?? -1;
      const sb = b.aiScore ?? -1;
      if (sb !== sa) return sb - sa;
      return (
        new Date(a.appliedAt).getTime() - new Date(b.appliedAt).getTime()
      );
    });
  }, [applicants, stageFilter]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <div>
            <CardTitle>Ranked candidates</CardTitle>
            <CardDescription>
              Sorted by AI match score (highest first)
            </CardDescription>
          </div>
          <Select value={stageFilter} onValueChange={setStageFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Filter by stage" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              {ALL_STAGES.map((s) => (
                <SelectItem key={s} value={s}>
                  {stageLabel(s)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 pl-6 text-center">#</TableHead>
              <TableHead>Candidate</TableHead>
              <TableHead className="text-center">AI Score</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Top strengths</TableHead>
              <TableHead>Applied</TableHead>
              <TableHead className="pr-6 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sorted.map((app, idx) => (
              <TableRow key={app.id}>
                <TableCell className="pl-6 text-center font-mono text-sm text-muted-foreground">
                  {idx + 1}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-blue-100 text-xs text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                        {initials(app.candidate?.name ?? "?")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {app.candidate?.name ?? "Unknown"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {app.candidate?.email}
                      </p>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  <ScoreRing score={app.aiScore} size={36} strokeWidth={3} />
                </TableCell>
                <TableCell>
                  <StageBadge stage={app.stage} />
                </TableCell>
                <TableCell>
                  <div className="flex max-w-[200px] flex-wrap gap-1">
                    {(app.aiStrengths ?? []).slice(0, 2).map((s, i) => (
                      <Badge
                        key={i}
                        variant="outline"
                        className="bg-emerald-50/50 text-[10px] font-normal text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                      >
                        {s.length > 28 ? s.slice(0, 28) + "…" : s}
                      </Badge>
                    ))}
                    {(app.aiStrengths ?? []).length === 0 && (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDate(app.appliedAt)}
                </TableCell>
                <TableCell className="pr-6 text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onView(app.id)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View report
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
