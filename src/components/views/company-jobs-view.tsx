"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Briefcase,
  Eye,
  Pencil,
  Plus,
  Trash2,
  MapPin,
  DollarSign,
  Calendar,
  Users,
  MoreVertical,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { api, type Job } from "@/lib/api-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState, LoadingState } from "@/components/shared/empty-state";
import { formatSalary, formatDate } from "@/lib/format";
import { toast } from "sonner";

type JobWithCount = Job & { applicantCount: number };

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship"];

export function CompanyJobsView() {
  const setView = useAppStore((s) => s.setView);
  const company = useAppStore((s) => s.company);

  const [jobs, setJobs] = useState<JobWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<JobWithCount | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deletingJob, setDeletingJob] = useState<JobWithCount | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ jobs: JobWithCount[] }>("/api/jobs/company");
      setJobs(res.jobs);
    } catch (err) {
      toast.error("Failed to load jobs");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  async function toggleActive(job: JobWithCount) {
    // optimistic
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, isActive: !j.isActive } : j)),
    );
    try {
      await api.put<{ job: Job }>(`/api/jobs/${job.id}`, {
        isActive: !job.isActive,
      });
      toast.success(`Job ${!job.isActive ? "activated" : "paused"}`);
    } catch (err) {
      // revert
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, isActive: job.isActive } : j)),
      );
      toast.error("Failed to update job status");
      console.error(err);
    }
  }

  async function deleteJob() {
    if (!deletingJob) return;
    setSaving(true);
    try {
      await api.del(`/api/jobs/${deletingJob.id}`);
      setJobs((prev) => prev.filter((j) => j.id !== deletingJob.id));
      toast.success("Job deleted");
      setDeletingJob(null);
    } catch (err) {
      toast.error("Failed to delete job");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Your Job Listings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your open positions and view applicants.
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

      {company && !company.isPro && (
        <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/20">
          <CardContent className="flex items-center justify-between p-4 text-sm">
            <span className="text-muted-foreground">
              Free plan: <span className="font-semibold text-foreground">{jobs.length} of 3</span> jobs used
            </span>
            <Button
              size="sm"
              variant="link"
              className="text-blue-600"
              onClick={() => setView("company-settings")}
            >
              Upgrade for unlimited
            </Button>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Loading jobs..." />
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No jobs posted yet"
          description="Post your first job to start receiving applications from candidates."
          action={
            <Button
              onClick={() => setView("company-post-job")}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Post your first job
            </Button>
          }
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>All Jobs</CardTitle>
            <CardDescription>{jobs.length} job{jobs.length === 1 ? "" : "s"} total</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Title</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Salary</TableHead>
                  <TableHead>Applicants</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Posted</TableHead>
                  <TableHead className="pr-6 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {jobs.map((job) => (
                  <TableRow key={job.id}>
                    <TableCell className="pl-6">
                      <div className="font-medium">{job.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {job.type || "—"}
                        {job.skills.length > 0 && ` · ${job.skills.slice(0, 3).join(", ")}${job.skills.length > 3 ? "..." : ""}`}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5" />
                        {job.isRemote ? "Remote" : job.location || "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {job.salaryMin || job.salaryMax ? (
                        <span className="inline-flex items-center gap-1">
                          <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatSalary(job.salaryMin, job.salaryMax)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                      >
                        <Users className="h-3 w-3" />
                        {job.applicantCount}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <button
                        onClick={() => toggleActive(job)}
                        className="inline-flex items-center gap-2"
                        title="Toggle active"
                      >
                        <Switch checked={job.isActive} />
                        <span className="text-xs text-muted-foreground">
                          {job.isActive ? "Active" : "Paused"}
                        </span>
                      </button>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(job.createdAt)}
                      </div>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setView("company-applicants", { jobId: job.id })
                          }
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Applicants</span>
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button size="icon" variant="ghost">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setEditing(job);
                                setEditOpen(true);
                              }}
                            >
                              <Pencil className="h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => toggleActive(job)}
                            >
                              {job.isActive ? "Pause" : "Activate"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-rose-600 focus:text-rose-700"
                              onClick={() => setDeletingJob(job)}
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Job</DialogTitle>
            <DialogDescription>Update the job details below.</DialogDescription>
          </DialogHeader>
          {editing && (
            <JobForm
              key={editing.id}
              job={editing}
              onCancel={() => setEditOpen(false)}
              onSuccess={() => {
                setEditOpen(false);
                fetchJobs();
              }}
              saving={saving}
              setSaving={setSaving}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog
        open={!!deletingJob}
        onOpenChange={(open) => !open && setDeletingJob(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this job?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deletingJob?.title}</strong> and all{" "}
              {deletingJob?.applicantCount ?? 0} associated applications. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={deleteJob}
              disabled={saving}
              className="bg-rose-600 hover:bg-rose-700"
            >
              {saving ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ===== JobForm (used in edit dialog) =====
function JobForm({
  job,
  onCancel,
  onSuccess,
  saving,
  setSaving,
}: {
  job: JobWithCount;
  onCancel: () => void;
  onSuccess: () => void;
  saving: boolean;
  setSaving: (b: boolean) => void;
}) {
  const [title, setTitle] = useState(job.title);
  const [description, setDescription] = useState(job.description);
  const [location, setLocation] = useState(job.location ?? "");
  const [isRemote, setIsRemote] = useState(job.isRemote);
  const [salaryMin, setSalaryMin] = useState<string>(
    job.salaryMin != null ? String(job.salaryMin) : "",
  );
  const [salaryMax, setSalaryMax] = useState<string>(
    job.salaryMax != null ? String(job.salaryMax) : "",
  );
  const [skills, setSkills] = useState<string[]>(job.skills);
  const [skillInput, setSkillInput] = useState("");
  const [type, setType] = useState(job.type || "Full-time");
  const [deadline, setDeadline] = useState(
    job.deadline ? job.deadline.split("T")[0] : "",
  );

  function addSkill() {
    const v = skillInput.trim();
    if (!v) return;
    if (skills.includes(v)) {
      setSkillInput("");
      return;
    }
    setSkills((prev) => [...prev, v]);
    setSkillInput("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast.error("Title and description are required");
      return;
    }
    setSaving(true);
    try {
      await api.put<{ job: Job }>(`/api/jobs/${job.id}`, {
        title: title.trim(),
        description: description.trim(),
        location: location.trim() || null,
        isRemote,
        salaryMin: salaryMin ? Number(salaryMin) : null,
        salaryMax: salaryMax ? Number(salaryMax) : null,
        skills,
        type,
        deadline: deadline ? new Date(deadline).toISOString() : null,
      });
      toast.success("Job updated");
      onSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update job");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={5}
          required
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="San Francisco, CA"
          />
        </div>
        <div className="space-y-2">
          <Label>Employment type</Label>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {JOB_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Switch checked={isRemote} onCheckedChange={setIsRemote} id="remote" />
        <Label htmlFor="remote" className="cursor-pointer">
          Remote position
        </Label>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="salaryMin">Salary min ($)</Label>
          <Input
            id="salaryMin"
            type="number"
            min={0}
            value={salaryMin}
            onChange={(e) => setSalaryMin(e.target.value)}
            placeholder="60000"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="salaryMax">Salary max ($)</Label>
          <Input
            id="salaryMax"
            type="number"
            min={0}
            value={salaryMax}
            onChange={(e) => setSalaryMax(e.target.value)}
            placeholder="120000"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="skills">Required skills</Label>
        <div className="flex gap-2">
          <Input
            id="skills"
            value={skillInput}
            onChange={(e) => setSkillInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkill();
              }
            }}
            placeholder="Type a skill and press Enter"
          />
          <Button type="button" variant="outline" onClick={addSkill}>
            Add
          </Button>
        </div>
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {skills.map((s) => (
              <Badge
                key={s}
                variant="secondary"
                className="gap-1 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
              >
                {s}
                <button
                  type="button"
                  onClick={() => setSkills((prev) => prev.filter((x) => x !== s))}
                  className="ml-0.5 text-blue-500 hover:text-blue-700"
                  aria-label={`Remove ${s}`}
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="deadline">Application deadline</Label>
        <Input
          id="deadline"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
      </div>
      <Separator />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700">
          {saving ? "Saving..." : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
