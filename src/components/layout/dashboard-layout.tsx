"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Logo } from "@/components/shared/logo";
import { useAppStore, type View } from "@/stores/app-store";
import { type LucideIcon, Menu, LogOut, Sparkles, Crown } from "lucide-react";

export interface NavItem {
  label: string;
  icon: LucideIcon;
  view: View;
}

interface DashboardLayoutProps {
  /** Brand accent: blue for company, green for candidate */
  accent: "blue" | "green";
  navItems: NavItem[];
  children: React.ReactNode;
  /** The current active view (to highlight nav) */
  activeView: View;
  /** User display info */
  userName: string;
  userEmail: string;
  /** Show the Pro badge / upgrade CTA (company only) */
  isPro?: boolean;
  onUpgrade?: () => void;
}

export function DashboardLayout({
  accent,
  navItems,
  children,
  activeView,
  userName,
  userEmail,
  isPro,
  onUpgrade,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const setView = useAppStore((s) => s.setView);
  const logout = useAppStore((s) => s.logout);

  const accentClasses =
    accent === "blue"
      ? {
          active: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
          activeIcon: "text-blue-600 dark:text-blue-400",
          bar: "bg-blue-600",
          hover: "hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40",
        }
      : {
          active:
            "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
          activeIcon: "text-emerald-600 dark:text-emerald-400",
          bar: "bg-emerald-600",
          hover:
            "hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40",
        };

  const go = (view: View) => {
    setView(view);
    setMobileOpen(false);
  };

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <button onClick={() => go(accent === "blue" ? "company-dashboard" : "candidate-dashboard")}>
          <Logo />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2 scrollbar-thin overflow-y-auto">
        {navItems.map((item) => {
          const active = activeView === item.view;
          return (
            <button
              key={item.label}
              onClick={() => go(item.view)}
              className={cn(
                "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? accentClasses.active
                  : "text-muted-foreground " + accentClasses.hover,
              )}
            >
              {active && (
                <span
                  className={cn(
                    "absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full",
                    accentClasses.bar,
                  )}
                />
              )}
              <item.icon
                className={cn(
                  "h-[18px] w-[18px] shrink-0",
                  active && accentClasses.activeIcon,
                )}
              />
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        {accent === "blue" && !isPro && onUpgrade && (
          <div className="mb-2 rounded-lg border border-blue-200 bg-gradient-to-br from-blue-50 to-violet-50 p-3 dark:border-blue-900 dark:from-blue-950/50 dark:to-violet-950/50">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-300">
              <Crown className="h-4 w-4" /> Upgrade to Pro
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Unlimited jobs + full AI features.
            </p>
            <Button
              size="sm"
              className="mt-2 w-full bg-blue-600 hover:bg-blue-700"
              onClick={onUpgrade}
            >
              <Sparkles className="mr-1 h-3.5 w-3.5" /> Go Pro
            </Button>
          </div>
        )}
        {accent === "blue" && isPro && (
          <div className="mb-2 flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-50 to-yellow-50 px-3 py-2 text-xs font-medium text-amber-700 dark:from-amber-950/40 dark:to-yellow-950/40 dark:text-amber-300">
            <Crown className="h-3.5 w-3.5" /> Pro plan active
          </div>
        )}

        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold text-white",
              accent === "blue" ? "bg-blue-600" : "bg-emerald-600",
            )}
          >
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{userName}</p>
            <p className="truncate text-xs text-muted-foreground">{userEmail}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
            onClick={() => logout()}
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-background lg:flex lg:flex-col">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          {SidebarContent}
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <Logo size={26} />
        </header>

        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}
