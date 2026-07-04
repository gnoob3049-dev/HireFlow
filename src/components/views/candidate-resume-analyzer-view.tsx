"use client";

import { useEffect, useState } from "react";
import {
  Sparkles,
  Wand2,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Loader2,
  FileSearch,
  ArrowRight,
  Mail,
} from "lucide-react";
import { toast } from "sonner";

import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

import { ScoreRing } from "@/components/shared/score-ring";
import { EmptyState } from "@/components/shared/empty-state";

interface Analysis {
  score: number;
  strengths: string[];
  gaps: string[];
  suggestions: string[];
}

const PENDING_JD_KEY = "hireflow_pending_jd";

export function CandidateResumeAnalyzerView() {
  const setView = useAppStore((s) => s.setView);
  const candidate = useAppStore((s) => s.candidate);

  const [jd, setJd] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Prefill from localStorage (set by job detail "Analyze my fit")
  useEffect(() => {
    if (typeof window === "undefined") return;
    const pending = window.localStorage.getItem(PENDING_JD_KEY);
    if (pending) {
      setJd(pending);
      window.localStorage.removeItem(PENDING_JD_KEY);
    }
  }, []);

  async function analyze(): Promise<void> {
    if (!jd.trim()) {
      toast.error("Paste a job description to analyze.");
      return;
    }
    setLoading(true);
    setError(null);
    setAnalysis(null);
    try {
      const res = await api.post<{ analysis: Analysis }>(
        "/api/ai/analyze-resume",
        { jobDescription: jd },
      );
      setAnalysis(res.analysis);
      toast.success("Analysis complete!", {
        description: `Match score: ${res.analysis.score}/100`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Analysis failed";
      setError(msg);
      // Heuristic: if resume-related, surface the upload CTA
      if (
        /resume|profile|no file/i.test(msg) ||
        /candidate/i.test(msg)
      ) {
        toast.error("We couldn't analyze your resume", {
          description: "Upload a resume to enable AI analysis.",
        });
      } else {
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  }

  function goToCoverLetter(): void {
    if (!jd.trim()) {
      toast.error("Add a job description first.");
      return;
    }
    window.localStorage.setItem(PENDING_JD_KEY, jd);
    setView("candidate-cover-letter");
  }

  const hasResume = !!candidate?.resumeUrl;
  const hasProfile =
    !!candidate?.bio ||
    (candidate?.skills?.length ?? 0) > 0 ||
    (candidate?.experience?.length ?? 0) > 0;

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            AI Resume Analyzer
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste a job description and our AI will score your resume fit in
            seconds.
          </p>
        </div>
        <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
          <Sparkles className="h-3 w-3" /> AI-powered
        </Badge>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Left: JD input */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Job description</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="jd" className="text-xs font-medium">
                  Paste the full job description
                </Label>
                <Textarea
                  id="jd"
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                  placeholder="e.g. We're hiring a Senior Frontend Engineer with 5+ years of React..."
                  className="min-h-64 resize-y font-mono text-xs leading-relaxed"
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{jd.length} characters</span>
                  {jd.length > 0 && jd.length < 100 && (
                    <span className="text-amber-600">
                      Tip: longer descriptions give better analysis
                    </span>
                  )}
                </div>
              </div>

              <Button
                className="w-full bg-emerald-600 hover:bg-emerald-700"
                onClick={analyze}
                disabled={loading || !jd.trim()}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Wand2 className="h-4 w-4" />
                    Analyze my fit
                  </>
                )}
              </Button>

              <Button
                variant="outline"
                className="w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                onClick={goToCoverLetter}
                disabled={!jd.trim()}
              >
                <Mail className="h-4 w-4" />
                Generate cover letter for this job
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>

          {/* Resume status */}
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                    hasResume
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                  }`}
                >
                  {hasResume ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <AlertTriangle className="h-4 w-4" />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {hasResume
                      ? "Resume on file"
                      : hasProfile
                        ? "Using profile as resume"
                        : "No resume uploaded"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {hasResume
                      ? "AI will analyze your uploaded resume."
                      : hasProfile
                        ? "AI will build a resume from your profile."
                        : "Upload a resume for the best analysis."}
                  </p>
                </div>
                {!hasResume && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                    onClick={() => setView("candidate-profile")}
                  >
                    Upload
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: results */}
        <div className="space-y-4">
          {loading ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-4 p-10">
                <div className="relative">
                  <Loader2 className="h-12 w-12 animate-spin text-emerald-600" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium">
                    AI is analyzing your resume...
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Comparing your profile against the job description.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : error ? (
            <Card className="border-rose-200 dark:border-rose-900">
              <CardContent className="p-6">
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Analysis failed</AlertTitle>
                  <AlertDescription>
                    {error}
                    {!hasResume && (
                      <span className="mt-2 block">
                        Upload your resume to enable AI-powered analysis.
                      </span>
                    )}
                  </AlertDescription>
                </Alert>
                {!hasResume && (
                  <Button
                    className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => setView("candidate-profile")}
                  >
                    Upload your resume
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : !analysis ? (
            <Card>
              <CardContent className="p-2">
                <EmptyState
                  icon={FileSearch}
                  title="Your analysis will appear here"
                  description="Paste a job description on the left and click Analyze to see your match score, strengths, and gaps."
                  className="border-0 bg-transparent"
                />
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Score */}
              <Card>
                <CardContent className="flex items-center gap-5 p-6">
                  <ScoreRing score={analysis.score} size={96} strokeWidth={8} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Match Score
                    </p>
                    <p className="mt-1 text-2xl font-bold">
                      {analysis.score}
                      <span className="text-base text-muted-foreground">
                        /100
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {analysis.score >= 80
                        ? "Excellent fit — apply with confidence."
                        : analysis.score >= 60
                          ? "Decent fit — address the gaps below."
                          : "Stretch role — focus on the suggestions."}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Strengths */}
              {analysis.strengths.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Strengths
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.strengths.map((s, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-sm"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Gaps */}
              {analysis.gaps.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      Skill gaps
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {analysis.gaps.map((s, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-sm"
                        >
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              )}

              {/* Suggestions */}
              {analysis.suggestions.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Lightbulb className="h-4 w-4 text-emerald-600" />
                      Suggestions to improve
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ol className="space-y-2">
                      {analysis.suggestions.map((s, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-3 text-sm"
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            {i + 1}
                          </span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ol>
                  </CardContent>
                </Card>
              )}

              <Button
                variant="outline"
                className="w-full border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                onClick={goToCoverLetter}
              >
                <Mail className="h-4 w-4" />
                Generate a cover letter for this job
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
