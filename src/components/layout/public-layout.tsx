"use client";

import { cn } from "@/lib/utils";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/stores/app-store";
import { Briefcase, User, ArrowRight } from "lucide-react";

/** Top navigation bar shown on public pages */
export function PublicNav({ variant = "light" }: { variant?: "light" | "dark" }) {
  const setView = useAppStore((s) => s.setView);
  const role = useAppStore((s) => s.role);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b backdrop-blur",
        variant === "dark"
          ? "border-white/10 bg-slate-950/80"
          : "border-border bg-background/80",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button onClick={() => setView("landing")}>
          <Logo dark={variant === "dark"} />
        </button>
        <nav className="hidden items-center gap-1 md:flex">
          <Button variant="ghost" size="sm" onClick={() => setView("pricing")}>
            Pricing
          </Button>
          {role === "company" && (
            <Button variant="ghost" size="sm" onClick={() => setView("company-dashboard")}>
              Dashboard
            </Button>
          )}
          {role === "candidate" && (
            <Button variant="ghost" size="sm" onClick={() => setView("candidate-dashboard")}>
              Dashboard
            </Button>
          )}
        </nav>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setView("company-login")}
            className="hidden sm:inline-flex"
          >
            <Briefcase className="mr-1.5 h-4 w-4" /> For Companies
          </Button>
          <Button
            size="sm"
            onClick={() => setView("candidate-login")}
            className={cn(
              variant === "dark"
                ? "bg-white text-slate-900 hover:bg-white/90"
                : "bg-emerald-600 text-white hover:bg-emerald-700",
            )}
          >
            For Candidates <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}

/** Sticky footer for public pages */
export function PublicFooter() {
  const setView = useAppStore((s) => s.setView);
  return (
    <footer className="mt-auto border-t border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-sm text-muted-foreground">
              AI-powered recruitment that screens, scores, and ranks every
              applicant automatically — so you hire faster.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <div>
              <h4 className="text-sm font-semibold">Product</h4>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li>
                  <button className="hover:text-foreground" onClick={() => setView("pricing")}>
                    Pricing
                  </button>
                </li>
                <li>
                  <button className="hover:text-foreground" onClick={() => setView("landing")}>
                    Features
                  </button>
                </li>
                <li>
                  <button className="hover:text-foreground" onClick={() => setView("landing")}>
                    AI Screening
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold">For Companies</h4>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li>
                  <button className="hover:text-foreground" onClick={() => setView("company-register")}>
                    Post a job
                  </button>
                </li>
                <li>
                  <button className="hover:text-foreground" onClick={() => setView("company-login")}>
                    Sign in
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-semibold">For Candidates</h4>
              <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                <li>
                  <button className="hover:text-foreground" onClick={() => setView("candidate-register")}>
                    Create profile
                  </button>
                </li>
                <li>
                  <button className="hover:text-foreground" onClick={() => setView("candidate-job-search")}>
                    Browse jobs
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} HireFlow. All rights reserved.</p>
          <p>Built with AI · Stripe · Next.js</p>
        </div>
      </div>
    </footer>
  );
}

/** Wrapper for public pages: top nav + content + sticky footer */
export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicNav />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}
