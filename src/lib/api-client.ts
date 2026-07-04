/**
 * Frontend API client.
 * Uses fetch with credentials to send the auth cookie automatically.
 */

const BASE = "";

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    },
    credentials: "include",
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message =
      typeof data === "object" && data && "error" in (data as object)
        ? String((data as { error: unknown }).error)
        : `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data as T;
}

/** Upload a file using multipart/form-data (no JSON content-type) */
async function uploadFile<T>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    body: formData,
    credentials: "include",
  });
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    const message =
      typeof data === "object" && data && "error" in (data as object)
        ? String((data as { error: unknown }).error)
        : `Upload failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PUT",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, formData: FormData) => uploadFile<T>(path, formData),
};

// ===== Type definitions shared with frontend =====

export interface Company {
  id: string;
  name: string;
  email: string;
  logo?: string | null;
  website?: string | null;
  industry?: string | null;
  size?: string | null;
  isPro: boolean;
  createdAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  bio?: string | null;
  skills: string[];
  experience: {
    company: string;
    title: string;
    years: number;
  }[];
  education: { degree: string; institution: string }[];
  resumeUrl?: string | null;
  parsedResume?: unknown;
  portfolioUrl?: string | null;
  location?: string | null;
  createdAt: string;
}

export interface Job {
  id: string;
  companyId: string;
  title: string;
  description: string;
  location?: string | null;
  isRemote: boolean;
  salaryMin?: number | null;
  salaryMax?: number | null;
  skills: string[];
  type: string;
  deadline?: string | null;
  isActive: boolean;
  createdAt: string;
  company?: Company;
  applicantCount?: number;
}

export type ApplicationStage =
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "hired"
  | "rejected";

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  companyId: string;
  aiScore: number | null;
  aiStrengths: string[];
  aiGaps: string[];
  aiSummary: string | null;
  aiInterviewQuestions: string[];
  stage: ApplicationStage;
  appliedAt: string;
  updatedAt: string;
  candidate?: Candidate;
  job?: Job;
  interviewSlot?: InterviewSlot | null;
}

export interface InterviewSlot {
  id: string;
  jobId: string;
  candidateId: string;
  companyId: string;
  applicationId?: string | null;
  proposedTimes: string[];
  selectedTime?: string | null;
  status: string;
  meetingLink?: string | null;
  createdAt: string;
  candidate?: Candidate;
  job?: Job;
}

export interface Analytics {
  totalApplicants: number;
  hiredRate: number;
  avgTimeToHire: number;
  topSource: string;
  applicantsOverTime: { date: string; count: number }[];
  stageFunnel: { stage: string; count: number }[];
  jobsActive: number;
  conversionRate: number;
  stageCounts: Record<string, number>;
}
