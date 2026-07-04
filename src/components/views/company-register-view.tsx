"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Briefcase,
  Building2,
  Mail,
  Lock,
  Globe,
  Factory,
  Users,
  CheckCircle2,
  ArrowRight,
  User,
  Loader2,
} from "lucide-react";

import { useAppStore } from "@/stores/app-store";
import { api, type Company } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Logo } from "@/components/shared/logo";
import { toast } from "sonner";

const INDUSTRIES = [
  "Technology",
  "Finance",
  "Healthcare",
  "Education",
  "Retail",
  "Manufacturing",
  "Other",
];

const SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"];

const bullets = [
  "AI screens & scores every applicant automatically",
  "Ranked candidates with detailed AI reports",
  "Drag-and-drop pipeline — from applied to hired",
  "Free plan includes 3 job posts",
];

export function CompanyRegisterView() {
  const setView = useAppStore((s) => s.setView);
  const setAuth = useAppStore((s) => s.setAuth);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    website: "",
    industry: "",
    size: "",
  });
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
    if (!form.name.trim()) next.name = "Company name is required";
    if (!form.email.trim()) next.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      next.email = "Enter a valid email";
    if (!form.password) next.password = "Password is required";
    else if (form.password.length < 6)
      next.password = "Password must be at least 6 characters";
    if (!form.industry) next.industry = "Select an industry";
    if (!form.size) next.size = "Select company size";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await api.post<{ role: "company"; user: Company }>(
        "/api/auth/company/register",
        {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          website: form.website.trim() || undefined,
          industry: form.industry,
          size: form.size,
        },
      );
      setAuth(res);
      toast.success(`Welcome to HireFlow, ${res.user.name}!`);
      setView("company-dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      {/* ===== Brand panel (left) ===== */}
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
              Create your company account
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Start hiring smarter in minutes. No credit card required.
            </p>
          </div>

          <Card className="shadow-sm">
            <CardContent>
              <form onSubmit={onSubmit} className="space-y-4" noValidate>
                {/* Company name */}
                <Field
                  label="Company name"
                  error={errors.name}
                  required
                  icon={Building2}
                >
                  <Input
                    placeholder="Acme Inc."
                    value={form.name}
                    onChange={(e) => update("name", e.target.value)}
                    disabled={submitting}
                    autoComplete="organization"
                  />
                </Field>

                {/* Email */}
                <Field
                  label="Work email"
                  error={errors.email}
                  required
                  icon={Mail}
                >
                  <Input
                    type="email"
                    placeholder="you@company.com"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                    disabled={submitting}
                    autoComplete="email"
                  />
                </Field>

                {/* Password */}
                <Field
                  label="Password"
                  error={errors.password}
                  required
                  icon={Lock}
                  hint="At least 6 characters"
                >
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => update("password", e.target.value)}
                    disabled={submitting}
                    autoComplete="new-password"
                  />
                </Field>

                {/* Website */}
                <Field
                  label="Website"
                  error={errors.website}
                  icon={Globe}
                  optional
                >
                  <Input
                    type="url"
                    placeholder="https://company.com"
                    value={form.website}
                    onChange={(e) => update("website", e.target.value)}
                    disabled={submitting}
                    autoComplete="url"
                  />
                </Field>

                {/* Industry + size */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Industry"
                    error={errors.industry}
                    required
                    icon={Factory}
                  >
                    <Select
                      value={form.industry}
                      onValueChange={(v) => update("industry", v)}
                      disabled={submitting}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {INDUSTRIES.map((ind) => (
                          <SelectItem key={ind} value={ind}>
                            {ind}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field
                    label="Company size"
                    error={errors.size}
                    required
                    icon={Users}
                  >
                    <Select
                      value={form.size}
                      onValueChange={(v) => update("size", v)}
                      disabled={submitting}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {SIZES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-blue-600 text-white hover:bg-blue-700"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    <>
                      <Briefcase className="h-4 w-4" />
                      Create company account
                    </>
                  )}
                </Button>

                {/* Note */}
                <p className="rounded-lg bg-blue-600/5 px-3 py-2 text-center text-xs text-muted-foreground">
                  Free plan includes 3 job posts.{" "}
                  <span className="font-medium text-blue-700">
                    Upgrade to Pro anytime for $49/mo.
                  </span>
                </p>
              </form>
            </CardContent>
          </Card>

          {/* Links */}
          <div className="mt-6 space-y-3 text-center text-sm">
            <p className="text-muted-foreground">
              Already have an account?{" "}
              <button
                className="font-medium text-blue-600 hover:underline"
                onClick={() => setView("company-login")}
                type="button"
              >
                Sign in
              </button>
            </p>
            <p className="text-muted-foreground">
              I'm a job seeker,{" "}
              <button
                className="font-medium text-emerald-600 hover:underline"
                onClick={() => setView("candidate-register")}
                type="button"
              >
                create a candidate account
                <ArrowRight className="ml-1 inline h-3 w-3" />
              </button>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Field({
  label,
  error,
  hint,
  required,
  optional,
  icon: _icon,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  optional?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div>
      <Label className="mb-1.5 flex items-center gap-1 text-sm font-medium">
        {label}
        {required && <span className="text-blue-600">*</span>}
        {optional && (
          <span className="text-xs font-normal text-muted-foreground">
            (optional)
          </span>
        )}
      </Label>
      {children}
      {hint && !error && (
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      )}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}

function BrandPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-emerald-600 lg:flex lg:flex-col lg:justify-between lg:p-12">
      {/* Decorative blobs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-20 right-10 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl" />
      </div>

      <div className="relative">
        <button onClick={() => useAppStore.getState().setView("landing")}>
          <Logo dark />
        </button>
      </div>

      <div className="relative">
        <h2 className="text-balance text-3xl font-bold text-white sm:text-4xl">
          Hire 3x faster with AI
        </h2>
        <p className="mt-3 max-w-md text-blue-50">
          Join thousands of companies using HireFlow to screen, score, and hire
          top talent automatically.
        </p>

        <ul className="mt-8 space-y-3">
          {bullets.map((b) => (
            <li key={b} className="flex items-start gap-3 text-blue-50">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
              <span className="text-sm">{b}</span>
            </li>
          ))}
        </ul>

        {/* Testimonial */}
        <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
          <div className="flex gap-0.5">
            {Array.from({ length: 5 }).map((_, i) => (
              <span
                key={i}
                className="text-amber-300"
                aria-label="star"
              >
                ★
              </span>
            ))}
          </div>
          <p className="mt-2 text-sm text-white">
            "HireFlow cut our time-to-hire from 6 weeks to 2. The AI scoring
            alone saved my team 20+ hours a week."
          </p>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-sm font-semibold text-white">
              SC
            </div>
            <div>
              <div className="text-sm font-semibold text-white">
                Sarah Chen
              </div>
              <div className="text-xs text-blue-100">
                Head of Talent, TechCorp
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative text-xs text-blue-100">
        Trusted by 2,000+ companies worldwide
      </div>
    </div>
  );
}
