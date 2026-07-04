"use client";

import { useEffect } from "react";
import { useAppStore } from "@/stores/app-store";
import { FullPageLoader } from "@/components/shared/empty-state";
import { DashboardLayout, type NavItem } from "@/components/layout/dashboard-layout";
import { PublicLayout } from "@/components/layout/public-layout";
import {
  LayoutDashboard,
  Briefcase,
  FilePlus2,
  Users,
  CalendarClock,
  BarChart3,
  Settings,
  Search,
  FileText,
  Mail,
  UserCircle,
  Sparkles,
} from "lucide-react";

// Public views
import { LandingView } from "@/components/views/landing-view";
import { PricingView } from "@/components/views/pricing-view";
import { CompanyRegisterView } from "@/components/views/company-register-view";
import { CompanyLoginView } from "@/components/views/company-login-view";
import { CandidateRegisterView } from "@/components/views/candidate-register-view";
import { CandidateLoginView } from "@/components/views/candidate-login-view";

// Company views
import { CompanyDashboardView } from "@/components/views/company-dashboard-view";
import { CompanyJobsView } from "@/components/views/company-jobs-view";
import { CompanyPostJobView } from "@/components/views/company-post-job-view";
import { CompanyApplicantsView } from "@/components/views/company-applicants-view";
import { CompanyCandidateReportView } from "@/components/views/company-candidate-report-view";
import { CompanyInterviewsView } from "@/components/views/company-interviews-view";
import { CompanyAnalyticsView } from "@/components/views/company-analytics-view";
import { CompanySettingsView } from "@/components/views/company-settings-view";

// Candidate views
import { CandidateDashboardView } from "@/components/views/candidate-dashboard-view";
import { CandidateJobSearchView } from "@/components/views/candidate-job-search-view";
import { CandidateJobDetailView } from "@/components/views/candidate-job-detail-view";
import { CandidateApplicationsView } from "@/components/views/candidate-applications-view";
import { CandidateResumeAnalyzerView } from "@/components/views/candidate-resume-analyzer-view";
import { CandidateCoverLetterView } from "@/components/views/candidate-cover-letter-view";
import { CandidateProfileView } from "@/components/views/candidate-profile-view";
import { CandidateSettingsView } from "@/components/views/candidate-settings-view";

const companyNav: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, view: "company-dashboard" },
  { label: "Jobs", icon: Briefcase, view: "company-jobs" },
  { label: "Post a Job", icon: FilePlus2, view: "company-post-job" },
  { label: "Applicants", icon: Users, view: "company-jobs" },
  { label: "Interviews", icon: CalendarClock, view: "company-interviews" },
  { label: "Analytics", icon: BarChart3, view: "company-analytics" },
  { label: "Settings", icon: Settings, view: "company-settings" },
];

const candidateNav: NavItem[] = [
  { label: "Dashboard", icon: LayoutDashboard, view: "candidate-dashboard" },
  { label: "Find Jobs", icon: Search, view: "candidate-job-search" },
  { label: "Applications", icon: FileText, view: "candidate-applications" },
  { label: "Resume Analyzer", icon: Sparkles, view: "candidate-resume-analyzer" },
  { label: "Cover Letter", icon: Mail, view: "candidate-cover-letter" },
  { label: "My Profile", icon: UserCircle, view: "candidate-profile" },
  { label: "Settings", icon: Settings, view: "candidate-settings" },
];

const PUBLIC_VIEWS = new Set([
  "landing",
  "pricing",
  "company-register",
  "company-login",
  "candidate-register",
  "candidate-login",
]);

export default function Home() {
  const view = useAppStore((s) => s.view);
  const role = useAppStore((s) => s.role);
  const company = useAppStore((s) => s.company);
  const candidate = useAppStore((s) => s.candidate);
  const authLoading = useAppStore((s) => s.authLoading);
  const fetchSession = useAppStore((s) => s.fetchSession);
  const setView = useAppStore((s) => s.setView);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  // Restore session on first load
  if (authLoading) {
    return <FullPageLoader />;
  }

  // Public views
  if (PUBLIC_VIEWS.has(view)) {
    return (
      <PublicLayout>
        {renderPublicView(view, setView)}
      </PublicLayout>
    );
  }

  // Company views
  if (role === "company" && company) {
    if (!view.startsWith("company-")) {
      // redirect to dashboard
      return (
        <PublicLayout>
          <LandingView />
        </PublicLayout>
      );
    }
    return (
      <DashboardLayout
        accent="blue"
        navItems={companyNav}
        activeView={view}
        userName={company.name}
        userEmail={company.email}
        isPro={company.isPro}
        onUpgrade={() => setView("company-settings")}
      >
        {renderCompanyView(view)}
      </DashboardLayout>
    );
  }

  // Candidate views
  if (role === "candidate" && candidate) {
    if (!view.startsWith("candidate-")) {
      return (
        <PublicLayout>
          <LandingView />
        </PublicLayout>
      );
    }
    return (
      <DashboardLayout
        accent="green"
        navItems={candidateNav}
        activeView={view}
        userName={candidate.name}
        userEmail={candidate.email}
      >
        {renderCandidateView(view)}
      </DashboardLayout>
    );
  }

  // Fallback to landing
  return (
    <PublicLayout>
      <LandingView />
    </PublicLayout>
  );
}

function renderPublicView(view: string, setView: (v: never) => void) {
  switch (view) {
    case "pricing":
      return <PricingView />;
    case "company-register":
      return <CompanyRegisterView />;
    case "company-login":
      return <CompanyLoginView />;
    case "candidate-register":
      return <CandidateRegisterView />;
    case "candidate-login":
      return <CandidateLoginView />;
    default:
      return <LandingView />;
  }
}

function renderCompanyView(view: string) {
  switch (view) {
    case "company-dashboard":
      return <CompanyDashboardView />;
    case "company-jobs":
      return <CompanyJobsView />;
    case "company-post-job":
      return <CompanyPostJobView />;
    case "company-applicants":
      return <CompanyApplicantsView />;
    case "company-candidate-report":
      return <CompanyCandidateReportView />;
    case "company-interviews":
      return <CompanyInterviewsView />;
    case "company-analytics":
      return <CompanyAnalyticsView />;
    case "company-settings":
      return <CompanySettingsView />;
    default:
      return <CompanyDashboardView />;
  }
}

function renderCandidateView(view: string) {
  switch (view) {
    case "candidate-dashboard":
      return <CandidateDashboardView />;
    case "candidate-job-search":
      return <CandidateJobSearchView />;
    case "candidate-job-detail":
      return <CandidateJobDetailView />;
    case "candidate-applications":
      return <CandidateApplicationsView />;
    case "candidate-resume-analyzer":
      return <CandidateResumeAnalyzerView />;
    case "candidate-cover-letter":
      return <CandidateCoverLetterView />;
    case "candidate-profile":
      return <CandidateProfileView />;
    case "candidate-settings":
      return <CandidateSettingsView />;
    default:
      return <CandidateDashboardView />;
  }
}
