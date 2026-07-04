"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Plus, X, Sparkles } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingState } from "@/components/shared/empty-state";
import { toast } from "sonner";

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship"];

export function CompanyPostJobView() {
  const setView = useAppStore((s) => s.setView);
  const params = useAppStore((s) => s.params);
  const company = useAppStore((s) => s.company);
  const editingId = params.jobId;

  const [loading, setLoading] = useState(!!editingId);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [isRemote, setIsRemote] = useState(false);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");
  const [type, setType] = useState("Full-time");
  const [deadline, setDeadline] = useState("");

  useEffect(() => {
    if (!editingId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await api.get<{ job: Job }>(`/api/jobs/${editingId}`);
        if (cancelled) return;
        const j = res.job;
        setTitle(j.title);
        setDescription(j.description);
        setLocation(j.location ?? "");
        setIsRemote(j.isRemote);
        setSalaryMin(j.salaryMin != null ? String(j.salaryMin) : "");
        setSalaryMax(j.salaryMax != null ? String(j.salaryMax) : "");
        setSkills(j.skills ?? []);
        setType(j.type || "Full-time");
        setDeadline(j.deadline ? j.deadline.split("T")[0] : "");
      } catch (err) {
        toast.error("Failed to load job");
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [editingId]);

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
    const body = {
      title: title.trim(),
      description: description.trim(),
      location: location.trim() || null,
      isRemote,
      salaryMin: salaryMin ? Number(salaryMin) : null,
      salaryMax: salaryMax ? Number(salaryMax) : null,
      skills,
      type,
      deadline: deadline ? new Date(deadline).toISOString() : null,
    };
    try {
      if (editingId) {
        await api.put<{ job: Job }>(`/api/jobs/${editingId}`, body);
        toast.success("Job updated");
      } else {
        await api.post<{ job: Job }>("/api/jobs", body);
        toast.success("Job published!");
      }
      setView("company-jobs");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to save job";
      if (msg.toLowerCase().includes("limit") || msg.toLowerCase().includes("upgrade") || msg.toLowerCase().includes("pro")) {
        toast.error(msg, {
          duration: 6000,
          action: {
            label: "Upgrade to Pro",
            onClick: () => setView("company-settings"),
          },
        });
      } else {
        toast.error(msg);
      }
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <LoadingState label="Loading job..." />;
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
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {editingId ? "Edit Job" : "Post a Job"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {editingId
            ? "Update the details of your job listing."
            : "Fill in the details below to publish a new role."}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle>Job details</CardTitle>
            <CardDescription>Provide a clear, compelling description of the role.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="title">
                Job title <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">
                Description <span className="text-rose-500">*</span>
              </Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={8}
                placeholder="Describe the responsibilities, requirements, and what makes this role exciting..."
                required
              />
              <p className="text-xs text-muted-foreground">
                Tip: Mention required skills, experience level, and team structure.
              </p>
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

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Switch checked={isRemote} onCheckedChange={setIsRemote} id="remote" />
              <Label htmlFor="remote" className="cursor-pointer">
                <span className="font-medium">Remote position</span>
                <span className="block text-xs text-muted-foreground">
                  Candidates can work from anywhere
                </span>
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
                  placeholder="Type a skill and press Enter (e.g. React)"
                />
                <Button type="button" variant="outline" onClick={addSkill}>
                  <Plus className="h-4 w-4" />
                  Add
                </Button>
              </div>
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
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
                        <X className="h-3 w-3" />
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
          </CardContent>
        </Card>

        {company && !company.isPro && !editingId && (
          <Card className="mt-4 border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/20">
            <CardContent className="flex items-center gap-3 p-4 text-sm">
              <Sparkles className="h-4 w-4 text-blue-600" />
              <span className="text-muted-foreground">
                Free plan allows up to <strong className="text-foreground">3 jobs</strong>. Need more?{" "}
                <button
                  type="button"
                  className="font-medium text-blue-600 hover:underline"
                  onClick={() => setView("company-settings")}
                >
                  Upgrade to Pro
                </button>
              </span>
            </CardContent>
          </Card>
        )}

        <Separator className="my-6" />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => setView("company-jobs")}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Save changes"
                : "Publish job"}
          </Button>
        </div>
      </form>
    </div>
  );
}
