"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Mail,
  Sparkles,
  Loader2,
  Copy,
  Download,
  RefreshCw,
  FileText,
  PenLine,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import { EmptyState } from "@/components/shared/empty-state";

const PENDING_JD_KEY = "hireflow_pending_jd";

export function CandidateCoverLetterView() {
  const candidate = useAppStore((s) => s.candidate);

  const [jd, setJd] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [letter, setLetter] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Prefill from localStorage
  useEffect(() => {
    if (typeof window === "undefined") return;
    const pending = window.localStorage.getItem(PENDING_JD_KEY);
    if (pending) {
      setJd(pending);
      window.localStorage.removeItem(PENDING_JD_KEY);
    }
  }, []);

  async function generate(): Promise<void> {
    if (!jd.trim()) {
      toast.error("Paste a job description first.");
      return;
    }
    setLoading(true);
    setLetter("");
    try {
      const res = await api.post<{ coverLetter: string }>(
        "/api/ai/cover-letter",
        {
          jobDescription: jd,
          companyName: companyName.trim() || undefined,
        },
      );
      setLetter(res.coverLetter ?? "");
      toast.success("Cover letter generated!", {
        description: "Tailor it further before sending.",
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to generate letter",
      );
    } finally {
      setLoading(false);
    }
  }

  async function copyToClipboard(): Promise<void> {
    if (!letter) return;
    try {
      await navigator.clipboard.writeText(letter);
      setCopied(true);
      toast.success("Copied to clipboard");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  }

  function downloadTxt(): void {
    if (!letter) return;
    const blob = new Blob([letter], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeName =
      (candidate?.name ?? "candidate").replace(/\s+/g, "_").toLowerCase() +
      "_cover_letter.txt";
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Download started");
  }

  const wordCount = useMemo(
    () => (letter ? letter.trim().split(/\s+/).length : 0),
    [letter],
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            AI Cover Letter Generator
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Generate a tailored cover letter in seconds. Always review before
            sending.
          </p>
        </div>
        <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
          <Sparkles className="h-3 w-3" /> AI-powered
        </Badge>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Input form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Job details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="jd" className="text-xs font-medium">
                Job description
              </Label>
              <Textarea
                id="jd"
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder="Paste the job description you're applying to..."
                className="min-h-48 resize-y font-mono text-xs leading-relaxed"
              />
              <p className="text-xs text-muted-foreground">
                {jd.length} characters
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="company" className="text-xs font-medium">
                Company name (optional)
              </Label>
              <Input
                id="company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="e.g. Acme Corp"
              />
            </div>

            <Button
              className="w-full bg-emerald-600 hover:bg-emerald-700"
              onClick={generate}
              disabled={loading || !jd.trim()}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Writing your letter...
                </>
              ) : (
                <>
                  <PenLine className="h-4 w-4" />
                  Generate cover letter
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground">
              Signed as{" "}
              <span className="font-medium text-foreground">
                {candidate?.name ?? "you"}
              </span>
              . Update your name in Settings &gt; Account.
            </p>
          </CardContent>
        </Card>

        {/* Result */}
        <div className="space-y-4">
          {loading ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-4 p-10">
                <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
                <div className="text-center">
                  <p className="text-sm font-medium">
                    AI is writing your cover letter...
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Crafting a personalized, professional letter.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : !letter ? (
            <Card>
              <CardContent className="p-2">
                <EmptyState
                  icon={Mail}
                  title="Your cover letter will appear here"
                  description="Fill in the job details on the left and click Generate to create a tailored cover letter."
                  className="border-0 bg-transparent"
                />
              </CardContent>
            </Card>
          ) : (
            <>
              {/* Action bar */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                  onClick={copyToClipboard}
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copied ? "Copied!" : "Copy"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300 dark:hover:bg-emerald-950"
                  onClick={downloadTxt}
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .txt
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={generate}
                  disabled={loading}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate
                </Button>
                <span className="ml-auto text-xs text-muted-foreground">
                  {wordCount} words
                </span>
              </div>

              {/* Paper-styled letter */}
              <Card className="bg-white shadow-md dark:bg-zinc-50">
                <CardContent className="p-6 sm:p-8">
                  <div className="mx-auto max-w-2xl">
                    <div className="mb-4 flex items-center gap-2 border-b border-zinc-200 pb-3">
                      <FileText className="h-4 w-4 text-zinc-500" />
                      <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                        Cover letter
                      </span>
                    </div>
                    <div className="whitespace-pre-wrap font-serif text-[15px] leading-relaxed text-zinc-800">
                      {letter}
                    </div>
                    {candidate?.name && (
                      <div className="mt-6 border-t border-zinc-200 pt-4">
                        <p className="font-serif text-sm font-semibold text-zinc-800">
                          {candidate.name}
                        </p>
                        {candidate.email && (
                          <p className="font-serif text-xs text-zinc-500">
                            {candidate.email}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
