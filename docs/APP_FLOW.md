# NoticeLens AI — Application Flow

**Version:** 1.0

## 1. Navigation map

```mermaid
flowchart TD
  A[Landing / Welcome] --> B{User mode}
  B -->|Demo| C[Dashboard]
  B -->|Sign in, if auth enabled| D[Authentication]
  D --> C
  C --> E[Upload Notice]
  C --> F[Browse Notices]
  C --> G[Saved Notices]
  C --> H[Deadlines]
  C --> I[Profile / Preferences]
  E --> J[Validate File]
  J -->|Invalid| K[Validation Error]
  J -->|Valid| L[Upload / Processing]
  L --> M[Gemini Extraction]
  M -->|Success| N[Notice Review]
  M -->|Failure| O[Retry / Demo Sample]
  O --> M
  N --> P[Notice Detail]
  P --> Q[Ask Gemini]
  P --> R[Save / Unsave]
  P --> S[Edit Extracted Fields]
  S --> P
  Q --> T[Grounded Answer + Evidence]
  G --> P
  H --> P
  F --> P
```

## 2. First-time user journey

1. User opens NoticeLens AI.
2. Landing page explains the product and privacy note.
3. User enters demo mode or signs in if Cognito is enabled.
4. Dashboard presents:
   - Notices processed.
   - Saved opportunities.
   - Upcoming deadlines.
   - Recommended opportunities (only if profile data exists).
5. Primary call to action: “Analyze a notice”.

## 3. Notice upload flow

1. User selects PDF, PNG or JPEG, or drags a file into the upload area.
2. UI displays filename, type and size.
3. Client performs preliminary checks.
4. User confirms upload.
5. Backend validates file metadata and authorization.
6. File is uploaded to private S3 storage.
7. UI shows stages: Uploading → Reading notice → Extracting details → Ready.
8. Backend invokes Gemini and validates the response against the extraction schema.
9. If successful, the notice record is saved.
10. User lands on the Review screen.

Error branches:
- Unsupported file: show allowed formats.
- File too large: show configured maximum.
- Unreadable scan: ask for a clearer file; retain no fabricated result.
- Gemini quota/network error: retry once or load a sample notice; make fallback explicit.
- Invalid structured output: perform one bounded repair/validation attempt, then show a recoverable error.

## 4. Review and notice detail flow

The Review screen displays:
- Original document preview.
- Extracted title and category.
- Organizer and summary.
- Event date and registration deadline as separate fields.
- Venue/mode.
- Eligibility.
- Required actions.
- Source links/contact details.
- Uncertainties and missing fields.

User actions:
- Confirm extracted details.
- Edit a field.
- Save notice.
- Ask a question.
- Delete notice.

Show “AI-extracted — please verify against original source” near the extracted content.

## 5. Ask Gemini flow

1. User opens Ask about this notice.
2. User enters a question.
3. Backend loads only the selected notice's context.
4. Backend sends the question and context to Gemini.
5. Gemini returns answerable status, answer and evidence references.
6. UI renders answer with evidence.
7. If answer is not in the source, UI clearly says the notice does not specify it.

Example:
- Question: “What is the last date to register?”
- Supported answer: exact extracted registration deadline, with source evidence.
- Unsupported question: “Will I definitely win?” → explain that the notice cannot establish this.

## 6. Save and deadline flow

- Save action adds the notice to the user's saved list.
- If a valid deadline exists, it appears in the deadline view.
- Deadline view groups items into Upcoming, Due soon, Past and Date not specified.
- Date-only values should not be silently shifted by timezone conversion.
- Users can remove saved notices or mark an action complete.

## 7. Search and discovery flow

1. User enters a keyword or selects a category.
2. Search applies to title, organizer, summary and extracted text.
3. User opens a result.
4. User can save, ask a question or inspect the original source.
5. Optional profile matching displays “Why this matches” with explicit reasons.

## 8. User profile and matching flow

Optional profile fields:
- Major/course.
- Study year.
- Interests.
- Preferred opportunity categories.

Matching must:
- Be opt-in.
- Explain its reasons.
- Avoid sensitive attributes.
- Not label a user eligible unless all stated criteria are satisfied.
- Show “Check official eligibility” where the notice is ambiguous.

## 9. Admin / trusted-source future flow

Not required for MVP:
- Coordinator submits notice.
- Admin reviews source and issuer.
- Admin approves/rejects.
- Approved notice receives a verified-source label with review timestamp.
- Never show a verified badge merely because Gemini extracted the document.

## 10. Critical UI states

Every asynchronous flow must support:
- Initial.
- Loading.
- Success.
- Empty.
- Validation error.
- Network/API error.
- Retry.
- Partial extraction.
- Deleted/expired resource.

## 11. Demo journey for judges (2–3 minutes)

1. Open the deployed dashboard.
2. Explain the fragmented-notice problem in one sentence.
3. Upload a real sample campus notice.
4. Show Gemini extracting deadline, eligibility, venue and actions.
5. Ask a question whose answer is present.
6. Ask a question whose answer is absent and show the grounded refusal.
7. Save the opportunity and show it in the deadline tracker.
8. Explain the AWS and Gemini architecture briefly.
9. Close with measured test results and the repository link.
