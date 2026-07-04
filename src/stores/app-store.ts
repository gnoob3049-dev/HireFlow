"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { api, type Company, type Candidate } from "@/lib/api-client";

export type Role = "company" | "candidate";

// All possible views in the SPA
export type View =
  | "landing"
  | "pricing"
  | "company-register"
  | "company-login"
  | "candidate-register"
  | "candidate-login"
  | "company-dashboard"
  | "company-jobs"
  | "company-post-job"
  | "company-applicants"
  | "company-candidate-report"
  | "company-interviews"
  | "company-analytics"
  | "company-settings"
  | "candidate-dashboard"
  | "candidate-job-search"
  | "candidate-job-detail"
  | "candidate-applications"
  | "candidate-resume-analyzer"
  | "candidate-cover-letter"
  | "candidate-profile"
  | "candidate-settings";

interface AppState {
  // Auth
  role: Role | null;
  company: Company | null;
  candidate: Candidate | null;
  authLoading: boolean;

  // Navigation
  view: View;
  params: Record<string, string>;

  // Actions
  setView: (view: View, params?: Record<string, string>) => void;
  setAuth: (data: { role: Role; user: Company | Candidate }) => void;
  clearAuth: () => void;
  refreshUser: () => Promise<void>;
  fetchSession: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      role: null,
      company: null,
      candidate: null,
      authLoading: true,
      view: "landing",
      params: {},

      setView: (view, params = {}) => {
        set({ view, params });
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      },

      setAuth: ({ role, user }) => {
        if (role === "company") {
          set({ role, company: user as Company, candidate: null });
        } else {
          set({ role, candidate: user as Candidate, company: null });
        }
      },

      clearAuth: () =>
        set({ role: null, company: null, candidate: null, view: "landing" }),

      refreshUser: async () => {
        const { role } = get();
        if (!role) return;
        try {
          const res = await api.get<{ role: Role; user: Company | Candidate }>(
            "/api/auth/me",
          );
          get().setAuth(res);
        } catch {
          // ignore
        }
      },

      fetchSession: async () => {
        set({ authLoading: true });
        try {
          const res = await api.get<{ role: Role; user: Company | Candidate }>(
            "/api/auth/me",
          );
          get().setAuth(res);
          if (res.role === "company") {
            set({ view: "company-dashboard" });
          } else {
            set({ view: "candidate-dashboard" });
          }
        } catch {
          set({ role: null, company: null, candidate: null });
        } finally {
          set({ authLoading: false });
        }
      },

      logout: async () => {
        try {
          await api.post("/api/auth/logout");
        } catch {
          // ignore
        }
        get().clearAuth();
      },
    }),
    {
      name: "hireflow-store",
      partialize: (state) => ({
        view: state.view,
        params: state.params,
        role: state.role,
        company: state.company,
        candidate: state.candidate,
      }),
    },
  ),
);
