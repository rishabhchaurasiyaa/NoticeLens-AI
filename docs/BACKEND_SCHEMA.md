# NoticeLens AI — Backend Schema and API Contracts

**Version:** 1.0  
**Database:** Amazon DynamoDB (proposed MVP)

## 1. Data principles

- Store source files in private S3; do not store binary documents in DynamoDB.
- Store extracted normalized fields separately from raw model output.
- Every notice has an owner or an explicit demo/public visibility scope.
- Use ISO 8601 timestamps for instants and `YYYY-MM-DD` for date-only deadlines.
- Keep unknown values null; never fabricate.
- Use generated IDs (UUID/ULID) and server-side timestamps.
- Store a source object key, not a public S3 URL.

## 2. Entity model

### User
```json
{
  "userId": "usr_01H...",
  "displayName": "Student",
  "email": "student@example.edu",
  "major": "Computer Science and Engineering",
  "studyYear": 2,
  "interests": ["hackathons", "internships", "workshops"],
  "createdAt": "2026-12-03T08:00:00Z",
  "updatedAt": "2026-12-03T08:00:00Z"
}
```
Authentication identity should come from verified Cognito claims when Cognito is enabled. Do not trust a client-supplied userId.

### Notice
```json
{
  "noticeId": "ntc_01H...",
  "ownerId": "usr_01H...",
  "visibility": "private",
  "status": "ready",
  "source": {
    "fileName": "hackathon-notice.pdf",
    "mimeType": "application/pdf",
    "sizeBytes": 245120,
    "s3ObjectKey": "uploads/usr_01H.../ntc_01H.../source.pdf",
    "uploadedAt": "2026-12-03T08:10:00Z"
  },
  "extracted": {
    "title": "Campus Innovation Challenge",
    "category": "hackathon",
    "organizer": "Student Innovation Cell",
    "summary": "A campus-level innovation event.",
    "description": null,
    "eventStart": null,
    "eventEnd": null,
    "registrationDeadline": "2026-12-10",
    "venue": "University campus",
    "mode": "in_person",
    "eligibility": ["Current university students"],
    "requiredActions": ["Complete the registration form"],
    "sourceLinks": [],
    "contactDetails": [],
    "uncertainties": ["The notice does not state the event end time."],
    "evidenceSnippets": [
      {
        "field": "registrationDeadline",
        "text": "Register by 10 December 2026",
        "page": 1
      }
    ]
  },
  "ai": {
    "provider": "google",
    "model": "gemini-3.8-flash",
    "schemaVersion": "1.0",
    "processedAt": "2026-12-03T08:10:14Z"
  },
  "createdAt": "2026-12-03T08:10:00Z",
  "updatedAt": "2026-12-03T08:10:14Z"
}
```

### SavedNotice
```json
{
  "userId": "usr_01H...",
  "noticeId": "ntc_01H...",
  "savedAt": "2026-12-03T08:20:00Z",
  "actionStatus": "not_started"
}
```

### Deadline
```json
{
  "deadlineId": "ddl_01H...",
  "userId": "usr_01H...",
  "noticeId": "ntc_01H...",
  "label": "Registration deadline",
  "date": "2026-12-10",
  "datePrecision": "day",
  "timezone": null,
  "status": "upcoming",
  "createdAt": "2026-12-03T08:10:14Z"
}
```

### Feedback
```json
{
  "feedbackId": "fb_01H...",
  "noticeId": "ntc_01H...",
  "userId": "usr_01H...",
  "field": "registrationDeadline",
  "oldValue": null,
  "newValue": "2026-12-10",
  "reason": "Corrected after checking original notice",
  "createdAt": "2026-12-03T08:30:00Z"
}
```

## 3. DynamoDB table design (MVP)

For a hackathon prototype, separate tables are easiest to reason about and demonstrate. Use on-demand billing and add indexes only for actual access patterns.

### `NoticeLens-Users`
- Partition key: `userId`
- Stores profile/preferences.
- Email uniqueness should be enforced by Cognito or a carefully designed lookup, not assumed from a scan.

### `NoticeLens-Notices`
- Partition key: `noticeId`
- Attributes: ownerId, visibility, status, source, extracted, ai, timestamps.
- GSI1: `ownerId` (partition) + `createdAt` (sort) for a user's recent notices.
- GSI2 optional: `visibility` (partition) + `createdAt` (sort) for curated demo/public notices.

### `NoticeLens-Saved`
- Partition key: `userId`
- Sort key: `noticeId`
- Attributes: savedAt, actionStatus.
- Query by user for saved notices.

### `NoticeLens-Deadlines`
- Partition key: `userId`
- Sort key: `date#deadlineId`
- Attributes: noticeId, label, datePrecision, status.
- Query upcoming deadlines for a user by date range.

### `NoticeLens-Feedback` (P1)
- Partition key: `noticeId`
- Sort key: `createdAt#feedbackId`.

If time is extremely limited, use a single DynamoDB table with explicit PK/SK patterns only if the team can implement and explain the access patterns correctly. Do not switch designs mid-build without updating this document.

## 4. API conventions

Base path: `/api/v1`  
Content type: `application/json` unless uploading binary data.  
All responses include a request ID where practical.

Success:
```json
{ "data": {}, "requestId": "req_..." }
```

Error:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The uploaded file type is not supported.",
    "details": []
  },
  "requestId": "req_..."
}
```

## 5. API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/api/v1/uploads/presign` | Validate metadata and create presigned upload URL |
| POST | `/api/v1/notices/analyze` | Analyze uploaded S3 object with Gemini |
| GET | `/api/v1/notices` | List user's notices |
| GET | `/api/v1/notices/{noticeId}` | Get notice details |
| PATCH | `/api/v1/notices/{noticeId}` | Correct extracted fields |
| DELETE | `/api/v1/notices/{noticeId}` | Delete notice and source object |
| POST | `/api/v1/notices/{noticeId}/questions` | Ask Gemini about one notice |
| PUT | `/api/v1/notices/{noticeId}/saved` | Save notice |
| DELETE | `/api/v1/notices/{noticeId}/saved` | Unsave notice |
| GET | `/api/v1/saved` | List saved notices |
| GET | `/api/v1/deadlines` | List deadlines |
| GET | `/api/v1/profile` | Get profile |
| PUT | `/api/v1/profile` | Update profile |

## 6. Request and response examples

### POST `/api/v1/uploads/presign`
Request:
```json
{
  "fileName": "notice.pdf",
  "mimeType": "application/pdf",
  "sizeBytes": 245120
}
```
Response:
```json
{
  "data": {
    "uploadUrl": "https://presigned-url",
    "objectKey": "uploads/usr_x/ntc_x/source.pdf",
    "noticeId": "ntc_x",
    "expiresInSeconds": 300
  },
  "requestId": "req_x"
}
```

### POST `/api/v1/notices/analyze`
Request:
```json
{
  "noticeId": "ntc_x",
  "objectKey": "uploads/usr_x/ntc_x/source.pdf"
}
```
Response:
```json
{
  "data": {
    "noticeId": "ntc_x",
    "status": "ready",
    "extracted": {
      "title": "Campus Innovation Challenge",
      "category": "hackathon",
      "registrationDeadline": "2026-12-10",
      "uncertainties": []
    }
  },
  "requestId": "req_x"
}
```

### POST `/api/v1/notices/{noticeId}/questions`
Request:
```json
{
  "question": "What is the registration deadline?"
}
```
Response:
```json
{
  "data": {
    "answerable": true,
    "answer": "The registration deadline is 10 December 2026.",
    "evidence": [
      {
        "field": "registrationDeadline",
        "text": "Register by 10 December 2026",
        "page": 1
      }
    ]
  },
  "requestId": "req_x"
}
```

Unsupported answer:
```json
{
  "data": {
    "answerable": false,
    "answer": "The notice does not specify the event end time.",
    "evidence": []
  },
  "requestId": "req_x"
}
```

## 7. Gemini extraction JSON contract

```json
{
  "title": "string",
  "category": "academic|hackathon|internship|workshop|scholarship|competition|event|other",
  "organizer": "string|null",
  "summary": "string",
  "description": "string|null",
  "eventStart": "string|null",
  "eventEnd": "string|null",
  "registrationDeadline": "string|null",
  "venue": "string|null",
  "mode": "in_person|online|hybrid|unknown",
  "eligibility": ["string"],
  "requiredActions": ["string"],
  "sourceLinks": ["string"],
  "contactDetails": ["string"],
  "uncertainties": ["string"],
  "evidenceSnippets": [
    {
      "field": "string",
      "text": "string",
      "page": "integer|null"
    }
  ]
}
```

The actual implementation should use a strict Zod schema and a compatible Gemini structured-output schema. Validate all URLs, dates and enum values after model output.

## 8. Authorization and ownership rules

- Derive user identity from verified auth context, never request body.
- A user can read/update/delete only their own private notices.
- Public/demo notices must be explicitly marked and read-only.
- Verify S3 object key ownership before analysis.
- Presigned URLs must be short-lived and scoped to one object.
- Do not accept arbitrary S3 object keys from untrusted clients.
- In demo mode, use seeded public sample records and do not simulate secure multi-user access.

## 9. Data retention and deletion

- Deleting a notice removes its metadata, associated saved/deadline records and source object, subject to implementation constraints.
- Configure lifecycle expiry for abandoned temporary uploads.
- Document how long data is retained.
- Avoid storing full Gemini prompts/responses unless required for debugging and user consent/retention are addressed.
