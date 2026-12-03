# NoticeLens AI — Implementation Plan

**Version:** 1.0  
**Execution model:** Antigravity primary implementation workspace; Kiro for spec-driven review and task verification.

## 1. Delivery strategy

Build a narrow, complete vertical slice first. Do not build every screen before proving the Gemini workflow.

### Vertical slice
Upload one supported notice → Gemini extracts structured data → backend validates it → notice is saved → UI displays the source and extracted facts → user asks a grounded question → user saves the notice → deadline appears.

## 2. Phase plan

### Phase 0 — Workspace and project controls
Tasks:
- Create Git repository and branch strategy.
- Create React/Vite/TypeScript frontend.
- Create backend workspace and shared API contracts.
- Add `.env.example`, `.gitignore`, linting and formatting.
- Add `docs/` and place the six planning documents there.
- Add README with setup and architecture.
- Configure Antigravity project instructions.
- Create Kiro spec from PRD/TRD and review generated requirements/design/tasks.

Exit criteria:
- Clean install works.
- No secrets in repository.
- Team can run frontend and backend locally.

### Phase 1 — UI foundation and demo data
Tasks:
- Build responsive app shell and navigation.
- Build dashboard with clearly labelled sample data.
- Build upload page and notice detail layout.
- Build saved and deadlines views.
- Implement loading/error/empty states.
- Add a deterministic sample notice and precomputed extraction.

Exit criteria:
- App is navigable and visually consistent.
- Demo path works without Gemini/network.

### Phase 2 — Gemini extraction
Tasks:
- Create backend Gemini service using `@google/genai`.
- Load API key from backend environment or AWS Secrets Manager.
- Define strict extraction schema.
- Implement PDF/image input path.
- Implement prompt that treats document as untrusted content.
- Validate model output with Zod.
- Normalize dates without guessing.
- Persist extracted notice.
- Add bounded retry and useful error states.

Exit criteria:
- At least three different sample notices processed.
- Required fields checked against manually reviewed expected results.
- Missing dates remain missing.
- Gemini key is never exposed to browser.

### Phase 3 — Grounded Q&A
Tasks:
- Create question endpoint scoped to a notice.
- Pass only selected notice context.
- Add answerable/unanswerable response schema.
- Return evidence snippets.
- Add suggested questions and chat UI.
- Test supported and unsupported questions.

Exit criteria:
- Correct answers cite source evidence.
- Unsupported questions return a clear not-specified answer.
- No cross-notice context leakage.

### Phase 4 — Persistence and user actions
Tasks:
- Implement save/unsave.
- Implement notice list/detail/edit/delete.
- Generate deadline records from valid date fields.
- Implement search and category filters.
- Add optional profile and explainable matching if time permits.

Exit criteria:
- Refresh preserves records in deployed environment.
- Ownership is enforced when authentication is enabled.
- Date precision is preserved.

### Phase 5 — AWS deployment
Tasks:
- Confirm AWS region, budget and service availability.
- Create private upload S3 bucket.
- Deploy API Gateway and Lambda using SAM/CloudFormation.
- Create DynamoDB tables.
- Store Gemini key securely.
- Deploy frontend to S3 and distribute through CloudFront.
- Configure CORS, HTTPS, environment variables and IAM.
- Add CloudWatch logs and retention.
- Test deployed endpoints.

Exit criteria:
- Public frontend URL works.
- API health check works.
- Upload/analyze/Q&A flow works in cloud.
- No public upload bucket or exposed secrets.
- AWS costs/budget alarms reviewed.

### Phase 6 — QA, judging and submission
Tasks:
- Run end-to-end test from a clean browser.
- Test mobile and desktop.
- Test malformed file, large file, bad scan, missing date, Gemini quota/network failure.
- Record a short demo video as backup.
- Prepare architecture diagram and README.
- Capture honest test metrics.
- Confirm all team members are included in one MLH submission draft.
- Add repository URL, technologies, concise description, Gemini API use and live demo URL.
- Finalize submission before organizer deadline.

Exit criteria:
- A judge can complete the main demo without developer intervention.
- README setup instructions work on a fresh machine.
- Source repository is accessible to judges.
- Submission fields are complete.

## 3. Hackathon timeboxing

For a same-day build, prioritize in this order:
1. Working Gemini extraction on one PDF and one image.
2. Notice detail page with source evidence.
3. Grounded Q&A including an unsupported-question test.
4. Save and deadline flow.
5. AWS deployment if time and account permissions allow.
6. README, demo and MLH submission.

Do not spend the deadline window polishing animations while core AI functionality is incomplete.

## 4. Definition of done by feature

| Feature | Done when |
|---|---|
| Upload | Valid PDF/image accepted; invalid file rejected |
| Extraction | Schema-valid fields shown; unknowns remain unknown |
| Q&A | Context-grounded response and evidence shown |
| Save | Save/unsave state persists |
| Deadline | Valid date appears in tracker without timezone drift |
| Search | Search and category filter work together |
| AWS | Frontend and API accessible; storage private |
| Security | No API key in client or Git; object ownership checked |
| Demo | Main journey completes; sample fallback works |
| Submission | Required MLH fields and team invitation completed |

## 5. Team roles (adapt to actual team size)

- Product/demo owner: scope, story, judge presentation and submission.
- Frontend: React screens, responsive states and API integration.
- Backend/AI: Lambda handlers, Gemini prompts/schema and data persistence.
- Cloud/QA: AWS deployment, IAM, testing and demo reliability.

For a solo/small team, combine roles but keep the same checklist.

## 6. Git workflow

- `main`: stable demo-ready branch.
- `feat/frontend-shell`
- `feat/gemini-extraction`
- `feat/grounded-qa`
- `feat/aws-deployment`

Use small commits with descriptive messages. Never commit `.env`, credentials, uploaded personal notices or raw test data containing personal information.

## 7. Antigravity operating instructions

Use Antigravity to implement one phase at a time. Before each implementation:
1. Read the six documents.
2. Restate the task and affected files.
3. Identify assumptions and security impact.
4. Implement the smallest coherent change.
5. Run lint, typecheck and relevant tests.
6. Report changed files, commands run, test results and known gaps.
7. Do not claim a test passed unless it was actually executed.

## 8. Kiro workflow

Use Kiro Specs to translate this plan into requirements, design and tasks. Review generated tasks against the six documents before execution. Use Kiro for independent gap analysis, acceptance-criteria review and code review; avoid having Antigravity and Kiro edit the same files simultaneously.

## 9. Judge presentation structure (suggested)

1. Problem: important campus information is fragmented.
2. User: students miss opportunities and deadlines.
3. Solution: NoticeLens AI.
4. Live demo: upload → extract → ask → save → track.
5. Gemini: multimodal understanding, structured extraction and grounded Q&A.
6. AWS: secure serverless hosting, API, compute, storage and persistence.
7. Validation: show actual test cases and measured results.
8. Roadmap and impact.

## 10. Submission checklist from organizer email

- [ ] Project Name entered.
- [ ] Public Source Code URL entered.
- [ ] Technologies Used entered.
- [ ] Description completed.
- [ ] AI models/APIs listed, explicitly naming Google Gemini API and its actual use.
- [ ] Live Demo URL included if deployed.
- [ ] Draft saved.
- [ ] All teammates invited before final submit.
- [ ] One submission per team.
- [ ] Final submission completed before the deadline shown by MLH/organizer.
