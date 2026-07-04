"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  X,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Mail,
} from "lucide-react";

import { useAppStore, type View } from "@/stores/app-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { toast } from "sonner";

const tiers = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    desc: "Try HireFlow with everything you need to hire your first few candidates.",
    cta: "Start free",
    highlight: false,
    features: [
      "3 job posts",
      "Basic AI screening",
      "Ranked applicants",
      "Kanban pipeline",
      "Email support",
    ],
  },
  {
    name: "Pro",
    price: "$49",
    period: "/mo",
    desc: "Full AI power for growing teams that hire regularly.",
    cta: "Upgrade to Pro",
    highlight: true,
    features: [
      "Unlimited job posts",
      "Full AI scoring & reports",
      "AI interview questions",
      "Advanced analytics",
      "Priority support",
      "Stripe billing",
    ],
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    desc: "For large orgs that need SSO, custom AI, and a dedicated team.",
    cta: "Contact sales",
    highlight: false,
    features: [
      "SSO & SAML",
      "Custom AI models",
      "Dedicated account manager",
      "SLA & uptime guarantee",
      "Onboarding & training",
    ],
  },
];

type PlanKey = "free" | "pro" | "enterprise";

const comparison: { feature: string; free: boolean; pro: boolean; enterprise: boolean }[] = [
  { feature: "Job posts", free: true, pro: true, enterprise: true },
  { feature: "AI candidate screening", free: true, pro: true, enterprise: true },
  { feature: "Ranked applicants", free: true, pro: true, enterprise: true },
  { feature: "Kanban pipeline", free: true, pro: true, enterprise: true },
  { feature: "AI scoring & detailed reports", free: false, pro: true, enterprise: true },
  { feature: "AI interview questions", free: false, pro: true, enterprise: true },
  { feature: "Advanced analytics & funnels", free: false, pro: true, enterprise: true },
  { feature: "Priority support", free: false, pro: true, enterprise: true },
  { feature: "SSO / SAML", free: false, pro: false, enterprise: true },
  { feature: "Custom AI models", free: false, pro: false, enterprise: true },
  { feature: "Dedicated account manager", free: false, pro: false, enterprise: true },
  { feature: "SLA & uptime guarantee", free: false, pro: false, enterprise: true },
];

const faqs: { q: string; a: string }[] = [
  {
    q: "How accurate is the AI candidate scoring?",
    a: "HireFlow's AI scoring achieves ~92% match accuracy by analyzing each candidate's resume against your job's required skills, experience, and seniority. Scores are produced in real time the moment a candidate applies, with strengths and gaps surfaced in a detailed report.",
  },
  {
    q: "Can I cancel my subscription at any time?",
    a: "Yes. You can upgrade, downgrade, or cancel anytime from your billing settings. There are no long-term contracts on the Free or Pro plans. If you cancel Pro, your account reverts to the Free plan at the end of the billing cycle.",
  },
  {
    q: "How does billing work?",
    a: "Pro plans are billed monthly via Stripe. Your card is charged automatically each month. Enterprise plans are billed annually with custom invoicing. All amounts are in USD.",
  },
  {
    q: "Can I export my data?",
    a: "Absolutely. You can export your jobs, applicants, applications, and analytics at any time as CSV. We never lock your data in — it's yours.",
  },
  {
    q: "What kind of support do you offer?",
    a: "Free plan includes email support with a 48-hour response window. Pro includes priority email support with same-day responses. Enterprise includes a dedicated account manager, onboarding, and 24/7 SLA-backed support.",
  },
];

export function PricingView() {
  const setView = useAppStore((s) => s.setView);
  const role = useAppStore((s) => s.role);
  const company = useAppStore((s) => s.company);

  return (
    <div>
      {/* ===== HEADER ===== */}
      <section className="relative isolate border-b border-border bg-grid">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute left-1/2 top-0 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-blue-600/10 blur-3xl" />
        </div>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge
              variant="outline"
              className="mb-4 border-blue-600/30 bg-blue-600/5 text-blue-700"
            >
              <Sparkles className="h-3 w-3" />
              Pricing
            </Badge>
            <h1 className="text-balance text-4xl font-bold tracking-tight sm:text-5xl">
              Simple, transparent pricing
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Start free, upgrade when you're ready. No hidden fees, cancel
              anytime.
            </p>
          </motion.div>
        </div>
      </section>

      {/* ===== PLAN CARDS ===== */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {tiers.map((tier, i) => (
            <motion.div
              key={tier.name}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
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
                  <p className="mt-2 min-h-10 text-sm text-muted-foreground">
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
                      <li key={feat} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                        <span className="text-muted-foreground">{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <PlanCta
                    tier={tier}
                    role={role}
                    isPro={company?.isPro ?? false}
                    setView={setView}
                  />
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ===== COMPARISON TABLE ===== */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Compare plans
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Everything included, side by side.
            </p>
          </div>

          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="py-3 pr-4 text-sm font-semibold text-muted-foreground">
                    Feature
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">
                    Free
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-blue-700">
                    Pro
                  </th>
                  <th className="px-4 py-3 text-center text-sm font-semibold">
                    Enterprise
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.map((row) => (
                  <tr
                    key={row.feature}
                    className="border-b border-border/60 last:border-0"
                  >
                    <td className="py-3 pr-4 text-sm">{row.feature}</td>
                    <td className="px-4 py-3 text-center">
                      <CheckOrCross on={row.free} />
                    </td>
                    <td className="bg-blue-600/5 px-4 py-3 text-center">
                      <CheckOrCross on={row.pro} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <CheckOrCross on={row.enterprise} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Frequently asked questions
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Everything else you might want to know.
          </p>
        </div>

        <Accordion type="single" collapsible className="mt-8 w-full">
          {faqs.map((faq, i) => (
            <AccordionItem key={faq.q} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-base">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* ===== FINAL CTA ===== */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-600 px-6 py-12 text-center text-white shadow-lg sm:px-12 sm:py-14">
          <h2 className="text-balance text-2xl font-bold sm:text-3xl">
            Start hiring smarter today
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-blue-50">
            Free to start, no credit card required. Upgrade to Pro for $49/mo
            anytime.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              size="lg"
              variant="secondary"
              className="w-full bg-white text-blue-700 hover:bg-white/90 sm:w-auto"
              onClick={() => setView("company-register")}
            >
              Start free
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white sm:w-auto"
              onClick={() => setView("candidate-register")}
            >
              I'm a candidate
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

function CheckOrCross({ on }: { on: boolean }) {
  if (on) {
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600/10">
        <Check className="h-3.5 w-3.5 text-blue-600" />
      </span>
    );
  }
  return (
    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-muted">
      <X className="h-3.5 w-3.5 text-muted-foreground" />
    </span>
  );
}

function PlanCta({
  tier,
  role,
  isPro,
  setView,
}: {
  tier: { name: string; cta: string; highlight: boolean };
  role: "company" | "candidate" | null;
  isPro: boolean;
  setView: (v: View) => void;
}) {
  const [showForm, setShowForm] = useState(false);

  if (tier.name === "Enterprise") {
    if (showForm) {
      return <EnterpriseForm onCancel={() => setShowForm(false)} />;
    }
    return (
      <Button
        variant="outline"
        className="mt-6 w-full"
        onClick={() => setShowForm(true)}
      >
        <Mail className="h-4 w-4" />
        {tier.cta}
      </Button>
    );
  }

  // Free / Pro
  if (role === "company" && isPro) {
    return (
      <Button variant="outline" className="mt-6 w-full" disabled>
        You're on Pro
      </Button>
    );
  }
  if (role === "company") {
    return (
      <Button
        className={
          tier.highlight
            ? "mt-6 w-full bg-blue-600 text-white hover:bg-blue-700"
            : "mt-6 w-full"
        }
        variant={tier.highlight ? "default" : "outline"}
        onClick={() => setView("company-settings")}
      >
        {tier.cta}
      </Button>
    );
  }
  return (
    <Button
      className={
        tier.highlight
          ? "mt-6 w-full bg-blue-600 text-white hover:bg-blue-700"
          : "mt-6 w-full"
      }
      variant={tier.highlight ? "default" : "outline"}
      onClick={() => setView("company-register")}
    >
      {tier.cta}
    </Button>
  );
}

function EnterpriseForm({ onCancel }: { onCancel: () => void }) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !company) {
      toast.error("Email and company name are required");
      return;
    }
    setSending(true);
    // Simulate submit — open mailto as fallback
    const subject = encodeURIComponent(`Enterprise inquiry from ${company}`);
    const body = encodeURIComponent(
      `Email: ${email}\nCompany: ${company}\n\n${message}`,
    );
    window.location.href = `mailto:sales@hireflow.ai?subject=${subject}&body=${body}`;
    setTimeout(() => {
      setSending(false);
      toast.success("Opening your email client...");
      onCancel();
    }, 600);
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-3 text-left">
      <Input
        type="email"
        placeholder="Work email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        disabled={sending}
      />
      <Input
        placeholder="Company name"
        value={company}
        onChange={(e) => setCompany(e.target.value)}
        required
        disabled={sending}
      />
      <Textarea
        placeholder="Tell us about your team size and needs (optional)"
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={3}
        disabled={sending}
      />
      <div className="flex gap-2">
        <Button
          type="submit"
          className="flex-1 bg-blue-600 text-white hover:bg-blue-700"
          disabled={sending}
        >
          {sending ? "Opening..." : "Contact sales"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={sending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
