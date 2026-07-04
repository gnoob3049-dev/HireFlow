"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ArrowLeft,
  Download,
  Mail,
  CalendarClock,
  Sparkles,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Briefcase,
  GraduationCap,
  ExternalLink,
  RefreshCw,
  Copy,
  Send,
  MapPin,
  Link as LinkIcon,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import {
  api,
  type Application,
  type Candidate,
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
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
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
import { ScoreRing } from "@/components/shared/score-ring";
import {
  StageBadge,
  PIPELINE_STAGES,
  stageLabel,
} from "@/components/shared/stage-badge";
import { LoadingState, EmptyState } from "@/components/shared/empty-state";
import { formatRelative, initials } from "@/lib/format";
import { toast } from "sonner";

type ReportData = {
  application: Application;
  candidate: Candidate;
  job: Job;
};

const ALL_STAGES: ApplicationStage[] = [...PIPELINE_STAGES, "rejected"];

const EMAIL_TEMPLATES: Record<string, (name: string, job: string) => string> = {
  screening:
    (n, j) =>
      `Hi ${n},\n\nThanks for applying to the ${j} role at our company. We've reviewed your application and would love to schedule a brief screening call to learn more about your background.\n\nPlease let us know a few times that work for you in the next week.\n\nBest regards,\nThe Hiring Team`,
  interview:
    (n, j) =>
      `Hi ${n},\n\nCongratulations! You've been selected to interview for the ${j} position. We were impressed by your experience and would like to dig deeper into your background.\n\nWe'll send a calendar invite shortly with the interview details.\n\nBest regards,\nThe Hiring Team`,
  offer:
    (n, j) =>
      `Hi ${n},\n\nWe're thrilled to offer you the ${j} position! Your skills and experience stood out to our team, and we'd love for you to join us.\n\nAttached is the formal offer letter with details on compensation, start date, and benefits. Please review and let us know your decision within 5 business days.\n\nWe look forward to working with you!\n\nBest regards,\nThe Hiring Team`,
  rejection:
    (n, j) =>
      `Hi ${n},\n\nThank you for taking the time to apply for the ${j} role. We appreciate your interest in joining our team.\n\nAfter careful consideration, we've decided to move forward with other candidates whose experience more closely matches our current needs. We encourage you to apply for future openings.\n\nWishing you all the best in your job search.\n\nBest regards,\nThe Hiring Team`,
};

export function CompanyCandidateReportView() {
  const setView = useAppStore((s) => s.setView);
  const params = useAppStore((s) => s.params);
  const company = useAppStore((s) => s.company);
  const applicantId = params.applicantId;

  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [stageLoading, setStageLoading] = useState(false);
  const [questions, setQuestions] = useState<string[]>([]);
  const [generating, setGenerating] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);

  const fetchReport = useCallback(async () => {
    if (!applicantId) return;
    setLoading(true);
    try {
      const res = await api.get<{ application: Application; candidate: Candidate; job: Job }>(
        `/api/applicants/${applicantId}/report`,
      );
      setReport(res);
      setQuestions(res.application.aiInterviewQuestions ?? []);
    } catch (err) {
      toast.error("Failed to load candidate report");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [applicantId]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  async function changeStage(stage: ApplicationStage) {
    if (!report) return;
    setStageLoading(true);
    const prev = report.application.stage;
    setReport({
      ...report,
      application: { ...report.application, stage },
    });
    try {
      await api.put<{ application: Application }>(
        `/api/applicants/${applicantId}/stage`,
        { stage },
      );
      toast.success(`Moved to ${stageLabel(stage)}`);
    } catch (err) {
      // revert
      setReport({
        ...report,
        application: { ...report.application, stage: prev },
      });
      toast.error("Failed to update stage");
      console.error(err);
    } finally {
      setStageLoading(false);
    }
  }

  async function generateQuestions(force: boolean) {
    if (!report || !company?.isPro) return;
    setGenerating(true);
    try {
      const res = await api.post<{ questions: string[] }>(
        `/api/ai/interview-questions/${report.application.id}${force ? "?force=1" : ""}`,
      );
      setQuestions(res.questions);
      toast.success(force ? "Questions regenerated" : "Questions generated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate questions");
      console.error(err);
    } finally {
      setGenerating(false);
    }
  }

  if (!applicantId) {
    return (
      <EmptyState
        icon={Briefcase}
        title="No candidate selected"
        description="Select an applicant to view their report."
        action={
          <Button onClick={() => setView("company-jobs")}>Browse jobs</Button>
        }
      />
    );
  }

  if (loading || !report) {
    return <LoadingState label="Loading candidate report..." />;
  }

  const { application, candidate, job } = report;

  return (
    <div className="space-y-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="mb-3 -ml-2"
          onClick={() => setView("company-applicants", { jobId: job.id })}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to applicants
        </Button>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                {initials(candidate.name)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                {candidate.name}
              </h1>
              <p className="text-sm text-muted-foreground">
                {candidate.email} · Applied for{" "}
                <span className="font-medium text-foreground">{job.title}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Score + stage + actions */}
      <Card>
        <CardContent className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <ScoreRing score={application.aiScore} size={96} strokeWidth={8} />
            <div>
              <p className="text-sm text-muted-foreground">AI Match Score</p>
              <p className="text-2xl font-bold">
                {application.aiScore != null ? `${application.aiScore}/100` : "N/A"}
              </p>
              <div className="mt-1">
                <StageBadge stage={application.stage} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Applied {formatRelative(application.appliedAt)}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-stretch gap-3 sm:items-end">
            <div className="flex items-center gap-2">
              <Label htmlFor="stage" className="text-sm text-muted-foreground">
                Move stage:
              </Label>
              <Select
                value={application.stage}
                onValueChange={(v) => changeStage(v as ApplicationStage)}
                disabled={stageLoading}
              >
                <SelectTrigger id="stage" className="w-[160px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ALL_STAGES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {stageLabel(s)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => setScheduleOpen(true)}
                className="gap-2"
              >
                <CalendarClock className="h-4 w-4" />
                Schedule interview
              </Button>
              <Button
                variant="outline"
                onClick={() => setEmailOpen(true)}
                className="gap-2"
              >
                <Mail className="h-4 w-4" />
                Email candidate
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Candidate info */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Candidate profile</CardTitle>
            <CardDescription>Background and contact info</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5 text-sm">
              {candidate.location && (
                <p className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {candidate.location}
                </p>
              )}
              {candidate.portfolioUrl && (
                <a
                  href={candidate.portfolioUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-blue-600 hover:underline"
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  Portfolio
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            {candidate.bio && (
              <div>
                <p className="mb-1 text-xs font-medium uppercase text-muted-foreground">
                  About
                </p>
                <p className="text-sm leading-relaxed">{candidate.bio}</p>
              </div>
            )}
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase text-muted-foreground">
                Skills
              </p>
              <div className="flex flex-wrap gap-1.5">
                {candidate.skills.length === 0 ? (
                  <span className="text-sm text-muted-foreground">No skills listed</span>
                ) : (
                  candidate.skills.map((s) => (
                    <Badge
                      key={s}
                      variant="secondary"
                      className="bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300"
                    >
                      {s}
                    </Badge>
                  ))
                )}
              </div>
            </div>
            <Separator />
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase text-muted-foreground">
                <Briefcase className="h-3.5 w-3.5" />
                Experience
              </p>
              {candidate.experience.length === 0 ? (
                <p className="text-sm text-muted-foreground">No experience listed</p>
              ) : (
                <div className="space-y-2">
                  {candidate.experience.map((exp, i) => (
                    <div key={i} className="text-sm">
                      <p className="font-medium">{exp.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {exp.company} · {exp.years} year{exp.years === 1 ? "" : "s"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <Separator />
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase text-muted-foreground">
                <GraduationCap className="h-3.5 w-3.5" />
                Education
              </p>
              {candidate.education.length === 0 ? (
                <p className="text-sm text-muted-foreground">No education listed</p>
              ) : (
                <div className="space-y-2">
                  {candidate.education.map((edu, i) => (
                    <div key={i} className="text-sm">
                      <p className="font-medium">{edu.degree}</p>
                      <p className="text-xs text-muted-foreground">{edu.institution}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {candidate.resumeUrl && (
              <>
                <Separator />
                <a
                  href={candidate.resumeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:underline"
                >
                  <Download className="h-4 w-4" />
                  Download resume
                </a>
              </>
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          {/* AI Report */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-600" />
                <div>
                  <CardTitle>AI Analysis</CardTitle>
                  <CardDescription>
                    AI-generated summary of fit for this role
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {application.aiSummary ? (
                <p className="text-sm leading-relaxed">{application.aiSummary}</p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  AI analysis not available for this application.
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Strengths
                  </p>
                  {application.aiStrengths.length > 0 ? (
                    <ul className="space-y-1.5 text-sm">
                      {application.aiStrengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">None identified</p>
                  )}
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 dark:border-amber-900 dark:bg-amber-950/20">
                  <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-amber-700 dark:text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    Potential gaps
                  </p>
                  {application.aiGaps.length > 0 ? (
                    <ul className="space-y-1.5 text-sm">
                      {application.aiGaps.map((s, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-600" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">None identified</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Interview Questions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-violet-600" />
                  <div>
                    <CardTitle>AI Interview Questions</CardTitle>
                    <CardDescription>
                      Tailored questions based on the candidate&apos;s profile
                    </CardDescription>
                  </div>
                </div>
                {company?.isPro && questions.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateQuestions(true)}
                    disabled={generating}
                  >
                    <RefreshCw className={`h-4 w-4 ${generating ? "animate-spin" : ""}`} />
                    Regenerate
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!company?.isPro ? (
                <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-violet-200 bg-violet-50/30 p-6 text-center dark:border-violet-900 dark:bg-violet-950/10">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                    <Lock className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-medium">Pro feature</p>
                    <p className="text-sm text-muted-foreground">
                      Generate tailored interview questions with HireFlow Pro.
                    </p>
                  </div>
                  <Button
                    onClick={() => setView("company-settings")}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Sparkles className="h-4 w-4" />
                    Upgrade to Pro
                  </Button>
                </div>
              ) : generating ? (
                <div className="flex flex-col items-center gap-2 py-8">
                  <RefreshCw className="h-6 w-6 animate-spin text-violet-600" />
                  <p className="text-sm text-muted-foreground">Generating tailored questions...</p>
                </div>
              ) : questions.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    No questions generated yet. Click below to create tailored interview questions.
                  </p>
                  <Button
                    onClick={() => generateQuestions(false)}
                    className="bg-violet-600 hover:bg-violet-700"
                  >
                    <Sparkles className="h-4 w-4" />
                    Generate interview questions
                  </Button>
                </div>
              ) : (
                <ol className="space-y-3">
                  {questions.map((q, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        {i + 1}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{q}</span>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ScheduleInterviewDialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        application={application}
        candidate={candidate}
        job={job}
      />
      <EmailCandidateDialog
        open={emailOpen}
        onOpenChange={setEmailOpen}
        candidate={candidate}
        job={job}
      />
    </div>
  );
}

// ===== Schedule Interview Dialog =====

function ScheduleInterviewDialog({
  open,
  onOpenChange,
  application,
  candidate,
  job,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  application: Application;
  candidate: Candidate;
  job: Job;
}) {
  const [times, setTimes] = useState<string[]>(["", "", ""]);
  const [saving, setSaving] = useState(false);
  const [meetLink, setMeetLink] = useState<string | null>(null);

  function updateTime(idx: number, value: string) {
    setTimes((prev) => prev.map((t, i) => (i === idx ? value : t)));
  }

  function addTime() {
    setTimes((prev) => [...prev, ""]);
  }

  function removeTime(idx: number) {
    setTimes((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit() {
    const validTimes = times
      .filter((t) => t)
      .map((t) => new Date(t).toISOString());
    if (validTimes.length === 0) {
      toast.error("Please propose at least one time");
      return;
    }
    setSaving(true);
    try {
      const res = await api.post<{ slot: { meetingLink: string | null } }>(
        "/api/interview-slots",
        {
          applicationId: application.id,
          jobId: job.id,
          candidateId: candidate.id,
          proposedTimes: validTimes,
        },
      );
      setMeetLink(res.slot.meetingLink ?? null);
      toast.success("Interview scheduled — awaiting candidate confirmation");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to schedule interview");
      console.error(err);
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    setTimes(["", "", ""]);
    setMeetLink(null);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); else onOpenChange(o); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Schedule interview with {candidate.name}</DialogTitle>
          <DialogDescription>
            Propose 3-5 time slots. The candidate will pick one to confirm.
          </DialogDescription>
        </DialogHeader>

        {meetLink ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
              <p className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Interview proposed successfully
              </p>
              <p className="mt-2 text-sm">
                Meeting link:{" "}
                <a
                  href={meetLink}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-blue-600 hover:underline"
                >
                  {meetLink}
                </a>
              </p>
            </div>
            <Button onClick={reset} className="w-full">
              Done
            </Button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <Label>Proposed time slots</Label>
              {times.map((t, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="datetime-local"
                    value={t}
                    onChange={(e) => updateTime(idx, e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {times.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeTime(idx)}
                    >
                      ×
                    </Button>
                  )}
                </div>
              ))}
              {times.length < 5 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addTime}
                  className="w-full"
                >
                  + Add another slot
                </Button>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={reset} disabled={saving}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {saving ? "Scheduling..." : "Send proposal"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ===== Email Candidate Dialog =====

function EmailCandidateDialog({
  open,
  onOpenChange,
  candidate,
  job,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  candidate: Candidate;
  job: Job;
}) {
  const [template, setTemplate] = useState<keyof typeof EMAIL_TEMPLATES>("screening");
  const [body, setBody] = useState(() => EMAIL_TEMPLATES["screening"](candidate.name, job.title));

  function handleTemplateChange(t: keyof typeof EMAIL_TEMPLATES) {
    setTemplate(t);
    setBody(EMAIL_TEMPLATES[t](candidate.name, job.title));
  }

  function copyToClipboard() {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(body)
        .then(() => toast.success("Email copied to clipboard"))
        .catch(() => toast.error("Failed to copy"));
    } else {
      toast.error("Clipboard not available");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Email {candidate.name}</DialogTitle>
          <DialogDescription>
            Compose a message to send to {candidate.email}. Copy it to your clipboard
            to paste into your email client.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="template">Template</Label>
            <Select
              value={template}
              onValueChange={(v) => handleTemplateChange(v as keyof typeof EMAIL_TEMPLATES)}
            >
              <SelectTrigger id="template" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="screening">Screening invitation</SelectItem>
                <SelectItem value="interview">Interview invitation</SelectItem>
                <SelectItem value="offer">Offer letter</SelectItem>
                <SelectItem value="rejection">Rejection</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="body">Message</Label>
            <Textarea
              id="body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              className="resize-none"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={copyToClipboard} className="bg-blue-600 hover:bg-blue-700">
            <Copy className="h-4 w-4" />
            Copy to clipboard
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              const subject =
                template === "offer"
                  ? `Job Offer: ${job.title}`
                  : template === "rejection"
                    ? `Your application for ${job.title}`
                    : `Update on your ${job.title} application`;
              const mailto = `mailto:${candidate.email}?subject=${encodeURIComponent(
                subject,
              )}&body=${encodeURIComponent(body)}`;
              window.open(mailto, "_blank");
            }}
          >
            <Send className="h-4 w-4" />
            Open in mail app
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
