"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  UserCircle,
  Upload,
  FileText,
  CheckCircle2,
  Briefcase,
  GraduationCap,
  MapPin,
  Globe,
  Mail,
  Pencil,
  Loader2,
  Sparkles,
  X,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { useAppStore } from "@/stores/app-store";
import { api, type Candidate } from "@/lib/api-client";
import { initials } from "@/lib/format";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

import { EmptyState } from "@/components/shared/empty-state";
// ---- localStorage profile overrides ----

interface ProfileOverrides {
  name?: string;
  bio?: string;
  location?: string;
  portfolioUrl?: string;
  skills?: string[];
}

const OVERRIDES_KEY = "hireflow_profile_overrides";

function loadOverrides(): ProfileOverrides {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(OVERRIDES_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as ProfileOverrides;
  } catch {
    return {};
  }
}

function saveOverrides(o: ProfileOverrides): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(OVERRIDES_KEY, JSON.stringify(o));
  window.dispatchEvent(new Event("hireflow:overrides-change"));
}

// ---- ParsedResume shape (matches backend lib/ai parseResume) ----

interface ParsedExperience {
  company?: string;
  title?: string;
  years?: number;
}
interface ParsedEducation {
  degree?: string;
  institution?: string;
}
interface ParsedResume {
  name?: string;
  email?: string;
  phone?: string;
  skills?: string[];
  experience?: ParsedExperience[];
  education?: ParsedEducation[];
}

function parseResumeField(c: Candidate | null): ParsedResume | null {
  if (!c?.parsedResume) return null;
  const v = c.parsedResume as ParsedResume;
  if (typeof v !== "object" || v === null) return null;
  return v;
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

export function CandidateProfileView() {
  const candidate = useAppStore((s) => s.candidate);
  const refreshUser = useAppStore((s) => s.refreshUser);

  const [overrides, setOverrides] = useState<ProfileOverrides>({});
  const [uploading, setUploading] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const refreshOverrides = useCallback(() => {
    setOverrides(loadOverrides());
  }, []);

  useEffect(() => {
    refreshOverrides();
    const onChange = () => refreshOverrides();
    window.addEventListener("hireflow:overrides-change", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener("hireflow:overrides-change", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refreshOverrides]);

  // Merge candidate with overrides for display
  const merged: {
    name: string;
    bio: string;
    location: string;
    portfolioUrl: string;
    skills: string[];
  } = useMemo(() => {
    return {
      name: overrides.name ?? candidate?.name ?? "",
      bio: overrides.bio ?? candidate?.bio ?? "",
      location: overrides.location ?? candidate?.location ?? "",
      portfolioUrl: overrides.portfolioUrl ?? candidate?.portfolioUrl ?? "",
      skills:
        overrides.skills ??
        candidate?.skills ??
        [],
    };
  }, [candidate, overrides]);

  const completion = useMemo(
    () =>
      computeCompletion({
        bio: merged.bio,
        skills: merged.skills,
        experience: candidate?.experience,
        education: candidate?.education,
        resumeUrl: candidate?.resumeUrl,
      }),
    [merged, candidate],
  );

  const parsed = parseResumeField(candidate);

  async function handleFile(file: File): Promise<void> {
    if (!file) return;
    // Accept common text + pdf formats
    const okTypes = [
      "application/pdf",
      "text/plain",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];
    const extOk = /\.(pdf|txt|docx?|md)$/i.test(file.name);
    if (!okTypes.includes(file.type) && !extOk) {
      toast.error("Please upload a PDF, DOCX, or TXT file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File is too large (max 5MB).");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "resume");
      await api.upload<{ url: string; text: string; parsedResume: unknown }>(
        "/api/upload",
        fd,
      );
      await refreshUser();
      toast.success("Resume uploaded and parsed by AI!", {
        description: "Your skills and profile were auto-updated.",
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Resume upload failed",
      );
    } finally {
      setUploading(false);
    }
  }

  function onInputChange(
    e: React.ChangeEvent<HTMLInputElement>,
  ): void {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    // reset so the same file can be re-selected
    e.target.value = "";
  }

  function onDrop(e: React.DragEvent<HTMLLabelElement>): void {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Keep your profile up to date so AI can match you with the right
            roles.
          </p>
        </div>
        <Button
          variant="outline"
          className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
          onClick={() => setEditOpen(true)}
        >
          <Pencil className="h-4 w-4" /> Edit profile
        </Button>
      </div>

      {/* Profile completion */}
      <Card className="mt-6">
        <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <UserCircle className="h-5 w-5 text-emerald-600" />
              <h2 className="text-sm font-semibold">Profile completion</h2>
              <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
                {completion.percent}%
              </Badge>
            </div>
            <Progress
              value={completion.percent}
              className="mt-3 h-2 bg-emerald-100 dark:bg-emerald-950"
            />
            {completion.percent < 100 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Add{" "}
                <span className="font-medium text-foreground">
                  {completion.missing.join(", ")}
                </span>{" "}
                to reach 100%.
              </p>
            ) : (
              <p className="mt-2 text-xs font-medium text-emerald-600">
                Your profile is complete!
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Left column: profile info */}
        <div className="space-y-6 lg:col-span-2">
          {/* Identity card */}
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xl font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  {initials(merged.name || "C")}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold">{merged.name}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5" />
                      {candidate?.email}
                    </span>
                    {merged.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {merged.location}
                      </span>
                    )}
                    {merged.portfolioUrl && (
                      <a
                        href={
                          merged.portfolioUrl.startsWith("http")
                            ? merged.portfolioUrl
                            : `https://${merged.portfolioUrl}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 hover:underline dark:text-emerald-300"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span className="truncate">{merged.portfolioUrl}</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
              {merged.bio ? (
                <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                  {merged.bio}
                </p>
              ) : (
                <div className="mt-4 rounded-md border border-dashed border-border bg-muted/30 p-4 text-center text-xs text-muted-foreground">
                  No bio yet. Click <b>Edit profile</b> to add a short
                  introduction.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Skills */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Skills</CardTitle>
              <CardDescription>
                Used to match you with jobs and score your applications.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {merged.skills.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  title="No skills listed"
                  description="Add at least 3 skills to improve your match scores."
                  className="py-6"
                />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {merged.skills.map((s) => (
                    <Badge
                      key={s}
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                    >
                      {s}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Experience */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Briefcase className="h-4 w-4 text-emerald-600" />
                Experience
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!candidate?.experience || candidate.experience.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No work experience listed.
                </p>
              ) : (
                <ol className="relative space-y-4 border-l border-border pl-4">
                  {candidate.experience.map((exp, i) => (
                    <li key={i} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-emerald-500 bg-background" />
                      <p className="text-sm font-semibold">
                        {exp.title || "—"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {exp.company}
                        {exp.years ? ` · ${exp.years} yr${exp.years === 1 ? "" : "s"}` : ""}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          {/* Education */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap className="h-4 w-4 text-emerald-600" />
                Education
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!candidate?.education || candidate.education.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No education entries listed.
                </p>
              ) : (
                <ul className="space-y-2">
                  {candidate.education.map((ed, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 rounded-lg border border-border bg-background p-3"
                    >
                      <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="text-sm font-medium">
                          {ed.degree || "—"}
                        </p>
                        {ed.institution && (
                          <p className="text-xs text-muted-foreground">
                            {ed.institution}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right column: resume upload + parsed */}
        <div className="space-y-6">
          {/* Resume upload */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Resume</CardTitle>
              <CardDescription>
                Upload a PDF, DOCX, or TXT. AI will parse it automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {candidate?.resumeUrl ? (
                <>
                  <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
                    <FileText className="h-5 w-5 shrink-0 text-emerald-600" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        Current resume
                      </p>
                      <a
                        href={candidate.resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="truncate text-xs text-emerald-700 hover:underline dark:text-emerald-300"
                      >
                        View uploaded file
                      </a>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                  <label
                    htmlFor="resume-replace"
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-emerald-200 px-3 py-2 text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4" /> Replace resume
                      </>
                    )}
                  </label>
                  <input
                    id="resume-replace"
                    type="file"
                    className="sr-only"
                    accept=".pdf,.txt,.doc,.docx,.md,application/pdf,text/plain"
                    onChange={onInputChange}
                    disabled={uploading}
                  />
                </>
              ) : (
                <label
                  htmlFor="resume-upload"
                  className="block cursor-pointer"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={onDrop}
                >
                  <div
                    className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors ${
                      dragOver
                        ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/40"
                        : "border-border bg-muted/30 hover:border-emerald-300 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20"
                    }`}
                  >
                    {uploading ? (
                      <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
                    ) : (
                      <Upload className="h-8 w-8 text-emerald-600" />
                    )}
                    <p className="text-sm font-medium">
                      {uploading
                        ? "Uploading & parsing..."
                        : "Drop your resume here"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      or click to browse · PDF, DOCX, TXT · max 5MB
                    </p>
                  </div>
                  <input
                    id="resume-upload"
                    type="file"
                    className="sr-only"
                    accept=".pdf,.txt,.doc,.docx,.md,application/pdf,text/plain"
                    onChange={onInputChange}
                    disabled={uploading}
                  />
                </label>
              )}

              <div className="flex items-start gap-2 rounded-md bg-emerald-50/60 p-3 text-xs text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  When you upload a resume, AI parses your skills, experience,
                  and education — and updates your profile automatically.
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Parsed resume summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-emerald-600" />
                AI-parsed summary
              </CardTitle>
              <CardDescription>
                Extracted from your uploaded resume.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!parsed ? (
                <EmptyState
                  icon={FileText}
                  title="No parsed resume"
                  description="Upload your resume to let AI parse your skills and auto-fill your profile."
                  className="py-6"
                />
              ) : (
                <div className="space-y-3 text-sm">
                  {parsed.name && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Name
                      </p>
                      <p className="font-medium">{parsed.name}</p>
                    </div>
                  )}
                  {parsed.email && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Email
                      </p>
                      <p className="font-medium">{parsed.email}</p>
                    </div>
                  )}
                  {parsed.phone && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Phone
                      </p>
                      <p className="font-medium">{parsed.phone}</p>
                    </div>
                  )}
                  {parsed.skills && parsed.skills.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Detected skills
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {parsed.skills.map((s, i) => (
                          <Badge
                            key={i}
                            variant="outline"
                            className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                          >
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {parsed.experience && parsed.experience.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Experience
                      </p>
                      <ul className="space-y-1 text-xs">
                        {parsed.experience.map((e, i) => (
                          <li key={i}>
                            {e.title}
                            {e.company ? ` @ ${e.company}` : ""}
                            {e.years ? ` · ${e.years}y` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {parsed.education && parsed.education.length > 0 && (
                    <div>
                      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Education
                      </p>
                      <ul className="space-y-1 text-xs">
                        {parsed.education.map((e, i) => (
                          <li key={i}>
                            {e.degree}
                            {e.institution ? ` — ${e.institution}` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <EditProfileDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        defaults={{
          name: merged.name,
          bio: merged.bio,
          location: merged.location,
          portfolioUrl: merged.portfolioUrl,
          skills: merged.skills,
        }}
        onSave={(vals) => {
          const next: ProfileOverrides = {
            ...overrides,
            ...vals,
          };
          saveOverrides(next);
          setOverrides(next);
          setEditOpen(false);
          toast.success("Profile updated locally", {
            description:
              "Changes are saved in your browser. Syncing to the server is coming soon.",
          });
        }}
      />
    </div>
  );
}

// ---- Edit profile dialog ----

function EditProfileDialog({
  open,
  onOpenChange,
  defaults,
  onSave,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  defaults: {
    name: string;
    bio: string;
    location: string;
    portfolioUrl: string;
    skills: string[];
  };
  onSave: (vals: {
    name: string;
    bio: string;
    location: string;
    portfolioUrl: string;
    skills: string[];
  }) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>
            Changes are saved locally in your browser.
          </DialogDescription>
        </DialogHeader>
        {/* Mount form fresh each time the dialog opens so defaults are re-read */}
        {open ? (
          <EditForm
            key="edit-form-open"
            defaults={defaults}
            onCancel={() => onOpenChange(false)}
            onSave={(vals) => {
              onSave(vals);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function EditForm({
  defaults,
  onSave,
  onCancel,
}: {
  defaults: {
    name: string;
    bio: string;
    location: string;
    portfolioUrl: string;
    skills: string[];
  };
  onSave: (vals: {
    name: string;
    bio: string;
    location: string;
    portfolioUrl: string;
    skills: string[];
  }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(defaults.name);
  const [bio, setBio] = useState(defaults.bio);
  const [location, setLocation] = useState(defaults.location);
  const [portfolioUrl, setPortfolioUrl] = useState(defaults.portfolioUrl);
  const [skills, setSkills] = useState<string[]>(defaults.skills);
  const [skillInput, setSkillInput] = useState("");

  function addSkill(): void {
    const v = skillInput.trim().replace(/,$/, "");
    if (!v) return;
    if (skills.some((s) => s.toLowerCase() === v.toLowerCase())) {
      setSkillInput("");
      return;
    }
    setSkills((s) => [...s, v]);
    setSkillInput("");
  }

  function handleSkillKey(e: React.KeyboardEvent<HTMLInputElement>): void {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addSkill();
    } else if (
      e.key === "Backspace" &&
      !skillInput &&
      skills.length
    ) {
      setSkills((s) => s.slice(0, -1));
    }
  }

  return (
    <>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="edit-name" className="text-xs font-medium">
            Full name
          </Label>
          <Input
            id="edit-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="edit-bio" className="text-xs font-medium">
            Bio
          </Label>
          <Textarea
            id="edit-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="A short professional summary..."
            className="min-h-24 resize-y"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="edit-loc" className="text-xs font-medium">
              Location
            </Label>
            <Input
              id="edit-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City, Country"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-port" className="text-xs font-medium">
              Portfolio URL
            </Label>
            <Input
              id="edit-port"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label className="text-xs font-medium">Skills</Label>
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-input bg-transparent px-2 py-1.5 shadow-xs focus-within:ring-2 focus-within:ring-ring/50">
            {skills.map((s) => (
              <Badge
                key={s}
                className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
              >
                {s}
                <button
                  type="button"
                  onClick={() =>
                    setSkills((cur) => cur.filter((x) => x !== s))
                  }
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
                skills.length ? "Add skill..." : "Type a skill, press Enter"
              }
              className="min-w-[120px] flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          className="bg-emerald-600 hover:bg-emerald-700"
          onClick={() =>
            onSave({
              name: name.trim() || defaults.name,
              bio,
              location,
              portfolioUrl,
              skills,
            })
          }
        >
          <Plus className="h-4 w-4" /> Save changes
        </Button>
      </DialogFooter>

      <div className="pt-1">
        <Separator />
        <p className="pt-2 text-[11px] text-muted-foreground">
          <Trash2 className="mr-1 inline h-3 w-3" />
          Profile editing is a client-side preview in this demo. Server-side
          profile updates are coming soon.
        </p>
      </div>
    </>
  );
}
