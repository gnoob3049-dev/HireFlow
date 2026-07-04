import ZAI from "z-ai-web-dev-sdk";

/**
 * HireFlow AI Service
 *
 * Wraps z-ai-web-dev-sdk for all AI-powered features:
 * 1. Resume parsing (extract structured data)
 * 2. Candidate scoring (fit score 0-100)
 * 3. Interview question generation (per candidate per job)
 * 4. Resume analyzer (match resume vs job description)
 * 5. Cover letter generator
 */

let zaiInstance: Awaited<ReturnType<typeof ZAI.create>> | null = null;

async function getZAI() {
  if (!zaiInstance) {
    zaiInstance = await ZAI.create();
  }
  return zaiInstance;
}

/** Robustly extract a JSON object/array from an LLM response */
function extractJson<T = unknown>(text: string): T | null {
  if (!text) return null;
  // Try direct parse first
  try {
    return JSON.parse(text) as T;
  } catch {
    // fall through
  }
  // Strip markdown code fences
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]) as T;
    } catch {
      // fall through
    }
  }
  // Find the first { or [ and the matching last } or ]
  const start = text.search(/[{[]/);
  if (start === -1) return null;
  const opener = text[start];
  const closer = opener === "{" ? "}" : "]";
  const end = text.lastIndexOf(closer);
  if (end === -1 || end < start) return null;
  const slice = text.slice(start, end + 1);
  try {
    return JSON.parse(slice) as T;
  } catch {
    return null;
  }
}

async function chat(systemPrompt: string, userPrompt: string): Promise<string> {
  const zai = await getZAI();
  const completion = await zai.chat.completions.create({
    messages: [
      { role: "assistant", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    thinking: { type: "disabled" },
  });
  return completion.choices[0]?.message?.content ?? "";
}

// ===== Types =====

export interface ParsedResume {
  name: string;
  email: string;
  phone: string;
  skills: string[];
  experience: { company: string; title: string; years: number }[];
  education: { degree: string; institution: string }[];
  totalYearsExperience: number;
}

export interface CandidateScore {
  score: number;
  strengths: string[];
  gaps: string[];
  summary: string;
}

export interface ResumeAnalysis {
  score: number;
  strengths: string[];
  gaps: string[];
  suggestions: string[];
}

// ===== 1. Resume Parsing =====

export async function parseResume(resumeText: string): Promise<ParsedResume> {
  const system =
    "You are an expert resume parser. Extract structured data from resume text. Return ONLY valid JSON with no markdown, no explanation. Use empty strings/arrays for missing data.";
  const user = `Extract structured data from this resume text. Return JSON with exactly these fields:
{ "name": string, "email": string, "phone": string, "skills": [String], "experience": [{ "company": string, "title": string, "years": number }], "education": [{ "degree": string, "institution": string }], "totalYearsExperience": number }

Resume text:
${resumeText}`;

  const raw = await chat(system, user);
  const parsed = extractJson<ParsedResume>(raw);
  if (!parsed) {
    return {
      name: "",
      email: "",
      phone: "",
      skills: [],
      experience: [],
      education: [],
      totalYearsExperience: 0,
    };
  }
  return {
    name: parsed.name ?? "",
    email: parsed.email ?? "",
    phone: parsed.phone ?? "",
    skills: Array.isArray(parsed.skills) ? parsed.skills : [],
    experience: Array.isArray(parsed.experience) ? parsed.experience : [],
    education: Array.isArray(parsed.education) ? parsed.education : [],
    totalYearsExperience: parsed.totalYearsExperience ?? 0,
  };
}

// ===== 2. Candidate Scoring =====

export async function scoreCandidate(
  jobRequirements: { title: string; description: string; skills: string[] },
  candidateData: ParsedResume & { bio?: string; name: string },
): Promise<CandidateScore> {
  const system =
    "You are an expert technical recruiter AI. Score candidate fit for a job. Return ONLY valid JSON with no markdown.";
  const user = `Score this candidate's fit for this job from 0-100.

Job title: ${jobRequirements.title}
Job description: ${jobRequirements.description}
Job requires skills: ${jobRequirements.skills.join(", ")}

Candidate name: ${candidateData.name}
Candidate bio: ${candidateData.bio ?? "N/A"}
Candidate skills: ${candidateData.skills.join(", ")}
Candidate experience: ${JSON.stringify(candidateData.experience)}
Candidate education: ${JSON.stringify(candidateData.education)}
Total years experience: ${candidateData.totalYearsExperience}

Return JSON with exactly these fields:
{ "score": number (0-100), "strengths": [String] (3-5 items), "gaps": [String] (2-4 items), "summary": String (2-3 sentences) }`;

  const raw = await chat(system, user);
  const parsed = extractJson<CandidateScore>(raw);
  if (!parsed) {
    return {
      score: 50,
      strengths: ["Unable to determine"],
      gaps: ["Unable to determine"],
      summary: "AI scoring was unavailable. Please review manually.",
    };
  }
  // Clamp score
  parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score ?? 50)));
  parsed.strengths = Array.isArray(parsed.strengths) ? parsed.strengths : [];
  parsed.gaps = Array.isArray(parsed.gaps) ? parsed.gaps : [];
  parsed.summary = parsed.summary ?? "";
  return parsed;
}

// ===== 3. Interview Questions =====

export async function generateInterviewQuestions(
  job: { title: string; description: string; skills: string[] },
  candidate: ParsedResume & { name: string; bio?: string },
): Promise<string[]> {
  const system =
    "You are an expert interviewer AI. Generate tailored interview questions. Return ONLY a JSON array of question strings, no markdown.";
  const user = `Generate 8 interview questions tailored to this specific candidate for this specific role.
- 5 technical questions based on their skills and the job requirements
- 3 behavioral questions based on their background

Job title: ${job.title}
Job description: ${job.description}
Job requires skills: ${job.skills.join(", ")}

Candidate name: ${candidate.name}
Candidate skills: ${candidate.skills.join(", ")}
Candidate experience: ${JSON.stringify(candidate.experience)}
Candidate education: ${JSON.stringify(candidate.education)}

Return a JSON array of exactly 8 question strings.`;

  const raw = await chat(system, user);
  // Try array parse
  try {
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) return arr.map(String).slice(0, 8);
  } catch {
    // fall through
  }
  const parsed = extractJson<string[]>(raw);
  if (parsed && Array.isArray(parsed)) return parsed.slice(0, 8);
  return [
    "Tell me about your background and experience relevant to this role.",
    "What interests you most about this position?",
    "Describe a challenging project you worked on recently.",
    "How do you stay current with new technologies in your field?",
    "Tell me about a time you had to work under a tight deadline.",
    "How do you approach debugging a complex issue?",
    "Describe your experience working in a team environment.",
    "What are your salary expectations and availability?",
  ];
}

// ===== 4. Resume Analyzer (candidate feature) =====

export async function analyzeResume(
  resumeText: string,
  jobDescription: string,
): Promise<ResumeAnalysis> {
  const system =
    "You are an expert career coach AI. Compare a resume to a job description. Return ONLY valid JSON with no markdown.";
  const user = `Compare this resume to this job description. Give a match score 0-100, list top 3 matching strengths, top 3 skill gaps, and 5 specific suggestions to improve the resume for this role.

Return JSON with exactly these fields:
{ "score": number (0-100), "strengths": [String] (3 items), "gaps": [String] (3 items), "suggestions": [String] (5 items) }

Job description:
${jobDescription}

Resume:
${resumeText}`;

  const raw = await chat(system, user);
  const parsed = extractJson<ResumeAnalysis>(raw);
  if (!parsed) {
    return {
      score: 50,
      strengths: ["Unable to analyze"],
      gaps: ["Unable to analyze"],
      suggestions: ["Please try again with more detailed input."],
    };
  }
  parsed.score = Math.max(0, Math.min(100, Math.round(parsed.score ?? 50)));
  parsed.strengths = Array.isArray(parsed.strengths) ? parsed.strengths : [];
  parsed.gaps = Array.isArray(parsed.gaps) ? parsed.gaps : [];
  parsed.suggestions = Array.isArray(parsed.suggestions)
    ? parsed.suggestions
    : [];
  return parsed;
}

// ===== 5. Cover Letter Generator =====

export async function generateCoverLetter(
  jobDescription: string,
  candidateData: {
    name: string;
    bio?: string;
    skills: string[];
    experience: { company: string; title: string; years: number }[];
    education: { degree: string; institution: string }[];
  },
  companyName?: string,
): Promise<string> {
  const system =
    "You are an expert cover letter writer. Write a compelling, professional, tailored cover letter. Return ONLY the letter text (no markdown, no preamble).";
  const user = `Write a tailored cover letter for this candidate applying to this job.

Candidate name: ${candidateData.name}
Candidate skills: ${candidateData.skills.join(", ")}
Candidate experience: ${JSON.stringify(candidateData.experience)}
Candidate education: ${JSON.stringify(candidateData.education)}
Candidate bio: ${candidateData.bio ?? "N/A"}
${companyName ? `Company name: ${companyName}` : ""}

Job description:
${jobDescription}

Write a polished 3-4 paragraph cover letter. Start with "Dear Hiring Manager," and end with a professional closing. Make it specific to the role and highlight the candidate's most relevant qualifications.`;

  return chat(system, user);
}
