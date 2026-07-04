# Task 2-a — backend-auth-jobs-agent

## Scope
Auth + Jobs + Applicants stage/report API routes (Next.js 16 App Router Route Handlers).

## Files Created (13)
| Route | File | Methods |
|---|---|---|
| Company register | `src/app/api/auth/company/register/route.ts` | POST |
| Company login | `src/app/api/auth/company/login/route.ts` | POST |
| Candidate register | `src/app/api/auth/candidate/register/route.ts` | POST |
| Candidate login | `src/app/api/auth/candidate/login/route.ts` | POST |
| Current user | `src/app/api/auth/me/route.ts` | GET |
| Logout | `src/app/api/auth/logout/route.ts` | POST |
| Jobs list/create | `src/app/api/jobs/route.ts` | GET, POST |
| Jobs by company | `src/app/api/jobs/company/route.ts` | GET |
| Job detail/update/delete | `src/app/api/jobs/[id]/route.ts` | GET, PUT, DELETE |
| Apply to job | `src/app/api/jobs/[id]/apply/route.ts` | POST |
| Job applicants | `src/app/api/jobs/[id]/applicants/route.ts` | GET |
| Update stage | `src/app/api/applicants/[id]/stage/route.ts` | PUT |
| Applicant report | `src/app/api/applicants/[id]/report/route.ts` | GET |

## Foundation libs consumed (no recreation)
- `@/lib/db` — Prisma client
- `@/lib/auth` — hashPassword, comparePassword, signToken, AUTH_COOKIE, cookieOptions
- `@/lib/session` — requireCompany, requireCandidate, requireUser, authErrorResponse, AuthError
- `@/lib/json` — parseJsonArray, parseJsonObject, stringifyJsonArray
- `@/lib/ai` — scoreCandidate, ParsedResume

## Key conventions
- JSON arrays (skills, experience, education, aiStrengths, aiGaps, aiInterviewQuestions): stored as String, `parseJsonArray` on read, `stringifyJsonArray` on write
- `parsedResume`: stored as String JSON object, `parseJsonObject` on read, `JSON.stringify` on write
- Company relation: always selected without `password`
- Auth errors: `authErrorResponse(err)` pattern; AuthError thrown by require* helpers
- Status codes: 200 ok, 201 created, 400 bad, 401 unauth, 403 forbidden, 404 not found, 409 conflict
- Free-plan (isPro=false) limited to 3 jobs — enforced on POST /api/jobs (403 with message)

## Apply endpoint AI integration
`/api/jobs/[id]/apply` builds a ParsedResume-like object from candidate profile (merging parsedResume if present), calls `scoreCandidate(job, candidateData)` inside try/catch. On AI failure: `aiScore=null`, `aiSummary="AI scoring unavailable"`, empty arrays. Stores result, returns application with parsed arrays.

## Live-tested with seed data
- Company/candidate login → cookie set, user object correct (no password, parsed arrays)
- `/api/auth/me` for both roles works (company: fresh fetch w/o password; candidate: parsed arrays + parsedResume object)
- `/api/jobs` GET filters: `search`, `location`, `remote`, `type`, `minSalary`, `maxSalary`, `skills` (comma-separated) — all verified
- `/api/jobs/company` GET returns `applicantCount` via `_count.applications`
- Free-plan limit: 4th job POST returns `403 { error: "Free plan limited to 3 job posts. Upgrade to Pro for unlimited." }`
- `/api/jobs/[id]` GET/PUT/DELETE: ownership enforced (403 on чужие jobs)
- `/api/jobs/[id]/apply`: Alice scored 75 (with strengths/gaps/summary from real AI call) for Frontend Engineer role
- Duplicate apply → 409 Conflict
- `/api/jobs/[id]/applicants`: candidate JSON fields parsed in response
- `/api/applicants/[id]/stage` PUT: validates against allowed list (400 on invalid); ownership enforced (403)
- `/api/applicants/[id]/report` GET: returns `{ application, candidate, job }` with all JSON parsed
- `/api/auth/logout`: sets expired cookie, returns `{ ok: true }`
- Company register: 201 + cookie; duplicate email → 400; short password → 400

## Quality gates
- `bun run lint` → 0 errors
- `bunx tsc --noEmit` → 0 errors in my files (remaining errors are in other agents' files: interview-slots/route.ts, upload/route.ts, examples/, skills/)

## Notes for next agent (2-b)
- All auth/job/applicant endpoints assume the existing foundation libs (auth, session, json, ai, db) remain stable
- Stage validation whitelist: `applied | screening | interview | offer | hired | rejected`
- Application model has denormalized `companyId` for fast analytics — populated at apply time from `job.companyId`
- `aiInterviewQuestions` defaults to `"[]"` on apply (your interview-questions generation route can populate it later)
- The candidate object returned from `/api/auth/me` (candidate) and `/api/applicants/[id]/report` includes `parsedResume` as object (or null) — frontend types in `src/lib/api-client.ts` already reflect this shape
