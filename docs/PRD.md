# NoticeLens AI — Product Requirements Document (PRD)

**Version:** 1.0  
**Status:** Hackathon MVP specification  
**Product:** NoticeLens AI  
**Tagline:** Your campus, decoded. Your opportunities, discovered.

## 1. Product summary

NoticeLens AI is a campus information intelligence platform. Students upload or forward university notices, circulars, event posters, PDFs and screenshots. The application uses Google Gemini to interpret the source, extract structured facts, explain eligibility and actions, and turn relevant dates into trackable opportunities.

The product addresses fragmented campus communication: important information is spread across PDFs, screenshots, email messages, portals and informal groups. Students may overlook deadlines, misunderstand eligibility, or spend time manually reading lengthy notices.

NoticeLens AI is not an official university authority. It must preserve source context, show the original document, identify uncertainty and encourage users to verify critical details against the source.

## 2. Problem statement

Students receive high volumes of unstructured campus information. Existing channels are fragmented and usually do not provide:
- One searchable place for notices and opportunities.
- Consistent extraction of deadlines, eligibility, venue, organizer and required actions.
- A way to ask natural-language questions grounded in a specific notice.
- A personalized view of relevant opportunities and upcoming deadlines.

## 3. Target users and personas

### Primary: University student
Needs to discover events, workshops, internships, competitions, scholarships and academic announcements without checking multiple channels.

### Secondary: Student club / event coordinator
Needs to publish clear information and reduce repeated questions. This is a future role, not required for the first MVP.

### Tertiary: Campus administrator
May eventually manage verified official notices. Administrative approval workflows are out of MVP scope.

## 4. Product goals

1. Convert a supported notice into structured information in under a minute under normal conditions.
2. Make the original source and extracted information visible together.
3. Let a student ask questions about a notice and receive answers grounded in that notice.
4. Make dates and required actions easy to save and track.
5. Demonstrate meaningful, visible use of Google Gemini API.
6. Deliver a stable, judge-ready demo with a public source-code repository and working deployed demo if feasible.

## 5. Non-goals for the hackathon MVP

- Replacing the university's official ERP, LMS, email or notice portal.
- Automatically submitting applications or registering students for events.
- Guaranteeing eligibility or opportunity authenticity.
- Full WhatsApp, Gmail or university portal integrations.
- Multi-campus enterprise administration.
- Native mobile apps.
- Complex recommendation models trained on student data.

## 6. Core user stories and acceptance criteria

### US-01: Upload a notice
As a student, I can upload a PDF, PNG or JPEG notice so that I can understand it.

Acceptance criteria:
- Accept only configured MIME types and enforce a configurable file-size limit.
- Reject unsupported or empty files with a clear message.
- Show upload and processing states.
- Preserve the original file in private object storage when cloud storage is enabled.
- Never expose a private storage object through a public bucket URL.

### US-02: Extract notice information
As a student, I want the system to extract important fields so that I do not need to read the entire notice first.

Acceptance criteria:
- Extract title, category, organizer, summary, description, event/application dates, venue or mode, eligibility, required actions, source contact/link and confidence/uncertainty notes.
- Return schema-validated JSON.
- Use `null` or an explicit unknown state for information not present; never invent missing dates or eligibility.
- Display the extracted result alongside the source document.
- Allow the user to correct extracted fields.

### US-03: Ask questions about a notice
As a student, I can ask a question about the uploaded notice.

Acceptance criteria:
- Questions are answered using the selected notice's extracted content and source context.
- If the answer is not present, the assistant says it cannot determine the answer from the notice.
- The answer references relevant extracted sections or page/context where available.
- Do not answer unrelated questions as though they were supported by the notice.

### US-04: Save an opportunity
As a student, I can save a notice to my list.

Acceptance criteria:
- Save and unsave actions work.
- Saved items remain after refresh when persistence is enabled.
- The UI clearly distinguishes saved notices.

### US-05: Track deadlines
As a student, I can see upcoming deadlines extracted from notices.

Acceptance criteria:
- Dates are stored in ISO 8601 form where possible.
- Date precision and timezone ambiguity are preserved.
- Unknown dates are not converted into guessed dates.
- Dashboard shows upcoming, overdue and undated items separately.

### US-06: Search and filter
As a student, I can search notices by keyword and filter by category or date.

Acceptance criteria:
- Search works against title, summary, organizer and extracted text.
- Filters can be combined and cleared.
- Empty states are informative.

### US-07: Personalize opportunities
As a student, I can optionally provide interests, course/major and year to see relevant notices.

Acceptance criteria:
- Personalization is optional and transparent.
- A match explanation is shown.
- The MVP uses explainable rules/LLM reasoning over provided profile fields; it does not claim a trained recommendation model.
- Users can edit or clear their profile.

## 7. MVP scope and prioritization

### P0 — must work in the live demo
- Responsive dashboard.
- Upload PDF/image.
- Gemini extraction into validated structured fields.
- Notice detail view with source preview.
- Notice-grounded Q&A.
- Save notice.
- Upcoming deadline view.
- Sample notice/demo mode for reliable judging.
- Loading, error and empty states.
- README, architecture diagram and reproducible setup.

### P1 — implement if time permits
- User profile and explainable opportunity matching.
- Authentication using Amazon Cognito.
- Persistent user-specific saved notices.
- Search/filter improvements.
- Admin/verified-source badge workflow.

### P2 — future roadmap
- Email ingestion and integrations.
- Calendar export/reminders.
- Multilingual translation and summaries.
- Club/organizer publishing portal.
- Campus-wide analytics and moderation.

## 8. Differentiation and innovation

NoticeLens AI should demonstrate more than generic summarization:
- Structured extraction into actionable opportunity records.
- Notice-grounded Q&A with an explicit “not found in source” behavior.
- Explainable student-opportunity matching.
- Deadline normalization with uncertainty handling.
- Source traceability: users can inspect the original notice and compare extracted facts.
- A visible correction/feedback loop to improve data quality.

## 9. Success metrics for the demo

Measure and report honestly:
- Number of sample notices successfully processed.
- Field-level extraction correctness on a manually reviewed test set.
- Q&A groundedness on a small set of known-answer questions.
- Median processing time during testing.
- Percentage of extracted dates correctly normalized.
- Number of user corrections accepted.

Do not fabricate user counts, accuracy percentages or testimonials. If only a small test set is available, disclose its size.

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Gemini hallucinates missing details | Strict schema, null for unknown, source-grounded prompt, user verification |
| Poor scan quality | Show low-confidence warning; allow re-upload or manual correction |
| API quota or network failure | Sample demo notices, retries with limits, clear fallback message |
| Sensitive information in uploads | Private storage, short retention policy, delete action, avoid unnecessary personal data |
| Exposed Gemini key | Backend-only secret, environment/Secrets Manager, never ship key to browser |
| Unverified or outdated notices | Show source and upload time; label as user-provided, not officially verified |
| Time pressure | P0-first delivery and scope freeze |

## 11. Hackathon submission alignment

The organizer's email for MLH Hack Days LPU specifies:
- Required: Project Name, Source Code URL and Technologies Used.
- Description and AI APIs/models are also requested.
- Live Demo URL is optional.
- One submission per team.
- Save a draft first and invite teammates before final submission.
- Featured prize category: Best Use of the Google Gemini API.

Submission strategy:
- Make Gemini's role essential and demonstrable in the main workflow.
- Include a concise problem/solution description, technology list, exact Gemini use cases, public repository and working demo.
- Submit one coordinated entry for the team.
- Do not claim the project meets judging criteria that were not provided in the organizer email.

## 12. Definition of done

The MVP is ready when a new user can open the deployed or local app, upload a sample notice, see validated structured extraction, ask at least three source-grounded questions, save the notice, see its deadline, and complete the flow without a developer manually editing database records. A fallback demo path must work if external API access fails.
