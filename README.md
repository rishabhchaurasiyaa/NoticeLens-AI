# NoticeLens AI

**Your campus, decoded. Your opportunities, discovered.**

NoticeLens AI is a campus information intelligence workspace designed to turn fragmented university circulars, posters, PDFs, and announcements into structured opportunity records with verified source evidence, trackable deadlines, grounded Q&A workflows, and explainable student recommendations.

> **Current Project Status (Phase 1 Demo Foundation):**
> The repository currently implements the full interactive Phase 1 React frontend using curated **synthetic sample notices**, client-side upload validation and stage previews, sample fixture Q&A previews, a shared Zod contract package, and a foundational Express API exposing `/health` and `/api/v1/config`. Live Google Gemini API extraction, live Gemini Q&A, real file uploads, persistent database storage, user authentication, and AWS deployment are **planned for Phases 2–5** and are not active yet.

---

## Problem Statement

Students receive high volumes of campus announcements scattered across PDF circulars, event posters, emails, portals, and informal group chats. Because these sources are unstructured and inconsistent, students frequently:

- Miss important registration deadlines hidden inside dense documents or image flyers.
- Struggle to determine eligibility criteria and required submission steps quickly.
- Lack a single searchable place to save opportunities, monitor due dates, and ask targeted questions against the source document.

## Our Solution

NoticeLens AI brings fragmented campus opportunities into one structured workflow built around transparency and source verification:

- **Structured Opportunity Records:** Normalizes notice details (title, category, organizer, summary, event schedule, registration deadline, venue, mode, eligibility, and required actions) under strict Zod contracts.
- **Honest Uncertainty & Source Traceability:** Unknown dates and missing fields remain explicit (`null` / `Not specified`) rather than fabricated, alongside supporting evidence snippets and source document previews.
- **Actionable Deadline & Application Tracking:** Separates date-only (`YYYY-MM-DD`), datetime, and undated notices cleanly into actionable buckets (`Due soon`, `Upcoming`, `Past`, `Date not specified`, `Completed`).
- **Source-Scoped Q&A Design:** Answers questions strictly from the selected notice's fields and evidence, returning explicit `"Not mentioned in this notice"` responses (`answerable: false`) when unsupported.
- **Explainable Matching:** Opt-in student profile preferences (`displayName`, `major`, `studyYear`, `interests`) explain why each opportunity matches without opaque tracking.

---

## Implemented Features vs Planned Capabilities

### Implemented Today (Phase 1 Workspace & API Foundation)

- **Implemented Frontend Functionality (`@noticelens/web`)**
  - **Dashboard:** Sample-mode summary metrics, upcoming deadline alerts, explainable opportunity recommendations, and inspectable UI preview states (`Normal`, `Loading`, `Empty`, `Error`).
  - **Discover Opportunities:** Keyword search and category filtering across 6 curated synthetic campus notices (`academic`, `hackathon`, `internship`, `workshop`, `scholarship`, `competition`, `event`, `other`) with resettable empty states.
  - **Notice Detail & Document Preview:** Side-by-side layout displaying an `"Illustrative Sample Preview — Not the Original Document"` sheet alongside Event Overview, Eligibility Criteria, Required Actions, Source & Evidence snippets, and Uncertainties & Missing Details.
  - **Saved Opportunities & Deadline Tracker:** Centrally synchronized save/unsave state, session action status (`Not started`, `In progress`, `Completed`), deadline buckets (`Due soon`, `Upcoming`, `Past`, `Date not specified`, `Completed`), and completion toggles.
  - **Student Profile & Preferences:** Transparent `Demo Guest Mode` (session-only React state) allowing updates to display name, study year, course/major, and interest filters with live `"Why this matches:"` explanations.
  - **Backend Diagnostics:** Header connectivity badge and diagnostics screen checking `/health` and `/api/v1/config` when running the local API server.
- **Client-Side Upload Preview & Validation (`UploadPage`)**
  - Supports drag-and-drop and file picker selection for `application/pdf`, `image/png`, and `image/jpeg`.
  - Validates empty files, single-file selection, MIME types, and size limits against `/api/v1/config` (with a `10 MB` offline fallback) and previews the 4-stage pipeline (`Uploading -> Reading notice -> Extracting details -> Ready`) strictly in browser UI preview mode (no files leave the browser).
- **Sample Q&A Preview (`NoticeQaPanel`)**
  - Enforces trimmed `1–1,000` character question validation via `QuestionRequestSchema`.
  - Provides suggested prompt chips (including an unsupported test prompt: `"Will I definitely win?"`) and returns curated `QuestionResponseSchema`-validated sample fixtures with supporting `EvidenceSnippet` citations (`field`, `text`, `page`) or explicit `"Not mentioned in this notice"` responses labeled **Sample Demo Preview**.
- **Shared Contracts & Backend Scaffold (`@noticelens/shared`, `@noticelens/api`)**
  - Strict Zod schemas for extraction payloads, notice records, saved items, deadlines, Q&A contracts, and API envelopes, plus timezone-safe ISO 8601 / `YYYY-MM-DD` date utilities.
  - Express 5 backend exposing `GET /health` and `GET /api/v1/config` with CORS, security headers, request IDs, and environment validation (keeping `GEMINI_API_KEY` server-only).

### Planned Integration (Not Active Yet)

- **Live Google Gemini API Extraction (Phase 2):** Private upload ingestion and real multimodal extraction via `@google/genai` on the backend.
- **Live Gemini Grounded Q&A (Phase 3):** Server-side notice-scoped `POST /api/v1/notices/{noticeId}/questions` endpoint.
- **Real File Uploads & Persistent Storage (Phase 4):** Presigned S3/local file uploads, DynamoDB persistence for user notices/edits/deletes, saved items, deadlines, and profiles.
- **Cloud Hosting & Optional Authentication (Phase 5):** AWS SAM/CloudFormation infrastructure (API Gateway, Lambda, S3, CloudFront, DynamoDB, Secrets Manager, optional Cognito).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React |
| Shared Validation & Utilities | TypeScript workspace package (`@noticelens/shared`), Zod 4 |
| Backend API Scaffold | Node.js 22+, Express 5, CORS, `tsx`, `esbuild`, `@google/genai` (installed for Phase 2 backend integration) |
| Testing & Code Quality | Vitest 5, ESLint 10, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` |
| Automation & Hosting | GitHub Actions CI & GitHub Pages deployment workflow |

---

## Project Architecture & Folder Structure

NoticeLens AI is structured as an npm workspace monorepo:

```text
NoticeLens-AI/
├── .github/
│   └── workflows/
│       ├── ci.yml                     # CI quality checks (typecheck, lint, test, build)
│       └── deploy.yml                 # GitHub Pages static frontend build & deploy
├── apps/
│   ├── api/                           # @noticelens/api — Express backend scaffold
│   │   ├── src/
│   │   │   ├── handlers/              # /health and /api/v1/config handlers
│   │   │   ├── middleware/            # Request ID and JSON error handlers
│   │   │   ├── utils/                 # Environment config validation & envelopes
│   │   │   ├── app.ts
│   │   │   ├── app.test.ts
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   └── web/                           # @noticelens/web — React + Vite frontend
│       ├── src/
│       │   ├── api/                   # Validated fetch client for /health & /api/v1/config
│       │   ├── components/
│       │   │   ├── dashboard/         # Badges & category filter bar
│       │   │   ├── layout/            # Responsive sidebar, header, mobile nav shell
│       │   │   ├── notice-detail/     # Header, document preview, sections, Q&A preview
│       │   │   ├── ui/                # Reusable palette-compliant primitives
│       │   │   └── upload/            # Dropzone, validation helpers, 4-stage stepper
│       │   ├── data/                  # Synthetic sample notices, matching & date utils
│       │   ├── design/                # Brand palette tokens
│       │   └── pages/                 # Dashboard, Discover, Detail, Saved, Deadlines, Upload, Profile, Diagnostics
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.json
│       └── vite.config.ts             # base: "/NoticeLens-AI/" and local /api + /health proxy
├── packages/
│   └── shared/                        # @noticelens/shared — Shared Zod contracts & helpers
│       ├── src/
│       │   ├── schemas/               # API, extraction, notice, and Q&A schemas + tests
│       │   ├── utils/                 # ISO date classification & safe HTTP URL helpers
│       │   └── index.ts
│       ├── package.json
│       ├── tsconfig.build.json
│       └── tsconfig.json
├── tests/
│   ├── connectivity.integration.test.ts
│   └── workspace.smoke.test.ts
├── docs/                              # Architecture & planning specifications (7 documents)
├── .env.example                       # Environment template (no real secrets)
├── eslint.config.mjs
├── package.json
├── package-lock.json
├── tsconfig.base.json
└── vitest.config.ts
```

---

## Getting Started

### Prerequisites

- **Node.js** `>=22.0.0`
- **npm** `>=10.0.0`
- **Git**

### Clone the Repository

```bash
git clone https://github.com/rishabhchaurasiyaa/NoticeLens-AI.git
cd NoticeLens-AI
```

### Windows (PowerShell) Setup & Run

> **Note:** On Windows systems where PowerShell execution policy restricts running `npm.ps1` directly, invoke `npm.cmd`.

```powershell
# 1. Install workspace dependencies cleanly from package-lock.json
npm.cmd ci

# 2. Optional: create local environment file for the API server
Copy-Item .env.example .env

# 3. Start both frontend (port 5173) and local API server (port 4000)
npm.cmd run dev
```

Or start each workspace individually:

```powershell
npm.cmd run dev:api
npm.cmd run dev:web
```

### Linux / macOS Setup & Run

```bash
# 1. Install workspace dependencies cleanly from package-lock.json
npm ci

# 2. Optional: create local environment file for the API server
cp .env.example .env

# 3. Start both frontend (port 5173) and local API server (port 4000)
npm run dev
```

Or start each workspace individually:

```bash
npm run dev:api
npm run dev:web
```

### Local Endpoints

- **Frontend:** `http://localhost:5173/NoticeLens-AI/`
- **Backend Health Check:** `http://localhost:4000/health` (proxied at `/health` in Vite dev)
- **Backend Config Check:** `http://localhost:4000/api/v1/config` (proxied at `/api/v1/config` in Vite dev)

---

## Environment Configuration

The Phase 1 demo workspace runs out of the box without any API keys. When running the local `@noticelens/api` server or preparing later backend phases, copy `.env.example` to `.env` (`.env` files are gitignored — never commit real secrets):

| Variable | Default / Example | Purpose |
|---|---|---|
| `PORT` | `4000` | Port for `@noticelens/api` |
| `NODE_ENV` | `development` | Runtime mode |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Allowed CORS origin (`http://` or `https://`) |
| `GEMINI_API_KEY` | *(empty)* | Server-only Google Gemini API key (Phase 2+; **never** prefix with `VITE_`) |
| `GEMINI_MODEL` | *(empty)* | Server-only model identifier verified for Phase 2+ |
| `MAX_UPLOAD_BYTES` | `10485760` | Max upload size advertised by `/api/v1/config` (`10 MB`) |
| `STORAGE_MODE` | `local` | Storage mode advertised by API config |
| `LOCAL_DATA_DIR` | `.local-data` | Ignored local data folder path |
| `AUTH_MODE` | `demo` | Session authentication mode (`demo`) |
| `SESSION_SECRET` | `replace-with-local-dev-secret` | Local session development placeholder |
| `AWS_REGION` / DynamoDB / S3 vars | `ap-south-1` / *(empty)* | Placeholders reserved for Phase 5 AWS deployment |

---

## Available npm Scripts

Run scripts from the repository root (`npm run <script>` on Linux/macOS, or `npm.cmd run <script>` in Windows PowerShell):

| Script | Behavior |
|---|---|
| `dev` | Runs `@noticelens/api` and `@noticelens/web` concurrently via `concurrently` |
| `dev:api` | Starts `@noticelens/api` in watch mode with `tsx` |
| `dev:web` | Starts `@noticelens/web` Vite development server |
| `typecheck` | Runs `tsc --noEmit` sequentially across `@noticelens/shared`, `@noticelens/api`, and `@noticelens/web` |
| `lint` | Runs ESLint across all workspace TypeScript/React files |
| `test` | Executes the Vitest suite across `tests/`, `packages/*/src/`, and `apps/*/src/` |
| `build` | Builds `@noticelens/shared` (`tsc`), `@noticelens/api` (`esbuild`), and `@noticelens/web` (`tsc` + `vite build`) |

---

## Testing & Quality Checks

Verify types, linting, unit/integration tests, and production builds locally:

**Windows (PowerShell):**

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test
npm.cmd run build
```

**Linux / macOS:**

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

The automated Vitest suite (`vitest.config.ts`) covers:
- Shared Zod schema validation (`extraction`, `notice`, `qa`, `api`) and ISO date / safe HTTP URL helpers (`packages/shared/src/`).
- Frontend page rendering, sample Q&A fixtures, upload validation rules, and centralized save/deadline/profile state logic (`apps/web/src/`).
- Backend API routes, request-ID headers, config validation, and Vite-to-API integration (`apps/api/src/`, `tests/`).

---

## GitHub Pages Deployment & CI

- **Automated CI Checks ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)):** Runs on pushes and pull requests to `main` on `ubuntu-latest` with Node.js 22 (`npm ci`, `typecheck`, `lint`, `test`, `build`), using read-only `contents` permissions and no cloud/Gemini secrets.
- **GitHub Pages Workflow ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)):** Builds `@noticelens/shared` and `@noticelens/web` (`base: "/NoticeLens-AI/"` configured in `apps/web/vite.config.ts`) and deploys `apps/web/dist` to GitHub Pages on pushes to `main` or manual dispatch.
- **Repository URL:** [https://github.com/rishabhchaurasiyaa/NoticeLens-AI](https://github.com/rishabhchaurasiyaa/NoticeLens-AI)
- **Intended GitHub Pages URL:** [https://rishabhchaurasiyaa.github.io/NoticeLens-AI/](https://rishabhchaurasiyaa.github.io/NoticeLens-AI/)
- **Live Deployment Verification:** **Pending verification** of the updated static React application at that URL. When hosted statically on GitHub Pages without a deployed cloud API backend, the UI runs in Demo Mode and displays `API Offline` in the diagnostics badge.

---

## Project Documentation

All planning and technical specification files live in `docs/`:

- [docs/README.md](docs/README.md) — Documentation index and workflow guide
- [docs/PRD.md](docs/PRD.md) — Product Requirements Document
- [docs/TRD.md](docs/TRD.md) — Technical Requirements Document
- [docs/APP_FLOW.md](docs/APP_FLOW.md) — User journeys and navigation flow
- [docs/UI_UX_BRIEF.md](docs/UI_UX_BRIEF.md) — Design principles, layout, and accessibility guidelines
- [docs/BACKEND_SCHEMA.md](docs/BACKEND_SCHEMA.md) — DynamoDB entity model and `/api/v1` contracts
- [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) — Phased implementation roadmap and hackathon checklist

---

## Current Limitations

- **Sample Data & Session State:** Notices are 6 curated synthetic records (`public_demo`), and saves, action statuses, completed deadlines, and profile changes reset when the browser tab reloads.
- **Simulated Upload Workflow:** `UploadPage` validates files on the client and animates pipeline stages locally; files are neither uploaded to S3/disk nor parsed by Gemini yet.
- **Sample Fixture Q&A:** `NoticeQaPanel` resolves curated fixture responses from each sample notice's extracted fields and snippets rather than calling Gemini live.
- **Component Unit Tests:** Automated Vitest UI tests use `react-dom/server` (`renderToStaticMarkup`), complemented by manual/browser viewport verification across desktop and mobile sizes.

---

## Roadmap

1. **Phase 1 — UI Foundation & Demo Workspace (Completed):** Responsive shell, sample data catalog, upload UI preview, notice detail view, saved/deadlines tracking, sample Q&A preview, session profile matching, and GitHub Pages + CI setup.
2. **Phase 2 — Live Gemini Extraction (Next):** Presigned upload flow, server-side file verification, and structured multimodal notice extraction using `@google/genai`.
3. **Phase 3 — Grounded Q&A API:** Notice-scoped `/api/v1/notices/{noticeId}/questions` backend endpoint with source citations and unanswerable refusals.
4. **Phase 4 — Persistent User State:** Saved opportunities, deadline records, user profiles, and notice edit/delete persistence.
5. **Phase 5 — AWS Cloud Deployment:** S3 private upload bucket, API Gateway + Lambda, DynamoDB tables, Secrets Manager, CloudFront distribution, and optional Cognito auth.
6. **Phase 6 — End-to-End QA & Submission:** Live cloud smoke tests, error-path resilience verification, and demo recording.
