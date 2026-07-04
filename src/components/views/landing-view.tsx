"use client";

import { motion, type Variants } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  User,
  Sparkles,
  FileSearch,
  BarChart3,
  MessageSquare,
  Mail,
  CheckCircle2,
  Star,
  Zap,
  Brain,
  CalendarClock,
  ClipboardList,
  Upload,
  Target,
  PenLine,
} from "lucide-react";

import { useAppStore } from "@/stores/app-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const trustBadges = [
  { label: "AI-powered screening", icon: Brain },
  { label: "Stripe billing", icon: Zap },
  { label: "Drag-and-drop pipeline", icon: ClipboardList },
];

const stats = [
  { value: "10k+", label: "Applicants screened" },
  { value: "3x", label: "Faster hiring" },
  { value: "92%", label: "Match accuracy" },
  { value: "$49/mo", label: "Pro plan" },
];

const companySteps = [
  {
    icon: Briefcase,
    title: "Post a job",
    desc: "Create a role in minutes with required skills, salary range, and remote options.",
  },
  {
    icon: Brain,
    title: "AI screens applicants",
    desc: "Every applicant is auto-scored against your job requirements the moment they apply.",
  },
  {
    icon: FileSearch,
    title: "Ranked candidates + AI reports",
    desc: "See strengths, gaps, and interview questions for every candidate in one click.",
  },
  {
    icon: CalendarClock,
    title: "Schedule & hire",
    desc: "Send interview invites, move candidates through your kanban pipeline, and hire.",
  },
];

const candidateSteps = [
  {
    icon: Upload,
    title: "Build profile + upload resume",
    desc: "Paste your resume or write your bio — our AI parses your skills automatically.",
  },
  {
    icon: Target,
    title: "Browse & apply in one click",
    desc: "Find roles that match your skills and apply instantly with a single click.",
  },
  {
    icon: Sparkles,
    title: "AI resume analyzer",
    desc: "Get instant feedback on your resume's strengths, gaps, and improvement ideas.",
  },
  {
    icon: PenLine,
    title: "AI cover letters",
    desc: "Generate a tailored cover letter for any job in seconds — edit and send.",
  },
];

const aiFeatures = [
  {
    icon: FileSearch,
    title: "Resume Parsing",
    desc: "Automatically extract skills, experience, and education from any resume text.",
  },
  {
    icon: BarChart3,
    title: "Candidate Scoring",
    desc: "AI scores every applicant 0-100 against your job requirements in real time.",
  },
  {
    icon: MessageSquare,
    title: "Interview Questions",
    desc: "Generate role-specific interview questions tailored to each candidate's profile.",
  },
  {
    icon: Sparkles,
    title: "Resume Analyzer",
    desc: "Candidates get instant feedback on strengths, gaps, and improvement tips.",
  },
  {
    icon: Mail,
    title: "Cover Letter Generator",
    desc: "One-click personalized cover letters for any job description.",
  },
];

const pricingTiers = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    desc: "For trying out HireFlow",
    features: ["3 job posts", "Basic AI screening", "Ranked applicants", "Kanban pipeline"],
    cta: "Start free",
    accent: "gray",
  },
  {
    name: "Pro",
    price: "$49",
    period: "/mo",
    desc: "For growing teams",
    features: ["Unlimited jobs", "Full AI scoring & reports", "AI interview questions", "Advanced analytics", "Priority support"],
    cta: "Upgrade to Pro",
    accent: "blue",
    highlight: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    desc: "For large orgs",
    features: ["SSO & SAML", "Custom AI models", "Dedicated manager", "SLA & uptime guarantee"],
    cta: "Contact sales",
    accent: "gray",
  },
];

const testimonials = [
  {
    name: "Sarah Chen",
    role: "Head of Talent, TechCorp",
    initials: "SC",
    quote:
      "HireFlow cut our time-to-hire from 6 weeks to 2. The AI scoring alone saved my team 20+ hours a week of manual resume review.",
    accent: "blue",
  },
  {
    name: "Marcus Reed",
    role: "Recruiter, Acme Inc.",
    initials: "MR",
    quote:
      "The candidate reports are shockingly accurate. I walk into every interview already knowing the strengths and gaps — it's a game changer.",
    accent: "blue",
  },
  {
    name: "Aisha Patel",
    role: "Software Engineer",
    initials: "AP",
    quote:
      "As a candidate, the resume analyzer caught gaps I never noticed and the cover letter generator landed me 3 interviews in a week.",
    accent: "green",
  },
];

export function LandingView() {
  const setView = useAppStore((s) => s.setView);

  return (
    <div className="overflow-hidden">
      {/* ===== HERO ===== */}
      <section className="relative isolate bg-grid">
        {/* Gradient blobs */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl" />
          <div className="absolute -right-32 top-20 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-background" />
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24 lg:px-8 lg:pb-28 lg:pt-32">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="show"
            className="mx-auto max-w-3xl text-center"
          >
            <motion.div variants={fadeUp} className="flex justify-center">
              <Badge
                variant="outline"
                className="mb-6 border-blue-600/30 bg-blue-600/5 text-blue-700"
              >
                <Sparkles className="h-3 w-3" />
                AI-powered recruitment platform
              </Badge>
            </motion.div>
            <motion.h1
              variants={fadeUp}
              className="text-balance text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl"
            >
              Hire smarter with{" "}
              <span className="bg-gradient-to-r from-blue-600 to-emerald-500 bg-clip-text text-transparent">
                AI-powered recruitment
              </span>
            </motion.h1>
            <motion.p
              variants={fadeUp}
              className="mx-auto mt-6 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg"
            >
              Post jobs, screen applicants, and hire top talent 3x faster.
              HireFlow uses AI to score every candidate, generate interview
              questions, and surface the best matches automatically.
            </motion.p>
            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <Button
                size="lg"
                className="w-full bg-blue-600 text-white hover:bg-blue-700 sm:w-auto"
                onClick={() => setView("company-register")}
              >
                <Briefcase className="h-4 w-4" />
                Post a job
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full border-emerald-600 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-700 sm:w-auto"
                onClick={() => setView("candidate-register")}
              >
                <User className="h-4 w-4" />
                Find a job
              </Button>
            </motion.div>

            {/* Trust badges */}
            <motion.div
              variants={fadeUp}
              className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"
            >
              {trustBadges.map((b) => (
                <div
                  key={b.label}
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <b.icon className="h-4 w-4 text-blue-600" />
                  {b.label}
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Hero visual — mock dashboard */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            className="mx-auto mt-16 max-w-5xl"
          >
            <HeroMockup />
          </motion.div>
        </div>
      </section>

      {/* ===== STATS BAR ===== */}
      <section className="border-y border-border bg-muted/30">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:px-8">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="text-center"
            >
              <div className="bg-gradient-to-r from-blue-600 to-emerald-500 bg-clip-text text-3xl font-bold text-transparent sm:text-4xl">
                {s.value}
              </div>
              <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== HOW IT WORKS — COMPANIES ===== */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <Badge className="mb-4 bg-blue-600/10 text-blue-700 hover:bg-blue-600/10">
            For Companies
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Hire 3x faster with AI
          </h2>
          <p className="mt-4 text-muted-foreground">
            From posting a job to hiring the perfect candidate — automated,
            scored, and ranked every step of the way.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {companySteps.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <Card className="h-full border-blue-600/10 shadow-sm transition-shadow hover:shadow-md">
                <CardContent className="flex h-full flex-col">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600">
                      <step.icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-semibold text-blue-600">
                      STEP {i + 1}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {step.desc}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Button
            className="bg-blue-600 text-white hover:bg-blue-700"
            onClick={() => setView("company-register")}
          >
            Get started free
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </section>

      {/* ===== HOW IT WORKS — CANDIDATES ===== */}
      <section className="bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-4 bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600/10">
              For Candidates
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Land your next role with AI
            </h2>
            <p className="mt-4 text-muted-foreground">
              Build a profile, apply in one click, and let AI help you stand
              out with resume feedback and tailored cover letters.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {candidateSteps.map((step, i) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <Card className="h-full border-emerald-600/10 shadow-sm transition-shadow hover:shadow-md">
                  <CardContent className="flex h-full flex-col">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-600">
                        <step.icon className="h-5 w-5" />
                      </div>
                      <span className="text-xs font-semibold text-emerald-600">
                        STEP {i + 1}
                      </span>
                    </div>
                    <h3 className="mt-4 font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      {step.desc}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Button
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={() => setView("candidate-register")}
            >
              Create your profile
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* ===== AI FEATURES SHOWCASE ===== */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <Badge
            variant="outline"
            className="mb-4 border-blue-600/30 bg-blue-600/5 text-blue-700"
          >
            <Brain className="h-3 w-3" />
            AI Features
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Five AI tools that do the heavy lifting
          </h2>
          <p className="mt-4 text-muted-foreground">
            From resume parsing to cover letter generation, every feature is
            powered by AI and built specifically for recruiting.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {aiFeatures.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className={i === 4 ? "sm:col-span-2 lg:col-span-1" : ""}
            >
              <Card className="group h-full border-border shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
                <CardContent className="flex h-full flex-col">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/10 to-emerald-500/10 text-blue-600">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== PRICING PREVIEW ===== */}
      <section className="bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Pricing that scales with you
            </h2>
            <p className="mt-4 text-muted-foreground">
              Start free, upgrade when you're ready. No hidden fees, cancel
              anytime.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {pricingTiers.map((tier, i) => (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
              >
                <Card
                  className={
                    tier.highlight
                      ? "relative border-blue-600 shadow-lg ring-1 ring-blue-600/20"
                      : "relative shadow-sm"
                  }
                >
                  {tier.highlight && (
                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-600 text-white">
                      Most popular
                    </Badge>
                  )}
                  <CardContent>
                    <h3 className="text-lg font-semibold">{tier.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {tier.desc}
                    </p>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-4xl font-bold">{tier.price}</span>
                      <span className="text-sm text-muted-foreground">
                        {tier.period}
                      </span>
                    </div>
                    <ul className="mt-6 space-y-2.5">
                      {tier.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-2 text-sm"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                          <span className="text-muted-foreground">{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      className={
                        tier.highlight
                          ? "mt-6 w-full bg-blue-600 text-white hover:bg-blue-700"
                          : "mt-6 w-full"
                      }
                      variant={tier.highlight ? "default" : "outline"}
                      onClick={() => setView("pricing")}
                    >
                      {tier.cta}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Button variant="link" onClick={() => setView("pricing")}>
              See full pricing & comparison
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* ===== TESTIMONIALS ===== */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Loved by recruiters and candidates
          </h2>
          <p className="mt-4 text-muted-foreground">
            Join thousands of teams and job seekers using HireFlow.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
            >
              <Card className="h-full shadow-sm">
                <CardContent className="flex h-full flex-col">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star
                        key={s}
                        className="h-4 w-4 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-foreground">
                    "{t.quote}"
                  </p>
                  <div className="mt-6 flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold text-white ${
                        t.accent === "blue" ? "bg-blue-600" : "bg-emerald-600"
                      }`}
                    >
                      {t.initials}
                    </div>
                    <div>
                      <div className="text-sm font-semibold">{t.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {t.role}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== FINAL CTA ===== */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8 lg:pb-28">
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-700 to-emerald-600 px-6 py-16 text-center shadow-xl sm:px-12 sm:py-20"
          >
            <div className="pointer-events-none absolute inset-0 -z-10 opacity-20">
              <div className="absolute -left-10 -top-10 h-64 w-64 rounded-full bg-white/30 blur-3xl" />
              <div className="absolute -bottom-10 -right-10 h-64 w-64 rounded-full bg-emerald-300/40 blur-3xl" />
            </div>
            <h2 className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Ready to hire smarter?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-pretty text-blue-50 sm:text-lg">
              Start free today. Post your first job in minutes and let AI
              handle the screening.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                size="lg"
                variant="secondary"
                className="w-full bg-white text-blue-700 hover:bg-white/90 sm:w-auto"
                onClick={() => setView("company-register")}
              >
                <Briefcase className="h-4 w-4" />
                Post a job
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white sm:w-auto"
                onClick={() => setView("candidate-register")}
              >
                <User className="h-4 w-4" />
                Find a job
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

/** Mock dashboard preview rendered with divs (no images) */
function HeroMockup() {
  return (
    <div className="relative rounded-2xl border border-border bg-white shadow-2xl ring-1 ring-border/50">
      {/* Browser bar */}
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <div className="flex gap-1.5">
          <div className="h-3 w-3 rounded-full bg-red-400" />
          <div className="h-3 w-3 rounded-full bg-amber-400" />
          <div className="h-3 w-3 rounded-full bg-green-400" />
        </div>
        <div className="mx-auto flex h-6 w-64 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">
          app.hireflow.ai/dashboard
        </div>
      </div>

      {/* Dashboard content */}
      <div className="grid gap-4 p-4 sm:grid-cols-3 sm:p-6">
        {/* Stat tiles */}
        <div className="rounded-lg border border-border bg-blue-600/5 p-3">
          <div className="text-xs text-muted-foreground">Applicants</div>
          <div className="mt-1 text-2xl font-bold text-blue-600">128</div>
          <div className="mt-1 text-xs text-emerald-600">+24 this week</div>
        </div>
        <div className="rounded-lg border border-border bg-emerald-600/5 p-3">
          <div className="text-xs text-muted-foreground">Hired</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">12</div>
          <div className="mt-1 text-xs text-emerald-600">92% accuracy</div>
        </div>
        <div className="rounded-lg border border-border bg-muted/30 p-3">
          <div className="text-xs text-muted-foreground">Active jobs</div>
          <div className="mt-1 text-2xl font-bold">7</div>
          <div className="mt-1 text-xs text-muted-foreground">3 closing soon</div>
        </div>

        {/* Ranked candidates */}
        <div className="sm:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-semibold">Top candidates</div>
            <Badge variant="secondary" className="text-xs">
              AI ranked
            </Badge>
          </div>
          <div className="space-y-2">
            {[
              { name: "Alice Johnson", role: "Senior Frontend Engineer", score: 94, color: "bg-emerald-500" },
              { name: "Bob Smith", role: "Frontend Engineer", score: 81, color: "bg-emerald-500" },
              { name: "Carol Davis", role: "Full Stack Developer", score: 73, color: "bg-amber-500" },
            ].map((c) => (
              <div
                key={c.name}
                className="flex items-center justify-between rounded-lg border border-border bg-white px-3 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-xs font-semibold text-white">
                    {c.name.split(" ").map((n) => n[0]).join("")}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{c.name}</div>
                    <div className="text-xs text-muted-foreground">{c.role}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full ${c.color}`}
                      style={{ width: `${c.score}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold">{c.score}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pipeline mini */}
        <div>
          <div className="mb-2 text-sm font-semibold">Pipeline</div>
          <div className="space-y-2">
            {[
              { stage: "Applied", count: 64, w: "w-full" },
              { stage: "Screening", count: 28, w: "w-3/4" },
              { stage: "Interview", count: 12, w: "w-1/2" },
              { stage: "Offer", count: 4, w: "w-1/4" },
            ].map((p) => (
              <div key={p.stage} className="rounded-lg border border-border p-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{p.stage}</span>
                  <span className="font-semibold">{p.count}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full bg-blue-600 ${p.w}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
