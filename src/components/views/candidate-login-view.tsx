"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  User,
  Mail,
  Lock,
  ArrowRight,
  Loader2,
  Sparkles,
  Target,
  PenLine,
} from "lucide-react";

import { useAppStore } from "@/stores/app-store";
import { api, type Candidate } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/shared/logo";
import { toast } from "sonner";

const bullets = [
  { icon: Sparkles, text: "AI resume analyzer — instant feedback on your resume" },
  { icon: Target, text: "One-click apply — find roles that match your skills" },
  { icon: PenLine, text: "AI cover letter generator — tailored for every job" },
];

export function CandidateLoginView() {
  const setView = useAppStore((s) => s.setView);
  const setAuth = useAppStore((s) => s.setAuth);

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) {
      setErrors((e) => {
        const next = { ...e };
        delete next[key];
        return next;
      });
    }
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (!form.email.trim()) next.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      next.email = "Enter a valid email";
    if (!form.password) next.password = "Password is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await api.post<{ role: "candidate"; user: Candidate }>(
        "/api/auth/candidate/login",
        { email: form.email.trim(), password: form.password },
      );
      setAuth(res);
      toast.success(`Welcome back, ${res.user.name}!`);
      setView("candidate-dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo() {
    setForm({ email: "alice@example.com", password: "password123" });
    setErrors({});
  }

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      {/* ===== Brand panel (left, green) ===== */}
      <BrandPanel />

      {/* ===== Form panel (right) ===== */}
      <div className="flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <div className="mb-6 text-center lg:hidden">
            <button onClick={() => setView("landing")}>
              <Logo />
            </button>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">
              Sign in to your candidate account
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Welcome back. Find your next role today.
            </p>
          </div>

          {/* Demo hint */}
          <div className="mb-5 rounded-xl border border-emerald-600/20 bg-emerald-600/5 p-4">
            <div className="mb-2 text-xs font-semibold text-emerald-700">
              Demo credentials
            </div>
            <button
              type="button"
              onClick={fillDemo}
              className="flex w-full items-center justify-between rounded-md px-2 py-1 text-left text-xs text-muted-foreground hover:bg-emerald-600/10"
            >
              <span>
                <span className="font-medium text-foreground">Candidate:</span>{" "}
                alice@example.com / password123
              </span>
              <span className="text-emerald-600">Use →</span>
            </button>
          </div>

          <Card className="shadow-sm">
            <CardContent>
              <form onSubmit={onSubmit} className="space-y-4" noValidate>
                <div>
                  <Label className="mb-1.5 flex items-center gap-1 text-sm font-medium">
                    Email
                    <span className="text-emerald-600">*</span>
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="you@email.com"
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                      disabled={submitting}
                      autoComplete="email"
                      className="pl-9"
                    />
                  </div>
                  {errors.email && (
                    <p className="mt-1 text-xs text-destructive">{errors.email}</p>
                  )}
                </div>

                <div>
                  <Label className="mb-1.5 flex items-center gap-1 text-sm font-medium">
                    Password
                    <span className="text-emerald-600">*</span>
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="password"
                      placeholder="••••••••"
                      value={form.password}
                      onChange={(e) => update("password", e.target.value)}
                      disabled={submitting}
                      autoComplete="current-password"
                      className="pl-9"
                    />
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-destructive">{errors.password}</p>
                  )}
                </div>

                <Button
                  type="submit"
                  className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <User className="h-4 w-4" />
                      Sign in
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Links */}
          <div className="mt-6 space-y-3 text-center text-sm">
            <p className="text-muted-foreground">
              Don't have an account?{" "}
              <button
                className="font-medium text-emerald-600 hover:underline"
                onClick={() => setView("candidate-register")}
                type="button"
              >
                Sign up
              </button>
            </p>
            <p className="text-muted-foreground">
              I'm a recruiter,{" "}
              <button
                className="font-medium text-blue-600 hover:underline"
                onClick={() => setView("company-login")}
                type="button"
              >
                sign in as company
                <ArrowRight className="ml-1 inline h-3 w-3" />
              </button>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-gradient-to-br from-emerald-700 via-emerald-600 to-blue-600 lg:flex lg:flex-col lg:justify-between lg:p-12">
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-20 right-10 h-72 w-72 rounded-full bg-blue-300/20 blur-3xl" />
      </div>

      <div className="relative">
        <button onClick={() => useAppStore.getState().setView("landing")}>
          <Logo dark />
        </button>
      </div>

      <div className="relative">
        <h2 className="text-balance text-3xl font-bold text-white sm:text-4xl">
          Land your next role with AI
        </h2>
        <p className="mt-3 max-w-md text-emerald-50">
          Sign back in to browse jobs, track your applications, and use AI
          tools to stand out from the crowd.
        </p>

        <ul className="mt-8 space-y-3">
          {bullets.map((b) => (
            <li key={b.text} className="flex items-start gap-3 text-emerald-50">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15">
                <b.icon className="h-4 w-4 text-white" />
              </div>
              <span className="pt-0.5 text-sm">{b.text}</span>
            </li>
          ))}
        </ul>

        {/* Testimonial */}
        <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
          <div className="flex gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <span key={i} className="text-amber-300" aria-label="star">
                ★
              </span>
            ))}
          </div>
          <p className="mt-2 text-sm text-white">
            "The resume analyzer caught gaps I never noticed and the cover
            letter generator landed me 3 interviews in a week."
          </p>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-sm font-semibold text-white">
              AP
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Aisha Patel</div>
              <div className="text-xs text-emerald-100">Software Engineer</div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative text-xs text-emerald-100">
        Join 8,000+ candidates hiring smarter with AI
      </div>
    </div>
  );
}
