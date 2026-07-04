# Task 2-b — AI + Stripe (simulated) + Analytics + Interview slots + Upload APIs

**Agent**: Subagent (backend route builder)
**Task ID**: 2-b
**Scope**: Build backend Next.js Route Handlers for HireFlow AI features, simulated Stripe billing, company analytics, interview slots, and file uploads.

## Routes built (11 files)

1. `src/app/api/upload/route.ts` (POST) — multipart file upload. Saves to `public/uploads/<ts>-<sanitized>`, returns `/uploads/<filename>`. For `type=resume` (candidate): extracts text (UTF-8; PDFs detected via `%PDF` magic and stored with placeholder note), calls `parseResume(text)`, updates `resumeUrl`/`resumeText`/`parsedResume`, and merges parsed skills into candidate's `skills` field when empty. For `type=logo` (company-only): saves file and updates `company.logo`.

2. `src/app/api/ai/analyze-resume/route.ts` (POST) — candidate-only. Uses candidate's `resumeText` or builds a text fallback from profile (name/bio/skills/experience/education). Calls `analyzeResume(resumeText, jobDescription)`; returns `{ analysis }` with score/strengths/gaps/suggestions. 400 if no resume and empty profile.

3. `src/app/api/ai/cover-letter/route.ts` (POST) — candidate-only. Parses skills/experience/education from candidate profile and calls `generateCoverLetter(jobDescription, candidateData, companyName)`. Returns `{ coverLetter }`.

4. `src/app/api/ai/interview-questions/[appId]/route.ts` (POST) — company-only, **Pro-gated** (403 if `!isPro`). Verifies `application.companyId === session.id`. Returns cached `aiInterviewQuestions` if non-empty unless `?force=1`. Otherwise builds candidate data from JSON fields and calls `generateInterviewQuestions(job, candidate)`, persists, returns `{ questions }`.

5. `src/app/api/stripe/create-checkout/route.ts` (POST) — simulated Stripe. Activates Pro immediately, sets `stripeCustomerId=cus_sim_<id>` and `stripeSubscriptionId=sub_sim_<id>`. Returns `{ ok, simulated: true, sessionId: "cs_sim_<ts>", url: null, message }`.

6. `src/app/api/stripe/portal/route.ts` (GET) — simulated. Returns `{ url: null, simulated: true, isPro, message }`.

7. `src/app/api/stripe/webhook/route.ts` (POST) — reads raw body via `request.text()`, JSON.parses, and on `customer.subscription.deleted` finds company by `stripeCustomerId` and downgrades to `isPro=false`. Logs all events. Returns `{ received: true }`. No auth (webhooks are external).

8. `src/app/api/stripe/cancel/route.ts` (POST) — company-only. Sets `isPro=false`, clears `stripeSubscriptionId`. Returns `{ ok, isPro: false }`.

9. `src/app/api/analytics/company/route.ts` (GET) — company-only. Computes: `totalApplicants`, `jobsActive`, `hiredRate`, `avgTimeToHire` (days, 1-decimal), `topSource` (job title with most applicants or "Direct"), `conversionRate`, `stageCounts` (all 6 stages), `stageFunnel` (5-stage pipeline excluding rejected), `applicantsOverTime` (30-day series, `YYYY-MM-DD`).

10. `src/app/api/interview-slots/route.ts` (POST + GET) — POST: company-only; verifies job ownership; creates slot with status=`pending` and auto-generated `meet.example.com/<random>` meeting link; serializes with parsed `proposedTimes`. GET: works for both roles; company sees own slots, candidate sees own slots; includes parsed candidate + job + company relations.

11. `src/app/api/interview-slots/[id]/route.ts` (GET + PUT) — GET: single slot with access check. PUT: candidate may only set `selectedTime` (validated against `proposedTimes`) and status=`scheduled`; company may update `status`/`meetingLink`/`proposedTimes`/`selectedTime`; ownership verified for each.

## Conventions followed
- All JSON-array fields parsed via `parseJsonArray<T>` before serialization in responses; written via `stringifyJsonArray`.
- Candidate objects in responses never include `password`; `skills`/`experience`/`education` are returned as parsed arrays.
- Dates returned as ISO strings.
- Auth via `requireCompany`/`requireCandidate`/`requireUser`/`getSession`; errors via `authErrorResponse`.
- 400/401/403/404/500 status codes used appropriately. `bad()` / `notFound()` helpers defined per file.
- Pro-gating enforced for AI interview questions via `AuthError` 403.

## Smoke tests (curl, no auth cookie)
- `GET /api/interview-slots` → 401 ✓
- `GET /api/analytics/company` → 401 ✓
- `GET /api/stripe/portal` → 401 ✓
- `POST /api/ai/analyze-resume` → 401 ✓
- `POST /api/upload` → 401 ✓
- `POST /api/stripe/create-checkout` → 401 ✓
- `POST /api/stripe/webhook` (`{}`) → 200 ✓ (unauthenticated by design)
- `GET /api/interview-slots/abc123` → 401 ✓

## Lint
`bun run lint` — passes with no errors or warnings in our files.

## Files created
```
src/app/api/upload/route.ts
src/app/api/ai/analyze-resume/route.ts
src/app/api/ai/cover-letter/route.ts
src/app/api/ai/interview-questions/[appId]/route.ts
src/app/api/stripe/create-checkout/route.ts
src/app/api/stripe/portal/route.ts
src/app/api/stripe/webhook/route.ts
src/app/api/stripe/cancel/route.ts
src/app/api/analytics/company/route.ts
src/app/api/interview-slots/route.ts
src/app/api/interview-slots/[id]/route.ts
```

## Notes / issues
- PDF text extraction is best-effort (no PDF parser installed): `%PDF` magic detected and a placeholder note is stored when text is not extractable. PDF parsing library can be added later if needed.
- The simulated Stripe webhook has no signature verification (by design — production would verify the Stripe-Signature header).
- InterviewSlot.applicationId is unique in schema; creating a duplicate slot for the same application will throw a Prisma unique-constraint error (returns 500). The frontend should check for an existing slot before creating a new one, or we can add a 409 handler later.
- All routes use the `params: Promise<{...}>` Next.js 16 convention (async params awaited).
