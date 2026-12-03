# NoticeLens AI — Technical Requirements Document (TRD)

**Version:** 1.0  
**Architecture status:** Proposed hackathon architecture

## 1. Technical overview

Build a TypeScript web application with a serverless AWS backend and Google Gemini as the document-understanding engine.

### Proposed stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React, Vite, TypeScript | Responsive student experience |
| UI | Tailwind CSS + accessible component primitives | Consistent design system |
| Client data | TanStack Query or lightweight fetch hooks | API state and caching |
| Backend | Node.js 22.x, TypeScript | Validation and business logic |
| API | Amazon API Gateway HTTP API | HTTPS API entry point |
| Compute | AWS Lambda | API handlers and orchestration |
| AI | Google Gemini API via `@google/genai` | Multimodal notice extraction and Q&A |
| File storage | Amazon S3 private bucket | Original uploads |
| Database | Amazon DynamoDB | Notices, users, saved items and deadlines |
| Static hosting | Amazon S3 + Amazon CloudFront | Frontend delivery |
| Secrets | AWS Secrets Manager or encrypted Lambda environment configuration for MVP | Gemini API key |
| Monitoring | Amazon CloudWatch | Logs, errors and metrics |
| Infrastructure | AWS SAM / CloudFormation | Repeatable deployment |
| Development | Antigravity; Kiro for specs/review | Agent-assisted implementation |

Use the official Google Gen AI SDK (`@google/genai`). Keep the model identifier configurable, e.g. `GEMINI_MODEL=gemini-3.8-flash`, and verify model availability/quotas in the team's AI Studio project before demo day. Do not hard-code a model name throughout the codebase.

## 2. Architecture principles

- Gemini API calls happen only on the trusted backend.
- Browser clients never receive the Gemini API key or AWS credentials.
- Validate every request and uploaded file.
- Keep uploaded source documents private.
- Use least-privilege IAM roles.
- Store normalized structured fields separately from original file objects.
- Treat model output as untrusted input and validate it before persistence.
- Keep a deterministic sample-data path for demo reliability.
- Prefer a small number of AWS services that the team can explain and operate.

## 3. Logical architecture

```mermaid
flowchart TD
  U[Student Browser] --> CF[CloudFront]
  CF --> S3WEB[S3 Static Frontend]
  U -->|HTTPS API| APIGW[API Gateway HTTP API]
  APIGW --> LAMBDA[AWS Lambda API]
  LAMBDA --> AUTH[Auth / Request Validation]
  LAMBDA --> DDB[(DynamoDB)]
  LAMBDA --> S3FILE[(Private S3 Upload Bucket)]
  LAMBDA --> GEMINI[Google Gemini API]
  LAMBDA --> SM[Secrets Manager]
  LAMBDA --> CW[CloudWatch Logs / Metrics]
```

### Request flow: upload and analyze
1. Browser requests an upload authorization from the backend.
2. Backend validates file metadata and creates a short-lived presigned S3 upload URL (or accepts a small upload through API Gateway for a local demo only).
3. Browser uploads the file directly to the private S3 bucket.
4. Browser calls the analyze endpoint with the object key and metadata.
5. Lambda verifies ownership and object metadata, reads the file, and sends supported content to Gemini.
6. Gemini returns structured JSON matching the extraction schema.
7. Lambda validates and normalizes the response, stores notice metadata in DynamoDB, and returns a safe response.
8. UI renders extracted facts and source preview.

For the hackathon MVP, a simpler multipart upload to Lambda may be used only if file-size/API payload constraints are respected. Prefer presigned S3 upload for cloud deployment.

## 4. Frontend requirements

- React + TypeScript + Vite.
- Mobile-first responsive layout.
- Route-level pages: Dashboard, Upload, Notice Detail, Saved, Deadlines, Settings/Profile.
- Central API client with typed request/response contracts.
- Loading, error, empty and retry states for every asynchronous operation.
- Client-side file type/size checks are convenience checks only; backend must repeat validation.
- Never store API secrets in `VITE_*` variables.
- Avoid putting sensitive uploaded content in browser localStorage.

## 5. Backend requirements

Suggested module structure:
- `handlers/`: API Gateway Lambda handlers.
- `services/gemini/`: Gemini client, prompts and schemas.
- `services/storage/`: S3 operations.
- `repositories/`: DynamoDB access.
- `schemas/`: Zod validation schemas.
- `middleware/`: auth, request IDs, error mapping and rate limits.
- `utils/`: date parsing, logging and response helpers.

Use Zod for runtime validation. Use typed domain models independently of raw Gemini responses.

## 6. Gemini integration requirements

### Main AI capability: notice extraction
Input:
- PDF, PNG or JPEG source document.
- Extraction instructions.
- Strict JSON schema.

Output fields:
- `title`
- `category`
- `organizer`
- `summary`
- `description`
- `event_start`
- `event_end`
- `registration_deadline`
- `venue`
- `mode`
- `eligibility`
- `required_actions`
- `source_links`
- `contact_details`
- `uncertainties`
- `evidence_snippets`

Rules:
- Do not infer a date if absent.
- Distinguish event date from registration deadline.
- Preserve the original wording for ambiguous eligibility.
- Use null/empty arrays for missing information.
- Include a confidence/uncertainty explanation; do not present model confidence as a calibrated probability unless validated.
- Never make an official verification claim.

### Q&A capability
- Pass only the selected notice's extracted facts and relevant source text.
- Instruct Gemini to answer only from provided context.
- If unsupported, return `answerable=false` and explain which information is missing.
- Include `evidence` references to the relevant field/snippet.
- Do not let one notice's context leak into another notice's conversation.

### SDK and model configuration
- Install `@google/genai`.
- Initialize the SDK in backend code using `process.env.GEMINI_API_KEY`.
- Read model from `GEMINI_MODEL`.
- Use Gemini structured output / JSON schema where supported by the selected API method and model.
- Verify current SDK/API syntax against official Google documentation during implementation.
- Add timeout, bounded retry with exponential backoff, quota/error handling and request correlation IDs.
- Log model name, latency and outcome, but do not log raw API keys or unnecessary personal document contents.

## 7. AWS service configuration

### Amazon S3
- One private bucket for original uploads.
- Separate static frontend hosting bucket or deployment origin.
- Block public access on uploads bucket.
- Enable encryption at rest.
- Configure lifecycle expiration for temporary uploads if appropriate.
- Use presigned URLs with short expiration.
- Restrict CORS to the deployed frontend origin.

### Amazon CloudFront
- Serve the static frontend.
- Use HTTPS.
- Configure SPA fallback routing if using client-side routes.
- Do not make private uploads public through the distribution.

### API Gateway + Lambda
- HTTP API routes invoke Lambda handlers.
- Configure CORS only for known frontend origins.
- Validate payload size and content type.
- Use per-route throttling where available.
- Use structured JSON error responses.

### DynamoDB
- Use on-demand capacity for a low-volume hackathon prototype unless workload estimates justify otherwise.
- Add indexes only for demonstrated query patterns.
- Use conditional writes for idempotent saves where appropriate.
- Avoid scans for normal user-facing queries.

### Secrets and IAM
- Store Gemini key in Secrets Manager or protected encrypted runtime configuration.
- Lambda role may read only the required secret and specific S3/DynamoDB resources.
- No long-lived AWS access keys in frontend or source control.
- Never commit `.env`, credentials, access tokens or downloaded secret files.

### CloudWatch
- Structured logs with request ID, route, duration, status and sanitized error code.
- Basic alarms/metrics for Lambda errors and throttling if time permits.
- Add a log-retention period to avoid indefinite retention.

## 8. Security and privacy

- HTTPS for all production traffic.
- Authentication is recommended for persistent personal data; Amazon Cognito is the proposed AWS-native option if included in MVP.
- If authentication is deferred, use a clearly labelled demo mode and do not expose other users' records.
- Validate file extension, MIME type, size and file signature where practical.
- Do not execute uploaded files.
- Do not trust extracted URLs or instructions embedded in uploaded documents.
- Treat document contents as untrusted data; prompt injection inside notices must not override system instructions.
- Provide delete controls for uploaded notices.
- Define retention and deletion behavior.
- Avoid collecting sensitive student data not needed for matching.

## 9. Reliability and performance

- Use request timeouts and bounded retries for Gemini.
- Return a useful processing state if AI analysis takes time.
- Use a job/status pattern if analysis duration exceeds synchronous API limits.
- Cache only safe, non-personal derived data.
- Provide sample notices and precomputed extraction for an offline/low-quota demo path.
- Keep the original source visible so users can verify extracted facts.

## 10. Environments and configuration

`.env.example` may contain placeholders only:
- `GEMINI_API_KEY=`
- `GEMINI_MODEL=gemini-3.8-flash`
- `AWS_REGION=ap-south-1` (confirm the region and service availability before deployment)
- `UPLOAD_BUCKET=`
- `NOTICES_TABLE=`
- `USERS_TABLE=`
- `SAVED_NOTICES_TABLE=`
- `FRONTEND_ORIGIN=`
- `AUTH_MODE=demo`

Never commit a real `.env`.

## 11. Testing strategy

- Unit tests: date normalization, validation, prompt builders, repository methods.
- Contract tests: API request/response schemas.
- Integration tests: S3 upload, DynamoDB persistence, Gemini extraction.
- AI evaluation: manually reviewed fixtures with expected fields and known unsupported questions.
- Security tests: invalid MIME, oversized files, unauthorized object keys, prompt injection text, missing auth context.
- UI tests: upload, processing, Q&A, save, deadline, mobile responsiveness.
- Smoke test: deployed URL and health endpoint.

## 12. Technical risks and decisions

| Decision | Rationale |
|---|---|
| Gemini API called from Lambda | Protects key and centralizes validation |
| S3 for uploads | Keeps documents out of DynamoDB and supports presigned uploads |
| DynamoDB for MVP | Managed, serverless persistence with low operations burden |
| Cognito optional | Add if authenticated multi-user data is necessary and time permits |
| SAM/CloudFormation | Infrastructure is reproducible and reviewable |
| Demo mode | Reliable judging experience even if API quota/network fails |

## 13. Official technical references

- Google Gen AI SDK: https://googleapis.github.io/js-genai/
- Gemini API getting started: https://ai.google.dev/gemini-api/docs/get-started
- Gemini Files API: https://ai.google.dev/api/files
- Kiro specs workflow: https://kiro.dev/docs/getting-started/first-project/
- AWS serverless web app reference: https://builder.aws.com/content/3Inp55oD9gYIDT3kz12s8GM82tO/building-a-serverless-web-application-on-aws-from-frontend-to-database
